import { supabaseAdmin } from './supabase'
// Extra instruction for AI reports so they speak to a woman in a warm, respectful voice
export async function toneFor(userId) {
  try {
    const { data } = await supabaseAdmin().from('profiles').select('sex').eq('id', userId).maybeSingle()
    if (data && data.sex === 'female') {
      return 'IMPORTANT: The user is a woman (likely a Muslim woman). Speak to her directly in a warm, kind, encouraging and respectful voice, using feminine framing. Be modest and never body-shame or push extreme dieting. No slang. Where relevant, remember that energy, hunger and recovery can change across the menstrual cycle, and be gentle on those days.'
    }
  } catch (e) {}
  return ''
}
