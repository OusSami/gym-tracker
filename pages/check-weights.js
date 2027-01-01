import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '../lib/supabase'
import { TopNav, BottomTabs } from '../components/Nav'
import { canonicalizeSessions } from '../lib/exercise-match'

const LB = 2.20462
const num = v => Math.round(v * 10) / 10
const median = a => { const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const fd = d => { try { return new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }) } catch (e) { return d } }

export default function CheckWeights() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [raw, setRaw] = useState(null)
  const [q, setQ] = useState('')
  const [onlyFlag, setOnlyFlag] = useState(false)
  const [open, setOpen] = useState({})
  const [okMap, setOkMap] = useState({})
  const [edit, setEdit] = useState(null)   // { id, w, r }
  const [busy, setBusy] = useState(false)
  useEffect(() => { try { setOkMap(JSON.parse(localStorage.getItem('gt_wchk') || '{}')) } catch (e) {} }, [])
  const markOk = (name, v) => setOkMap(m => { const n = { ...m }; if (v) n[name] = 1; else delete n[name]; try { localStorage.setItem('gt_wchk', JSON.stringify(n)) } catch (e) {} return n })
  const patchSet = async (id, w, r) => {
    const res = await fetch('/api/sessions', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'set', id, weight_kg: w, reps: r }) })
    return res.ok
  }
  const applyLocal = (changes) => setRaw(rs => rs.map(se => ({ ...se, exercises: (se.exercises || []).map(ex => ({ ...ex, sets: (ex.sets || []).map(x => changes[x.id] != null ? { ...x, weight_kg: changes[x.id] } : x) })) })))
  const saveEdit = async () => {
    const w = parseFloat(edit.w), r = parseInt(edit.r)
    if (!(w >= 0) || !(r > 0)) return
    setBusy(true)
    if (await patchSet(edit.id, w, r)) { setRaw(rs => rs.map(se => ({ ...se, exercises: (se.exercises || []).map(ex => ({ ...ex, sets: (ex.sets || []).map(x => x.id === edit.id ? { ...x, weight_kg: w, reps: r } : x) })) }))); setEdit(null) }
    setBusy(false)
  }
  const convertRow = async (row, name) => {
    if (!confirm('Convert all ' + row.sets.length + ' sets of ' + name + ' on ' + fd(row.date) + ' from pounds to kg?')) return
    setBusy(true); const ch = {}
    for (const st of row.sets) { if (st.w > 0) { const nw = Math.round(st.w / LB * 2) / 2; if (await patchSet(st.id, nw, st.r)) ch[st.id] = nw } }
    applyLocal(ch); setBusy(false)
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session?.user) { router.push('/'); return }
      setUser(session.user)
      try { const r = await fetch('/api/sessions?userId=' + session.user.id); const d = await r.json(); setRaw(d.sessions || []) } catch (e) { setRaw([]) }
    })
  }, [])

  const list = useMemo(() => {
    if (!raw) return []
    const by = {}
    canonicalizeSessions(raw).forEach(s => {
      const date = s.session_date || (s.created_at || '').split('T')[0]
      ;(s.exercises || []).forEach(ex => {
        const sets = (ex.sets || []).filter(x => x.reps > 0 || x.weight_kg > 0)
        if (!sets.length) return
        const e = by[ex.name] || (by[ex.name] = { name: ex.name, muscle: ex.muscle, rows: [], all: [] })
        e.rows.push({ date, sets: sets.map(x => ({ id: x.id, w: Number(x.weight_kg) || 0, r: x.reps })) })
        sets.forEach(x => { if (Number(x.weight_kg) > 0) e.all.push(Number(x.weight_kg)) })
      })
    })
    return Object.values(by).map(e => {
      e.rows.sort((a, b) => (a.date < b.date ? 1 : -1))
      const med = e.all.length ? median(e.all) : 0
      const flag = w => e.all.length >= 4 && w > 0 && (w > med * 1.8 || w < med * 0.55)
      let flagged = 0
      e.rows.forEach(r => r.sets.forEach(s => { s.flag = flag(s.w); if (s.flag) flagged++ }))
      return { ...e, med, min: e.all.length ? Math.min(...e.all) : 0, max: e.all.length ? Math.max(...e.all) : 0, flagged, nSets: e.rows.reduce((a, r) => a + r.sets.length, 0) }
    }).sort((a, b) => (okMap[a.name] ? 1 : 0) - (okMap[b.name] ? 1 : 0) || b.flagged - a.flagged || a.name.localeCompare(b.name))
  }, [raw, okMap])

  const shown = list.filter(e => (!q || e.name.toLowerCase().includes(q.toLowerCase())) && (!onlyFlag || e.flagged))
  const card = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 14, marginBottom: 10 }

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', color: '#fff', fontFamily: "'DM Sans',sans-serif" }}>
      <TopNav title="Check weights" back="/dashboard" user={user} />
      <div style={{ maxWidth: 560, margin: '0 auto', padding: '14px 14px 100px' }}>
        <div style={{ fontSize: '.78rem', color: 'rgba(255,255,255,0.6)', marginBottom: 6 }}>Open each exercise and look at its sets (kg as saved). Nothing changes unless you tap a set and save, or tap Convert. Amber = far from your usual weight, maybe pounds. When an exercise looks right, press Mark as correct.</div>
        <div style={{ fontSize: '.8rem', fontWeight: 700, color: 'var(--accent)', marginBottom: 10 }}>{Object.keys(okMap).filter(k => list.some(e => e.name === k)).length} of {list.length} exercises checked</div>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search exercise" style={{ width: '100%', padding: '11px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.14)', color: '#fff', fontSize: '.95rem', marginBottom: 8, fontFamily: "'DM Sans',sans-serif" }} />
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '.8rem', color: 'rgba(255,255,255,0.7)', marginBottom: 12 }}>
          <input type="checkbox" checked={onlyFlag} onChange={e => setOnlyFlag(e.target.checked)} /> Only show exercises with amber sets ({list.filter(e => e.flagged).length})
        </label>
        {raw === null && <div style={{ textAlign: 'center', padding: 30, color: 'rgba(255,255,255,0.5)' }}>Loading…</div>}
        {shown.map(e => (
          <div key={e.name} style={card}>
            <div onClick={() => setOpen(o => ({ ...o, [e.name]: !o[e.name] }))} style={{ padding: '12px 14px', cursor: 'pointer' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ flex: 1, fontWeight: 700, fontSize: '.9rem' }}>{e.name}</div>
                {okMap[e.name] && <span style={{ fontSize: '.62rem', fontWeight: 800, padding: '3px 8px', borderRadius: 10, background: 'rgba(34,197,94,0.16)', color: '#22c55e' }}>✓ checked</span>}
                {!okMap[e.name] && e.flagged > 0 && <span style={{ fontSize: '.62rem', fontWeight: 800, padding: '3px 8px', borderRadius: 10, background: 'rgba(245,158,11,0.16)', color: '#f59e0b' }}>{e.flagged} to check</span>}
                <span style={{ color: 'rgba(255,255,255,0.4)' }}>{open[e.name] ? '▾' : '▸'}</span>
              </div>
              <div style={{ fontSize: '.72rem', color: 'rgba(255,255,255,0.55)', marginTop: 4 }}>
                {e.rows.length} sessions · {e.nSets} sets · {e.max ? 'range ' + num(e.min) + ' to ' + num(e.max) + ' kg · usual ' + num(e.med) + ' kg' : 'bodyweight'}
              </div>
            </div>
            {open[e.name] && (
              <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', padding: '8px 14px 12px' }}>
                {e.rows.map((r, i) => (
                  <div key={i}>
                  <div style={{ display: 'flex', gap: 10, padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.04)', fontSize: '.78rem' }}>
                    <div style={{ width: 70, color: 'rgba(255,255,255,0.5)', flexShrink: 0 }}>{fd(r.date)}</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {r.sets.map((s, j) => (
                        <span key={j} onClick={() => setEdit({ id: s.id, w: String(s.w), r: String(s.r), lb: s.w })} style={{ cursor: 'pointer', padding: '3px 8px', borderRadius: 8, background: s.flag ? 'rgba(245,158,11,0.16)' : 'rgba(255,255,255,0.06)', color: s.flag ? '#f59e0b' : '#fff', fontWeight: 600 }}>
                          {s.w > 0 ? num(s.w) + ' kg × ' + s.r : s.r + ' reps'}
                          {s.flag && s.w > e.med && <span style={{ fontWeight: 400, opacity: .8 }}> (if lb: {num(s.w / LB)} kg)</span>}
                          {s.flag && s.w < e.med && <span style={{ fontWeight: 400, opacity: .8 }}> (if kg→lb: {num(s.w * LB)})</span>}
                        </span>
                      ))}
                    </div>
                    <button onClick={() => convertRow(r, e.name)} disabled={busy} title="Convert this day from lb to kg" style={{ marginLeft: 'auto', alignSelf: 'flex-start', background: 'none', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, color: 'rgba(255,255,255,0.6)', fontSize: '.62rem', padding: '3px 7px', cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: "'DM Sans',sans-serif" }}>lb→kg</button>
                  </div>
                  {edit && r.sets.some(x => x.id === edit.id) && (
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', padding: '8px 0', flexWrap: 'wrap' }}>
                      <input type="number" step="0.5" value={edit.w} onChange={ev => setEdit({ ...edit, w: ev.target.value })} style={{ width: 80, padding: '8px', borderRadius: 8, background: 'rgba(255,255,255,0.08)', border: '1px solid var(--accent)', color: '#fff', fontSize: '.9rem' }} /> kg ×
                      <input type="number" value={edit.r} onChange={ev => setEdit({ ...edit, r: ev.target.value })} style={{ width: 60, padding: '8px', borderRadius: 8, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', fontSize: '.9rem' }} />
                      <button onClick={() => setEdit({ ...edit, w: String(Math.round(edit.lb / LB * 2) / 2) })} style={{ padding: '8px 10px', borderRadius: 8, background: 'rgba(245,158,11,0.15)', border: 'none', color: '#f59e0b', fontSize: '.72rem', fontWeight: 700, cursor: 'pointer' }}>was lb → {Math.round(edit.lb / LB * 2) / 2}</button>
                      <button onClick={saveEdit} disabled={busy} style={{ padding: '8px 12px', borderRadius: 8, background: 'var(--accent)', border: 'none', color: '#000', fontSize: '.78rem', fontWeight: 800, cursor: 'pointer' }}>Save</button>
                      <button onClick={() => setEdit(null)} style={{ padding: '8px 10px', borderRadius: 8, background: 'none', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', fontSize: '.78rem', cursor: 'pointer' }}>Cancel</button>
                    </div>
                  )}
                  </div>
                ))}
                <button onClick={() => markOk(e.name, !okMap[e.name])} style={{ width: '100%', marginTop: 10, padding: 11, borderRadius: 12, border: '1px solid ' + (okMap[e.name] ? 'rgba(255,255,255,0.2)' : 'rgba(34,197,94,0.5)'), background: okMap[e.name] ? 'transparent' : 'rgba(34,197,94,0.14)', color: okMap[e.name] ? 'rgba(255,255,255,0.6)' : '#22c55e', fontWeight: 800, fontSize: '.85rem', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>{okMap[e.name] ? 'Unmark' : '✓ Mark as correct'}</button>
              </div>
            )}
          </div>
        ))}
        {raw && shown.length === 0 && <div style={{ textAlign: 'center', padding: 30, color: 'rgba(255,255,255,0.5)' }}>Nothing found</div>}
      </div>
      <BottomTabs active="dashboard" />
    </div>
  )
}
