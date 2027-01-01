import { withAuth } from '../../lib/auth'
import { supabaseAdmin } from '../../lib/supabase'

async function handler(req, res) {
  const sb = supabaseAdmin()
  if (req.method === 'GET') {
    const { userId } = req.query
    if (!userId) return res.status(400).json({ error: 'Missing userId' })
    const { data, error } = await sb.from('exercise_notes').select('name_key, note').eq('user_id', userId)
    if (error) return res.status(500).json({ error: error.message })
    const notes = {}; (data || []).forEach(r => { notes[r.name_key] = r.note })
    return res.status(200).json({ notes })
  }
  if (req.method === 'POST') {
    const { userId, nameKey, note } = req.body || {}
    if (!userId || !nameKey) return res.status(400).json({ error: 'Missing fields' })
    const text = String(note || '').trim().slice(0, 300)
    if (!text) {
      await sb.from('exercise_notes').delete().eq('user_id', userId).eq('name_key', nameKey)
      return res.status(200).json({ ok: true })
    }
    const { error } = await sb.from('exercise_notes').upsert({ user_id: userId, name_key: nameKey, note: text, updated_at: new Date().toISOString() }, { onConflict: 'user_id,name_key' })
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ ok: true })
  }
  return res.status(405).json({ error: 'Method not allowed' })
}

export default withAuth(handler)
