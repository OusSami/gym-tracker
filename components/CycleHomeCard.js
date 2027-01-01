import { useState, useEffect } from 'react'
import { cycleModel, dayInfo, nextPeriod, PHASES, todayStr, hijriDate } from '../lib/cycle'
import { pregnancyInfo } from '../lib/pregnancy'
import { nextPrayer, fmtTime, fmtLeft } from '../lib/prayer'
import PrayerBell from './PrayerBell'

const STAR = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'><g fill='none' stroke='rgba(255,215,140,0.15)' stroke-width='1'><rect x='16' y='16' width='32' height='32'/><rect x='16' y='16' width='32' height='32' transform='rotate(45 32 32)'/></g></svg>\")"
const GOLD = '#f0c36a'
const pretty = s => new Date(s + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

function Ring({ value, max, big, sub, size = 118 }) {
  const r = 46, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, value / max))
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg viewBox="0 0 110 110" width={size} height={size}>
        <circle cx="55" cy="55" r={r} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="8" />
        <circle cx="55" cy="55" r={r} fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} transform="rotate(-90 55 55)" />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontSize: '2.2rem', fontWeight: 800, lineHeight: 1 }}>{big}</div>
        <div style={{ fontSize: '.68rem', color: 'rgba(255,255,255,0.75)', marginTop: 3 }}>{sub}</div>
      </div>
    </div>
  )
}

export default function CycleHomeCard({ data, onOpen, onChanged }) {
  const [pray, setPray] = useState(null)
  const [hasLoc, setHasLoc] = useState(true)
  const [busy, setBusy] = useState(false)
  const [locTick, setLocTick] = useState(0)
  useEffect(() => {
    const f = () => setLocTick(t => t + 1)
    window.addEventListener('gt-loc', f); return () => window.removeEventListener('gt-loc', f)
  }, [])
  useEffect(() => {
    try {
      const l = JSON.parse(localStorage.getItem('gt_loc') || 'null')
      if (l && l.lat) {
        setHasLoc(true)
        const calc = () => { try { setPray(nextPrayer(l.lat, l.lon, localStorage.getItem('gt_pmethod') || 'MuslimWorldLeague', !!localStorage.getItem('gt_hanafi'))) } catch (e) {} }
        calc(); const i = setInterval(calc, 30000); return () => clearInterval(i)
      } else setHasLoc(false)
    } catch (e) { setHasLoc(false) }
  }, [locTick])

  const shell = { borderRadius: 24, marginBottom: 14, color: '#fff', fontFamily: "'DM Sans',sans-serif", background: `${STAR}, linear-gradient(150deg,#80224f,#4a1233 80%)`, boxShadow: '0 12px 32px rgba(0,0,0,0.4)', overflow: 'hidden', cursor: 'pointer' }
  const sm = { fontSize: '.78rem', color: 'rgba(255,255,255,0.72)' }
  const prayerRow = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', borderBottom: '1px solid rgba(255,255,255,0.14)' }}>
      <span style={{ width: 34, height: 34, borderRadius: '50%', background: 'rgba(255,255,255,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }}>🌙</span>
      <span style={{ fontSize: '.92rem', color: 'rgba(255,255,255,0.85)', flex: 1 }}>Next prayer</span>
      <PrayerBell /><span style={{ fontWeight: 800, fontSize: '.95rem' }}>{pray ? pray.name + ' · ' + fmtTime(pray.time) : hasLoc ? '…' : 'Set prayer times'} <span style={{ opacity: .7 }}>›</span></span>
    </div>
  )
  const prayerSub = pray && <div style={{ padding: '0 16px 12px', marginTop: -2, textAlign: 'right', fontSize: '.7rem', color: GOLD }}>{hijriDate()} · in {fmtLeft(pray.time - Date.now())}</div>

  const act = async (method, body) => {
    setBusy(true)
    try { await fetch('/api/cycle', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) } catch (e) {}
    setBusy(false); if (onChanged) onChanged()
  }
  const stop = fn => e => { e.stopPropagation(); fn() }
  const whiteBtn = { width: '100%', padding: 15, borderRadius: 16, border: 'none', background: '#fff', color: '#5b1639', fontWeight: 800, fontSize: '1rem', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }

  if (!data) return <div style={shell} onClick={onOpen}>{prayerRow}<div style={{ padding: 18, ...sm }}>Loading…</div></div>
  const { logs, prefs } = data

  if (prefs && prefs.pregnant && prefs.due_date) {
    const p = pregnancyInfo(prefs.due_date)
    return (
      <div style={shell} onClick={onOpen}>
        {prayerRow}{prayerSub}
        <div style={{ padding: 16 }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <Ring value={p.weeks} max={40} big={p.weeks} sub="week" />
            <div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>{p.weeks} weeks + {p.days} days</div>
              <div style={sm}>Trimester {p.trimester}</div><div style={sm}>{p.pct}% complete</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 4, margin: '14px 0' }}>{[1, 2, 3].map(i => <div key={i} style={{ flex: 1, height: 5, borderRadius: 3, background: p.trimester >= i ? '#fff' : 'rgba(255,255,255,0.25)' }} />)}</div>
          <div style={{ display: 'flex', borderTop: '1px solid rgba(255,255,255,0.15)', paddingTop: 12 }}>
            <div style={{ flex: 1 }}><div style={sm}>Due date</div><div style={{ fontWeight: 800 }}>{new Date(p.dueDate + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div></div>
            <div style={{ flex: 1, paddingLeft: 14, borderLeft: '1px solid rgba(255,255,255,0.15)' }}><div style={sm}>Remaining</div><div style={{ fontWeight: 800 }}>{p.overdue ? 'Due now' : p.remaining + ' days'}</div></div>
          </div>
        </div>
      </div>
    )
  }

  if (prefs && prefs.nifas_start && !prefs.nifas_end) {
    const day = Math.max(1, Math.round((new Date(todayStr() + 'T12:00:00') - new Date(prefs.nifas_start + 'T12:00:00')) / 86400000) + 1)
    return (
      <div style={shell} onClick={onOpen}>
        {prayerRow}{prayerSub}
        <div style={{ padding: '14px 16px 16px' }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <Ring value={Math.min(day, 40)} max={40} big={day} sub="of 40 days" />
            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, lineHeight: 1.15 }}>Postpartum (nifas)</div>
              <div style={{ fontWeight: 700, fontSize: '.88rem', color: GOLD, marginTop: 8 }}>🌙 No prayer or fasting</div>
              <div style={{ ...sm, marginTop: 6 }}>Rest and drink plenty of water</div>
            </div>
          </div>
          <button disabled={busy} style={{ ...whiteBtn, marginTop: 14 }} onClick={stop(() => act('PUT', { nifas_end: todayStr() }))}>✓ Bleeding has stopped</button>
        </div>
      </div>
    )
  }

  if (!logs || !logs.length) {
    return (
      <div style={shell} onClick={onOpen}>
        {prayerRow}{prayerSub}
        <div style={{ padding: 18 }}>
          <div style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: 6 }}>Set up your cycle</div>
          <div style={{ ...sm, marginBottom: 14 }}>Add your last period to see predictions, fertile days and what to expect today.</div>
          <button style={whiteBtn} onClick={stop(onOpen)}>Add period</button>
        </div>
      </div>
    )
  }

  const model = cycleModel(logs), today = todayStr()
  const di = dayInfo(model, today), np = nextPeriod(model, today)
  const onPeriod = di.status === 'period'
  const ph = PHASES[onPeriod ? 'period' : (di.phase || 'follicular')]
  const conf = { high: 'high', medium: 'medium', low: 'low' }[model.confidence]
  const title = onPeriod ? "You're on your period" : np.late ? 'Your period is late' : np.days === 0 ? 'Period expected today' : np.days > 0 && np.days <= 5 ? 'Period in ' + np.days + ' day' + (np.days > 1 ? 's' : '') : di.status === 'ovulation' ? 'Ovulation day' : di.status === 'fertile' ? 'Fertile window' : ph.name + ' phase'
  const dayNum = di.cycleDay || 1
  return (
    <div style={shell} onClick={onOpen}>
      {prayerRow}{prayerSub}
      <div style={{ padding: '14px 16px 16px' }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <Ring value={dayNum} max={model.len} big={dayNum} sub={'of ' + model.len + ' days'} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, lineHeight: 1.12 }}>{title}</div>
            <div style={{ ...sm, margin: '4px 0 8px' }}>Next period: {pretty(np.date)}</div>
            {onPeriod
              ? <><div style={{ fontWeight: 700, fontSize: '.88rem' }}>● Period days</div><div style={{ fontWeight: 700, fontSize: '.88rem', color: GOLD, marginTop: 2 }}>🌙 No prayer</div></>
              : <div style={{ fontWeight: 700, fontSize: '.88rem' }}>{di.status === 'fertile' || di.status === 'ovulation' ? '● Fertile days' : '● ' + ph.name + ' phase'}</div>}
            <div style={{ ...sm, marginTop: 6 }}>Prediction confidence: {conf}</div>
          </div>
        </div>
        <div style={{ margin: '14px 0', padding: '12px 14px', borderRadius: 14, background: 'rgba(255,255,255,0.12)', fontSize: '.86rem', lineHeight: 1.5 }}>💧 {ph.tip}</div>
        {onPeriod && di.open
          ? <button disabled={busy} style={whiteBtn} onClick={stop(() => act('PATCH', { id: di.loggedId, endDate: today }))}>✓ Period ended</button>
          : !onPeriod && <button disabled={busy} style={whiteBtn} onClick={stop(() => act('POST', { startDate: today }))}>Period started today</button>}
      </div>
    </div>
  )
}
