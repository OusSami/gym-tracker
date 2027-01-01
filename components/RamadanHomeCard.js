import { useEffect, useState } from 'react'
import { prayerDay, fmtTime, fmtLeft } from '../lib/prayer'
import { ramadanState } from '../lib/ramadan'

const GOLD = '#f0c36a'
export default function RamadanHomeCard({ forceDate }) {
  const [loc, setLoc] = useState(undefined)
  const [now, setNow] = useState(Date.now())
  const [err, setErr] = useState('')
  useEffect(() => {
    try { setLoc(JSON.parse(localStorage.getItem('gt_loc') || 'null')) } catch (e) { setLoc(null) }
    const i = setInterval(() => setNow(Date.now()), 30000)
    const reload = () => { try { setLoc(JSON.parse(localStorage.getItem('gt_loc') || 'null')) } catch (e) {} }
    window.addEventListener('gt-loc', reload)
    return () => { clearInterval(i); window.removeEventListener('gt-loc', reload) }
  }, [])
  const st = ramadanState(forceDate ? new Date(forceDate) : new Date(now))
  if (loc === undefined) return null
  if (!st.active && !(st.daysTo > 0)) return null
  const box = { borderRadius: 18, padding: '14px 16px', marginBottom: 12, background: 'linear-gradient(145deg,#2a1b5e,#14103a)', border: '1px solid rgba(240,195,106,0.35)', color: '#fff', fontFamily: "'DM Sans',sans-serif" }
  if (!st.active) {
    return <div style={box}><div style={{ fontWeight: 800, fontSize: '1.05rem' }}>🌙 Ramadan in {st.daysTo} day{st.daysTo > 1 ? 's' : ''}</div><div style={{ fontSize: '.78rem', color: 'rgba(255,255,255,0.75)', marginTop: 4 }}>Ramadan mode will appear here with suhoor and iftar times and training tips.</div></div>
  }
  const ask = () => {
    setErr('')
    if (!navigator.geolocation) { setErr('Location is not available'); return }
    navigator.geolocation.getCurrentPosition(p => { const l = { lat: p.coords.latitude, lon: p.coords.longitude }; try { localStorage.setItem('gt_loc', JSON.stringify(l)) } catch (e) {} setLoc(l) }, () => setErr('Allow location to see fasting times'), { timeout: 10000 })
  }
  let times = null
  if (loc && loc.lat) {
    try {
      const m = localStorage.getItem('gt_pmethod') || 'MuslimWorldLeague', h = !!localStorage.getItem('gt_hanafi')
      const d = prayerDay(loc.lat, loc.lon, m, h, forceDate ? new Date(forceDate) : new Date())
      times = { fajr: d.fajr, maghrib: d.maghrib }
    } catch (e) {}
  }
  let status = ''
  if (times) {
    const t = forceDate ? new Date(forceDate).getTime() : now
    if (t < times.fajr) status = 'Suhoor ends in ' + fmtLeft(times.fajr - t)
    else if (t < times.maghrib) status = 'Iftar in ' + fmtLeft(times.maghrib - t)
    else status = 'Fast completed. Suhoor again before Fajr.'
  }
  return (
    <div style={box}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>🌙 Ramadan · Day {st.day}</div>
        {status && <div style={{ fontWeight: 700, color: GOLD, fontSize: '.82rem', textAlign: 'right' }}>{status}</div>}
      </div>
      {times ? (
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <div style={{ flex: 1, background: 'rgba(255,255,255,0.09)', borderRadius: 12, padding: '8px 10px' }}><div style={{ fontSize: '.64rem', opacity: .75 }}>Suhoor ends (Fajr)</div><div style={{ fontWeight: 800 }}>{fmtTime(times.fajr)}</div></div>
          <div style={{ flex: 1, background: 'rgba(255,255,255,0.09)', borderRadius: 12, padding: '8px 10px' }}><div style={{ fontSize: '.64rem', opacity: .75 }}>Iftar (Maghrib)</div><div style={{ fontWeight: 800 }}>{fmtTime(times.maghrib)}</div></div>
        </div>
      ) : (
        <button onClick={ask} style={{ marginTop: 10, padding: '9px 14px', borderRadius: 20, border: 'none', background: GOLD, color: '#2a1a00', fontWeight: 800, fontSize: '.78rem', cursor: 'pointer' }}>{err || 'Use my location for fasting times'}</button>
      )}
      <div style={{ marginTop: 12, fontSize: '.8rem', lineHeight: 1.55, color: 'rgba(255,255,255,0.88)' }}>
        <div>🏋️ Best time to train: 1 to 2 hours after iftar. Keep sessions around 45 minutes and lower the volume a little.</div>
        <div style={{ marginTop: 4 }}>💧 Drink 2 to 3 litres between iftar and suhoor, and include protein at both meals.</div>
      </div>
    </div>
  )
}
