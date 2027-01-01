import { dayInfo, toNum, fromNum } from '../lib/cycle'
import { moonPath } from '../lib/moon'

const R_PERIOD = '#ef4444', R_PRED = '#fb923c'

export function Moon({ cx, cy, r, p, color, op = 1 }) {
  const { d, flip } = moonPath(cx, cy, r, p)
  return (
    <g opacity={op}>
      <circle cx={cx} cy={cy} r={r} fill="rgba(255,255,255,0.07)" />
      <path d={d} fill={color} transform={flip ? `translate(${2 * cx} 0) scale(-1 1)` : undefined} />
    </g>
  )
}

// A ring of dots, one per cycle day. Day 1 at the top, clockwise. Today is a little earth.
export default function MoonRing({ model, today, size = 320, children }) {
  const t = toNum(today)
  const last = model.starts[model.starts.length - 1]
  const len = model.len
  let cs = last
  if (t >= last + len) cs = last + Math.floor((t - last) / len) * len
  const todayIdx = t - cs                       // 0-based
  const C = 180, R = 142
  const dots = []
  for (let i = 0; i < len; i++) {
    const date = fromNum(cs + i)
    const di = dayInfo(model, date)
    const a = (-90 + (i / len) * 360) * Math.PI / 180
    const x = C + R * Math.cos(a), y = C + R * Math.sin(a)
    const future = i > todayIdx
    let el
    if (i === todayIdx) {
      el = (
        <g key={i}>
          <circle cx={x} cy={y} r="19" fill="rgba(120,200,255,0.18)" />
          <circle cx={x} cy={y} r="14" fill="url(#earth)" />
        </g>
      )
    } else if (di.status === 'period') {
      el = <circle key={i} cx={x} cy={y} r="10.5" fill={R_PERIOD} opacity={future ? 0.9 : 0.8} />
    } else if (di.status === 'predicted') {
      el = <circle key={i} cx={x} cy={y} r="10.5" fill={R_PRED} opacity="0.9" />
    } else {
      const color = di.status === 'ovulation' ? '#fde68a' : di.status === 'fertile' ? '#bef264' : di.phase === 'luteal' ? '#c4b5fd' : '#7dd3fc'
      el = <Moon key={i} cx={x} cy={y} r={10} p={(i + 1) / len * 0.9 + 0.05} color={color} op={future ? 0.55 : 1} />
    }
    dots.push(el)
  }
  return (
    <div style={{ position: 'relative', width: size, height: size, margin: '0 auto' }}>
      <svg viewBox="0 0 360 360" width={size} height={size} role="img" aria-label="Your cycle as a ring of moons">
        <defs>
          <radialGradient id="earth" cx="35%" cy="35%">
            <stop offset="0%" stopColor="#bfe9ff" /><stop offset="45%" stopColor="#4aa3df" /><stop offset="100%" stopColor="#1d6b4f" />
          </radialGradient>
        </defs>
        {dots}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 22%' }}>
        {children}
      </div>
    </div>
  )
}
