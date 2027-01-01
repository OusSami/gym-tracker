import { withAuth } from '../../lib/auth'
import { supabaseAdmin } from '../../lib/supabase'

const T = /^([01]\d|2[0-3]):[0-5]\d$/
async function handler(req, res) {
  const sb = supabaseAdmin()
  const uid = req.user.id
  if (req.method === 'GET') {
    const since = new Date(Date.now() - Math.min(730, parseInt(req.query.days) || 45) * 86400000).toISOString().slice(0, 10)
    const { data, error } = await sb.from('sleep_logs').select('*').eq('user_id', uid).gte('sleep_date', since).order('sleep_date', { ascending: false })
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ logs: data || [] })
  }
  if (req.method === 'POST') {
    const { date, bed, wake, quality, kind } = req.body || {}
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !T.test(bed || '') || !T.test(wake || '')) return res.status(400).json({ error: 'Bad input' })
    const m = t => +t.slice(0, 2) * 60 + +t.slice(3)
    let minutes = m(wake) - m(bed); if (minutes <= 0) minutes += 1440
    const q = quality >= 1 && quality <= 5 ? Math.round(quality) : null
    const k = kind === 'nap' ? 'nap' : 'night'
    const dup = await sb.from('sleep_logs').select('id').eq('user_id', uid).eq('sleep_date', date).eq('bed_time', bed).eq('wake_time', wake).limit(1)
    if (dup.data && dup.data.length) return res.status(200).json({ ok: true, minutes })
    const { error } = await sb.from('sleep_logs').insert({ user_id: uid, sleep_date: date, bed_time: bed, wake_time: wake, minutes, quality: q, kind: k })
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ ok: true, minutes })
  }
  if (req.method === 'DELETE') {
    const { id } = req.body || {}
    if (id) await sb.from('sleep_logs').delete().eq('user_id', uid).eq('id', id)
    return res.status(200).json({ ok: true })
  }
  res.status(405).end()
}
export default withAuth(handler)
