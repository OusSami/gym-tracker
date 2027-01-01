import { useEffect, useState } from 'react'
import { prayerDay, nextPrayer, fmtTime, fmtLeft, NAMES } from '../lib/prayer'
import { hijriDate } from '../lib/cycle'
import PrayerBell from './PrayerBell'

export default function PrayerHomeCard() {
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
  const ask = () => {
    setErr('')
    if (!navigator.geolocation) { setErr('Location is not available'); return }
    navigator.geolocation.getCurrentPosition(
      p => { const l = { lat: p.coords.latitude, lon: p.coords.longitude }; try { localStorage.setItem('gt_loc', JSON.stringify(l)) } catch (e) {} setLoc(l) },
      () => setErr('Allow location to see prayer times'), { timeout: 10000 })
  }
  if (loc === undefined) return null
  const box = { borderRadius: 18, padding: '14px 16px', marginBottom: 12, background: 'linear-gradient(145deg,#0f3d2e,#0a241b)', border: '1px solid rgba(240,195,106,0.3)', color: '#fff', fontFamily: "'DM Sans',sans-serif" }
  const GOLD = '#f0c36a'
  if (!loc || !loc.lat) {
    return (
      <div style={box}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: '1.3rem' }}>🕌</span>
          <div style={{ flex: 1 }}><div style={{ fontWeight: 700 }}>Prayer times</div><div style={{ fontSize: '.75rem', color: 'rgba(255,255,255,0.7)' }}>{err || 'Show Salat times for your location'}</div></div>
          <button onClick={ask} style={{ padding: '9px 14px', borderRadius: 20, border: 'none', background: GOLD, color: '#2a1a00', fontWeight: 800, fontSize: '.78rem', cursor: 'pointer' }}>Use my location</button>
        </div>
      </div>
    )
  }
  const method = (() => { try { return localStorage.getItem('gt_pmethod') || 'MuslimWorldLeague' } catch (e) { return 'MuslimWorldLeague' } })()
  const hanafi = (() => { try { return !!localStorage.getItem('gt_hanafi') } catch (e) { return false } })()
  let np, day
  try { np = nextPrayer(loc.lat, loc.lon, method, hanafi); day = prayerDay(loc.lat, loc.lon, method, hanafi) } catch (e) { return null }
  return (
    <div style={box}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.05rem' }}>🕌</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '.72rem', color: 'rgba(255,255,255,0.7)' }}>Next prayer</div>
          <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{np.name} · {fmtTime(np.time)}</div>
        </div>
        <PrayerBell />
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 700, color: GOLD, fontSize: '.9rem' }}>in {fmtLeft(np.time - now)}</div>
          <div style={{ fontSize: '.66rem', color: 'rgba(255,255,255,0.6)' }}>{hijriDate()}</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 4, marginTop: 12 }}>
        {NAMES.map(([k, n]) => (
          <div key={k} style={{ flex: 1, textAlign: 'center', padding: '7px 0', borderRadius: 10, background: np.key === k ? GOLD : 'rgba(255,255,255,0.08)', color: np.key === k ? '#2a1a00' : '#fff' }}>
            <div style={{ fontSize: '.6rem', opacity: .85 }}>{n}</div>
            <div style={{ fontSize: '.72rem', fontWeight: 800 }}>{fmtTime(day[k]).replace(' ', '\u00A0')}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
