import { useEffect, useState } from 'react'

const DUAS = [
  ['اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي', 'O Allah, grant me health in my body, my hearing and my sight.', 'DUAA'],
  ['اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي', 'O Allah, I ask You for pardon and well-being in my religion, my worldly affairs, my family and my wealth.', 'DUAA'],
  ['اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ', 'O Allah, I ask You for well-being in this world and the next.', 'DUAA'],
  ['اللَّهُمَّ مَتِّعْنِي بِسَمْعِي وَبَصَرِي وَاجْعَلْهُمَا الْوَارِثَ مِنِّي', 'O Allah, let me enjoy my hearing and my sight, and keep them with me as long as I live.', 'DUAA'],
  ['الْمُؤْمِنُ الْقَوِيُّ خَيْرٌ وَأَحَبُّ إِلَى اللَّهِ مِنَ الْمُؤْمِنِ الضَّعِيفِ، وَفِي كُلٍّ خَيْرٌ', 'The strong believer is better and more beloved to Allah than the weak believer, and in both there is good.', 'HADITH'],
]

export default function DuaaSplash() {
  const [dua, setDua] = useState(null)
  const [gone, setGone] = useState(false)
  useEffect(() => {
    try {
      if (sessionStorage.getItem('gt_dua')) return          // already shown since the app was opened (refresh / navigation)
      sessionStorage.setItem('gt_dua', '1')
      if (localStorage.getItem('gt_v5')) return             // workout in progress: never interrupt it
    } catch (e) {}
    let i = Math.floor(Math.random() * DUAS.length)
    try {
      const last = parseInt(localStorage.getItem('gt_dua_last'))
      if (DUAS.length > 1 && i === last) i = (i + 1 + Math.floor(Math.random() * (DUAS.length - 1))) % DUAS.length
      localStorage.setItem('gt_dua_last', String(i))
    } catch (e) {}
    setDua(DUAS[i])
    const t = setTimeout(() => setGone(true), 7000)
    return () => clearTimeout(t)
  }, [])
  if (!dua) return null
  return (
    <div onClick={() => setGone(true)} style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 28, textAlign: 'center', background: 'radial-gradient(circle at 50% 35%, rgba(var(--accent-rgb),0.16), #05060a 65%)', opacity: gone ? 0 : 1, pointerEvents: gone ? 'none' : 'auto', transition: 'opacity .6s ease', cursor: 'pointer' }}>
      <svg width="64" height="64" viewBox="0 0 64 64" style={{ marginBottom: 18 }}>
        <g fill="none" stroke="var(--accent)" strokeWidth="2.2">
          <rect x="14" y="14" width="36" height="36" />
          <rect x="14" y="14" width="36" height="36" transform="rotate(45 32 32)" />
          <circle cx="32" cy="32" r="5" fill="var(--accent)" stroke="none" />
        </g>
      </svg>
      <div style={{ fontFamily: "'Amiri','Noto Naskh Arabic','Traditional Arabic',serif", fontSize: '1.9rem', lineHeight: 1.9, color: '#fff', maxWidth: 520, direction: 'rtl' }}>{dua[0]}</div>
      <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: '.9rem', color: 'rgba(255,255,255,0.7)', marginTop: 16, maxWidth: 420, lineHeight: 1.5 }}>{dua[1]}</div>
      <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: '.6rem', letterSpacing: 2, color: 'var(--accent)', marginTop: 10 }}>{dua[2]}</div>
      <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: '.68rem', letterSpacing: 2, color: 'rgba(255,255,255,0.35)', marginTop: 34 }}>TAP TO CONTINUE</div>
    </div>
  )
}
