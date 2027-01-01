import { Coordinates, CalculationMethod, PrayerTimes, Madhab } from 'adhan'

export const METHODS = {
  MuslimWorldLeague: 'Muslim World League',
  UmmAlQura: 'Umm al-Qura (Makkah)',
  Egyptian: 'Egyptian',
  Karachi: 'Karachi',
  NorthAmerica: 'North America (ISNA)',
  Dubai: 'Dubai',
  Qatar: 'Qatar',
  Kuwait: 'Kuwait',
  Singapore: 'Singapore / Malaysia',
  Turkey: 'Turkey',
}
export const NAMES = [['fajr', 'Fajr'], ['dhuhr', 'Dhuhr'], ['asr', 'Asr'], ['maghrib', 'Maghrib'], ['isha', 'Isha']]

export function prayerDay(lat, lon, method = 'MuslimWorldLeague', hanafi = false, date = new Date()) {
  const params = CalculationMethod[method] ? CalculationMethod[method]() : CalculationMethod.MuslimWorldLeague()
  params.madhab = hanafi ? Madhab.Hanafi : Madhab.Shafi
  const pt = new PrayerTimes(new Coordinates(lat, lon), date, params)
  return { fajr: pt.fajr, sunrise: pt.sunrise, dhuhr: pt.dhuhr, asr: pt.asr, maghrib: pt.maghrib, isha: pt.isha }
}

// next prayer from now (rolls to tomorrow's Fajr after Isha)
export function nextPrayer(lat, lon, method, hanafi) {
  const now = new Date()
  const today = prayerDay(lat, lon, method, hanafi, now)
  for (const [k, n] of NAMES) if (today[k] > now) return { key: k, name: n, time: today[k], today }
  const tm = new Date(now.getTime() + 86400000)
  const t2 = prayerDay(lat, lon, method, hanafi, tm)
  return { key: 'fajr', name: 'Fajr', time: t2.fajr, today }
}
export const fmtTime = d => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
export const fmtLeft = ms => { const m = Math.max(0, Math.round(ms / 60000)); return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min' }
