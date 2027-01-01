// Real moon phase for a date: 0 = new, 0.5 = full
export function moonPhase(dateStr) {
  const jd = new Date(dateStr + 'T12:00:00Z').getTime() / 86400000 + 2440587.5
  const p = ((jd - 2451550.1) / 29.530588853) % 1
  return p < 0 ? p + 1 : p
}
// SVG path of the lit part of the moon. waxing (p<.5) lights the right side.
export function moonPath(cx, cy, r, p) {
  const flip = p >= 0.5
  const q = flip ? 1 - p : p
  const c = Math.cos(2 * Math.PI * q)
  const rx = Math.max(0.01, Math.abs(r * c))
  const sweep = c > 0 ? 0 : 1
  return { d: `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${rx} ${r} 0 0 ${sweep} ${cx} ${cy - r} Z`, flip }
}

export function moonInfo(p) {
  const illum = (1 - Math.cos(2 * Math.PI * p)) / 2
  const age = p * 29.530588853
  const waxing = p < 0.5
  let name
  if (p < 0.03 || p > 0.97) name = 'New moon'
  else if (p < 0.22) name = 'Waxing crescent'
  else if (p < 0.28) name = 'First quarter'
  else if (p < 0.47) name = 'Waxing gibbous'
  else if (p < 0.53) name = 'Full moon'
  else if (p < 0.72) name = 'Waning gibbous'
  else if (p < 0.78) name = 'Last quarter'
  else name = 'Waning crescent'
  return { illum: Math.round(illum * 100), age: Math.round(age * 10) / 10, waxing, name }
}
