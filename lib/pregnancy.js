import { toNum, fromNum, todayStr } from './cycle'

// week: [fruit, length cm, weight g]
const SIZE = {
  4: ['poppy seed', 0.1, 0], 5: ['sesame seed', 0.2, 0], 6: ['lentil', 0.6, 0], 7: ['blueberry', 1.3, 1], 8: ['raspberry', 1.6, 1],
  9: ['cherry', 2.3, 2], 10: ['strawberry', 3.1, 4], 11: ['fig', 4.1, 7], 12: ['lime', 5.4, 14], 13: ['lemon', 7.4, 23],
  14: ['peach', 8.7, 43], 15: ['apple', 10.1, 70], 16: ['avocado', 11.6, 100], 17: ['pear', 13, 140], 18: ['sweet potato', 14.2, 190],
  19: ['mango', 15.3, 240], 20: ['banana', 25.6, 300], 21: ['carrot', 26.7, 360], 22: ['papaya', 27.8, 430], 23: ['grapefruit', 28.9, 500],
  24: ['ear of corn', 30, 600], 25: ['cauliflower', 34.6, 660], 26: ['head of lettuce', 35.6, 760], 27: ['broccoli', 36.6, 875],
  28: ['eggplant', 37.6, 1000], 29: ['butternut squash', 38.6, 1150], 30: ['cabbage', 39.9, 1300], 31: ['coconut', 41.1, 1500],
  32: ['jicama', 42.4, 1700], 33: ['pineapple', 43.7, 1900], 34: ['cantaloupe', 45, 2100], 35: ['honeydew melon', 46.2, 2400],
  36: ['romaine lettuce', 47.4, 2600], 37: ['swiss chard', 48.6, 2900], 38: ['leek', 49.8, 3100], 39: ['watermelon', 50.7, 3300], 40: ['pumpkin', 51.2, 3500],
}
const MILESTONE = {
  1: 'Your body is preparing. Pregnancy is counted from the first day of your last period.',
  4: 'The embryo is implanting in the womb. A pregnancy test can now turn positive.',
  6: "The heart starts to beat. Don't worry if you feel nothing yet, early weeks are quiet.",
  8: 'Tiny fingers and toes are forming. All major organs have started to develop.',
  10: 'The vital organs are formed. From here your baby mostly grows and matures.',
  12: 'Reflexes begin. The baby can open and close its fists. Many women feel less sick from now on.',
  14: 'The baby can make facial expressions and may suck a thumb.',
  16: 'The baby hears sounds now. You may feel the first flutters soon.',
  18: 'Movements are getting stronger. The baby may react to loud sounds.',
  20: "Halfway there! The anatomy scan is usually done around now, and the sex can often be seen.",
  22: 'The baby can hear your voice and heartbeat. Reciting Quran softly is a lovely habit.',
  24: 'Lungs are developing. A baby born from now has a chance to survive with intensive care.',
  26: 'Eyes begin to open. The baby sleeps and wakes in cycles.',
  28: 'Third trimester starts. The brain grows fast and the baby kicks often.',
  30: 'Fat builds under the skin, and the baby is getting rounder.',
  32: 'Bones are hardening. The baby usually turns head down around now.',
  34: 'Lungs are nearly mature. The baby is gaining about 200 g a week.',
  36: 'The baby may drop lower into your pelvis, getting ready for birth.',
  37: 'Early term. The baby is almost ready to meet you.',
  39: 'Full term. Rest and keep your hospital bag ready.',
  40: 'Your due date. Many babies arrive a few days either side of it.',
}
const YOU = [
  ['Trimester 1', 'Tiredness and nausea are common. Eat small meals often, drink plenty of water, and take folic acid if your doctor advised it. Book your first check-up.'],
  ['Trimester 2', 'Often the most comfortable stretch. Gentle exercise is usually fine, so ask your doctor. Eat iron-rich foods and keep up your check-ups and scans.'],
  ['Trimester 3', 'Rest more and sleep on your side. Watch for baby movements daily. You may pray sitting if standing is hard. Pack your hospital bag and know the signs of labour.'],
]
const ISLAMIC = 'In Islam, you can ask Allah for an easy pregnancy and birth in your du\u2019a. If you cannot fast in Ramadan, ask your doctor and a trusted scholar what is best for you.'

export const weekData = w => {
  const s = SIZE[Math.min(40, Math.max(4, w))]
  const keys = Object.keys(MILESTONE).map(Number).filter(k => k <= w)
  const m = MILESTONE[keys.length ? Math.max(...keys) : 1]
  const tri = w <= 13 ? 0 : w <= 27 ? 1 : 2
  return { fruit: w < 4 ? null : s[0], cm: w < 4 ? null : s[1], g: w < 4 ? null : s[2], milestone: m, youTitle: YOU[tri][0], you: YOU[tri][1], islamic: ISLAMIC, trimester: tri + 1 }
}

export function pregnancyInfo(dueDate, today = todayStr()) {
  if (!dueDate) return null
  const t = toNum(today), due = toNum(dueDate)
  const startDay = due - 280
  const elapsed = t - startDay
  const days = Math.max(0, Math.min(294, elapsed))
  const week = Math.floor(days / 7), d = days % 7
  return {
    weeks: week, days: d, curWeek: week + 1, trimester: week < 13 ? 1 : week < 28 ? 2 : 3,
    pct: Math.min(100, Math.round(days / 280 * 100)), remaining: due - t, dueDate,
    overdue: t > due, startDate: fromNum(startDay),
  }
}
export const dueFromLmp = lmp => fromNum(toNum(lmp) + 280)
