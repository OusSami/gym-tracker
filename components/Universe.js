import RealMoon from './RealMoon'

// Night-sky layer behind the whole app (only shown for the female theme)
const rng = (() => { let s = 20261230; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296 } })()
const TINT = ['#ffffff', '#ffffff', '#cfe0ff', '#bcd4ff', '#ffe9c8', '#fff3d9']
const STARS = Array.from({ length: 210 }, (_, i) => {
  // a third of the stars follow the Milky Way band (diagonal), the rest are scattered
  const band = i % 3 === 0
  let x = rng() * 100, y = rng() * 100
  if (band) { const t = rng(); const off = (rng() + rng() - 1) * 9; x = t * 100 + off * 0.6; y = 85 - t * 75 + off }
  return { x: +x.toFixed(2), y: +y.toFixed(2), r: +(0.4 + rng() * rng() * 1.9).toFixed(2), o: +(0.3 + rng() * 0.7).toFixed(2), c: TINT[Math.floor(rng() * TINT.length)], tw: i % 4 === 0, d: +(rng() * 7).toFixed(2), dur: +(3 + rng() * 5).toFixed(2) }
})
const BRIGHT = Array.from({ length: 9 }, () => ({ x: +(rng() * 100).toFixed(1), y: +(rng() * 100).toFixed(1), r: +(0.7 + rng() * 0.6).toFixed(2), c: TINT[Math.floor(rng() * 6)] }))

export default function Universe() {
  return (
    <div className="universe" aria-hidden="true">
      <svg className="uni-svg uni-drift" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="u-mw" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#9db8ff" stopOpacity="0" /><stop offset="50%" stopColor="#cfe0ff" stopOpacity=".16" /><stop offset="100%" stopColor="#9db8ff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="u-neb1" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#2a6fb5" stopOpacity=".28" /><stop offset="100%" stopColor="#2a6fb5" stopOpacity="0" /></radialGradient>
          <radialGradient id="u-neb2" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#1f8f9a" stopOpacity=".2" /><stop offset="100%" stopColor="#1f8f9a" stopOpacity="0" /></radialGradient>
          <radialGradient id="u-neb3" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#b86a4a" stopOpacity=".13" /><stop offset="100%" stopColor="#b86a4a" stopOpacity="0" /></radialGradient>
          <filter id="u-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9" /></filter>
          <filter id="u-glow" x="-300%" y="-300%" width="700%" height="700%"><feGaussianBlur stdDeviation=".55" /></filter>
        </defs>
        <ellipse cx="50" cy="50" rx="78" ry="9" fill="url(#u-mw)" transform="rotate(-38 50 50)" filter="url(#u-blur)" />
        <ellipse cx="30" cy="68" rx="30" ry="18" fill="url(#u-neb1)" />
        <ellipse cx="78" cy="38" rx="26" ry="16" fill="url(#u-neb2)" />
        <ellipse cx="55" cy="92" rx="22" ry="10" fill="url(#u-neb3)" />
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r * 0.15} fill={s.c} opacity={s.o}
            className={s.tw ? 'uni-tw' : undefined} style={s.tw ? { animationDelay: s.d + 's', animationDuration: s.dur + 's' } : undefined} />
        ))}
        {BRIGHT.map((s, i) => (
          <g key={i}>
            <circle cx={s.x} cy={s.y} r={s.r * 0.55} fill={s.c} opacity=".45" filter="url(#u-glow)" />
            <circle cx={s.x} cy={s.y} r={s.r * 0.17} fill="#fff" />
          </g>
        ))}
      </svg>
      <RealMoon className="uni-moon" size={118} />
      <span className="uni-shoot uni-shoot-a" />
      <span className="uni-shoot uni-shoot-b" />
    </div>
  )
}
