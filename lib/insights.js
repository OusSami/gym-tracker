import { sameExercise, parentOf } from './exercise-match'

export const score = (w, r) => (w > 0 ? w * (1 + r / 30) : r)   // Epley e1RM, reps for bodyweight

const sessDate = s => s.session_date || (s.created_at || '').split('T')[0]
const exSets = ex => (ex.sets || []).filter(x => x.reps > 0)

// ── Rest by exercise type ──
const HEAVY = /squat|deadlift|bench press|overhead press|military|shoulder press|barbell row|bent[- ]over|pendlay|leg press|hip thrust|pull[- ]?up|chin[- ]?up|dip|lat pulldown|row|rack pull/i
const LIGHT = /raise|curl|extension|fly|flye|pushdown|kickback|calf|crunch|plank|shrug|face pull|pull[- ]?apart|rear[- ]delt|abduction|adduction|wrist|rope/i
export function restFor(name) {
  const n = name || ''
  if (LIGHT.test(n) && !/press|squat|deadlift/i.test(n)) return 60
  if (HEAVY.test(n)) return 150
  return 90
}

// ── Next-set suggestion from last time ──
export function suggestNext(last, idx, bilateral) {
  if (!last || !last.sets.length) return null
  const ref = last.sets[Math.min(idx, last.sets.length - 1)]
  const w = Number(ref.weight_kg) || 0, r = Number(ref.reps) || 0
  if (!r) return null
  const inc = bilateral ? 2 : 2.5
  if (w > 0 && r >= 12) return { w: Math.round((w + inc) * 10) / 10, r: 8, why: 'You hit 12+ reps, go heavier' }
  return { w, r: r + 1, why: 'Beat last time by 1 rep' }
}

// ── Personal-record check for a freshly logged set ──
export function checkPR(sessions, name, w, r, currentSets) {
  let maxW = 0, maxS = 0, seen = false
  for (const s of (sessions || [])) for (const ex of (s.exercises || [])) {
    if (!sameExercise(ex.name, name)) continue
    for (const st of exSets(ex)) { seen = true; maxW = Math.max(maxW, st.weight_kg || 0); maxS = Math.max(maxS, score(st.weight_kg || 0, st.reps)) }
  }
  if (!seen) return null
  for (const st of (currentSets || [])) { maxW = Math.max(maxW, st.weight || 0); maxS = Math.max(maxS, score(st.weight || 0, st.reps)) }
  if (w > 0 && w > maxW) return { kind: 'weight', text: 'New weight PR - ' + w + ' kg' }
  if (score(w, r) > maxS + 0.01) return { kind: 'e1rm', text: w > 0 ? 'New estimated 1RM PR' : 'New reps PR - ' + r }
  return null
}

// ── Stalled lifts: no improvement over best-before for N+ sessions ──
export function stalledCount(sessions, name) {
  const ser = []
  for (const s of [...(sessions || [])].sort((a, b) => sessDate(a) < sessDate(b) ? -1 : 1)) {
    let best = 0, any = false
    for (const ex of (s.exercises || [])) if (sameExercise(ex.name, name)) for (const st of exSets(ex)) { any = true; best = Math.max(best, score(st.weight_kg || 0, st.reps)) }
    if (any) ser.push(best)
  }
  if (ser.length < 4) return 0
  let n = 0
  for (let i = ser.length - 1; i >= 1; i--) {
    const before = Math.max(...ser.slice(0, i))
    if (ser[i] <= before + 0.01) n++; else break
  }
  return n
}

export function stalledLifts(sessions, minSessions = 3) {
  const names = new Map()
  for (const s of (sessions || [])) for (const ex of (s.exercises || [])) {
    if (!exSets(ex).length) continue
    if (![...names.keys()].some(k => sameExercise(k, ex.name))) names.set(ex.name, true)
  }
  const out = []
  for (const name of names.keys()) { const n = stalledCount(sessions, name); if (n >= minSessions) out.push({ name, n, ...liftDetail(sessions, name) }) }
  return out.sort((a, b) => b.n - a.n)
}

// Best set, heaviest set, last top set and per-session trend for one exercise
export function liftDetail(sessions, name) {
  let best = null, heavy = null, last = null, bestDate = null
  const series = []
  for (const s of [...(sessions || [])].sort((a, b) => sessDate(a) < sessDate(b) ? -1 : 1)) {
    let top = null
    for (const ex of (s.exercises || [])) if (sameExercise(ex.name, name)) for (const st of exSets(ex)) {
      const w = st.weight_kg || 0, r = st.reps, sc = score(w, r)
      if (!top || sc > top.sc) top = { w, r, sc }
      if (!best || sc > best.sc + 0.01) { best = { w, r, sc }; bestDate = sessDate(s) }
      if (!heavy || w > heavy.w || (w === heavy.w && r > heavy.r)) heavy = { w, r }
    }
    if (top) { series.push({ d: sessDate(s), v: Math.round(top.sc * 10) / 10, w: top.w, r: top.r }); last = { w: top.w, r: top.r, date: sessDate(s) } }
  }
  return { best, heavy, last, bestDate, series: series.slice(-14) }
}

// ── Weekly sets per muscle ──
export const TRACKED = [
  ['Chest', 10], ['Back', 10], ['Front Delts', 6], ['Side Delts', 10], ['Rear Delts', 8],
  ['Biceps', 8], ['Triceps', 8], ['Forearms', 6], ['Legs', 12], ['Core', 6],
]
export function mondayOf(d) { const x = new Date(d); x.setHours(12, 0, 0, 0); const k = (x.getDay() + 6) % 7; x.setDate(x.getDate() - k); return x }
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')

export function muscleSets(list) {
  const out = {}
  const names = TRACKED.map(t => t[0])
  for (const s of (list || [])) {
    for (const ex of (s.exercises || [])) {
      const raw = String(ex.muscle || '').split(' › ').pop().trim()
      let m = raw
      if (!names.includes(raw)) { const par = parentOf(raw); if (par && names.includes(par)) m = par }
      out[m] = (out[m] || 0) + exSets(ex).length
    }
  }
  return out
}
export function weeklySets(sessions, monday) {
  const start = iso(monday), endD = new Date(monday); endD.setDate(endD.getDate() + 6); const end = iso(endD)
  return muscleSets((sessions || []).filter(s => { const d = sessDate(s); return d >= start && d <= end }))
}

// ── Consistency ──
export function weekCounts(sessions, weeks = 12) {
  const mon = mondayOf(new Date()), res = []
  for (let i = weeks - 1; i >= 0; i--) {
    const m = new Date(mon); m.setDate(m.getDate() - i * 7)
    const days = []
    for (let d = 0; d < 7; d++) { const x = new Date(m); x.setDate(x.getDate() + d); days.push(iso(x)) }
    const have = new Set((sessions || []).map(sessDate))
    res.push({ monday: iso(m), days: days.map(x => ({ date: x, on: have.has(x) })), count: days.filter(x => have.has(x)).length })
  }
  return res
}
export function goalStreak(weeks, goal) {
  let n = 0
  for (let i = weeks.length - 1; i >= 0; i--) {
    if (weeks[i].count >= goal) n++
    else if (i === weeks.length - 1) continue   // current week still in progress
    else break
  }
  return n
}

// ── Muscle label for an exercise (maps sub-muscles to tracked labels) ──
const TRACKED_NAMES = TRACKED.map(t => t[0])
export function muscleLabel(raw) {
  const r = String(raw || '').split(' › ').pop().trim()
  if (TRACKED_NAMES.includes(r)) return r
  const par = parentOf(r)
  return par && TRACKED_NAMES.includes(par) ? par : r
}
const dayNum = s => Math.floor(new Date(s + 'T12:00:00').getTime() / 86400000)

// days since each tracked muscle was last trained (null = never)
export function recovery(sessions) {
  const last = {}
  for (const s of (sessions || [])) {
    const d = sessDate(s)
    for (const ex of (s.exercises || [])) {
      if (!exSets(ex).length) continue
      const m = muscleLabel(ex.muscle)
      if (!last[m] || d > last[m]) last[m] = d
    }
  }
  const now = dayNum(iso(new Date()))
  return TRACKED_NAMES.map(m => ({ muscle: m, days: last[m] ? now - dayNum(last[m]) : null }))
}

// ── Leg sub-muscles (Quads / Hamstrings / Glutes / Calves) from the muscle tag or the exercise name ──
const LEG_SUBS = ['Quads', 'Hamstrings', 'Glutes', 'Calves']
export function legSubsOf(ex) {
  const raw = String(ex.muscle || '').split(' › ').pop().trim()
  const direct = { Quads: 'Quads', Quadriceps: 'Quads', Hamstrings: 'Hamstrings', Hamstring: 'Hamstrings', Glutes: 'Glutes', Glute: 'Glutes', Calves: 'Calves', Calf: 'Calves', Abductors: 'Glutes', Adductors: 'Quads', 'Hip Flexors': 'Quads' }
  if (direct[raw]) return [direct[raw]]
  const n = String(ex.name || '').toLowerCase()
  if (/calf|calves/.test(n)) return ['Calves']
  if (/leg curl|hamstring|romanian|rdl|stiff[- ]?leg|good morning|nordic/.test(n)) return ['Hamstrings', 'Glutes']
  if (/deadlift/.test(n)) return ['Hamstrings', 'Glutes']
  if (/hip thrust|glute|kickback|abduction|bridge|swing|donkey/.test(n)) return ['Glutes']
  if (/leg extension|sissy|quad/.test(n)) return ['Quads']
  if (/squat|lunge|leg press|hack|step[- ]?up|split/.test(n)) return ['Quads', 'Glutes']
  return []
}
export function legSubRecovery(sessions) {
  const last = {}
  for (const s of (sessions || [])) {
    const d = sessDate(s)
    for (const ex of (s.exercises || [])) {
      if (!exSets(ex).length) continue
      if (muscleLabel(ex.muscle) !== 'Legs' && !legSubsOf(ex).length) continue
      for (const m of legSubsOf(ex)) if (!last[m] || d > last[m]) last[m] = d
    }
  }
  const now = dayNum(iso(new Date()))
  return LEG_SUBS.map(m => ({ muscle: m, days: last[m] ? now - dayNum(last[m]) : null }))
}

export const SPLITS = [
  { key: 'push', name: 'Push day', muscles: ['Chest', 'Front Delts', 'Side Delts', 'Triceps'] },
  { key: 'pull', name: 'Pull day', muscles: ['Back', 'Rear Delts', 'Biceps', 'Forearms'] },
  { key: 'legs', name: 'Leg day', muscles: ['Legs', 'Core'] },
]
export function suggestSession(sessions) {
  const rec = Object.fromEntries(recovery(sessions).map(r => [r.muscle, r.days]))
  let best = null
  for (const sp of SPLITS) {
    const ds = sp.muscles.map(m => rec[m]).filter(d => d !== undefined)
    const days = ds.length && ds.every(d => d === null) ? null : Math.min(...ds.map(d => d === null ? 999 : d))
    const score = days === null ? 999 : days   // days since the MOST recently trained muscle of the split
    if (!best || score > best.score) best = { ...sp, days, score }
  }
  return best
}

// ── Nutrition vs training ──
export function nutritionVsTraining(meals, sessions) {
  const byDay = {}
  for (const m of (meals || [])) {
    const d = m.meal_date; if (!d) continue
    byDay[d] = byDay[d] || { cal: 0, pro: 0 }
    byDay[d].cal += Number(m.total_calories) || 0; byDay[d].pro += Number(m.protein_g) || 0
  }
  const train = new Set((sessions || []).map(sessDate))
  const t = { n: 0, cal: 0, pro: 0 }, r = { n: 0, cal: 0, pro: 0 }
  for (const [d, v] of Object.entries(byDay)) {
    if (v.cal < 300) continue            // ignore barely-logged days
    const g = train.has(d) ? t : r
    g.n++; g.cal += v.cal; g.pro += v.pro
  }
  const avg = g => g.n ? { n: g.n, cal: Math.round(g.cal / g.n), pro: Math.round(g.pro / g.n) } : null
  return { training: avg(t), rest: avg(r) }
}

// ── Plate calculator (kg, per side) ──
export function platesFor(target, bar = 20, plates = [25, 20, 15, 10, 5, 2.5, 1.25]) {
  let side = (target - bar) / 2
  if (!(side > 0)) return { plates: [], total: bar, exact: target === bar }
  const out = []
  for (const p of plates) { while (side + 1e-9 >= p) { out.push(p); side -= p } }
  const total = bar + 2 * out.reduce((a, b) => a + b, 0)
  return { plates: out, total: Math.round(total * 100) / 100, exact: Math.abs(total - target) < 0.01 }
}
