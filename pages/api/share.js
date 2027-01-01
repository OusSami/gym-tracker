import { withAuth } from '../../lib/auth'
import { supabaseAdmin } from '../../lib/supabase'

const rand = () => { const c = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 8; i++) s += c[Math.floor(Math.random() * c.length)]; return s }

async function handler(req, res) {
  const sb = supabaseAdmin()
  if (req.method === 'POST') {
    const { userId, name, muscles, exercises, kind, meal } = req.body || {}
    if (kind === 'meal') {
      if (!userId || !meal || !meal.meal_name) return res.status(400).json({ error: 'Nothing to share' })
      const keys = ['total_calories','protein_g','carbs_g','fat_g','fiber_g','sugar_g','saturated_fat_g','cholesterol_mg','sodium_mg','potassium_mg','health_score']
      const m = { meal_name: String(meal.meal_name).slice(0, 100), portion_note: meal.portion_note ? String(meal.portion_note).slice(0, 120) : null, vitamins: meal.vitamins || [], allergens: meal.allergens || [], ingredients: meal.ingredients || null }
      keys.forEach(k => { m[k] = Number(meal[k]) || 0 })
      for (let i = 0; i < 5; i++) {
        const code = rand()
        const { error } = await sb.from('shared_workouts').insert({ code, owner_id: userId, kind: 'meal', name: m.meal_name, meal: m, exercises: [] })
        if (!error) return res.status(200).json({ code })
        if (!/duplicate|unique/i.test(error.message)) return res.status(500).json({ error: error.message })
      }
      return res.status(500).json({ error: 'Try again' })
    }
    if (!userId || !Array.isArray(exercises) || !exercises.length) return res.status(400).json({ error: 'Nothing to share' })
    // keep only what a friend needs: exercise, muscle and planned sets (kg x reps)
    const clean = exercises.slice(0, 30).map(e => ({
      name: String(e.name || '').slice(0, 80), muscle: String(e.muscle || 'Other').slice(0, 40),
      sets: (e.sets || []).slice(0, 12).map(s => ({ weight_kg: Number(s.weight_kg) || 0, reps: parseInt(s.reps) || 0 })).filter(s => s.reps > 0)
    })).filter(e => e.name && e.sets.length)
    if (!clean.length) return res.status(400).json({ error: 'Nothing to share' })
    for (let i = 0; i < 5; i++) {
      const code = rand()
      const { error } = await sb.from('shared_workouts').insert({ code, owner_id: userId, name: String(name || 'Shared workout').slice(0, 60), muscles: muscles || [], exercises: clean })
      if (!error) return res.status(200).json({ code })
      if (!/duplicate|unique/i.test(error.message)) return res.status(500).json({ error: error.message })
    }
    return res.status(500).json({ error: 'Try again' })
  }
  if (req.method === 'GET') {
    const code = String(req.query.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (!code) return res.status(400).json({ error: 'Missing code' })
    const { data } = await sb.from('shared_workouts').select('name,muscles,exercises,kind,meal,created_at').eq('code', code).maybeSingle()
    if (!data) return res.status(404).json({ error: 'This link is not valid anymore' })
    return res.status(200).json({ workout: data })
  }
  return res.status(405).json({ error: 'Method not allowed' })
}
export default withAuth(handler)
