import { createClient } from '@supabase/supabase-js'

// Verifies the caller's login token and forces userId to be the REAL logged-in user.
// A client can no longer read or write another user's data by sending a different userId.
export function withAuth(handler, opts = {}) {
  return async function authed(req, res) {
    const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim()
    if (!token) return res.status(401).json({ error: 'Please sign in again' })
    const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
    const { data, error } = await anon.auth.getUser(token)
    if (error || !data || !data.user) return res.status(401).json({ error: 'Please sign in again' })
    const user = data.user
    if (opts.adminOnly && (!process.env.ADMIN_EMAIL || user.email !== process.env.ADMIN_EMAIL))
      return res.status(403).json({ error: 'Forbidden' })
    req.user = user
    req.query = req.query || {}
    req.query.userId = user.id
    if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) req.body.userId = user.id
    return handler(req, res)
  }
}
