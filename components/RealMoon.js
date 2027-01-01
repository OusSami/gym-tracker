import { useState, useEffect } from 'react'
import { moonPhase, moonPath } from '../lib/moon'

const todayLocal = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }

// The real moon tonight: true phase, and upside-down for the southern hemisphere (like the real sky)
export default function RealMoon({ size = 112, className = '', phase, southern }) {
  const [st, setSt] = useState(phase !== undefined ? { p: phase, south: !!southern } : null)
  useEffect(() => {
    if (phase !== undefined) return
    const calc = () => {
      let lat = 20
      try { const l = JSON.parse(localStorage.getItem('gt_loc') || 'null'); if (l && typeof l.lat === 'number') lat = l.lat } catch (e) {}
      setSt({ p: moonPhase(todayLocal()), south: lat < 0 })
    }
    calc(); const i = setInterval(calc, 1800000); return () => clearInterval(i)
  }, [phase])
  if (!st) return null
  const { p, south } = st
  const illum = (1 - Math.cos(2 * Math.PI * p)) / 2
  const C = 60, R = 38
  const mid = 'rm-dark-' + Math.round(p * 1000)
  const lit = moonPath(C, C, R, p)
  const litD = lit.d, flip = lit.flip
  return (
    <svg className={className} viewBox="0 0 120 120" width={size} height={size} role="img" aria-label="The moon tonight">
      <defs>
        <radialGradient id="rm-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff6dc" stopOpacity={0.12 + illum * 0.5} />
          <stop offset="45%" stopColor="#dfe8ff" stopOpacity={0.05 + illum * 0.14} />
          <stop offset="100%" stopColor="#dfe8ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="rm-surf" cx="42%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#f6f2e4" /><stop offset="60%" stopColor="#dcd5bf" /><stop offset="100%" stopColor="#a9a28c" />
        </radialGradient>
        <radialGradient id="rm-limb" cx="50%" cy="50%" r="50%">
          <stop offset="70%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#1a1608" stopOpacity=".45" />
        </radialGradient>
        <filter id="rm-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.1" /></filter>
        <clipPath id="rm-disk"><circle cx={C} cy={C} r={R} /></clipPath>
        <mask id={mid}>
          <rect width="120" height="120" fill="#fff" />
          <path d={litD} fill="#000" transform={flip ? `translate(${2 * C} 0) scale(-1 1)` : undefined} />
        </mask>
      </defs>
      <g transform={south ? `rotate(180 ${C} ${C})` : undefined}>
        <circle cx={C} cy={C} r="58" fill="url(#rm-halo)" />
        <circle cx={C} cy={C} r={R} fill="url(#rm-surf)" />
        <g clipPath="url(#rm-disk)" filter="url(#rm-soft)" fill="#8b856f">
          <ellipse cx="50" cy="48" rx="9" ry="7" opacity=".5" />
          <ellipse cx="62" cy="43" rx="5.5" ry="4.5" opacity=".48" />
          <ellipse cx="66" cy="55" rx="6.5" ry="5" opacity=".46" />
          <ellipse cx="56" cy="58" rx="4" ry="3.2" opacity=".42" />
          <ellipse cx="42" cy="62" rx="9" ry="12" opacity=".34" />
          <ellipse cx="48" cy="74" rx="6" ry="4.5" opacity=".3" />
          <ellipse cx="75" cy="50" rx="3" ry="2.6" opacity=".5" />
          <ellipse cx="60" cy="31" rx="7" ry="2.6" opacity=".28" />
        </g>
        <g clipPath="url(#rm-disk)" fill="none" stroke="#fffaf0" strokeOpacity=".5" strokeWidth=".6">
          <circle cx="58" cy="82" r="2.2" fill="#fffaf0" fillOpacity=".7" /><circle cx="41" cy="45" r="1.6" /><circle cx="70" cy="68" r="1.3" /><circle cx="52" cy="38" r="1.1" /><circle cx="64" cy="74" r="1.5" />
        </g>
        <circle cx={C} cy={C} r={R} fill="url(#rm-limb)" />
        <circle cx={C} cy={C} r={R} fill="#050a26" fillOpacity=".9" mask={`url(#${mid})`} />
        <circle cx={C} cy={C} r={R} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth=".6" />
      </g>
    </svg>
  )
}
