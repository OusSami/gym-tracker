// Builds a shareable PNG summary of a finished session (canvas, no dependencies)
export async function makeShareCard(sum) {
  const ACC = (typeof getComputedStyle !== 'undefined' && getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()) || ACC
  const W = 1080, H = 1350
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#15171d'); bg.addColorStop(1, '#07080a')
  g.fillStyle = bg; g.fillRect(0, 0, W, H)
  g.fillStyle = ACC; g.fillRect(0, 0, W, 12)
  const font = (w, s) => `${w} ${s}px "DM Sans", system-ui, sans-serif`
  g.textBaseline = 'alphabetic'
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.font = font(600, 30); g.fillText('GYM TRACKER', 70, 96)
  g.textAlign = 'right'; g.fillText(sum.dateLabel, W - 70, 96); g.textAlign = 'left'
  g.fillStyle = '#fff'; g.font = font(800, 86)
  const title = (sum.title || 'WORKOUT').toUpperCase()
  g.fillText(title.length > 20 ? title.slice(0, 19) + '…' : title, 70, 210)
  g.fillStyle = ACC; g.font = font(600, 32); g.fillText(sum.muscles.join(' · '), 70, 262)
  const stats = [[sum.duration, 'TIME'], [String(sum.exercises.length), 'EXERCISES'], [String(sum.sets), 'SETS'], [sum.volume, 'VOLUME']]
  stats.forEach((s, i) => {
    const x = 70 + i * 245
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.beginPath(); g.roundRect(x, 310, 225, 130, 22); g.fill()
    g.fillStyle = '#fff'; g.font = font(800, 46); g.fillText(s[0], x + 22, 380)
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.font = font(600, 22); g.fillText(s[1], x + 22, 418)
  })
  let y = 520
  g.font = font(600, 26); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillText('TOP SET PER EXERCISE', 70, y); y += 30
  const list = sum.exercises.slice(0, 9)
  list.forEach(ex => {
    y += 66
    g.fillStyle = '#fff'; g.font = font(600, 36)
    let n = ex.name; while (g.measureText(n).width > 560 && n.length > 6) n = n.slice(0, -2)
    if (n !== ex.name) n += '…'
    g.fillText(n, 70, y)
    g.textAlign = 'right'; g.fillStyle = ACC; g.font = font(800, 36)
    g.fillText(ex.top + (ex.pr ? '  🏆' : ''), W - 70, y); g.textAlign = 'left'
    g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(70, y + 22, W - 140, 2)
  })
  if (sum.exercises.length > 9) { y += 60; g.fillStyle = 'rgba(255,255,255,0.4)'; g.font = font(600, 28); g.fillText('+ ' + (sum.exercises.length - 9) + ' more', 70, y) }
  if (sum.prCount) { g.fillStyle = ACC; g.font = font(800, 40); g.fillText('🏆 ' + sum.prCount + ' new PR' + (sum.prCount > 1 ? 's' : ''), 70, H - 90) }
  return await new Promise(res => c.toBlob(b => res(b), 'image/png'))
}
