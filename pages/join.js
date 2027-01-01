import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '../lib/supabase'
import { TopNav } from '../components/Nav'

const inp = { width: 70, padding: '8px', borderRadius: 8, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.18)', color: '#fff', fontSize: '.9rem', fontFamily: "'DM Sans',sans-serif" }

export default function Join() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [w, setW] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState('')
  const [meal, setMeal] = useState(null)
  const [mult, setMult] = useState(1)
  const [mtype, setMtype] = useState('lunch')
  const scaled = (v) => Math.round((Number(v) || 0) * mult * 10) / 10
  const addMeal = async () => {
    setBusy(true)
    try {
      const d = new Date(); const day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
      const body = { userId: user.id, mealType: mtype, meal_date: day, ...meal, portion_note: (mult !== 1 ? '×' + mult + ' of shared portion' : meal.portion_note) || null }
      ;['total_calories','protein_g','carbs_g','fat_g','fiber_g','sugar_g','saturated_fat_g','cholesterol_mg','sodium_mg','potassium_mg'].forEach(k => { body[k] = scaled(meal[k]) })
      const r = await fetch('/api/meals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (r.ok) { setDone('Added to today'); setTimeout(() => router.push('/meals'), 700) }
    } catch (e) {}
    setBusy(false)
  }

  useEffect(() => {
    if (!router.isReady) return
    const code = String(router.query.code || '').trim()
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session?.user) { try { localStorage.setItem('gt_join', code) } catch (e) {}; router.replace('/'); return }
      setUser(session.user)
      try { localStorage.removeItem('gt_join') } catch (e) {}
      try {
        const r = await fetch('/api/share?code=' + encodeURIComponent(code) + '&userId=' + session.user.id)
        const d = await r.json()
        if (!r.ok) { setErr(d.error || 'Could not open this link'); return }
        if (d.workout.kind === 'meal') { setMeal(d.workout.meal); return }
        setW({ name: d.workout.name, muscles: d.workout.muscles || [], exercises: d.workout.exercises.map(e => ({ ...e, sets: e.sets.map(s => ({ ...s })) })) })
      } catch (e) { setErr('Could not open this link') }
    })
  }, [router.isReady])

  const upd = (ei, si, k, v) => setW(p => ({ ...p, exercises: p.exercises.map((e, i) => i !== ei ? e : { ...e, sets: e.sets.map((s, j) => j !== si ? s : { ...s, [k]: v }) }) }))
  const addSet = ei => setW(p => ({ ...p, exercises: p.exercises.map((e, i) => i !== ei ? e : { ...e, sets: [...e.sets, { ...(e.sets[e.sets.length - 1] || { weight_kg: 0, reps: 10 }) }] }) }))
  const delSet = (ei, si) => setW(p => ({ ...p, exercises: p.exercises.map((e, i) => i !== ei ? e : { ...e, sets: e.sets.filter((_, j) => j !== si) }) }))
  const delEx = ei => setW(p => ({ ...p, exercises: p.exercises.filter((_, i) => i !== ei) }))

  const finalEx = () => w.exercises.map(e => {
    const sets = e.sets.map(s => ({ weight_kg: parseFloat(s.weight_kg) || 0, reps: parseInt(s.reps) || 0 })).filter(s => s.reps > 0)
    return { name: e.name, muscle: e.muscle, sets_target: sets.length || 3, plan: sets.map(s => (s.weight_kg > 0 ? s.weight_kg + 'kg' : 'BW') + ' × ' + s.reps).join(' · ') }
  }).filter(e => e.sets_target)

  const start = () => {
    const ex = finalEx()
    try { localStorage.setItem('gt_template', JSON.stringify({ fromTemplate: true, muscles: w.muscles, templateExercises: ex, templateName: w.name })) } catch (e) {}
    router.push('/')
  }
  const [date, setDate] = useState(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') })
  const saveDone = async () => {
    setBusy(true)
    try {
      const exs = w.exercises.map(e => ({ name: e.name, muscle: e.muscle, sets: e.sets.map(x => ({ weight: parseFloat(x.weight_kg) || 0, reps: parseInt(x.reps) || 0 })).filter(x => x.reps > 0) })).filter(e => e.sets.length)
      const r = await fetch('/api/sessions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: user.id, muscles: w.muscles, exercises: exs, sessionDate: date, sessionDuration: 0 }) })
      if (r.ok) { setDone('Saved to your history'); setTimeout(() => router.push('/dashboard'), 800) }
    } catch (e) {}
    setBusy(false)
  }
  const saveTpl = async () => {
    setBusy(true)
    try {
      const r = await fetch('/api/templates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: user.id, name: w.name || 'Shared workout', muscles: w.muscles, exercises: finalEx() }) })
      if (r.ok) setDone('Saved to your templates')
    } catch (e) {}
    setBusy(false)
  }

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', color: '#fff', fontFamily: "'DM Sans',sans-serif" }}>
      <TopNav title="Shared workout" back="/" user={user} />
      <div style={{ maxWidth: 520, margin: '0 auto', padding: '14px 14px 60px' }}>
        {err && <div style={{ textAlign: 'center', padding: 40, color: '#f59e0b' }}>{err}</div>}
        {!w && !meal && !err && <div style={{ textAlign: 'center', padding: 40, color: 'rgba(255,255,255,0.5)' }}>Opening…</div>}
        {meal && (
          <>
            <div style={{ fontSize: '1.2rem', fontWeight: 800 }}>{meal.meal_name}</div>
            <div style={{ fontSize: '.78rem', color: 'rgba(255,255,255,0.55)', margin: '4px 0 14px' }}>A friend shared this meal. Pick your portion and add it to today.</div>
            <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 14, padding: 14, marginBottom: 12 }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent)' }}>{Math.round(scaled(meal.total_calories))} <span style={{ fontSize: '.8rem', color: 'rgba(255,255,255,0.5)' }}>kcal</span></div>
              <div style={{ display: 'flex', gap: 14, marginTop: 6, fontSize: '.85rem' }}><span>P {scaled(meal.protein_g)}g</span><span>C {scaled(meal.carbs_g)}g</span><span>F {scaled(meal.fat_g)}g</span></div>
            </div>
            <div style={{ fontSize: '.7rem', color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>PORTION</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              {[0.5, 0.75, 1, 1.5, 2].map(m => <button key={m} onClick={() => setMult(m)} style={{ flex: 1, padding: '10px 0', borderRadius: 10, border: '1px solid ' + (mult === m ? 'var(--accent)' : 'rgba(255,255,255,0.15)'), background: mult === m ? 'rgba(255,255,255,0.08)' : 'transparent', color: mult === m ? 'var(--accent)' : '#fff', fontWeight: 700, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>×{m}</button>)}
            </div>
            <div style={{ fontSize: '.7rem', color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>MEAL</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
              {['breakfast', 'lunch', 'dinner', 'snack'].map(t => <button key={t} onClick={() => setMtype(t)} style={{ padding: '9px 14px', borderRadius: 10, border: '1px solid ' + (mtype === t ? 'var(--accent)' : 'rgba(255,255,255,0.15)'), background: 'transparent', color: mtype === t ? 'var(--accent)' : '#fff', fontWeight: 600, cursor: 'pointer', textTransform: 'capitalize', fontFamily: "'DM Sans',sans-serif" }}>{t}</button>)}
            </div>
            <button onClick={addMeal} disabled={busy} style={{ width: '100%', padding: 15, borderRadius: 14, border: 'none', background: 'var(--accent)', color: '#000', fontWeight: 800, fontSize: '1rem', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>{done || 'Add to today'}</button>
          </>
        )}
        {w && (
          <>
            <div style={{ fontSize: '1.2rem', fontWeight: 800 }}>{w.name}</div>
            <div style={{ fontSize: '.78rem', color: 'rgba(255,255,255,0.55)', margin: '4px 0 14px' }}>A friend shared this workout with you. Change the numbers to match what you lifted, then save it to your history.</div>
            {w.exercises.map((e, ei) => (
              <div key={ei} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 14, padding: '12px 14px', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <div style={{ flex: 1, fontWeight: 700, fontSize: '.9rem' }}>{e.name}<span style={{ fontWeight: 400, color: 'rgba(255,255,255,0.4)', fontSize: '.72rem' }}> · {e.muscle}</span></div>
                  <button onClick={() => delEx(ei)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.45)', fontSize: '1.1rem', cursor: 'pointer' }}>✕</button>
                </div>
                {e.sets.map((s, si) => (
                  <div key={si} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <div style={{ width: 44, fontSize: '.7rem', color: 'rgba(255,255,255,0.45)' }}>SET {si + 1}</div>
                    <input type="number" inputMode="decimal" step="0.5" value={s.weight_kg} onChange={ev => upd(ei, si, 'weight_kg', ev.target.value)} style={inp} /> <span style={{ fontSize: '.78rem', color: 'rgba(255,255,255,0.5)' }}>kg ×</span>
                    <input type="number" inputMode="numeric" value={s.reps} onChange={ev => upd(ei, si, 'reps', ev.target.value)} style={{ ...inp, width: 56 }} />
                    <button onClick={() => delSet(ei, si)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer' }}>−</button>
                  </div>
                ))}
                <button onClick={() => addSet(ei)} style={{ background: 'none', border: '1px dashed rgba(255,255,255,0.2)', borderRadius: 8, color: 'rgba(255,255,255,0.6)', fontSize: '.74rem', padding: '6px 12px', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>+ Add set</button>
              </div>
            ))}
            {w.exercises.length === 0 && <div style={{ textAlign: 'center', padding: 20, color: 'rgba(255,255,255,0.5)' }}>No exercises left</div>}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '4px 0 10px' }}><span style={{ fontSize: '.72rem', color: 'rgba(255,255,255,0.5)' }}>DATE</span><input type="date" value={date} max={date > '' ? undefined : undefined} onChange={e => setDate(e.target.value)} style={{ ...inp, width: 150 }} /></div>
            <button onClick={saveDone} disabled={busy || !w.exercises.length} style={{ width: '100%', padding: 15, borderRadius: 14, border: 'none', background: 'var(--accent)', color: '#000', fontWeight: 800, fontSize: '1rem', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>{done || 'Save to my history'}</button>
            <button onClick={start} disabled={!w.exercises.length} style={{ width: '100%', padding: 13, borderRadius: 14, border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', fontWeight: 700, fontSize: '.9rem', cursor: 'pointer', marginTop: 8, fontFamily: "'DM Sans',sans-serif" }}>Do it live instead</button>
            <button onClick={saveTpl} disabled={busy || !w.exercises.length} style={{ width: '100%', padding: 13, borderRadius: 14, border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', fontWeight: 700, fontSize: '.9rem', cursor: 'pointer', marginTop: 8, fontFamily: "'DM Sans',sans-serif" }}>{done || 'Save as my template'}</button>
          </>
        )}
      </div>
    </div>
  )
}
