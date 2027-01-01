// Keeps the saved location (used for prayer times and moon orientation) fresh when you travel.
// Only runs if location permission was already granted, so it never shows a prompt by itself.
const km = (a, b) => {
  const R = 6371, r = x => x * Math.PI / 180
  const dLat = r(b.lat - a.lat), dLon = r(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
let busy = false
export async function refreshLocation() {
  try {
    if (busy || typeof navigator === 'undefined' || !navigator.geolocation) return
    const old = JSON.parse(localStorage.getItem('gt_loc') || 'null')
    if (!old || !old.lat) return                      // never set up: the Home box asks first
    if (navigator.permissions) {
      const st = await navigator.permissions.query({ name: 'geolocation' })
      if (st.state !== 'granted') return
    }
    if (Date.now() - (+localStorage.getItem('gt_loc_at') || 0) < 20 * 60000) return   // at most every 20 minutes
    busy = true
    navigator.geolocation.getCurrentPosition(p => {
      busy = false
      try {
        localStorage.setItem('gt_loc_at', String(Date.now()))
        const now = { lat: p.coords.latitude, lon: p.coords.longitude }
        if (km(old, now) >= 10) {
          localStorage.setItem('gt_loc', JSON.stringify(now))
          window.dispatchEvent(new Event('gt-loc'))
        }
      } catch (e) {}
    }, () => { busy = false }, { timeout: 15000, maximumAge: 600000, enableHighAccuracy: false })
  } catch (e) { busy = false }
}
