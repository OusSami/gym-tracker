import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { hm, sleepStats } from '../lib/sleep'

export default function SleepHomeCard() {
  const router = useRouter()
  const [logs, setLogs] = useState(null)
  useEffect(() => { fetch('/api/sleep').then(r => r.json()).then(d => setLogs(d.logs || [])).catch(() => setLogs([])) }, [])
  if (logs === null) return null
  const st = sleepStats(logs)
  const today = new Date().toLocaleDateString('en-CA')
  const logged = !!(st.last && st.last.sleep_date === today)
  return (
    <div onClick={() => router.push('/sleep')} className="sleep-card" style={{ display: 'flex', alignItems: 'center', gap: 14, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16, padding: '14px 16px', marginBottom: 12, cursor: 'pointer' }}>
      <div style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(var(--accent-rgb),0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem' }}>😴</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: '.9rem' }}>{st.last ? 'Sleep: ' + hm(st.last.minutes) : 'Track your sleep'}</div>
        <div style={{ fontSize: '.74rem', color: 'rgba(255,255,255,0.65)', marginTop: 2 }}>{st.avg != null ? '7-day average ' + hm(st.avg) : 'Log last night in 10 seconds'}</div>
      </div>
      <span style={{ fontSize: '.75rem', fontWeight: 800, padding: '7px 14px', borderRadius: 20, background: logged ? 'rgba(255,255,255,0.1)' : 'var(--accent)', color: logged ? '#fff' : '#000' }}>{logged ? 'Add' : 'Log'}</span>
    </div>
  )
}
