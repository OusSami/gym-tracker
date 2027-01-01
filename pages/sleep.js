import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '../lib/supabase'
import { TopNav, BottomTabs } from '../components/Nav'
import { hm, sleepStats, sleepTip } from '../lib/sleep'

const todayStr = () => new Date().toLocaleDateString('en-CA')
const card = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 18, padding: 16, marginBottom: 14 }
const lab = { fontSize: '.62rem', fontWeight: 700, letterSpacing: 1.5, color: 'rgba(255,255,255,0.55)', marginBottom: 6 }
const inp = { width: '100%', padding: '12px', borderRadius: 12, background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.14)', color: '#fff', fontSize: '1.1rem', fontFamily: "'DM Sans',sans-serif" }
const Q = [[1, '😴', 'Poor'], [3, '🙂', 'OK'], [5, '😄', 'Great']]

export default function Sleep() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [logs, setLogs] = useState([])
  const [bed, setBed] = useState('23:00')
  const [wake, setWake] = useState('07:00')
  const [q, setQ] = useState(3)
  const [kind, setKind] = useState('night')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/sleep'); const d = await r.json()
      if (d.logs) setLogs(d.logs)
    } catch (e) {}
  }, [])
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.user) { router.push('/'); return }
      setUser(session.user); load()
    })
  }, [])

  const save = async () => {
    setSaving(true); setMsg('')
    try {
      const r = await fetch('/api/sleep', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date: todayStr(), bed, wake, quality: q, kind }) })
      if (r.ok) { setMsg('Saved'); load() } else setMsg('Could not save')
    } catch (e) { setMsg('Saved offline will not sync. Try again online.') }
    setSaving(false)
  }

  const del = async id => {
    try { await fetch('/api/sleep', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }); load() } catch (e) {}
  }
  const st = sleepStats(logs)
  const todayEntries = logs.filter(l => l.sleep_date === todayStr())
  const days = [...st.last7].reverse()
  const MAX = 600
  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', color: '#fff', fontFamily: "'DM Sans',sans-serif" }}>
      <TopNav title="Sleep" back="/" user={user} />
      <div style={{ maxWidth: 520, margin: '0 auto', padding: '16px 16px 100px' }}>
        <div style={card}>
          <div style={lab}>{st.last && st.last.sleep_date === todayStr() ? 'TODAY' : 'LATEST'}</div>
          {st.last ? <>
            <div className="bb" style={{ fontSize: '2.6rem', lineHeight: 1, color: 'var(--accent)' }}>{hm(st.last.minutes)}</div>
            {st.last.nap > 0 && st.last.night > 0 && <div style={{ fontSize: '.78rem', color: 'rgba(255,255,255,0.6)', marginTop: 4 }}>{hm(st.last.night)} night + {hm(st.last.nap)} naps</div>}
            <div style={{ fontSize: '.82rem', color: 'rgba(255,255,255,0.7)', marginTop: 6 }}>{sleepTip(st.last.minutes)}</div>
          </> : <div style={{ fontSize: '.9rem', color: 'rgba(255,255,255,0.7)' }}>Nothing logged yet. Add last night below.</div>}
        </div>

        <div style={card}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            {[['night', 'Night sleep'], ['nap', 'Nap']].map(([k, l]) => (
              <button key={k} onClick={() => setKind(k)} style={{ flex: 1, padding: '9px 0', borderRadius: 12, border: '1px solid ' + (kind === k ? 'var(--accent)' : 'rgba(255,255,255,0.14)'), background: kind === k ? 'rgba(var(--accent-rgb),0.15)' : 'rgba(255,255,255,0.04)', color: '#fff', fontWeight: 700, fontSize: '.82rem', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>{l}</button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1 }}><div style={lab}>WENT TO BED</div><input type="time" value={bed} onChange={e => setBed(e.target.value)} style={inp} /></div>
            <div style={{ flex: 1 }}><div style={lab}>WOKE UP</div><input type="time" value={wake} onChange={e => setWake(e.target.value)} style={inp} /></div>
          </div>
          <div style={{ ...lab, marginTop: 14 }}>HOW DO YOU FEEL?</div>
          <div style={{ display: 'flex', gap: 8 }}>
            {Q.map(([v, e, l]) => (
              <button key={v} onClick={() => setQ(v)} style={{ flex: 1, padding: '10px 0', borderRadius: 12, border: '1px solid ' + (q === v ? 'var(--accent)' : 'rgba(255,255,255,0.14)'), background: q === v ? 'rgba(var(--accent-rgb),0.15)' : 'rgba(255,255,255,0.04)', color: '#fff', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>
                <div style={{ fontSize: '1.4rem' }}>{e}</div><div style={{ fontSize: '.7rem', marginTop: 2 }}>{l}</div>
              </button>
            ))}
          </div>
          <button onClick={save} disabled={saving} style={{ width: '100%', marginTop: 14, padding: 14, borderRadius: 14, border: 'none', background: 'var(--accent)', color: '#000', fontWeight: 800, fontSize: '1rem', cursor: 'pointer' }}>{saving ? 'Saving…' : (kind === 'nap' ? 'Add nap' : 'Add sleep')}</button>
          {msg && <div style={{ textAlign: 'center', fontSize: '.8rem', marginTop: 8, color: 'rgba(255,255,255,0.8)' }}>{msg}</div>}
        </div>

        {todayEntries.length > 0 && (
          <div style={card}>
            <div style={lab}>TODAY</div>
            {todayEntries.map(l => (
              <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: '1px solid rgba(255,255,255,0.07)' }}>
                <div style={{ fontSize: '1.1rem' }}>{l.kind === 'nap' ? '💤' : '🌙'}</div>
                <div style={{ flex: 1, fontSize: '.85rem' }}>{l.kind === 'nap' ? 'Nap' : 'Night'} · {l.bed_time}–{l.wake_time}<div style={{ fontSize: '.7rem', color: 'rgba(255,255,255,0.55)' }}>{hm(l.minutes)}</div></div>
                <button onClick={() => del(l.id)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', fontSize: '1.1rem', cursor: 'pointer' }}>✕</button>
              </div>
            ))}
          </div>
        )}

        {days.length > 0 && (
          <div style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <div style={lab}>LAST 7 DAYS</div>
              {st.avg != null && <div style={{ fontSize: '.8rem', color: 'rgba(255,255,255,0.8)' }}>Average {hm(st.avg)}</div>}
            </div>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', gap: 8, height: 120, marginTop: 8 }}>
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: (480 / MAX) * 100 + '%', borderTop: '1px dashed rgba(255,255,255,0.3)' }} />
              {days.map(l => (
                <div key={l.sleep_date} style={{ flex: 1, textAlign: 'center' }}>
                  <div style={{ height: Math.max(6, (l.minutes / MAX) * 100) + 'px', borderRadius: 6, background: l.minutes >= 420 ? 'var(--accent)' : 'rgba(255,255,255,0.35)' }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
              {days.map(l => <div key={l.sleep_date} style={{ flex: 1, textAlign: 'center', fontSize: '.62rem', color: 'rgba(255,255,255,0.6)' }}>{new Date(l.sleep_date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' })}<br />{(l.minutes / 60).toFixed(1)}</div>)}
            </div>
            <div style={{ fontSize: '.68rem', color: 'rgba(255,255,255,0.5)', marginTop: 8 }}>Dashed line = 8 hours</div>
          </div>
        )}
      </div>
      <BottomTabs active="home" />
    </div>
  )
}
