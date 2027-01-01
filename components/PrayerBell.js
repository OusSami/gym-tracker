import { useEffect, useState } from 'react'
import { notifyOn, notifySupported, enableNotify, disableNotify } from '../lib/prayerNotify'

export default function PrayerBell({ color = '#fff' }) {
  const [on, setOn] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => { setOn(notifyOn()) }, [])
  if (!notifySupported()) return null
  const toggle = async e => {
    e.stopPropagation()
    if (on) { disableNotify(); setOn(false); setMsg(''); return }
    const r = await enableNotify()
    if (r === 'on') { setOn(true); setMsg('Reminders on') } else setMsg(r === 'denied' ? 'Notifications are blocked in your phone settings' : 'Not supported on this device')
  }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      {msg && <span style={{ fontSize: '.62rem', opacity: .8, color }}>{msg}</span>}
      <button onClick={toggle} aria-label="Prayer reminders" style={{ border: 'none', cursor: 'pointer', width: 30, height: 30, borderRadius: '50%', background: on ? '#f0c36a' : 'rgba(255,255,255,0.14)', color: on ? '#2a1a00' : color, fontSize: '.95rem' }}>{on ? '🔔' : '🔕'}</button>
    </span>
  )
}
