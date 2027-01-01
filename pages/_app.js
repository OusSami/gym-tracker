import DuaaSplash from '../components/DuaaSplash'
import '../styles/globals.css'
import Head from 'next/head'
import { useEffect, useState } from 'react'
import Router from 'next/router'
import { installOfflineFetch, outboxCount, flushOutbox } from '../lib/offline'
import { supabase } from '../lib/supabase'
import { applyTheme, clearTheme } from '../lib/theme'
import Universe from '../components/Universe'
import { startFem } from '../lib/femify'
import { checkPrayerNow } from '../lib/prayerNotify'
import { refreshLocation } from '../lib/location'

if (typeof window !== 'undefined') installOfflineFetch()

function OfflinePill() {
  const [online, setOnline] = useState(true)
  const [queued, setQueued] = useState(0)
  const [msg, setMsg] = useState('')
  useEffect(() => {
    // Keep the page from sliding sideways (focus on inputs / wide content can scroll it left on phones)
    const fixX = () => { if (window.scrollX) window.scrollTo(0, window.scrollY); if (document.documentElement.scrollLeft) document.documentElement.scrollLeft = 0 }
    window.addEventListener('scroll', fixX, { passive: true })
    document.addEventListener('focusin', () => { setTimeout(fixX, 30); setTimeout(fixX, 250) })
    setOnline(navigator.onLine); setQueued(outboxCount())
    const on = () => { setOnline(true); flushOutbox() }
    const off = () => setOnline(false)
    const box = e => setQueued(e.detail)
    const synced = e => { setMsg('Synced ' + e.detail + ' item' + (e.detail > 1 ? 's' : '') + ' \u2713'); setTimeout(() => setMsg(''), 4000) }
    window.addEventListener('online', on); window.addEventListener('offline', off)
    window.addEventListener('gt-outbox', box); window.addEventListener('gt-synced', synced)
    return () => {
      window.removeEventListener('online', on); window.removeEventListener('offline', off)
      window.removeEventListener('gt-outbox', box); window.removeEventListener('gt-synced', synced)
    }
  }, [])
  const text = !online ? 'Offline' + (queued ? ' \u00b7 ' + queued + ' waiting to sync' : ' \u00b7 saving on this phone')
    : queued ? 'Syncing ' + queued + '\u2026' : msg
  if (!text) return null
  return (
    <div style={{position:'fixed',top:'max(8px, env(safe-area-inset-top))',left:'50%',transform:'translateX(-50%)',zIndex:9999,padding:'6px 14px',borderRadius:20,fontSize:'.72rem',fontWeight:700,fontFamily:"'DM Sans',sans-serif",background:!online?'#f59e0b':'var(--accent)',color:'#080808',boxShadow:'0 2px 10px rgba(0,0,0,.5)',pointerEvents:'none'}}>{text}</div>
  )
}

export default function App({ Component, pageProps }) {
  useEffect(() => {
    checkPrayerNow(); refreshLocation()
    const pi = setInterval(checkPrayerNow, 30000)
    const vis = () => { if (document.visibilityState === 'visible') { refreshLocation(); checkPrayerNow() } }
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(pi); document.removeEventListener('visibilitychange', vis) }
  }, [])
  useEffect(() => {
    let stop = null
    const check = () => {
      const f = document.documentElement.getAttribute('data-theme') === 'f'
      if (f && !stop) stop = startFem()
      if (!f && stop) { stop(); stop = null }
    }
    check()
    const mo = new MutationObserver(check)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => { mo.disconnect(); if (stop) stop() }
  }, [])
  useEffect(() => {
    try { if (localStorage.getItem('gt_sex') === 'female') applyTheme('female') } catch (e) {}
    const sync = async session => {
      if (!session) { clearTheme(); return }
      try {
        const r = await fetch('/api/profile'); const d = await r.json()
        if (d && d.profile) applyTheme(d.profile.sex)
      } catch (e) {}
    }
    supabase.auth.getSession().then(({ data }) => sync(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((ev, session) => { if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT') sync(session) })
    return () => sub.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js').catch(() => {})
    // Warm the offline cache with the main screens while online
    if (navigator.onLine) {
      const t = setTimeout(() => {
        ['/dashboard', '/meals', '/body', '/weight'].forEach(r => { try { Router.prefetch(r) } catch (e) {} })
      }, 4000)
      return () => clearTimeout(t)
    }
  }, [])
  useEffect(() => {
    const on = e => { e.preventDefault(); window.__gtInstall = e }
    window.addEventListener('beforeinstallprompt', on)
    return () => window.removeEventListener('beforeinstallprompt', on)
  }, [])
  return (
    <>
      <Head>
        <title>Gym Tracker</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <meta name="theme-color" content="#080808" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <meta name="apple-mobile-web-app-title" content="Gym Tracker" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="icon" href="/icon-192.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="true" />
        <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@300;400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </Head>
      <Universe />
      <DuaaSplash />
      <Component {...pageProps} />
      <OfflinePill />
    </>
  )
}
