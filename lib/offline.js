import { supabase } from './supabase'

// Adds the logged-in user's token so the server knows who is calling
async function withToken(init) {
  try {
    const { data } = await supabase.auth.getSession()
    const t = data && data.session && data.session.access_token
    if (!t) return init || {}
    const h = init && init.headers
    const base = h instanceof Headers ? Object.fromEntries(h.entries()) : (h || {})
    return { ...(init || {}), headers: { ...base, Authorization: 'Bearer ' + t } }
  } catch (e) { return init || {} }
}

// Offline support: caches GET /api responses, queues writes while offline, syncs when back online.
const OUTBOX_KEY = 'gt_outbox'
const API_CACHE = 'gt-api-v1'
let installed = false

const readBox = () => { try { return JSON.parse(localStorage.getItem(OUTBOX_KEY) || '[]') } catch (e) { return [] } }
const writeBox = box => {
  try { localStorage.setItem(OUTBOX_KEY, JSON.stringify(box)) } catch (e) {}
  try { window.dispatchEvent(new CustomEvent('gt-outbox', { detail: box.length })) } catch (e) {}
}
export const outboxCount = () => (typeof window === 'undefined' ? 0 : readBox().length)

const jsonRes = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } })

const pathOf = input => {
  try {
    const u = new URL(typeof input === 'string' ? input : input.url, window.location.origin)
    return u.origin === window.location.origin ? u.pathname : null
  } catch (e) { return null }
}

// Which writes are saved for later (full records the server can replay as-is)
const isQueueable = (path, method, body) => {
  if (method !== 'POST') return false
  if (path === '/api/sessions') return !body.createOnly
  return path === '/api/weight' || path === '/api/meals'
}
// Live-session calls: dropped offline because the full session is re-sent at the end
const isLiveCall = (path, method, body) =>
  (path === '/api/sessions' && (method === 'PUT' || (method === 'POST' && body.createOnly))) ||
  path === '/api/session-draft'

export async function flushOutbox(origFetch) {
  const f = origFetch || window.__gtOrigFetch || window.fetch
  if (window.__gtFlushing || !navigator.onLine) return 0
  window.__gtFlushing = true
  let synced = 0
  try {
    let box = readBox()
    while (box.length) {
      const item = box[0]
      let res
      try {
        res = await f(item.url, await withToken({ method: item.method, headers: { 'Content-Type': 'application/json' }, body: item.body }))
      } catch (e) { break } // still offline - try again later
      if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429)) {
        box = readBox().filter(x => x.id !== item.id)
        writeBox(box)
        if (res.ok) synced++
      } else break // server error - retry later
    }
  } finally { window.__gtFlushing = false }
  if (synced) { try { window.dispatchEvent(new CustomEvent('gt-synced', { detail: synced })) } catch (e) {} }
  return synced
}

export function installOfflineFetch() {
  if (typeof window === 'undefined' || installed) return
  installed = true
  const orig = window.fetch.bind(window)
  window.__gtOrigFetch = orig

  window.fetch = async (input, init = {}) => {
    const path = pathOf(input)
    const method = ((init && init.method) || (typeof input !== 'string' && input.method) || 'GET').toUpperCase()
    if (!path || !path.startsWith('/api/')) return orig(input, init)

    // ── Reads: network first, fall back to last cached copy ──
    if (method === 'GET') {
      const key = typeof input === 'string' ? input : input.url
      try {
        const res = await orig(input, await withToken(init))
        if (res.ok && window.caches) {
          try { const c = await caches.open(API_CACHE); c.put(key, res.clone()) } catch (e) {}
        }
        return res
      } catch (e) {
        if (window.caches) {
          const c = await caches.open(API_CACHE)
          const hit = await c.match(key)
          if (hit) return hit
        }
        return jsonRes({ error: 'You are offline', offline: true }, 503)
      }
    }

    // ── Writes ──
    let body = {}
    try { body = init && init.body ? JSON.parse(init.body) : {} } catch (e) {}
    const offlineNow = typeof navigator !== 'undefined' && navigator.onLine === false
    if (!offlineNow) {
      try { return await orig(input, await withToken(init)) }
      catch (e) { if (!(e instanceof TypeError)) throw e } // network failure -> treat as offline
    }
    if (isLiveCall(path, method, body)) {
      window.__gtDropped = true
      return jsonRes({ offline: true, ok: true })
    }
    if (isQueueable(path, method, body)) {
      const box = readBox()
      box.push({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), url: path, method, body: init.body, ts: Date.now() })
      writeBox(box)
      return jsonRes({ queued: true, offline: true, ok: true, sessionId: null })
    }
    return jsonRes({ error: 'You are offline. This needs a connection.', offline: true }, 503)
  }

  window.addEventListener('online', () => flushOutbox(orig))
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') flushOutbox(orig) })
  setTimeout(() => flushOutbox(orig), 1500)
  setInterval(() => { if (readBox().length) flushOutbox(orig) }, 30000)
}
