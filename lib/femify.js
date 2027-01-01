// Women's version: feminine icons and a warmer, encouraging voice. Runs only for the female theme.
const PEOPLE = ['🏋', '🏃', '🚴', '🤸', '🚶', '🏊', '🤾', '⛹', '🏌', '🤼', '🤽', '🚣', '🧗', '🤺']
const PEOPLE_RE = new RegExp('(' + PEOPLE.join('|') + ')(\\uFE0F)?(\\u200D[\\u2640\\u2642]\\uFE0F?)?', 'gu')
const ICONS = [[/🍽\uFE0F?/gu, '🥗'], [/🧘[\uFE0F\u200D\u2640\u2642\u{1F3FB}-\u{1F3FF}]*/gu, '🤸\u200D\u2640\uFE0F'], [/🫵/gu, '📏'], [/🔄/gu, '💤'], [/🏆/gu, '🏃\u200D\u2640\uFE0F'], [/👤/gu, '👩']]
const WORDS = [
  ['Every champion started at zero.', 'Every strong woman started at day one.'],
  ['Well done. Rest and recover.', 'Mashallah, beautiful work. Rest and recover.'],
  ['Keep the momentum.', 'Keep glowing.'],
  ['Recover well. Come back stronger.', 'Rest well, beautiful. Come back glowing.'],
  ['Your muscles are recovered. Time to move.', 'Your body is rested. Time to shine.'],
  ['START YOUR FIRST SESSION', 'START YOUR FIRST SESSION, BEAUTIFUL'],
  ['GREAT WORK!', 'MASHALLAH, BEAUTIFUL WORK!'],
  ["LET'S GO", "LET'S GLOW"],
  ['ON FIRE', 'GLOWING'],
  ['Athlete', 'Beautiful'],
  ['Crush it', 'You’ve got this'],
  ['No pain, no gain', 'Be kind to your body'],
]
export function femify(s) {
  if (!s || s.length > 400) return s
  let o = s.replace(PEOPLE_RE, (m, base, vs) => base + '\uFE0F\u200D\u2640\uFE0F')
  for (const [re, to] of ICONS) o = o.replace(re, to)
  for (const [a, b] of WORDS) if (o.includes(a) && !o.includes(b)) o = o.split(a).join(b)
  return o
}

export function startFem() {
  if (typeof document === 'undefined') return () => {}
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, NOSCRIPT: 1 }
  const walk = n => {
    if (n.nodeType === 3) { const v = n.nodeValue; const w = femify(v); if (w !== v) n.nodeValue = w; return }
    if (n.nodeType !== 1 || SKIP[n.tagName]) return
    for (let c = n.firstChild; c; c = c.nextSibling) walk(c)
  }
  walk(document.body)
  const mo = new MutationObserver(muts => {
    for (const m of muts) {
      if (m.type === 'characterData') walk(m.target)
      else m.addedNodes.forEach(walk)
    }
  })
  mo.observe(document.body, { childList: true, subtree: true, characterData: true })
  return () => mo.disconnect()
}
