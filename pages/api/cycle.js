import { supabaseAdmin } from '../../lib/supabase'
import { withAuth } from '../../lib/auth'

const isDate = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''))

async function handler(req, res) {
  const sb = supabaseAdmin()
  const userId = req.user.id

  if (req.method === 'GET') {
    const { data, error } = await sb.from('cycle_logs').select('id, start_date, end_date')
      .eq('user_id', userId).order('start_date', { ascending: false }).limit(36)
    if (error) return res.status(500).json({ error: error.message })
    const { data: p } = await sb.from('cycle_prefs').select('qadha_owed, pregnant, due_date').eq('user_id', userId).maybeSingle()
    return res.status(200).json({ logs: data || [], prefs: p || { qadha_owed: 0, pregnant: false, due_date: null } })
  }

  if (req.method === 'POST' && req.body && Array.isArray(req.body.replace)) {   // calendar editor: replace all periods
    const ranges = req.body.replace.slice(0, 60)
    for (const r of ranges) {
      if (!isDate(r.start) || (r.end && (!isDate(r.end) || r.end < r.start))) return res.status(400).json({ error: 'Bad range' })
    }
    const rows = ranges.map(r => ({ user_id: userId, start_date: r.start, end_date: r.end || null }))
    if (rows.length) {
      const { error } = await sb.from('cycle_logs').upsert(rows, { onConflict: 'user_id,start_date' })
      if (error) return res.status(500).json({ error: error.message })
    }
    const keep = rows.map(r => r.start_date)
    let q = sb.from('cycle_logs').delete().eq('user_id', userId)
    if (keep.length) q = q.not('start_date', 'in', '(' + keep.join(',') + ')')
    const { error: dErr } = await q
    if (dErr) return res.status(500).json({ error: dErr.message })
    return res.status(200).json({ ok: true })
  }

  if (req.method === 'POST') {            // period started (optionally with an end date)
    const { startDate, endDate } = req.body || {}
    if (!isDate(startDate)) return res.status(400).json({ error: 'Bad date' })
    if (endDate && (!isDate(endDate) || endDate < startDate)) return res.status(400).json({ error: 'Bad end date' })
    const row = { user_id: userId, start_date: startDate }
    if (endDate) row.end_date = endDate
    const { error } = await sb.from('cycle_logs').upsert(row, { onConflict: 'user_id,start_date' })
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ ok: true })
  }

  if (req.method === 'PATCH') {           // period ended
    const { id, endDate } = req.body || {}
    if (!id || !isDate(endDate)) return res.status(400).json({ error: 'Bad request' })
    const { error } = await sb.from('cycle_logs').update({ end_date: endDate }).eq('id', id).eq('user_id', userId)
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ ok: true })
  }

  if (req.method === 'PUT') {             // preferences: make-up fasts, pregnancy mode
    const b = req.body || {}
    const row = { user_id: userId, updated_at: new Date().toISOString() }
    if (b.qadha_owed !== undefined) row.qadha_owed = Math.max(0, Math.min(400, parseInt(b.qadha_owed) || 0))
    if (b.pregnant !== undefined) row.pregnant = !!b.pregnant
    if (b.due_date !== undefined) {
      if (b.due_date && !isDate(b.due_date)) return res.status(400).json({ error: 'Bad due date' })
      row.due_date = b.due_date || null
    }
    for (const k of ['nifas_start', 'nifas_end']) {
      if (b[k] !== undefined) {
        if (b[k] && !isDate(b[k])) return res.status(400).json({ error: 'Bad date' })
        row[k] = b[k] || null
      }
    }
    const { error } = await sb.from('cycle_prefs').upsert(row, { onConflict: 'user_id' })
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ ok: true })
  }

  if (req.method === 'DELETE') {
    const { id } = req.body || {}
    if (!id) return res.status(400).json({ error: 'Bad request' })
    await sb.from('cycle_logs').delete().eq('id', id).eq('user_id', userId)
    return res.status(200).json({ ok: true })
  }

  return res.status(405).json({ error: 'Method not allowed' })
}

export default withAuth(handler)
