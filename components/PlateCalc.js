import { useState, useEffect } from 'react'
import { platesFor } from '../lib/insights'

export default function PlateCalc({ open, onClose, initial }) {
  const [target, setTarget] = useState('')
  const [bar, setBar] = useState(20)
  useEffect(() => { if (open) setTarget(initial ? String(initial) : '') }, [open])
  if (!open) return null
  const t = parseFloat(target)
  const r = t > 0 ? platesFor(t, bar) : null
  const COL = { 25: '#ef4444', 20: '#3b82f6', 15: '#eab308', 10: '#22c55e', 5: '#f8fafc', 2.5: '#a855f7', 1.25: '#94a3b8' }
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 480, background: '#14161b', borderRadius: '20px 20px 0 0', padding: '22px 20px calc(24px + env(safe-area-inset-bottom))', color: '#fff' }}>
        <div style={{ fontWeight: 800, fontSize: '1.05rem', marginBottom: 14 }}>Plate calculator</div>
        <div style={{ display: 'flex', gap: 10, marginBottom: 14, alignItems: 'center' }}>
          <input type="number" inputMode="decimal" value={target} onChange={e => setTarget(e.target.value)} placeholder="Total weight (kg)" style={{ flex: 1 }} />
          {[20, 15].map(b => (
            <button key={b} onClick={() => setBar(b)} style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid ' + (bar === b ? 'var(--accent)' : 'rgba(255,255,255,0.15)'), background: bar === b ? 'rgba(var(--accent-rgb),0.12)' : 'transparent', color: '#fff', cursor: 'pointer', fontWeight: 700 }}>{b} kg bar</button>
          ))}
        </div>
        {r && (r.plates.length ? (
          <>
            <div style={{ fontSize: '.7rem', color: 'rgba(255,255,255,0.4)', marginBottom: 8 }}>PER SIDE</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
              {r.plates.map((p, i) => (
                <div key={i} style={{ minWidth: 46, padding: '10px 8px', borderRadius: 8, background: COL[p], color: p === 5 ? '#000' : '#fff', fontWeight: 800, textAlign: 'center', fontSize: '.9rem' }}>{p}</div>
              ))}
            </div>
            <div style={{ fontSize: '.8rem', color: 'rgba(255,255,255,0.6)' }}>{r.plates.join(' + ')} kg per side · total {r.total} kg{!r.exact && <span style={{ color: '#f59e0b' }}> (closest possible)</span>}</div>
          </>
        ) : <div style={{ fontSize: '.85rem', color: 'rgba(255,255,255,0.6)' }}>Just the empty bar ({bar} kg).</div>)}
        <button onClick={onClose} style={{ marginTop: 18, width: '100%', padding: 12, borderRadius: 12, border: 'none', background: '#fff', color: '#000', fontWeight: 700, cursor: 'pointer' }}>Close</button>
      </div>
    </div>
  )
}
