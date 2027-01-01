import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '../lib/supabase'
import { cycleModel, dayInfo, nextPeriod, PHASES, todayStr, toNum, fromNum, hijriDate, ramadanDays } from '../lib/cycle'
import { pregnancyInfo, weekData, dueFromLmp } from '../lib/pregnancy'
import MoonRing, { Moon } from '../components/MoonRing'
import { moonPhase, moonInfo } from '../lib/moon'
import { METHODS, NAMES, prayerDay, nextPrayer, fmtTime, fmtLeft } from '../lib/prayer'

const GOLD = '#f0c36a', PLUM = '#7a2150'
const STAR = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'><g fill='none' stroke='rgba(255,215,140,0.14)' stroke-width='1'><rect x='16' y='16' width='32' height='32'/><rect x='16' y='16' width='32' height='32' transform='rotate(45 32 32)'/></g></svg>\")"
const pretty = s => new Date(s + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const card = { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 18, padding: 18, marginBottom: 14 }
const heroBox = { background: `${STAR}, linear-gradient(145deg, ${PLUM}, #4a1233)`, borderRadius: 22, padding: 20, marginBottom: 14, boxShadow: '0 10px 30px rgba(0,0,0,0.35)' }
const small = { fontSize: '.72rem', color: 'rgba(255,255,255,0.55)' }
const pill = (bg, fg) => ({ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 11px', borderRadius: 20, background: bg, color: fg, fontSize: '.72rem', fontWeight: 700 })
const bigBtn = (bg, fg) => ({ width: '100%', padding: 15, borderRadius: 16, border: 'none', background: bg, color: fg, fontWeight: 800, fontSize: '1rem', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" })
const linkBtn = { background: 'none', border: 'none', color: 'rgba(255,255,255,0.6)', fontSize: '.85rem', cursor: 'pointer', padding: 0, fontFamily: "'DM Sans',sans-serif" }
const inp = { width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.06)', color: '#fff', fontSize: '.9rem', fontFamily: "'DM Sans',sans-serif" }

function Ring({ value, max, label, sub, color = '#fff', size = 112 }) {
  const r = 46, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, value / max))
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg viewBox="0 0 110 110" width={size} height={size}>
        <circle cx="55" cy="55" r={r} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="8" />
        <circle cx="55" cy="55" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} transform="rotate(-90 55 55)" />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontSize: '1.9rem', fontWeight: 800, lineHeight: 1 }}>{label}</div>
        <div style={{ fontSize: '.68rem', color: 'rgba(255,255,255,0.7)', marginTop: 3 }}>{sub}</div>
      </div>
    </div>
  )
}

function Prayer({ loc, setLoc, method, setMethod, hanafi, setHanafi, onPeriod }) {
  const [, setTick] = useState(0)
  const [show, setShow] = useState(false)
  useEffect(() => { const i = setInterval(() => setTick(t => t + 1), 30000); return () => clearInterval(i) }, [])
  const ask = () => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(p => {
      const l = { lat: p.coords.latitude, lon: p.coords.longitude }
      try { localStorage.setItem('gt_loc', JSON.stringify(l)) } catch (e) {}
      setLoc(l)
    }, () => alert('Location was blocked. Allow location for this site to get prayer times.'), { timeout: 10000 })
  }
  if (!loc) return (
    <div style={card}>
      <div style={{ fontWeight: 700, marginBottom: 6 }}>🕌 Prayer times</div>
      <div style={{ ...small, marginBottom: 12 }}>Allow your location once to see today's prayer times. It stays on your phone.</div>
      <button onClick={ask} style={bigBtn(GOLD, '#3a2000')}>Use my location</button>
    </div>
  )
  let np, today
  try { np = nextPrayer(loc.lat, loc.lon, method, hanafi); today = np.today } catch (e) { return null }
  const now = Date.now()
  return (
    <div style={{ ...heroBox, background: `${STAR}, linear-gradient(145deg, #5b1639, #3a0d26)` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ ...small, color: 'rgba(255,255,255,0.75)' }}>🌙 {hijriDate()}</span>
        <button onClick={() => setShow(!show)} style={linkBtn}>⚙︎</button>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 12 }}>
        <div>
          <div style={small}>Next prayer</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, lineHeight: 1.1 }}>{np.name}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '1.7rem', fontWeight: 800 }}>{fmtTime(np.time)}</div>
          <span style={pill('rgba(240,195,106,0.9)', '#3a2000')}>{fmtLeft(np.time - now)}</span>
        </div>
      </div>
      {onPeriod && <div style={{ marginTop: 12, padding: '8px 12px', background: 'rgba(0,0,0,0.25)', borderRadius: 10, fontSize: '.8rem' }}>No prayer during your period. You do not need to make up these prayers.</div>}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18, position: 'relative' }}>
        <div style={{ position: 'absolute', left: 10, right: 10, top: 6, height: 2, background: 'rgba(255,255,255,0.18)' }} />
        {NAMES.map(([k, n]) => {
          const isNext = k === np.key && np.time > today[k] ? false : k === np.key
          const passed = today[k] <= now
          return (
            <div key={k} style={{ position: 'relative', textAlign: 'center', width: '20%' }}>
              <div style={{ width: 14, height: 14, borderRadius: '50%', margin: '0 auto', background: isNext ? 'transparent' : passed ? '#fff' : 'rgba(255,255,255,0.25)', border: isNext ? '3px solid ' + GOLD : 'none', boxSizing: 'border-box' }} />
              <div style={{ fontSize: '.68rem', marginTop: 6, color: isNext ? GOLD : 'rgba(255,255,255,0.8)', fontWeight: isNext ? 800 : 500 }}>{n}</div>
              <div style={{ fontSize: '.62rem', color: isNext ? GOLD : 'rgba(255,255,255,0.5)' }}>{fmtTime(today[k])}</div>
            </div>
          )
        })}
      </div>
      <div style={{ ...small, marginTop: 10 }}>Sunrise {fmtTime(today.sunrise)}</div>
      {show && (
        <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.12)' }}>
          <div style={{ ...small, marginBottom: 4 }}>Calculation method</div>
          <select value={method} onChange={e => { setMethod(e.target.value); try { localStorage.setItem('gt_pmethod', e.target.value) } catch (x) {} }} style={inp}>
            {Object.entries(METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 10, fontSize: '.82rem' }}>
            <input type="checkbox" checked={hanafi} onChange={e => { setHanafi(e.target.checked); try { localStorage.setItem('gt_hanafi', e.target.checked ? '1' : '') } catch (x) {} }} /> Hanafi Asr time
          </label>
          <button onClick={ask} style={{ ...linkBtn, marginTop: 10, color: GOLD }}>Update my location</button>
        </div>
      )}
    </div>
  )
}


const CH = { Low: '#f9a8d4', Medium: '#fbbf24', High: '#fb923c' }

function MoonHero({ model, today, onAdd, onEnd, busy }) {
  const [hide, setHide] = useState(false)
  const di = dayInfo(model, today)
  const np = nextPeriod(model, today)
  const onPeriod = di.status === 'period'
  const ph = PHASES[onPeriod ? 'period' : (di.phase || 'follicular')]
  const conf = { high: 'High', medium: 'Medium', low: 'Low (log a few cycles)' }[model.confidence]
  const big = { fontSize: '2.3rem', fontWeight: 800, lineHeight: 1.05 }
  const pillBtn = { marginTop: 14, padding: '9px 20px', borderRadius: 22, border: 'none', background: 'rgba(255,255,255,0.14)', color: '#fff', fontWeight: 700, fontSize: '.72rem', letterSpacing: 1.5, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }
  return (
    <>
      <MoonRing model={model} today={today} size={340}>
        {onPeriod ? (
          <>
            <div style={{ fontSize: '.95rem', color: 'rgba(255,255,255,0.8)' }}>You're on your period</div>
            <div style={big}>Day {di.cycleDay}</div>
            <div style={{ fontSize: '.72rem', color: '#fecaca', marginTop: 6 }}>🌙 No prayer or fasting</div>
            {di.open ? <button disabled={busy} onClick={() => onEnd(di.loggedId, today)} style={pillBtn}>PERIOD ENDED</button> : <button onClick={onAdd} style={pillBtn}>EDIT PERIOD</button>}
          </>
        ) : (
          <>
            <div style={{ fontSize: '.95rem', color: 'rgba(255,255,255,0.8)' }}>{np.late ? 'Period is' : np.days === 0 ? 'Period' : 'Period in'}</div>
            <div style={big}>{np.late ? 'late' : np.days === 0 ? 'today' : np.days + ' day' + (np.days > 1 ? 's' : '')}</div>
            <button onClick={onAdd} style={pillBtn}>ADD PERIOD</button>
          </>
        )}
      </MoonRing>

      {!hide && (
        <div style={{ margin: '6px 0 14px', padding: '12px 16px', borderRadius: 16, background: 'rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'center', gap: 8, alignItems: 'center', fontSize: '.72rem', letterSpacing: 1.5, fontWeight: 700 }}>
          <span style={{ color: CH[di.chance] }}>{di.chance.toUpperCase()}</span><span>CHANCE OF PREGNANCY</span>
          <button onClick={() => setHide(true)} style={{ ...linkBtn, fontSize: '.7rem', marginLeft: 8, color: 'rgba(255,255,255,0.4)' }}>Hide</button>
        </div>
      )}
      {hide && <div style={{ textAlign: 'center', marginBottom: 12 }}><button onClick={() => setHide(false)} style={{ ...linkBtn, fontSize: '.7rem', color: 'rgba(255,255,255,0.4)' }}>Show chance of pregnancy</button></div>}

      <div style={{ ...card, background: ph.color + '14', borderColor: ph.color + '44' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ fontWeight: 800, color: ph.color }}>{di.status === 'ovulation' ? 'Ovulation day' : di.status === 'fertile' ? ph.name + ' · Fertile window' : ph.name + ' phase'}</span>
          <span style={small}>Next: {pretty(np.date)}</span>
        </div>
        <div style={{ fontSize: '.86rem', lineHeight: 1.55 }}>💧 {ph.tip}</div>
        {onPeriod && <div style={{ ...small, marginTop: 8 }}>Intimacy is not permitted during the period, until you finish your ghusl (according to the majority of scholars).</div>}
        <div style={{ ...small, marginTop: 8 }}>Prediction confidence: {conf}</div>
      </div>
      <Hormones model={model} today={today} />
    </>
  )
}

function Hormones({ model, today }) {
  const di = dayInfo(model, today)
  const L = di.cycleLen || model.len, ov = L - 13, pl = model.periodLen
  const day = Math.min(L, di.cycleDay || 1)
  const g = (x, m, sd) => Math.exp(-((x - m) * (x - m)) / (2 * sd * sd))
  const W = 360, H = 130, X = d => ((d - 1) / (L - 1)) * W, Y = v => H - 8 - v * (H - 24)
  const curve = fn => { let d = ''; for (let i = 1; i <= L; i++) d += (i === 1 ? 'M' : 'L') + X(i).toFixed(1) + ' ' + Y(fn(i)).toFixed(1) + ' '; return d }
  const area = fn => curve(fn) + `L ${W} ${H} L 0 ${H} Z`
  const est = d => 0.22 + 0.78 * g(d, ov - 1, 2.3) + 0.35 * g(d, ov + 7, 3.6)
  const pro = d => 0.06 + 0.9 * g(d, ov + 7, 3.4)
  const fsh = d => 0.12 + 0.35 * g(d, 2, 2.6) + 0.25 * g(d, ov, 1.3)
  const segs = [['Period', pl, 'linear-gradient(90deg,#f87171,#fb923c)'], ['Follicular', Math.max(1, ov - 2 - pl), 'linear-gradient(90deg,#38bdf8,#818cf8)'], ['Ovulation', 3, 'linear-gradient(90deg,#fde68a,#fbbf24)'], ['Luteal', Math.max(1, L - ov - 1), 'linear-gradient(90deg,#818cf8,#a855f7)']]
  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontWeight: 700 }}>Hormones</span><span style={small}>typical pattern</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Typical hormone curves across the cycle">
        <path d={area(fsh)} fill="rgba(226,232,240,0.28)" />
        <path d={area(est)} fill="rgba(129,140,248,0.45)" />
        <path d={area(pro)} fill="rgba(244,114,182,0.45)" />
        <line x1={X(day)} x2={X(day)} y1="0" y2={H} stroke="#fff" strokeWidth="2" />
      </svg>
      <div style={{ display: 'flex', gap: 3, marginTop: 8 }}>
        {segs.map(([n, w, bg]) => <div key={n} style={{ flex: w, background: bg, borderRadius: 10, padding: '6px 0', textAlign: 'center', fontSize: '.58rem', fontWeight: 800, letterSpacing: 1, color: '#10102a', overflow: 'hidden', whiteSpace: 'nowrap' }}>{w >= 4 ? n.toUpperCase() : ''}</div>)}
      </div>
      <div style={{ display: 'flex', gap: 14, marginTop: 10 }}>
        {[['Estrogen', '#818cf8'], ['Progesterone', '#f472b6'], ['FSH', '#cbd5e1']].map(([n, c]) => <span key={n} style={{ fontSize: '.66rem', color: 'rgba(255,255,255,0.6)' }}><span style={{ color: c }}>●</span> {n}</span>)}
      </div>
    </div>
  )
}

function Drop({ cx, cy, faded }) {
  return (
    <g transform={`translate(${cx} ${cy})`} opacity={faded ? 0.38 : 1}>
      <path d="M0 -13 C 7 -4 10 1 10 5 A10 10 0 0 1 -10 5 C -10 1 -7 -4 0 -13 Z" fill={faded ? '#7f1d1d' : '#dc2626'} />
      <circle cx="3" cy="4" r="4" fill="rgba(255,255,255,0.28)" />
    </g>
  )
}

const hijriMonthLabel = (y, m) => {
  try {
    const f = d => new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'long', year: 'numeric' }).format(d)
    const a = f(new Date(y, m, 1)), b = f(new Date(y, m + 1, 0))
    return a === b ? a : a.split(' ')[0] + ' – ' + b
  } catch (e) { return '' }
}

function markedFromLogs(logs, model, today) {
  const set = new Set()
  for (const l of logs || []) {
    const st = toNum(l.start_date)
    const nowN = toNum(today)
    const e = l.end_date ? toNum(l.end_date) : (nowN - st <= 9 && nowN >= st ? nowN : st + (model ? model.periodLen : 5) - 1)
    for (let d = st; d <= Math.max(st, e); d++) set.add(fromNum(d))
  }
  return set
}

// Month grid like the reference: moon phase on normal days, blood drop on period days
function MoonCalendar({ model, today, marked, onTap, selDay }) {
  const t0 = new Date(today + 'T12:00:00')
  const [ym, setYm] = useState({ y: t0.getFullYear(), m: t0.getMonth() })
  const tNum = toNum(today)
  const first = new Date(ym.y, ym.m, 1), dim = new Date(ym.y, ym.m + 1, 0).getDate()
  const lead = (first.getDay() + 6) % 7
  const cells = []
  for (let i = 0; i < lead; i++) cells.push(null)
  for (let d = 1; d <= dim; d++) cells.push(ym.y + '-' + String(ym.m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'))
  while (cells.length % 7) cells.push(null)
  const rows = []
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7))
  const go = n => setYm(p => { const d = new Date(p.y, p.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18, margin: '4px 0 12px' }}>
        <button onClick={() => go(-1)} style={{ ...linkBtn, fontSize: '1.5rem', color: '#fff' }}>‹</button>
        <div style={{ textAlign: 'center', minWidth: 170 }}>
          <div style={{ fontSize: '1.25rem' }}>{MONTHS[ym.m].slice(0, 3)} {ym.y}</div>
          <div style={{ fontSize: '.7rem', color: GOLD }}>{hijriMonthLabel(ym.y, ym.m)}</div>
        </div>
        <button onClick={() => go(1)} style={{ ...linkBtn, fontSize: '1.5rem', color: '#fff' }}>›</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', textAlign: 'center', marginBottom: 6 }}>
        {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map(d => <div key={d} style={{ fontSize: '.6rem', letterSpacing: 1, color: 'rgba(255,255,255,0.45)' }}>{d}</div>)}
      </div>
      {rows.map((row, ri) => (
        <div key={ri} style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', borderTop: '1px solid rgba(255,255,255,0.08)', padding: '8px 0' }}>
          {row.map((c, ci) => {
            if (!c) return <div key={ci} />
            const di = model ? dayInfo(model, c) : { status: 'normal' }
            const isSel = marked.has(c)
            const pred = !isSel && di.status === 'predicted'
            const isToday = c === today
            const future = toNum(c) > tNum
            const picked = selDay === c
            return (
              <button key={c} onClick={() => onTap(c)} style={{ background: picked ? 'rgba(255,255,255,0.09)' : 'none', borderRadius: 12, border: 'none', color: '#fff', cursor: 'pointer', padding: '0 0 2px', textAlign: 'center', fontFamily: "'DM Sans',sans-serif" }}>
                <svg viewBox="0 0 40 40" width="34" height="34" style={{ display: 'block', margin: '0 auto' }}>
                  {isToday && <path d="M14 3 L26 3 L20 11 Z" fill="#fff" />}
                  {isSel ? <Drop cx={20} cy={24} /> : pred ? <Drop cx={20} cy={24} faded /> : <Moon cx={20} cy={24} r={8} p={moonPhase(c)} color="#cbd5e1" op={future ? 0.6 : 1} />}
                </svg>
                <div style={{ fontSize: '.85rem', fontWeight: isToday ? 800 : 600, marginTop: 2, color: di.status === 'ovulation' && !isSel ? '#fde68a' : di.status === 'fertile' && !isSel ? '#bef264' : pred || future ? 'rgba(255,255,255,0.5)' : '#fff' }}>{+c.slice(8)}</div>
              </button>
            )
          })}
        </div>
      ))}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', marginTop: 14, justifyContent: 'center' }}>
        {[['#dc2626', 'Period'], ['#7f1d1d', 'Predicted'], ['#bef264', 'Fertile days'], ['#fde68a', 'Ovulation']].map(([c, n]) => <span key={n} style={{ fontSize: '.68rem', color: 'rgba(255,255,255,0.6)' }}><span style={{ color: c }}>●</span> {n}</span>)}
      </div>
    </div>
  )
}

function DayPanel({ model, day, today, onStart, onEnd, busy }) {
  if (!day || !model) return null
  const di = dayInfo(model, day)
  const label = { period: 'Period day', predicted: 'Predicted period', ovulation: 'Ovulation day', fertile: 'Fertile window' }[di.status] || 'Regular day'
  const future = toNum(day) > toNum(today)
  const noPray = di.status === 'period' || di.status === 'predicted'
  return (
    <div style={{ ...card, marginTop: 12, borderColor: 'rgba(255,255,255,0.18)' }}>
      <div style={{ fontWeight: 700 }}>{new Date(day + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
      <div style={{ ...small, margin: '4px 0 10px', lineHeight: 1.6 }}>
        {label}{di.cycleDay ? ' · Cycle day ' + di.cycleDay : ''}<br />Chance of pregnancy: <b style={{ color: CH[di.chance] }}>{di.chance}</b>{noPray ? ' · 🌙 No prayer or fasting' : ''}
      </div>
      {!future && di.status !== 'period' && <button disabled={busy} onClick={() => onStart(day)} style={bigBtn('rgba(255,255,255,0.1)', '#fff')}>Period started on this day</button>}
      {!future && di.status === 'period' && di.open && <button disabled={busy} onClick={() => onEnd(di.loggedId, day)} style={bigBtn('rgba(255,255,255,0.1)', '#fff')}>Period ended on this day</button>}
    </div>
  )
}

function CalendarEditor({ model, today, logs, onCancel, onSave, busy }) {
  const [sel, setSel] = useState(() => markedFromLogs(logs, model, today))
  const tNum = toNum(today)
  const toggle = c => {
    if (toNum(c) > tNum) return
    setSel(prev => { const n = new Set(prev); if (n.has(c)) n.delete(c); else n.add(c); return n })
  }
  const save = () => {
    const days = [...sel].sort()
    const ranges = []
    for (const d of days) {
      const last = ranges[ranges.length - 1]
      if (last && toNum(d) === toNum(last.end) + 1) last.end = d
      else ranges.push({ start: d, end: d })
    }
    if (ranges.length) { const l = ranges[ranges.length - 1]; if (l.end === today) l.end = null }
    onSave(ranges)
  }
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 60, overflowY: 'auto', background: 'linear-gradient(180deg,#161d52,#090d30 80%)', color: '#fff', fontFamily: "'DM Sans',sans-serif" }}>
      <div style={{ maxWidth: 480, margin: '0 auto', padding: '16px 14px 40px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button onClick={onCancel} style={{ ...linkBtn, color: '#fff', fontSize: '1rem' }}>Cancel</button>
          <button disabled={busy} onClick={save} style={{ ...linkBtn, color: 'var(--accent)', fontWeight: 800, fontSize: '1rem' }}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
        <div style={{ textAlign: 'center', ...small, margin: '10px 0' }}>Tap the days you had your period</div>
        <MoonCalendar model={model} today={today} marked={sel} onTap={toggle} selDay={null} />
      </div>
    </div>
  )
}

function Qadha({ n, onChange }) {
  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontWeight: 700 }}>🌙 Fasts to make up</div>
          <div style={{ ...small, marginTop: 3 }}>Ramadan days missed because of your period. Added automatically.</div>
        </div>
        <div style={{ fontSize: '1.8rem', fontWeight: 800, color: GOLD }}>{n}</div>
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button onClick={() => onChange(Math.max(0, n - 1))} style={{ ...bigBtn('rgba(240,195,106,0.15)', GOLD), padding: 11, fontSize: '.85rem' }}>I made up one fast</button>
        <button onClick={() => onChange(n + 1)} style={{ ...bigBtn('rgba(255,255,255,0.07)', '#fff'), padding: 11, width: 70, fontSize: '.85rem' }}>+1</button>
      </div>
    </div>
  )
}

function Nifas({ prefs, today, onEnd, busy }) {
  const day = toNum(today) - toNum(prefs.nifas_start) + 1
  const over = day > 40
  return (
    <div style={{ ...heroBox }}>
      <div style={{ fontSize: '.72rem', letterSpacing: 2, color: GOLD, fontWeight: 700 }}>POSTPARTUM (NIFAS)</div>
      <div style={{ fontSize: '1.8rem', fontWeight: 800, margin: '6px 0 2px' }}>Day {day}</div>
      <div style={{ ...small, color: 'rgba(255,255,255,0.8)' }}>Maximum 40 days</div>
      <div style={{ height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.18)', margin: '12px 0' }}><div style={{ height: 8, borderRadius: 4, background: '#fff', width: Math.min(100, (day / 40) * 100) + '%' }} /></div>
      <div style={{ ...pill('rgba(240,195,106,0.2)', GOLD) }}>🌙 No prayer or fasting while bleeding continues</div>
      {over && <div style={{ marginTop: 12, fontSize: '.85rem', lineHeight: 1.5, color: GOLD }}>Forty days have passed. According to the majority of scholars you do ghusl and resume prayer and fasting even if some bleeding continues. If you are unsure, ask a scholar you trust.</div>}
      <div style={{ marginTop: 12, fontSize: '.78rem', lineHeight: 1.5, color: 'rgba(255,255,255,0.75)' }}>Rest, drink plenty of water and eat well. See a doctor urgently for heavy bleeding, fever, severe pain or dizziness.</div>
      <button disabled={busy} onClick={onEnd} style={{ ...bigBtn('#fff', '#5b1639'), marginTop: 14 }}>✓ Bleeding has stopped</button>
    </div>
  )
}

function Pregnancy({ prefs, onStop, onBorn }) {
  const p = pregnancyInfo(prefs.due_date)
  const [wk, setWk] = useState(p ? Math.min(40, Math.max(1, p.curWeek)) : 1)
  const [tab, setTab] = useState('baby')
  if (!p) return null
  const w = weekData(wk)
  const chips = []
  for (let i = Math.max(1, p.curWeek - 3); i <= Math.min(40, p.curWeek + 3); i++) chips.push(i)
  return (
    <>
      <div style={heroBox}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <Ring value={p.weeks} max={40} label={p.weeks} sub="weeks" />
          <div>
            <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>{p.weeks} weeks + {p.days} days</div>
            <div style={{ ...small, color: 'rgba(255,255,255,0.75)' }}>Trimester {p.trimester} · {p.pct}% complete</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4, margin: '16px 0 14px' }}>
          {[1, 2, 3].map(i => <div key={i} style={{ flex: 1, height: 5, borderRadius: 3, background: p.trimester >= i ? '#fff' : 'rgba(255,255,255,0.25)' }} />)}
        </div>
        <div style={{ display: 'flex', borderTop: '1px solid rgba(255,255,255,0.15)', paddingTop: 12 }}>
          <div style={{ flex: 1 }}><div style={small}>Due date</div><div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{new Date(p.dueDate + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div></div>
          <div style={{ flex: 1, paddingLeft: 14, borderLeft: '1px solid rgba(255,255,255,0.15)' }}><div style={small}>Remaining</div><div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{p.overdue ? 'Due now' : p.remaining + ' days'}</div></div>
        </div>
      </div>
      <div style={card}>
        <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>Weekly guide</div>
        <div style={{ ...small, marginBottom: 12 }}>Week {wk} · Trimester {w.trimester}</div>
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6 }}>
          {chips.map(i => (
            <button key={i} onClick={() => setWk(i)} style={{ minWidth: 42, height: 42, borderRadius: '50%', border: i === p.curWeek ? '2px solid ' + GOLD : '1px solid rgba(255,255,255,0.2)', background: i === wk ? PLUM : 'transparent', color: '#fff', fontWeight: 700, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>{i}</button>
          ))}
        </div>
        {wk !== p.curWeek && <button onClick={() => setWk(p.curWeek)} style={{ ...linkBtn, color: GOLD, marginTop: 6 }}>Back to week {p.curWeek}</button>}
        <div style={{ display: 'flex', background: 'rgba(255,255,255,0.06)', borderRadius: 12, padding: 4, margin: '12px 0' }}>
          {[['baby', 'Baby'], ['you', 'You']].map(([k, n]) => <button key={k} onClick={() => setTab(k)} style={{ flex: 1, padding: 9, borderRadius: 9, border: 'none', background: tab === k ? 'rgba(255,255,255,0.14)' : 'transparent', color: '#fff', fontWeight: 700, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>{n}</button>)}
        </div>
        {tab === 'baby' ? (
          <>
            {w.fruit ? <><div style={{ fontWeight: 800, fontSize: '1.1rem' }}>Your baby is about the size of a {w.fruit}</div>
              <div style={{ ...small, margin: '4px 0 10px' }}>{w.cm} cm · {w.g >= 1000 ? (w.g / 1000).toFixed(1) + ' kg' : w.g + ' g'} (approximate)</div></> : <div style={{ fontWeight: 800, marginBottom: 8 }}>Very early days</div>}
            <div style={{ fontSize: '.88rem', lineHeight: 1.55, color: 'rgba(255,255,255,0.85)' }}>{w.milestone}</div>
          </>
        ) : (
          <>
            <div style={{ fontWeight: 800, marginBottom: 6 }}>{w.youTitle}</div>
            <div style={{ fontSize: '.88rem', lineHeight: 1.55, color: 'rgba(255,255,255,0.85)' }}>{w.you}</div>
            <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 10, background: 'rgba(240,195,106,0.1)', fontSize: '.8rem', lineHeight: 1.5, color: GOLD }}>🤲 {w.islamic}</div>
          </>
        )}
      </div>
      <div style={{ textAlign: 'center', marginBottom: 14 }}>
        <button onClick={onBorn} style={{ ...bigBtn('#fff', '#5b1639'), marginBottom: 10 }}>👶 My baby is born</button>
        <button onClick={onStop} style={{ ...linkBtn, color: 'rgba(255,255,255,0.4)' }}>End pregnancy mode</button>
      </div>
    </>
  )
}

export default function Cycle() {
  const router = useRouter()
  const [logs, setLogs] = useState(null)
  const [prefs, setPrefs] = useState({ qadha_owed: 0, pregnant: false, due_date: null })
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const [loc, setLoc] = useState(null)
  const [method, setMethod] = useState('MuslimWorldLeague')
  const [hanafi, setHanafi] = useState(false)
  const [open, setOpen] = useState('')
  const [pastS, setPastS] = useState('')
  const [pastE, setPastE] = useState('')
  const [dueIn, setDueIn] = useState('')
  const [nifIn, setNifIn] = useState('')
  const [lmpIn, setLmpIn] = useState('')
  const [editing, setEditing] = useState(false)
  const [selDay, setSelDay] = useState(null)
  const today = todayStr()

  const load = async () => {
    const r = await fetch('/api/cycle').then(r => r.json()).catch(() => ({}))
    setLogs(r.logs || []); if (r.prefs) setPrefs(r.prefs)
  }
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { router.push('/'); return }
      load()
    })
    try {
      const l = JSON.parse(localStorage.getItem('gt_loc') || 'null'); if (l && l.lat) setLoc(l)
      window.addEventListener('gt-loc', () => { try { const n = JSON.parse(localStorage.getItem('gt_loc') || 'null'); if (n && n.lat) setLoc(n) } catch (e) {} })
      const m = localStorage.getItem('gt_pmethod'); if (m) setMethod(m)
      setHanafi(!!localStorage.getItem('gt_hanafi'))
    } catch (e) {}
  }, [])

  const call = async (method, body) => {
    setBusy(true)
    await fetch('/api/cycle', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {})
    await load(); setBusy(false)
  }
  const endNifas = async () => {
    const st = prefs.nifas_start
    await call('PUT', { nifas_end: today })
    const rd = ramadanDays(st, today)
    let msg = 'Alhamdulillah. Please do ghusl, then you can pray and fast again. 🤍'
    if (rd > 0) { msg += ' ' + rd + ' Ramadan day' + (rd > 1 ? 's' : '') + ' added to your make-up fasts.'; await call('PUT', { qadha_owed: (prefs.qadha_owed || 0) + rd }) }
    setToast(msg)
  }
  const endPeriod = async (id, endDate) => {
    const lg = logs.find(l => l.id === id)
    await call('PATCH', { id, endDate })
    let msg = 'Alhamdulillah. Please do ghusl, then you can pray and fast again. 🤍'
    if (lg) {
      const n = ramadanDays(lg.start_date, endDate)
      if (n > 0) { await call('PUT', { qadha_owed: (prefs.qadha_owed || 0) + n }); msg += ' ' + n + ' Ramadan fasting day' + (n > 1 ? 's' : '') + ' added to your make-up list.' }
    }
    setToast(msg)
  }
  const startPeriod = async day => { await call('POST', { startDate: day }) }
  const saveRanges = async ranges => { await call('POST', { replace: ranges }); setEditing(false) }
  const model = logs && logs.length ? cycleModel(logs) : null
  const onPeriodNow = model && dayInfo(model, today).status === 'period'
  const startPreg = async due => { if (!due) return; await call('PUT', { pregnant: true, due_date: due }); setOpen('') }

  return (
    <div style={{ minHeight: '100vh', color: '#fff', fontFamily: "'DM Sans',sans-serif", padding: '18px 16px 70px', maxWidth: 480, margin: '0 auto' }}>
      <button onClick={() => router.push('/')} style={{ ...linkBtn, marginBottom: 12 }}>← Back</button>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 2 }}>
        <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>Cycle & Faith</div>
      </div>
      <div style={{ ...small, marginBottom: 4 }}>Private. Only you can see this.</div>
      {(() => { const mi = moonInfo(moonPhase(todayStr())); return <div style={{ ...small, color: GOLD, marginBottom: 14 }}>🌙 {mi.name} · {mi.illum}% lit · {hijriDate()}</div> })()}

      {toast && <div onClick={() => setToast('')} style={{ ...card, background: 'rgba(240,195,106,0.12)', borderColor: 'rgba(240,195,106,0.4)', color: GOLD, fontSize: '.88rem', lineHeight: 1.5 }}>{toast}</div>}
      {editing && <CalendarEditor model={model} today={today} logs={logs} busy={busy} onCancel={() => setEditing(false)} onSave={saveRanges} />}
      {logs === null && <div style={{ color: 'rgba(255,255,255,0.4)' }}>Loading…</div>}

      {logs && prefs.pregnant && <Pregnancy prefs={prefs} onStop={() => { if (confirm('End pregnancy mode?')) call('PUT', { pregnant: false, due_date: null }) }} onBorn={() => { if (confirm('Alhamdulillah! Start postpartum (nifas) tracking today?')) call('PUT', { pregnant: false, due_date: null, nifas_start: today, nifas_end: null }) }} />}
      {logs && !prefs.pregnant && prefs.nifas_start && !prefs.nifas_end && <Nifas prefs={prefs} today={today} busy={busy} onEnd={endNifas} />}

      {logs && !prefs.pregnant && !(prefs.nifas_start && !prefs.nifas_end) && (model
        ? <MoonHero model={model} today={today} onAdd={() => setEditing(true)} onEnd={endPeriod} busy={busy} />
        : (
          <div style={heroBox}>
            <div style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 6 }}>Welcome</div>
            <div style={{ fontSize: '.88rem', lineHeight: 1.5, color: 'rgba(255,255,255,0.8)', marginBottom: 14 }}>Add your last period. After a couple of cycles the app predicts your next period and fertile days.</div>
            <button disabled={busy} onClick={() => setEditing(true)} style={bigBtn('#fff', '#5b1639')}>ADD PERIOD</button>
          </div>
        ))}

      {logs && model && !prefs.pregnant && (
        <div style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <span style={{ fontWeight: 700 }}>Calendar</span>
            <button onClick={() => setEditing(true)} style={{ ...linkBtn, color: 'var(--accent)', fontWeight: 700 }}>Edit periods</button>
          </div>
          <MoonCalendar model={model} today={today} marked={markedFromLogs(logs, model, today)} onTap={d => setSelDay(d === selDay ? null : d)} selDay={selDay} />
          <DayPanel model={model} day={selDay} today={today} onStart={async d => { await startPeriod(d); setSelDay(null) }} onEnd={endPeriod} busy={busy} />
        </div>
      )}

      {logs && <Prayer loc={loc} setLoc={setLoc} method={method} setMethod={setMethod} hanafi={hanafi} setHanafi={setHanafi} onPeriod={!prefs.pregnant && onPeriodNow} />}

      {logs && <Qadha n={prefs.qadha_owed || 0} onChange={n => { setPrefs(p => ({ ...p, qadha_owed: n })); call('PUT', { qadha_owed: n }) }} />}

      {logs && (
        <div style={card}>
          <button onClick={() => setOpen(open === 'past' ? '' : 'past')} style={linkBtn}>{open === 'past' ? '▾' : '▸'} Add a past period</button>
          {open === 'past' && (
            <div style={{ marginTop: 12 }}>
              <div style={{ ...small, marginBottom: 4 }}>First day</div><input type="date" max={today} value={pastS} onChange={e => setPastS(e.target.value)} style={inp} />
              <div style={{ ...small, margin: '10px 0 4px' }}>Last day (optional)</div><input type="date" max={today} value={pastE} onChange={e => setPastE(e.target.value)} style={inp} />
              <button disabled={!pastS || busy || (pastE && pastE < pastS)} onClick={async () => { await call('POST', { startDate: pastS, endDate: pastE || undefined }); setPastS(''); setPastE(''); setOpen('') }} style={{ ...bigBtn(PLUM, '#fff'), marginTop: 12 }}>Save</button>
            </div>
          )}
          {logs.length > 0 && (
            <>
              <div style={{ height: 1, background: 'rgba(255,255,255,0.07)', margin: '14px 0' }} />
              <button onClick={() => setOpen(open === 'hist' ? '' : 'hist')} style={linkBtn}>{open === 'hist' ? '▾' : '▸'} History ({logs.length})</button>
              {open === 'hist' && logs.map(l => (
                <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.06)', fontSize: '.85rem' }}>
                  <span>{pretty(l.start_date)}{l.end_date ? ' – ' + pretty(l.end_date) : ' (ongoing)'}</span>
                  <button onClick={() => { if (confirm('Delete this entry?')) call('DELETE', { id: l.id }) }} style={{ ...linkBtn, color: 'rgba(255,255,255,0.35)' }}>✕</button>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {logs && !prefs.pregnant && !(prefs.nifas_start && !prefs.nifas_end) && (
        <div style={card}>
          <button onClick={() => setOpen(open === 'nif' ? '' : 'nif')} style={linkBtn}>{open === 'nif' ? '▾' : '▸'} 🤱 I gave birth (nifas)</button>
          {open === 'nif' && (
            <div style={{ marginTop: 12 }}>
              <div style={{ ...small, marginBottom: 4 }}>Day the bleeding started (usually the birth day)</div>
              <input type="date" max={today} value={nifIn} onChange={e => setNifIn(e.target.value)} style={inp} />
              <button disabled={!nifIn || busy} onClick={() => call('PUT', { nifas_start: nifIn, nifas_end: null, pregnant: false, due_date: null })} style={{ ...bigBtn(PLUM, '#fff'), marginTop: 10 }}>Start nifas tracking</button>
            </div>
          )}
        </div>
      )}

      {logs && !prefs.pregnant && (
        <div style={card}>
          <button onClick={() => setOpen(open === 'preg' ? '' : 'preg')} style={linkBtn}>{open === 'preg' ? '▾' : '▸'} 🤰 I'm pregnant</button>
          {open === 'preg' && (
            <div style={{ marginTop: 12 }}>
              <div style={{ ...small, marginBottom: 4 }}>Do you know your due date?</div>
              <input type="date" value={dueIn} onChange={e => setDueIn(e.target.value)} style={inp} />
              <button disabled={!dueIn || busy} onClick={() => startPreg(dueIn)} style={{ ...bigBtn(PLUM, '#fff'), marginTop: 10 }}>Start with due date</button>
              <div style={{ ...small, margin: '14px 0 4px' }}>Or the first day of your last period</div>
              <input type="date" max={today} value={lmpIn} onChange={e => setLmpIn(e.target.value)} style={inp} />
              <button disabled={!lmpIn || busy} onClick={() => startPreg(dueFromLmp(lmpIn))} style={{ ...bigBtn('rgba(255,255,255,0.1)', '#fff'), marginTop: 10 }}>Calculate my due date</button>
            </div>
          )}
        </div>
      )}

      <div style={{ ...small, marginTop: 8, lineHeight: 1.5, color: 'rgba(255,255,255,0.35)' }}>Predictions are estimates from your own logs and are not medical advice. Islamic notes follow the majority view of scholars. Ask a trusted scholar about your own situation.</div>
    </div>
  )
}
