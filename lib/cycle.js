const DAY = 86400000
export const toNum = s => Math.floor(new Date(s + 'T12:00:00').getTime() / DAY)
export const fromNum = n => new Date(n * DAY + 12 * 3600000).toISOString().split('T')[0]
export const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }

export const PHASES = {
  period:     { name: 'Period',     color: '#f87171', tip: 'Rest more, keep warm and eat foods rich in iron. Light walking or stretching is fine.' },
  follicular: { name: 'Follicular', color: '#4ade80', tip: 'Energy is usually rising. A good time for heavy lifts and beating your records.' },
  ovulation:  { name: 'Ovulation',  color: '#fbbf24', tip: 'Often your strongest days. Warm up well, as joints can feel looser.' },
  luteal:     { name: 'Luteal',     color: '#c084fc', tip: 'You may feel more tired and hungrier. Keep training, trim volume if needed, and eat enough.' },
}

// logs: newest first [{id,start_date,end_date}]
export function cycleModel(logs) {
  if (!logs || !logs.length) return null
  const starts = logs.map(l => toNum(l.start_date)).sort((a, b) => a - b)
  const gaps = []
  for (let i = 1; i < starts.length; i++) { const g = starts[i] - starts[i - 1]; if (g >= 18 && g <= 60) gaps.push(g) }
  const recent = gaps.slice(-4)
  const len = recent.length ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length) : 28
  const pls = logs.filter(l => l.end_date).map(l => toNum(l.end_date) - toNum(l.start_date) + 1).filter(n => n >= 1 && n <= 12).slice(0, 4)
  const periodLen = pls.length ? Math.round(pls.reduce((a, b) => a + b, 0) / pls.length) : 5
  const confidence = recent.length >= 3 ? 'high' : recent.length >= 1 ? 'medium' : 'low'
  return { len, periodLen, confidence, logs, starts }
}

// Everything the screens need for one given day
export function dayInfo(model, dateStr) {
  const t = toNum(dateStr)
  const { len, periodLen, logs, starts } = model
  const last = starts[starts.length - 1]
  // inside a logged period?
  for (const l of logs) {
    const s = toNum(l.start_date)
    const nowN = toNum(todayStr())
    const e = l.end_date ? toNum(l.end_date) : (t <= nowN && t - s <= 9 && t >= s ? t : s + periodLen - 1)
    if (t >= s && t <= e) return { status: 'period', loggedId: l.id, cycleDay: t - s + 1, open: !l.end_date, chance: 'Low' }
  }
  // cycle starts: every logged start + predicted ones
  const all = [...starts]
  for (let i = 1; i <= 4; i++) all.push(last + len * i)
  // predicted period
  for (let i = 1; i <= 4; i++) {
    const s = last + len * i
    if (t >= s && t < s + periodLen) return { status: 'predicted', cycleDay: t - s + 1, chance: 'Low' }
  }
  // find the cycle this day belongs to
  let cs = null, clen = len
  for (let i = all.length - 1; i >= 0; i--) {
    if (all[i] <= t) { cs = all[i]; clen = (i + 1 < all.length ? all[i + 1] - all[i] : len); break }
  }
  if (cs === null) return { status: 'none', chance: 'Low' }
  const day = t - cs + 1
  const ov = clen - 14 + 1                       // ovulation cycle-day
  let status = 'normal', chance = 'Low'
  if (day === ov) { status = 'ovulation'; chance = 'High' }
  else if (day >= ov - 5 && day <= ov + 1) { status = 'fertile'; chance = (day >= ov - 2 && day < ov) ? 'High' : 'Medium' }
  let phase
  if (day <= periodLen) phase = 'period'
  else if (day < ov - 1) phase = 'follicular'
  else if (day <= ov + 1) phase = 'ovulation'
  else phase = 'luteal'
  return { status, chance, cycleDay: day, cycleLen: clen, phase, ovDay: ov }
}

export function nextPeriod(model, today = todayStr()) {
  const t = toNum(today)
  const last = model.starts[model.starts.length - 1]
  let s = last + model.len
  while (s < t - 3 && s < last + model.len * 6) s += model.len
  return { date: fromNum(s), days: s - t, late: t - (last + model.len) > 3 && t > last + model.len }
}

// ── Hijri helpers (uses the browser's built-in Islamic calendar) ──
export const hijriDate = (d = new Date()) => {
  try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }).format(d) } catch (e) { return '' }
}
const hijriMonth = d => { try { return parseInt(new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric' }).format(d)) } catch (e) { return 0 } }
// how many days of [start,end] fall in Ramadan (Hijri month 9)
export function ramadanDays(startStr, endStr) {
  let n = 0
  for (let t = toNum(startStr); t <= toNum(endStr); t++) if (hijriMonth(new Date(t * DAY + 12 * 3600000)) === 9) n++
  return n
}
