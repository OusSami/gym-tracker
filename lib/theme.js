export function applyTheme(sex) {
  if (typeof document === 'undefined') return
  const f = sex === 'female'
  if (f) document.documentElement.setAttribute('data-theme', 'f')
  else document.documentElement.removeAttribute('data-theme')
  try { localStorage.setItem('gt_sex', f ? 'female' : 'male') } catch (e) {}
  const m = document.querySelector('meta[name="theme-color"]')
  if (m) m.setAttribute('content', f ? '#0d0c26' : '#050508')
  swapIcons(f)
}
// Women get their own app logo (manifest + page icons). An already-installed home-screen icon changes when the app is re-added.
export function swapIcons(f) {
  if (typeof document === 'undefined') return
  const set = (sel, href) => { const el = document.querySelector(sel); if (el && el.getAttribute('href') !== href) el.setAttribute('href', href) }
  set('link[rel="manifest"]', f ? '/manifest-f.json' : '/manifest.json')
  set('link[rel="apple-touch-icon"]', f ? '/icon-f-192.png' : '/icon-192.png')
  set('link[rel="icon"]', f ? '/icon-f-192.png' : '/icon-192.png')
}
export const appIcon = () => { try { return localStorage.getItem('gt_sex') === 'female' ? '/icon-f-192.png' : '/icon-192.png' } catch (e) { return '/icon-192.png' } }
export function clearTheme() {
  if (typeof document === 'undefined') return
  document.documentElement.removeAttribute('data-theme')
  try { localStorage.removeItem('gt_sex') } catch (e) {}
  swapIcons(false)
}
