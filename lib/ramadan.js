const fmt = (d, o) => { try { return parseInt(new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', o).format(d)) } catch (e) { return 0 } }
// { active, day, daysTo } for a given date. active during Hijri month 9; daysTo = days until Ramadan when it is close (<= 12)
export function ramadanState(d = new Date()) {
  const m = fmt(d, { month: 'numeric' }), day = fmt(d, { day: 'numeric' })
  if (m === 9) return { active: true, day, daysTo: 0 }
  if (m === 8) {
    for (let i = 1; i <= 12; i++) {
      const t = new Date(d.getTime() + i * 86400000)
      if (fmt(t, { month: 'numeric' }) === 9) return { active: false, day: 0, daysTo: i }
    }
  }
  return { active: false, day: 0, daysTo: -1 }
}
