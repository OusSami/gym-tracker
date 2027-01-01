import { prayerDay, NAMES, fmtTime } from './prayer'

export const notifyOn = () => { try { return localStorage.getItem('gt_pnotify') === '1' && typeof Notification !== 'undefined' && Notification.permission === 'granted' } catch (e) { return false } }
export const notifySupported = () => typeof window !== 'undefined' && 'Notification' in window

export async function enableNotify() {
  if (!notifySupported()) return 'unsupported'
  let p = Notification.permission
  if (p === 'default') p = await Notification.requestPermission()
  if (p !== 'granted') return 'denied'
  try { localStorage.setItem('gt_pnotify', '1') } catch (e) {}
  return 'on'
}
export const disableNotify = () => { try { localStorage.setItem('gt_pnotify', '0') } catch (e) {} }

// Called every ~30s while the app is open. Shows one notification per prayer, within 5 minutes after its time.
export function checkPrayerNow() {
  try {
    if (!notifyOn()) return
    const loc = JSON.parse(localStorage.getItem('gt_loc') || 'null')
    if (!loc || !loc.lat) return
    const m = localStorage.getItem('gt_pmethod') || 'MuslimWorldLeague', h = !!localStorage.getItem('gt_hanafi')
    const now = Date.now(), day = prayerDay(loc.lat, loc.lon, m, h)
    for (const [k, n] of NAMES) {
      const t = day[k].getTime()
      if (now >= t && now - t < 5 * 60000) {
        const key = new Date().toLocaleDateString('en-CA') + k
        if (localStorage.getItem('gt_plast') === key) return
        localStorage.setItem('gt_plast', key)
        const title = n + ' time', body = 'It is ' + fmtTime(day[k]) + '. Time to pray.'
        const opts = { body, icon: (typeof localStorage !== 'undefined' && localStorage.getItem('gt_sex') === 'female') ? '/icon-f-192.png' : '/icon-192.png', tag: 'prayer-' + k }
        if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(r => r.showNotification(title, opts)).catch(() => { try { new Notification(title, opts) } catch (e) {} })
        else new Notification(title, opts)
        return
      }
    }
  } catch (e) {}
}
