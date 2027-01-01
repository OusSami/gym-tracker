import { muscleLabel, legSubsOf } from './insights'

const sessDate = s => s.session_date || (s.created_at || '').split('T')[0]
const dn = s => Math.floor(new Date(s + 'T12:00:00').getTime() / 86400000)
const todayN = () => { const d = new Date(); return dn(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')) }

// Zoom groups. "bands" split one muscle into parts by position (y = top to bottom, x = inner to outer).
export const GROUPS = {
  chest: { label: 'Chest', parts: ['Chest'], parents: ['Chest'], train: ['Chest'], bands: [
    { key: 'Upper', n: 'Upper chest', y: [0, .36] }, { key: 'Mid', n: 'Mid chest', y: [.36, .7] }, { key: 'Lower', n: 'Lower chest', y: [.7, 1] }] },
  shoulders: { label: 'Shoulders', parts: ['Front Delts', 'Side Delts', 'Rear Delts'], parents: ['Front Delts', 'Side Delts', 'Rear Delts'], train: ['Front Delts', 'Side Delts', 'Rear Delts'], partSubs: true },
  biceps: { label: 'Biceps', parts: ['Biceps'], parents: ['Biceps'], train: ['Biceps'], bands: [
    { key: 'Short', n: 'Short head', x: [0, .5], y: [0, .72] }, { key: 'Long', n: 'Long head', x: [.5, 1], y: [0, .72] }, { key: 'Brach', n: 'Brachialis', y: [.72, 1] }] },
  triceps: { label: 'Triceps', parts: ['Triceps'], parents: ['Triceps'], train: ['Triceps'], bands: [
    { key: 'Long', n: 'Long head', x: [0, .5] }, { key: 'Lateral', n: 'Lateral head', x: [.5, 1] }, { key: 'Medial', n: 'Medial head', x: [.25, .75], y: [.55, 1] }] },
  back: { label: 'Back', parts: ['Back'], parents: ['Back'], train: ['Back'], bands: [
    { key: 'UpperBack', n: 'Upper back and traps', y: [0, .4] }, { key: 'Lats', n: 'Lats', x: [.4, 1], y: [.4, 1] }, { key: 'LowerBack', n: 'Mid and lower back', x: [0, .4], y: [.4, 1] }] },
  forearms: { label: 'Forearms', parts: ['Forearms'], parents: ['Forearms'], train: ['Forearms'], bands: [
    { key: 'Flexors', n: 'Flexors', view: 'front' }, { key: 'Extensors', n: 'Extensors', view: 'back' }] },
  core: { label: 'Core', parts: ['Core'], parents: ['Core'], train: ['Core'], bands: [
    { key: 'Abs', n: 'Abs', x: [0, .55], view: 'front' }, { key: 'Obliques', n: 'Obliques', x: [.55, 1], view: 'front' }] },
  legs: { label: 'Legs', parts: ['Quads', 'Glutes', 'Hamstrings', 'Calves'], parents: ['Legs'], train: ['Legs'], partSubs: true },
}
export const PART2GROUP = {}
Object.entries(GROUPS).forEach(([k, g]) => g.parts.forEach(p => { PART2GROUP[p] = k }))

// Which part(s) of a muscle an exercise works, from its tag or its name.
function classify(gk, ex) {
  const n = String(ex.name || '').toLowerCase(), tag = String(ex.muscle || '').toLowerCase()
  switch (gk) {
    case 'chest':
      if (/upper/.test(tag) || /incline|upper chest|low[- ]to[- ]high/.test(n)) return ['Upper']
      if (/lower/.test(tag) || /decline|dip|lower chest|high[- ]to[- ]low/.test(n)) return ['Lower']
      return ['Mid']
    case 'shoulders': return [muscleLabel(ex.muscle)]
    case 'legs': return legSubsOf(ex)
    case 'biceps': {
      if (/hammer|reverse curl|brachialis|zottman/.test(n)) return ['Brach', 'Long']
      if (/incline|drag|bayesian|behind|long head/.test(n)) return ['Long']
      if (/preacher|concentration|spider|close[- ]grip|short head|scott/.test(n)) return ['Short']
      return ['Long', 'Short']
    }
    case 'triceps': {
      const r = []
      if (/overhead|french|skull|lying|long head/.test(n)) r.push('Long')
      if (/pushdown|push[- ]down|dip|close[- ]grip|kickback|lateral|diamond/.test(n)) r.push('Lateral')
      if (/rope|reverse|pushdown|push[- ]down|kickback|diamond|medial/.test(n)) r.push('Medial')
      return r.length ? r : ['Long', 'Lateral', 'Medial']
    }
    case 'back': {
      const r = []
      if (/shrug|face pull|rear|trap|reverse fly|t-bar|row|rack pull/.test(n)) r.push('UpperBack')
      if (/pulldown|pull[- ]?up|chin|lat |pullover|straight[- ]arm|row/.test(n)) r.push('Lats')
      if (/deadlift|hyperextension|back extension|good morning|superman|rack pull|row/.test(n)) r.push('LowerBack')
      return r.length ? r : ['Lats']
    }
    case 'forearms':
      if (/reverse wrist|reverse curl|extensor/.test(n)) return ['Extensors']
      if (/wrist curl|farmer|grip|hang/.test(n)) return ['Flexors']
      return ['Flexors', 'Extensors']
    case 'core':
      if (/oblique|twist|woodchop|side bend|russian/.test(n)) return ['Obliques']
      return ['Abs']
    default: return []
  }
}

export function groupDetail(sessions, gk) {
  const g = GROUPS[gk], now = todayN()
  const subs = {}, exs = {}
  let last = null, sets7 = 0
  for (const s of (sessions || [])) {
    const age = now - dn(sessDate(s))
    for (const ex of (s.exercises || [])) {
      const sets = (ex.sets || []).filter(x => x.reps > 0)
      if (!sets.length) continue
      const lab = muscleLabel(ex.muscle), tag = String(ex.muscle || '').toLowerCase()
      const inGroup = g.parents.includes(lab) || g.parents.some(p => tag.includes(p.toLowerCase())) || (gk === 'legs' && legSubsOf(ex).length > 0)
      if (!inGroup) continue
      if (last === null || age < last) last = age
      if (age >= 0 && age < 7) sets7 += sets.length
      for (const k of classify(gk, ex)) {
        const o = subs[k] || (subs[k] = { days: null, sets7: 0 })
        if (o.days === null || age < o.days) o.days = age
        if (age >= 0 && age < 7) o.sets7 += sets.length
      }
      const e = exs[ex.name] || (exs[ex.name] = { name: ex.name, raw: ex.muscle, count: 0, age: 1e9, top: '' })
      e.count++
      if (age < e.age) { e.age = age; e.top = sets.slice(0, 4).map(x => ((x.weight_kg || x.weight) > 0 ? (x.weight_kg || x.weight) + 'kg' : 'BW') + ' × ' + x.reps).join(' · ') }
    }
  }
  const exercises = Object.values(exs).sort((a, b) => b.count - a.count || a.age - b.age).slice(0, 8)
  return { days: last, sets7, subs, exercises }
}
