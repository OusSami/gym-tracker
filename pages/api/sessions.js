import { withAuth } from '../../lib/auth'
import { supabaseAdmin } from '../../lib/supabase'
export const config = { api: { bodyParser: { sizeLimit: '15mb' } } }


// Make sure every session / exercise / set id in the request belongs to the logged-in user
async function ownershipOk(sb, req) {
  const uid = req.user.id
  const b = (req.body && typeof req.body === 'object') ? req.body : {}
  const q = req.query || {}
  const sessIds = new Set(), exIds = new Set(), setIds = new Set()
  if (q.sessionId) sessIds.add(q.sessionId)
  if (b.sessionId) sessIds.add(b.sessionId)
  if (b.exerciseId) exIds.add(b.exerciseId)
  if (b.set && b.set.id) setIds.add(b.set.id)
  if (b.id) {
    if (['session', 'photo', 'muscles', 'session_duration'].includes(b.type)) sessIds.add(b.id)
    else if (['exercise', 'exercise_image', 'move_exercise'].includes(b.type)) exIds.add(b.id)
    else if (b.type === 'set') setIds.add(b.id)
  }
  const sessOwned = async ids => {
    if (!ids.length) return true
    const { data } = await sb.from('sessions').select('id').in('id', ids).eq('user_id', uid)
    return (data || []).length === new Set(ids).size
  }
  if (!(await sessOwned([...sessIds]))) return false
  const exList = [...exIds]
  const setList = [...setIds]
  if (setList.length) {
    const { data: ss } = await sb.from('sets').select('id, exercise_id').in('id', setList)
    if (!ss || ss.length !== setList.length) return false
    ss.forEach(x => exIds.add(x.exercise_id))
  }
  const allEx = [...exIds]
  if (allEx.length) {
    const { data: es } = await sb.from('exercises').select('id, session_id').in('id', allEx)
    if (!es || es.length !== allEx.length) return false
    if (!(await sessOwned([...new Set(es.map(e => e.session_id))]))) return false
  }
  return true
}

async function handler(req, res) {
  const sb = supabaseAdmin()
  if (!(await ownershipOk(sb, req))) return res.status(403).json({ error: 'Not allowed' })

  // ── GET ──
  if (req.method === 'GET') {
    const { userId, sessionId } = req.query
    if (sessionId) {
      const { data, error } = await sb.from('sessions').select('*, exercises(*, sets(*))').eq('id', sessionId).single()
      if (error) return res.status(500).json({ error: error.message })
      return res.status(200).json({ session: data })
    }
    if (!userId) return res.status(400).json({ error: 'Missing userId' })
    if (req.query.trash) {
      const cutoff = new Date(Date.now() - 30*86400000).toISOString()
      await sb.from('session_trash').delete().eq('user_id', userId).lt('deleted_at', cutoff)
      const { data, error } = await sb.from('session_trash').select('id, original_id, session_date, muscles, deleted_at, snapshot')
        .eq('user_id', userId).order('deleted_at', { ascending: false })
      if (error) return res.status(500).json({ error: error.message })
      return res.status(200).json({ trash: (data||[]).map(t => ({ id:t.id, session_date:t.session_date, muscles:t.muscles, deleted_at:t.deleted_at,
        exercises:(t.snapshot.exercises||[]).length, sets:(t.snapshot.exercises||[]).reduce((a,e)=>a+(e.sets||[]).length,0) })) })
    }
    const { data, error } = await sb.from('sessions').select('*, exercises(*, sets(*))')
      .eq('user_id', userId).order('session_date', { ascending: false }).order('created_at', { ascending: false })
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ sessions: data })
  }

  // ── POST: create session immediately (called at session start) ──
  if (req.method === 'POST' && !(req.body && req.body.restoreTrashId)) {
    const { userId, muscles, imageBase64, imageMime, exercises, sessionDate, sessionDuration, createOnly } = req.body
    if (!userId) return res.status(400).json({ error: 'Missing userId' })

    // If createOnly=true, just create an empty session shell and return the ID
    if (createOnly) {
      const { data: session, error } = await sb.from('sessions')
        .insert({ user_id: userId, muscles_trained: muscles||[], image_url: null,
          session_date: sessionDate || new Date().toISOString().split('T')[0], duration_seconds: 0 })
        .select().single()
      if (error) return res.status(500).json({ error: error.message })
      return res.status(200).json({ sessionId: session.id })
    }

    // Full save at end. If a partial live session exists (offline sync), replace it.
    if (req.body.replaceSessionId) {
      const rid = req.body.replaceSessionId
      const { data: own } = await sb.from('sessions').select('id').eq('id', rid).eq('user_id', userId).maybeSingle()
      if (own) {
        const { data: exs } = await sb.from('exercises').select('id').eq('session_id', rid)
        const ids = (exs || []).map(e => e.id)
        if (ids.length) await sb.from('sets').delete().in('exercise_id', ids)
        await sb.from('exercises').delete().eq('session_id', rid)
        await sb.from('sessions').delete().eq('id', rid)
      }
    }

    let imageUrl = null
    if (imageBase64) {
      const buffer = Buffer.from(imageBase64, 'base64')
      const ext = (imageMime || 'image/jpeg').split('/')[1]
      const path = `${userId}/${Date.now()}.${ext}`
      const { error: uploadError } = await sb.storage.from('workout-photos').upload(path, buffer, { contentType: imageMime || 'image/jpeg' })
      if (!uploadError) {
        const { data: urlData } = sb.storage.from('workout-photos').getPublicUrl(path)
        imageUrl = urlData.publicUrl
      }
    }

    const { data: session, error: sessErr } = await sb.from('sessions')
      .insert({ user_id: userId, muscles_trained: muscles, image_url: imageUrl,
        session_date: sessionDate || new Date().toISOString().split('T')[0], duration_seconds: sessionDuration || 0,
        warmup_duration_seconds: req.body.warmupDuration || 0, warmup_skipped: req.body.warmupSkipped || false,
        warmup_exercises: req.body.warmupExercises || [], stretch_exercises: req.body.stretchExercises || [],
        stretch_duration_seconds: req.body.stretchDuration || 0, stretch_skipped: req.body.stretchSkipped || false })
      .select().single()
    if (sessErr) return res.status(500).json({ error: sessErr.message })

    for (const ex of (exercises||[])) {
      const { data: exRow, error: exErr } = await sb.from('exercises')
        .insert({ session_id: session.id, name: ex.name, muscle: ex.muscle, duration_seconds: ex.duration || 0 })
        .select().single()
      if (exErr) continue
      if (ex.sets?.length) {
        await sb.from('sets').insert(ex.sets.map((s, i) => ({
          exercise_id: exRow.id, set_number: i + 1, weight_kg: s.weight, reps: s.reps, duration_seconds: s.duration || 0
        })))
      }
    }
    return res.status(200).json({ sessionId: session.id })
  }

  // ── POST restore from trash ──
  if (req.method === 'POST' && req.body && req.body.restoreTrashId) {
    const { restoreTrashId, userId } = req.body
    const { data: t } = await sb.from('session_trash').select('*').eq('id', restoreTrashId).eq('user_id', userId).single()
    if (!t) return res.status(404).json({ error: 'Not found' })
    const { exercises = [], ...sess } = t.snapshot
    const { error: sErr } = await sb.from('sessions').insert(sess)
    if (sErr) return res.status(500).json({ error: sErr.message })
    for (const ex of exercises) {
      const { sets = [], ...exRow } = ex
      const { error: eErr } = await sb.from('exercises').insert(exRow)
      if (eErr) continue
      if (sets.length) await sb.from('sets').insert(sets)
    }
    await sb.from('session_trash').delete().eq('id', restoreTrashId)
    return res.status(200).json({ ok: true, sessionId: sess.id })
  }

  // ── PUT: real-time updates during a session ──
  if (req.method === 'PUT') {
    const { type, sessionId, exercise, set: setData, exerciseId, muscles, duration } = req.body

    // Update session metadata (muscles, duration)
    if (type === 'update_session') {
      const { warmupDuration, warmupSkipped, warmupExercises, stretchDuration, stretchSkipped, stretchExercises } = req.body
      const updates = {}
      if (muscles) updates.muscles_trained = muscles
      if (duration !== undefined) updates.duration_seconds = duration
      if (warmupDuration !== undefined) updates.warmup_duration_seconds = warmupDuration||0
      if (warmupSkipped !== undefined) updates.warmup_skipped = warmupSkipped||false
      if (stretchDuration !== undefined) updates.stretch_duration_seconds = stretchDuration||0
      if (stretchSkipped !== undefined) updates.stretch_skipped = stretchSkipped||false
      if (warmupExercises !== undefined) updates.warmup_exercises = warmupExercises||[]
      if (stretchExercises !== undefined) updates.stretch_exercises = stretchExercises||[]
      const { error } = await sb.from('sessions').update(updates).eq('id', sessionId)
      if (error) return res.status(500).json({ error: error.message })
      return res.status(200).json({ ok: true })
    }

    // Add exercise to live session
    if (type === 'add_exercise') {
      // Deduplicate: if same exercise name was added in last 10 seconds, return existing
      const tenSecsAgo = new Date(Date.now() - 10000).toISOString()
      const { data: recent } = await sb.from('exercises')
        .select('*').eq('session_id', sessionId).eq('name', exercise.name)
        .gte('created_at', tenSecsAgo).order('created_at', { ascending: false }).limit(1)
      if (recent?.length) return res.status(200).json({ exercise: recent[0] })
      const { data: exRow, error: exErr } = await sb.from('exercises')
        .insert({ session_id: sessionId, name: exercise.name, muscle: exercise.muscle, duration_seconds: 0 })
        .select().single()
      if (exErr) return res.status(500).json({ error: exErr.message })
      return res.status(200).json({ exercise: exRow })
    }

    // Add set to exercise in live session
    if (type === 'add_set') {
      const { data: existing } = await sb.from('sets').select('set_number')
        .eq('exercise_id', exerciseId).order('set_number', { ascending: false }).limit(1)
      const nextNum = (existing?.[0]?.set_number || 0) + 1
      const { data: newSet, error } = await sb.from('sets')
        .insert({ exercise_id: exerciseId, set_number: nextNum, weight_kg: setData.weight_kg, reps: setData.reps, duration_seconds: setData.duration || 0 })
        .select().single()
      if (error) return res.status(500).json({ error: error.message })
      return res.status(200).json({ set: newSet })
    }

    // Delete set
    if (type === 'delete_set') {
      const { error } = await sb.from('sets').delete().eq('id', setData.id)
      if (error) return res.status(500).json({ error: error.message })
      return res.status(200).json({ ok: true })
    }


    // Batch-save all sets for an exercise (safety net at exercise finish)
    if (type === 'batch_sets') {
      const { sets } = req.body
      if (!sets?.length || !exerciseId) return res.status(400).json({ error: 'Missing sets or exerciseId' })
      // Delete existing sets for this exercise and re-insert all
      // This is idempotent: safe to call multiple times
      await sb.from('sets').delete().eq('exercise_id', exerciseId)
      const toInsert = sets.map((s, i) => ({
        exercise_id: exerciseId,
        set_number: s.set_number || i + 1,
        weight_kg: parseFloat(s.weight_kg) || 0,
        reps: parseInt(s.reps) || 0,
        duration_seconds: s.duration || 0,
        total_duration_seconds: s.total_duration || 0,
      }))
      const { error } = await sb.from('sets').insert(toInsert)
      if (error) return res.status(500).json({ error: error.message })
      return res.status(200).json({ ok: true, count: toInsert.length })
    }

    // Update session ai_report
    if (type === 'update_report') {
      const { error } = await sb.from('sessions').update({ ai_report: setData.report }).eq('id', sessionId)
      if (error) return res.status(500).json({ error: error.message })
      return res.status(200).json({ ok: true })
    }

    if (type === 'update_muscles') {
      const { error } = await sb.from('sessions').update({ muscles_trained: muscles }).eq('id', sessionId)
      if (error) return res.status(500).json({ error: error.message })
      return res.status(200).json({ ok: true })
    }
  }

  // ── PATCH: edit existing data ──
  if (req.method === 'PATCH') {
    const { type, id, ...fields } = req.body
    if (type === 'set') {
      const { error } = await sb.from('sets').update({ weight_kg: fields.weight_kg, reps: fields.reps }).eq('id', id)
      if (error) return res.status(500).json({ error: error.message })
    } else if (type === 'session') {
      const updates = {}
      if (fields.session_date) updates.session_date = fields.session_date
      if (fields.muscles_trained) updates.muscles_trained = fields.muscles_trained
      if (fields.duration_seconds !== undefined) updates.duration_seconds = fields.duration_seconds
      const { error } = await sb.from('sessions').update(updates).eq('id', id)
      if (error) return res.status(500).json({ error: error.message })
    } else if (type === 'exercise_image') {
      const { error } = await sb.from('exercises').update({ image_hidden: fields.hidden }).eq('id', id)
      if (error) return res.status(500).json({ error: error.message })
    } else if (type === 'exercise') {
      // Rename exercise and/or change muscle group
      const updates = {}
      if (fields.name) updates.name = fields.name
      if (fields.muscle) updates.muscle = fields.muscle
      if (fields.duration_seconds !== undefined) updates.duration_seconds = fields.duration_seconds
      const { error } = await sb.from('exercises').update(updates).eq('id', id)
      if (error) return res.status(500).json({ error: error.message })
    } else if (type === 'move_exercise') {
      const { sessionId: targetSession } = req.body
      const { error } = await sb.from('exercises').update({ session_id: targetSession }).eq('id', id)
      if (error) return res.status(500).json({ error: error.message })
    } else if (type === 'muscles') {
      // Update session muscles_trained
      const { muscles } = req.body
      const { error } = await sb.from('sessions').update({ muscles_trained: muscles }).eq('id', id)
      if (error) return res.status(500).json({ error: error.message })
    } else if (type === 'session_duration') {
      const updates = {}
      if (fields.duration_seconds !== undefined) updates.duration_seconds = parseInt(fields.duration_seconds)
      if (fields.session_date) updates.session_date = fields.session_date
      // Store actual timestamps for reminder/analytics use
      if (fields.session_date && fields.startTime) {
        updates.started_at = new Date(fields.session_date + 'T' + fields.startTime + ':00').toISOString()
      }
      if (fields.session_date && fields.endTime) {
        updates.finished_at = new Date(fields.session_date + 'T' + fields.endTime + ':00').toISOString()
      }
      const { error } = await sb.from('sessions').update(updates).eq('id', id)
      if (error) return res.status(500).json({ error: error.message })
    }
    return res.status(200).json({ ok: true })
  }

  // ── DELETE ──
  if (req.method === 'DELETE') {
    const { type, id } = req.body
    if (type === 'set') {
      await sb.from('sets').delete().eq('id', id)
    } else if (type === 'photo') {
      const { data: s } = await sb.from('sessions').select('image_url').eq('id', id).single()
      if (s?.image_url) {
        const path = s.image_url.split('/workout-photos/')[1]
        if (path) await sb.storage.from('workout-photos').remove([path])
      }
      await sb.from('sessions').update({ image_url: null }).eq('id', id)
    } else if (type === 'session') {
      // Move to trash first (restorable for 30 days), then delete
      const { data: full } = await sb.from('sessions').select('*, exercises(*, sets(*))').eq('id', id).single()
      if (full) {
        const { error: tErr } = await sb.from('session_trash').insert({
          user_id: full.user_id, original_id: full.id, session_date: full.session_date,
          muscles: full.muscles_trained || [], snapshot: full })
        if (tErr) return res.status(500).json({ error: 'Could not save to trash: ' + tErr.message })
      }
      await sb.from('sessions').delete().eq('id', id)
    } else if (type === 'exercise') {
      await sb.from('exercises').delete().eq('id', id)
    }
    return res.status(200).json({ ok: true })
  }

  return res.status(405).json({ error: 'Method not allowed' })
}

export default withAuth(handler)
