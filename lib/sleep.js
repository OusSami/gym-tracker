export const hm = min => Math.floor(min / 60) + 'h ' + String(min % 60).padStart(2, '0') + 'm'
// Group entries (night + naps) by day. Daily total counts everything slept that day.
export function sleepStats(logs) {
  const by = {}
  for (const l of logs || []) {
    const d = by[l.sleep_date] || (by[l.sleep_date] = { sleep_date: l.sleep_date, minutes: 0, nap: 0, night: 0, entries: [] })
    d.minutes += l.minutes
    if (l.kind === 'nap') d.nap += l.minutes; else d.night += l.minutes
    d.entries.push(l)
  }
  const days = Object.values(by).sort((a, b) => (a.sleep_date < b.sleep_date ? 1 : -1))
  const last7 = days.slice(0, 7)
  const avg = last7.length ? Math.round(last7.reduce((a, l) => a + l.minutes, 0) / last7.length) : null
  return { last: days[0] || null, avg, last7, days }
}
export function sleepTip(min) {
  if (min == null) return ''
  if (min < 360) return 'Short night. Go lighter today and keep the intensity moderate.'
  if (min < 420) return 'A bit short. Train as planned but listen to your body.'
  if (min <= 570) return 'Good rest. Your body is ready to train.'
  return 'Long sleep. If you still feel tired, add some light movement.'
}
