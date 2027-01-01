// Matches exercise names so "DB Bench Press" / "Dumbbell Bench Presses" count as ONE exercise.
import { MUSCLE_TREE, normalizeMuscle } from './muscles'

const SYN = { db:'dumbbell', dumbbells:'dumbbell', dumbell:'dumbbell', bb:'barbell', barbells:'barbell', ez:'ez', 'e-z':'ez',
  flies:'fly', flys:'fly', flyes:'fly', flye:'fly', raises:'raise', presses:'press', curls:'curl', extensions:'extension',
  rows:'row', squats:'squat', lunges:'lunge', dips:'dip', crunches:'crunch', pulldowns:'pulldown', pushdowns:'pushdown',
  deadlifts:'deadlift', shrugs:'shrug', kickbacks:'kickback', pullups:'pullup', chinups:'chinup', pushups:'pushup',
  lateral:'lateral', laterals:'lateral', machines:'machine', cables:'cable', bands:'band', lever:'machine', plate:'plate' }
const FILLER = new Set(['the','a','an','with','on','exercise','using','of','and','to','for','in'])
const EQUIP = new Set(['barbell','dumbbell','cable','machine','smith','ez','band','kettlebell','bodyweight','trx','plate'])
const MODS = new Set(['incline','decline','flat','close','wide','reverse','single','one','seated','standing','lying','overhead','hammer',
  'preacher','front','rear','lateral','sumo','romanian','stiff','bulgarian','hack','goblet','neutral','underhand','overhand','narrow',
  'assisted','bent','upright','concentration','skull','crusher','leg','arm','face','t','bar','landmine','pendlay','cuban','zottman','spider','drag','pause','jm'])

const tokens = name => {
  let s = String(name || '').toLowerCase().replace(/pull[\s-]?down/g,'pulldown').replace(/push[\s-]?down/g,'pushdown')
    .replace(/pull[\s-]?up/g,'pullup').replace(/chin[\s-]?up/g,'chinup').replace(/push[\s-]?up/g,'pushup')
    .replace(/[^a-z0-9\s]/g,' ')
  const out = []
  s.split(/\s+/).filter(Boolean).forEach(t => {
    t = SYN[t] || t
    if (FILLER.has(t)) return
    if (t.length > 3 && t.endsWith('s') && !t.endsWith('ss') && !SYN[t]) t = t.slice(0,-1)
    out.push(t)
  })
  return out
}
export const nameKey = name => [...new Set(tokens(name))].sort().join(' ')

const parts = name => {
  const t = [...new Set(tokens(name))]
  return { all: new Set(t), eq: new Set(t.filter(x => EQUIP.has(x))), mod: new Set(t.filter(x => MODS.has(x))), core: new Set(t.filter(x => !EQUIP.has(x) && !MODS.has(x))) }
}
const sameSet = (a, b) => a.size === b.size && [...a].every(x => b.has(x))

// true when two names are the same exercise
export const sameExercise = (a, b) => {
  const ka = nameKey(a), kb = nameKey(b)
  if (!ka || !kb) return false
  if (ka === kb) return true
  const A = parts(a), B = parts(b)
  if (A.eq.size && B.eq.size && !sameSet(A.eq, B.eq)) return false   // barbell vs dumbbell = different
  if (!sameSet(A.mod, B.mod)) return false                            // incline vs flat = different
  if (!A.core.size || !B.core.size) return false
  const inter = [...A.core].filter(x => B.core.has(x)).length
  const union = new Set([...A.core, ...B.core]).size
  return inter / union >= 0.67
}

// pool: [{name, muscle?}] -> first entry that is the same exercise, else null
export const findMatch = (name, pool) => (pool || []).find(p => sameExercise(name, p.name)) || null

// Merge duplicate names inside past sessions: most-used spelling becomes the display name
export function canonicalizeSessions(sessions) {
  const counts = {}
  ;(sessions || []).forEach(s => (s.exercises || []).forEach(ex => { if (ex.name) counts[ex.name] = (counts[ex.name] || 0) + (ex.sets?.length || 1) }))
  const names = Object.keys(counts).sort((a, b) => counts[b] - counts[a])
  const canon = {}
  const reps = []
  names.forEach(n => {
    const hit = reps.find(r => sameExercise(n, r))
    if (hit) canon[n] = hit; else { reps.push(n); canon[n] = n }
  })
  return (sessions || []).map(s => ({ ...s, exercises: (s.exercises || []).map(ex => (ex.name && canon[ex.name] !== ex.name) ? { ...ex, name: canon[ex.name] } : ex) }))
}

// ── Muscle matching (works for groups AND sub-muscles) ──
export const parentOf = m => {
  if (!m) return null
  const x = normalizeMuscle(String(m).split(' › ').pop())
  if (MUSCLE_TREE[x]) return x
  const hit = Object.entries(MUSCLE_TREE).find(([, v]) => v.subs.includes(x))
  return hit ? hit[0] : null
}
export const exerciseMatchesMuscles = (exMuscle, selected) => {
  if (!selected || !selected.length) return true
  const em = normalizeMuscle(String(exMuscle || '').split(' › ').pop())
  const eg = parentOf(em)
  return selected.some(sel => {
    const s = normalizeMuscle(sel)
    if (MUSCLE_TREE[s]) return eg === s              // whole group selected
    if (em === s) return true                         // exact sub-muscle
    return !!MUSCLE_TREE[em] && eg === parentOf(s)    // logged at group level -> still offer it
  })
}

// ── Past-session helpers ──
const labelSet = ms => new Set((ms || []).map(m => normalizeMuscle(String(m).split(' › ').pop())))
const groupSet = ms => new Set((ms || []).map(parentOf).filter(Boolean))
const eqSet = (a, b) => a.size === b.size && [...a].every(x => b.has(x))

// Latest sessions that trained the same kind of muscles (Pull -> Pull, Chest -> Chest)
export function similarSessions(sessions, muscles, n = 2) {
  if (!muscles || !muscles.length) return []
  const cl = labelSet(muscles), cg = groupSet(muscles)
  return (sessions || []).filter(s => {
    if (!(s.exercises || []).some(e => e.sets && e.sets.length)) return false
    const sl = labelSet(s.muscles_trained), sg = groupSet(s.muscles_trained)
    if (!eqSet(cg, sg)) return false
    const inter = [...cl].filter(x => sl.has(x)).length
    return inter / new Set([...cl, ...sl]).size >= 0.5
  }).slice(0, n)
}

// Sets from the most recent session where this exercise was done
export function lastTimeSets(sessions, name) {
  for (const s of (sessions || [])) {
    const ex = (s.exercises || []).find(e => e.sets && e.sets.length && sameExercise(e.name, name))
    if (ex) {
      const sets = [...ex.sets].sort((a, b) => (a.set_number || 0) - (b.set_number || 0))
      return { date: s.session_date || (s.created_at || '').split('T')[0], sets }
    }
  }
  return null
}
