import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { GROUPS, PART2GROUP, groupDetail } from '../lib/muscle-detail'

// Standing figure with a line from each muscle to its recovery status.
// Coordinates are local to the body centre line; the right half is drawn and mirrored.
const P = {
  male:   { S: 80, W: 34, H: 44, aw: 1,   chest: 1,   waistY: 228 },
  female: { S: 64, W: 27, H: 48, aw: .82, chest: .86, waistY: 222 },
}

function build(sex) {
  const { S, W, H, aw, waistY } = P[sex]
  const ar = 13 * aw
  const body = {
    torso: `M0,84 L${S - 16},90 Q${S - 4},94 ${S - 8},118 L${S - 16},150 Q${W + 4},190 ${W},${waistY} Q${H - 4},258 ${H + 4},296 L0,300 Z`,
    arm: `M${S - 16},92 Q${S + 14},92 ${S + 16},126 L${S + 14},188 Q${S + 6},196 ${S - 6},190 L${S - 14},130 Z M${S - 6},190 L${S + 14},190 Q${S + 20},232 ${S + 18},268 L${S + 4},270 Q${S + 2},232 ${S - 6},190 Z`,
    hand: [S + 11, 281, 8 * aw + 2, 12],
    leg: `M2,298 L${H + 6},296 Q${H + 8},350 ${H - 2},400 Q${H - 4},450 ${H - 10},502 L${H - 32},502 Q${H - 34},450 ${H - 36},400 Q${3},350 2,298 Z`,
    foot: [H - 21, 512, 17, 7],
  }
  const front = {
    'Chest': { shapes: [`M4,106 Q${S * .55},98 ${S - 14},110 Q${S - 12},138 ${S * .62},152 Q${S * .3},160 4,150 Z`], pt: [S * .5, 128], side: 'r', y: 140 },
    'Front Delts': { shapes: [{ e: [S - 12, 112, 11, 18] }], pt: [S - 10, 108], side: 'r', y: 96 },
    'Side Delts': { shapes: [{ e: [S + 4, 118, 9 * aw + 1, 16] }], pt: [S + 6, 118], side: 'l', y: 104 },
    'Biceps': { shapes: [{ e: [S + 4, 154, ar - 2, 24] }], pt: [S + 4, 154], side: 'l', y: 156 },
    'Forearms': { shapes: [{ e: [S + 10, 228, 8 * aw + 2, 34, 4] }], pt: [S + 10, 228], side: 'l', y: 236 },
    'Core': { shapes: [`M${-(W - 10)},166 L${W - 10},166 L${W - 12},232 Q0,244 ${-(W - 12)},232 Z`], pt: [W - 14, 200], side: 'r', y: 215, once: true },
    'Legs': { shapes: [`M5,302 Q${H + 4},298 ${H + 4},322 Q${H},372 ${H - 8},396 L6,396 Q3,350 5,302 Z`, { e: [H - 18, 450, 11, 44] }], pt: [H - 8, 350], side: 'r', y: 345 },
  }
  const back = {
    'Rear Delts': { shapes: [{ e: [S - 8, 112, 13, 17] }], pt: [S - 8, 108], side: 'r', y: 96 },
    'Side Delts': { shapes: [{ e: [S + 5, 120, 8 * aw + 1, 14] }], pt: [S + 6, 120], side: 'l', y: 104 },
    'Back': { shapes: [`M2,86 L${S - 10},98 Q${S - 6},150 ${W + 4},214 L2,222 Z`], pt: [S * .45, 140], side: 'r', y: 150, once: false },
    'Triceps': { shapes: [{ e: [S + 4, 154, ar - 2, 24] }], pt: [S + 4, 154], side: 'l', y: 156 },
    'Forearms': { shapes: [{ e: [S + 10, 228, 8 * aw + 2, 34, 4] }], pt: [S + 10, 228], side: 'l', y: 236 },
    'Core': { shapes: [`M${-(W - 6)},196 L${W - 6},196 L${W - 8},236 Q0,246 ${-(W - 8)},236 Z`], pt: [W - 12, 216], side: 'r', y: 222, once: true },
    'Legs': { shapes: [`M4,270 Q${H + 6},266 ${H + 6},300 Q${H + 4},372 ${H - 8},396 L6,396 Q2,330 4,270 Z`, { e: [H - 18, 450, 11, 44] }], pt: [H - 10, 340], side: 'r', y: 345 },
  }
  return { body, front, back }
}

const state = d => {
  if (d === null || d === undefined) return { col: '#6b7280', head: 'Not trained', sub: 'no data yet' }
  if (d <= 1) return { col: '#ef4444', head: 'Ready in ' + (2 - d) + 'd', sub: d === 0 ? 'trained today' : 'yesterday' }
  if (d <= 4) return { col: '#22c55e', head: 'Ready', sub: 'trained ' + d + ' days ago' }
  return { col: '#f59e0b', head: 'Needs training', sub: d + ' days ago' }
}


// ── Photo figures (realistic illustrations) with muscle overlays, in image coordinates (1254 x 1254) ──
const PHOTOS = {
  'male-back': {
    src: '/body/male-back.jpg',
    parts: {
      'Rear Delts': { sh: [{ e: [448, 125, 40, 48] }, { e: [808, 125, 40, 48] }], pt: [815, 110], side: 'r', y: 60 },
      'Side Delts': { sh: [{ e: [410, 160, 34, 50, -20] }, { e: [850, 160, 34, 50, 20] }], pt: [400, 165], side: 'l', y: 120 },
      'Back': { sh: [{ e: [625, 100, 115, 55] }, { e: [545, 235, 75, 100, -8] }, { e: [708, 235, 75, 100, 8] }, { e: [625, 185, 90, 80] }], pt: [700, 200], side: 'r', y: 190 },
      'Triceps': { sh: [{ e: [390, 255, 38, 80, 20] }, { e: [862, 255, 38, 80, -20] }], pt: [385, 260], side: 'l', y: 260 },
      'Forearms': { sh: [{ e: [335, 395, 33, 72, 26] }, { e: [915, 395, 33, 72, -26] }], pt: [330, 400], side: 'l', y: 400 },
      'Core': { sh: [{ e: [625, 285, 115, 36] }], pt: [690, 290], side: 'r', y: 310 },
      'Glutes': { sh: [{ e: [545, 440, 90, 70], c: 1 }, { e: [705, 440, 90, 70], c: 1 }], pt: [715, 440], side: 'r', y: 480 },
      'Hamstrings': { sh: [{ e: [535, 640, 85, 170], c: 1 }, { e: [715, 640, 85, 170], c: 1 }], pt: [735, 650], side: 'r', y: 690 },
      'Calves': { sh: [{ e: [485, 960, 62, 120] }, { e: [760, 960, 62, 120] }], pt: [765, 960], side: 'r', y: 900 },
    },
  },
  'female-front': {
    src: '/body/female-front.jpg',
    parts: {
      'Front Delts': { sh: [{ e: [505, 105, 36, 42] }, { e: [752, 105, 36, 42] }], pt: [770, 100], side: 'r', y: 60 },
      'Side Delts': { sh: [{ e: [445, 130, 34, 50, -15] }, { e: [812, 135, 34, 50, 15] }], pt: [440, 135], side: 'l', y: 120 },
      'Chest': { sh: [{ e: [565, 190, 68, 50] }, { e: [688, 190, 68, 50] }], pt: [690, 195], side: 'r', y: 190 },
      'Biceps': { sh: [{ e: [412, 255, 33, 72, 20] }, { e: [842, 255, 33, 72, -22] }], pt: [405, 255], side: 'l', y: 260 },
      'Forearms': { sh: [{ e: [352, 412, 28, 66, 25] }, { e: [897, 412, 28, 66, -25] }], pt: [348, 412], side: 'l', y: 400 },
      'Core': { sh: [{ e: [625, 400, 92, 85] }], pt: [680, 400], side: 'r', y: 310 },
      'Quads': { sh: [{ e: [530, 700, 70, 115] }, { e: [725, 700, 70, 115] }], pt: [735, 700], side: 'r', y: 660 },
      'Calves': { sh: [{ e: [500, 930, 42, 125] }, { e: [748, 930, 42, 125] }], pt: [752, 930], side: 'r', y: 900 },
    },
  },
  'female-back': {
    src: '/body/female-back.jpg',
    parts: {
      'Rear Delts': { sh: [{ e: [478, 120, 38, 44] }, { e: [775, 120, 38, 44] }], pt: [780, 115], side: 'r', y: 60 },
      'Side Delts': { sh: [{ e: [440, 150, 30, 46, -15] }, { e: [815, 150, 30, 46, 15] }], pt: [438, 155], side: 'l', y: 120 },
      'Back': { sh: [{ e: [625, 105, 100, 48] }, { e: [625, 205, 125, 105] }, { e: [550, 275, 55, 70, -8] }, { e: [702, 275, 55, 70, 8] }], pt: [700, 210], side: 'r', y: 190 },
      'Triceps': { sh: [{ e: [418, 270, 32, 72, 20] }, { e: [838, 270, 32, 72, -20] }], pt: [412, 270], side: 'l', y: 260 },
      'Forearms': { sh: [{ e: [358, 410, 28, 66, 26] }, { e: [892, 412, 28, 66, -26] }], pt: [352, 410], side: 'l', y: 400 },
      'Core': { sh: [{ e: [625, 385, 85, 50] }], pt: [680, 385], side: 'r', y: 310 },
      'Glutes': { sh: [{ e: [565, 520, 75, 65] }, { e: [690, 520, 75, 65] }], pt: [705, 520], side: 'r', y: 480 },
      'Hamstrings': { sh: [{ e: [545, 740, 68, 105] }, { e: [708, 740, 68, 105] }], pt: [725, 740], side: 'r', y: 690 },
      'Calves': { sh: [{ e: [505, 930, 42, 125] }, { e: [748, 930, 42, 125] }], pt: [752, 930], side: 'r', y: 900 },
    },
  },
  'male-front': {
    src: '/body/male-front.jpg',
    parts: {
      'Front Delts': { sh: [{ e: [468, 112, 38, 46] }, { e: [786, 112, 38, 46] }], pt: [800, 100], side: 'r', y: 60 },
      'Side Delts': { sh: [{ e: [420, 150, 40, 56, -20] }, { e: [838, 150, 40, 56, 20] }], pt: [410, 150], side: 'l', y: 120 },
      'Chest': { sh: [{ e: [550, 150, 90, 62, -6] }, { e: [702, 150, 90, 62, 6] }], pt: [720, 160], side: 'r', y: 180 },
      'Biceps': { sh: [{ e: [405, 250, 38, 70, 18] }, { e: [850, 250, 38, 70, -18] }], pt: [395, 250], side: 'l', y: 260 },
      'Forearms': { sh: [{ e: [338, 395, 34, 78, 24] }, { e: [915, 395, 34, 78, -24] }], pt: [330, 395], side: 'l', y: 400 },
      'Core': { sh: [{ e: [625, 255, 118, 58] }], pt: [690, 270], side: 'r', y: 310 },
      'Quads': { sh: [{ e: [530, 590, 90, 190], c: 1 }, { e: [725, 590, 90, 190], c: 1 }], pt: [740, 600], side: 'r', y: 660 },
      'Calves': { sh: [{ e: [482, 965, 62, 125] }, { e: [757, 965, 62, 125] }], pt: [762, 965], side: 'r', y: 900 },
    },
  },
}
const K = 0.82
const CXI = 626
function shapeBox(x) {
  if (x.r) return [x.r[0] + x.r[2] * (1 - K) / 2, x.r[1] + x.r[3] * (1 - K) / 2, x.r[0] + x.r[2] * (1 + K) / 2, x.r[1] + x.r[3] * (1 + K) / 2]
  const rx = x.e[2] * K, ry = x.e[3] * K, a = (x.e[4] || 0) * Math.PI / 180
  const ex = Math.sqrt((rx * Math.cos(a)) ** 2 + (ry * Math.sin(a)) ** 2), ey = Math.sqrt((rx * Math.sin(a)) ** 2 + (ry * Math.cos(a)) ** 2)
  return [x.e[0] - ex, x.e[1] - ey, x.e[0] + ex, x.e[1] + ey]
}
function unionBox(shapes) {
  return shapes.map(shapeBox).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])])
}
function bandRects(shapes, def) {
  const boxes = shapes.map(shapeBox)
  const un = bs => bs.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])])
  const ys = (b) => { const H = b[3] - b[1]; return [b[1] + (def.y ? def.y[0] : 0) * H, b[1] + (def.y ? def.y[1] : 1) * H] }
  const strad = boxes.some(b => b[0] < CXI && b[2] > CXI)
  if (strad) {
    const b = un(boxes), [ya, yb] = ys(b)
    const dmax = Math.max(Math.abs(b[0] - CXI), Math.abs(b[2] - CXI))
    if (!def.x) return { rects: [[CXI - dmax, ya, 2 * dmax, yb - ya]], pt: [CXI + dmax / 2, (ya + yb) / 2] }
    const a = def.x[0] * dmax, c = def.x[1] * dmax
    return { rects: [[CXI + a, ya, c - a, yb - ya], [CXI - c, ya, c - a, yb - ya]], pt: [CXI + (a + c) / 2, (ya + yb) / 2] }
  }
  const R = boxes.filter(b => b[0] >= CXI), L = boxes.filter(b => b[2] <= CXI)
  const rects = []; let pt = null
  const a0 = def.x ? def.x[0] : 0, a1 = def.x ? def.x[1] : 1
  if (R.length) { const b = un(R), w = b[2] - b[0], [ya, yb] = ys(b); rects.push([b[0] + a0 * w, ya, (a1 - a0) * w, yb - ya]); pt = [b[0] + (a0 + a1) / 2 * w, (ya + yb) / 2] }
  if (L.length) { const b = un(L), w = b[2] - b[0], [ya, yb] = ys(b); rects.push([b[2] - a1 * w, ya, (a1 - a0) * w, yb - ya]); if (!pt) pt = [b[2] - (a0 + a1) / 2 * w, (ya + yb) / 2] }
  return { rects, pt }
}
// the clickable/zoomable parts of a muscle group in the current photo
function subsFor(gk, cfg, view) {
  const g = GROUPS[gk], present = g.parts.filter(p => cfg.parts[p])
  if (g.partSubs) return present.map((p, i) => ({ id: p, n: p, part: p, pt: cfg.parts[p].pt }))
  const shapes = present.flatMap(p => cfg.parts[p].sh)
  if (!shapes.length) return []
  const box = unionBox(shapes)
  const defs = (g.bands || []).filter(b => !b.view || b.view === view)
  if (!defs.length) return [{ id: gk, n: g.label, single: true, rects: [[box[0], box[1], box[2] - box[0], box[3] - box[1]]], shapes, pt: cfg.parts[present[0]].pt }]
  return defs.map(d => {
    const br = bandRects(shapes, d)
    return { id: d.key, n: d.n, key: d.key, rects: br.rects, shapes, pt: br.pt }
  })
}
function zoomBox(gk, cfg) {
  const present = GROUPS[gk].parts.filter(p => cfg.parts[p])
  if (!present.length) return [0, 0, 1254, 1254]
  let shp = present.flatMap(p => cfg.parts[p].sh)
  if (['biceps', 'triceps', 'forearms'].includes(gk)) { const r = shp.filter(x => shapeBox(x)[0] >= CXI); if (r.length) shp = r }   // zoom on one arm
  const b = unionBox(shp)
  const sz = Math.min(1254, Math.max(380, Math.max(b[2] - b[0], b[3] - b[1]) * 1.4))
  const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2
  return [Math.max(0, Math.min(1254 - sz, cx - sz / 2)), Math.max(0, Math.min(1254 - sz, cy - sz / 2)), sz, sz]
}

function PhotoFigure({ rec, cfg, sel, onPick, vb, subs, subDays, view }) {
  const days = Object.fromEntries((rec || []).map(r => [r.muscle, r.days]))
  const sh = (s, i, col, op) => s.r
    ? <rect key={i} x={s.r[0] + s.r[2] * (1 - K) / 2} y={s.r[1] + s.r[3] * (1 - K) / 2} width={s.r[2] * K} height={s.r[3] * K} rx="50" fill={col} fillOpacity={op} />
    : <ellipse key={i} cx={s.e[0]} cy={s.e[1]} rx={s.e[2] * K} ry={s.e[3] * K} transform={s.e[4] ? `rotate(${s.e[4]} ${s.e[0]} ${s.e[1]})` : undefined} fill={col} fillOpacity={op} />
  const hit = (x, i, name) => x.r
    ? <rect key={i} x={x.r[0]} y={x.r[1]} width={x.r[2]} height={x.r[3]} fill="transparent" onClick={() => onPick(name)} style={{ cursor: 'pointer' }} />
    : <ellipse key={i} cx={x.e[0]} cy={x.e[1]} rx={x.e[2]} ry={x.e[3]} transform={x.e[4] ? `rotate(${x.e[4]} ${x.e[0]} ${x.e[1]})` : undefined} fill="transparent" onClick={() => onPick(name)} style={{ cursor: 'pointer' }} />
  const mid = cfg.src.replace('.jpg', '-mask.png')
  const uid = cfg.src.replace(/[^a-z]/g, '')
  const zoomed = !!sel
  const fs = vb[2] / 1254
  return (
    <svg viewBox={vb.join(' ')} style={{ width: '100%', display: 'block', background: '#030305', borderRadius: 14 }}>
      <defs>
        <filter id={'soft' + uid} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14" /></filter>
        <filter id={'soft2' + uid} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7" /></filter>
        <mask id={'m' + uid} maskUnits="userSpaceOnUse" x="0" y="0" width="1254" height="1254"><image href={mid} x="0" y="0" width="1254" height="1254" /></mask>
        {zoomed && subs.filter(x => x.rects).map(x => (
          <clipPath key={x.id} id={'c' + uid + x.id}>{x.rects.map((r, i) => <rect key={i} x={r[0]} y={r[1]} width={r[2]} height={r[3]} />)}</clipPath>
        ))}
      </defs>
      <image href={cfg.src} x="0" y="0" width="1254" height="1254" />
      {!zoomed && (
        <g mask={'url(#m' + uid + ')'}>
          {Object.entries(cfg.parts).map(([name, m]) => {
            const col = state(days[name]).col
            return (
              <g key={name} filter={'url(#soft' + uid + ')'}>
                <g style={{ mixBlendMode: 'color' }}>{m.sh.filter(x => !x.c).map((x, i) => sh(x, i, col, 0.7))}</g>
                <g>{m.sh.map((x, i) => sh(x, 'n' + i, col, x.c ? 0.5 : 0.22))}</g>
              </g>
            )
          })}
        </g>
      )}
      {zoomed && (
        <g mask={'url(#m' + uid + ')'}>
          {subs.map(x => {
            const col = state(x.part ? days[x.part] : subDays[x.id]).col
            const shapes = x.part ? cfg.parts[x.part].sh : x.shapes
            const inner = (
              <g filter={'url(#soft2' + uid + ')'}>
                <g style={{ mixBlendMode: 'color' }}>{shapes.filter(y => !y.c).map((y, i) => sh(y, i, col, 0.75))}</g>
                <g>{shapes.map((y, i) => sh(y, 'n' + i, col, y.c ? 0.55 : 0.3))}</g>
              </g>
            )
            return <g key={x.id} clipPath={x.rects ? 'url(#c' + uid + x.id + ')' : undefined}>{inner}</g>
          })}
        </g>
      )}
      {!zoomed && Object.entries(cfg.parts).map(([name, m]) => m.sh.map((x, i) => hit(x, name + i, name)))}
      {!zoomed && Object.entries(cfg.parts).map(([name, m]) => {
        const s = state(days[name]), right = m.side === 'r'
        const lx = right ? 1000 : 250, ly = m.y, tx = right ? 1012 : 238
        return (
          <g key={name} onClick={() => onPick(name)} style={{ cursor: 'pointer' }}>
            <polyline points={`${m.pt[0]},${m.pt[1]} ${lx + (right ? -40 : 40)},${ly} ${lx},${ly}`} fill="none" stroke={s.col} strokeWidth="3.5" />
            <circle cx={m.pt[0]} cy={m.pt[1]} r="9" fill="#fff" stroke={s.col} strokeWidth="4" />
            <text x={tx} y={ly - 6} textAnchor={right ? 'start' : 'end'} fill="#fff" fontSize="37" fontWeight="700" fontFamily="DM Sans,sans-serif">{name}</text>
            <text x={tx} y={ly + 30} textAnchor={right ? 'start' : 'end'} fill={s.col} fontSize="30" fontWeight="700" fontFamily="DM Sans,sans-serif">{s.head}</text>
            <text x={tx} y={ly + 60} textAnchor={right ? 'start' : 'end'} fill="rgba(255,255,255,0.65)" fontSize="25" fontFamily="DM Sans,sans-serif">{s.sub}</text>
          </g>
        )
      })}
      {zoomed && subs.map((x, i) => {
        const col = state(x.part ? days[x.part] : subDays[x.id]).col
        return (
          <g key={x.id}>
            <circle cx={x.pt[0]} cy={x.pt[1]} r={19 * fs + 5} fill="rgba(0,0,0,0.6)" stroke={col} strokeWidth={3.5 * fs + 1} />
            <text x={x.pt[0]} y={x.pt[1] + 8 * fs + 3} textAnchor="middle" fill="#fff" fontSize={24 * fs + 5} fontWeight="800" fontFamily="DM Sans,sans-serif">{i + 1}</text>
          </g>
        )
      })}
    </svg>
  )
}

function ago(d) { return d === null || d === undefined ? 'never' : d === 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago' }

function DetailPanel({ gk, subs, rec, subDays, detail, onBack }) {
  const router = useRouter()
  const g = GROUPS[gk]
  const days = Object.fromEntries((rec || []).map(r => [r.muscle, r.days]))
  const card = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 12, padding: '9px 12px', marginBottom: 7, display: 'flex', alignItems: 'center', gap: 10 }
  const train = () => {
    const ex = detail.exercises.slice(0, 6).map(e => ({ name: e.name, muscle: e.raw, sets_target: 3, plan: e.top }))
    try { localStorage.setItem('gt_template', JSON.stringify({ fromTemplate: true, muscles: g.train, templateExercises: ex, templateName: 'Train ' + g.label })) } catch (e) {}
    router.push('/')
  }
  const list = subs.length ? subs : [{ id: gk, n: g.label }]
  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <div style={{ fontSize: '1.05rem', fontWeight: 800 }}>{g.label}</div>
        <button onClick={onBack} style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 16, color: '#fff', fontSize: '.72rem', fontWeight: 700, padding: '5px 12px', cursor: 'pointer' }}>← All muscles</button>
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <div style={{ flex: 1, ...card, marginBottom: 0, display: 'block' }}><div style={{ fontSize: '.62rem', color: 'rgba(255,255,255,0.5)' }}>LAST TRAINED</div><div style={{ fontWeight: 800 }}>{ago(detail.days)}</div></div>
        <div style={{ flex: 1, ...card, marginBottom: 0, display: 'block' }}><div style={{ fontSize: '.62rem', color: 'rgba(255,255,255,0.5)' }}>SETS · LAST 7 DAYS</div><div style={{ fontWeight: 800 }}>{detail.sets7}</div></div>
      </div>
      {list.map((x, i) => {
        const d = x.part ? days[x.part] : (subs.length ? subDays[x.id] : detail.days)
        const st = state(d)
        const sets = x.part || !subs.length ? null : (detail.subs[x.id] ? detail.subs[x.id].sets7 : 0)
        return (
          <div key={x.id} style={card}>
            <div style={{ width: 26, height: 26, borderRadius: 13, border: '2px solid ' + st.col, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '.78rem', fontWeight: 800, flex: '0 0 auto' }}>{i + 1}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: '.88rem' }}>{x.n}</div>
              <div style={{ fontSize: '.7rem', color: 'rgba(255,255,255,0.55)' }}>{st.sub}{sets !== null ? ' · ' + sets + ' sets this week' : ''}</div>
            </div>
            <div style={{ color: st.col, fontWeight: 800, fontSize: '.78rem', textAlign: 'right' }}>{st.head}</div>
          </div>
        )
      })}
      {detail.exercises.length > 0 && (
        <>
          <div style={{ fontSize: '.62rem', letterSpacing: '.08em', color: 'rgba(255,255,255,0.5)', margin: '12px 0 6px' }}>YOUR EXERCISES</div>
          {detail.exercises.map(e => (
            <div key={e.name} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '7px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '.8rem' }}>
              <div style={{ minWidth: 0 }}><div style={{ fontWeight: 600 }}>{e.name}</div><div style={{ fontSize: '.68rem', color: 'rgba(255,255,255,0.5)' }}>{e.top}</div></div>
              <div style={{ fontSize: '.68rem', color: 'rgba(255,255,255,0.5)', whiteSpace: 'nowrap' }}>{ago(e.age)}</div>
            </div>
          ))}
        </>
      )}
      <button onClick={train} style={{ width: '100%', marginTop: 12, padding: 13, borderRadius: 12, border: 'none', background: 'var(--accent)', color: '#000', fontWeight: 800, fontSize: '.92rem', cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" }}>Train {g.label.toLowerCase()} now</button>
      <div style={{ fontSize: '.6rem', color: 'rgba(255,255,255,0.35)', textAlign: 'center', marginTop: 6 }}>Parts are estimated from your exercise names and tags.</div>
    </div>
  )
}

export default function BodyRecovery({ rec, sessions, sexOverride, initialView = 'front' }) {
  const [view, setView] = useState(initialView)
  const [sel, setSel] = useState(null)
  const [vb, setVb] = useState([0, 0, 1254, 1254])
  const vbRef = useRef([0, 0, 1254, 1254])
  const [sex, setSex] = useState(sexOverride || 'male')
  useEffect(() => { if (!sexOverride) { try { setSex(localStorage.getItem('gt_sex') === 'female' ? 'female' : 'male') } catch (e) {} } }, [sexOverride])
  const g = build(sex)
  const photoCfg = PHOTOS[sex + '-' + view]
  const subs = useMemo(() => (sel && photoCfg ? subsFor(sel, photoCfg, view) : []), [sel, sex, view])
  const detail = useMemo(() => (sel ? groupDetail(sessions || [], sel) : null), [sel, sessions])
  const subDays = useMemo(() => Object.fromEntries(Object.entries((detail && detail.subs) || {}).map(([k, v]) => [k, v.days])), [detail])
  const target = sel && photoCfg ? zoomBox(sel, photoCfg) : [0, 0, 1254, 1254]
  const tkey = target.join(',')
  useEffect(() => {
    const from = vbRef.current, t0 = performance.now(); let raf
    const step = t => {
      const p = Math.min(1, (t - t0) / 380), e = 1 - Math.pow(1 - p, 3)
      const cur = from.map((v, i) => v + (target[i] - v) * e)
      vbRef.current = cur; setVb(cur)
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [tkey])
  const pick = name => { const k = PART2GROUP[name]; if (k) setSel(k) }
  const map = view === 'front' ? g.front : g.back
  const days = Object.fromEntries((rec || []).map(r => [r.muscle, r.days]))
  const CX = 220
  const base = { fill: 'rgba(255,255,255,0.07)', stroke: 'rgba(255,255,255,0.22)', strokeWidth: 1.2 }
  const half = (el, key) => (
    <g key={key}>
      <g transform={`translate(${CX} 0)`}>{el}</g>
      <g transform={`translate(${CX} 0) scale(-1 1)`}>{el}</g>
    </g>
  )
  const shape = (s, i, col) => typeof s === 'string'
    ? <path key={i} d={s} fill={col} fillOpacity=".78" stroke={col} strokeWidth="1" />
    : <ellipse key={i} cx={s.e[0]} cy={s.e[1]} rx={s.e[2]} ry={s.e[3]} transform={s.e[4] ? `rotate(${s.e[4]} ${s.e[0]} ${s.e[1]})` : undefined} fill={col} fillOpacity=".78" stroke={col} strokeWidth="1" />
  return (
    <div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
        {['front', 'back'].map(v => (
          <button key={v} onClick={() => { setView(v); setSel(null) }} style={{ padding: '5px 14px', borderRadius: 16, border: '1px solid ' + (view === v ? 'var(--accent)' : 'rgba(255,255,255,0.15)'), background: view === v ? 'rgba(var(--accent-rgb),0.16)' : 'transparent', color: '#fff', fontSize: '.72rem', fontWeight: 700, cursor: 'pointer', textTransform: 'capitalize' }}>{v}</button>
        ))}
      </div>
      {photoCfg ? <PhotoFigure rec={rec} cfg={photoCfg} sel={sel} onPick={pick} vb={vb} subs={subs} subDays={subDays} view={view} /> : <svg viewBox="0 0 440 535" style={{ width: '100%', display: 'block' }}>
        {/* silhouette */}
        <circle cx={CX} cy="44" r={sex === 'female' ? 21 : 23} {...base} />
        {sex === 'female' && <circle cx={CX} cy="16" r="10" {...base} />}
        <rect x={CX - 9} y="64" width="18" height="24" rx="6" {...base} />
        {half(<g>
          <path d={g.body.torso} {...base} />
          <path d={g.body.arm} {...base} />
          <ellipse cx={g.body.hand[0]} cy={g.body.hand[1]} rx={g.body.hand[2]} ry={g.body.hand[3]} {...base} />
          <path d={g.body.leg} {...base} />
          <ellipse cx={g.body.foot[0]} cy={g.body.foot[1]} rx={g.body.foot[2]} ry={g.body.foot[3]} {...base} />
        </g>, 'sil')}
        {sex === 'female' && view === 'front' && <path d={`M${CX - 30},112 Q${CX},150 ${CX + 30},112`} fill="none" stroke="rgba(255,255,255,0.12)" />}
        {/* muscles */}
        {Object.entries(map).map(([name, m]) => {
          const col = state(days[name]).col
          const els = m.shapes.map((s, i) => shape(s, i, col))
          return m.once ? <g key={name} transform={`translate(${CX} 0)`}>{els}</g> : half(<g>{els}</g>, name)
        })}
        {view === 'front' && <g transform={`translate(${CX} 0)`} stroke="rgba(0,0,0,0.35)" strokeWidth="1.2">{[188, 208, 226].map(y => <line key={y} x1={-(P[sex].W - 14)} x2={P[sex].W - 14} y1={y} y2={y} />)}<line x1="0" x2="0" y1="168" y2="232" /></g>}
        {/* callouts */}
        {Object.entries(map).map(([name, m]) => {
          const s = state(days[name]), right = m.side === 'r'
          const px = right ? CX + m.pt[0] : CX - m.pt[0], py = m.pt[1]
          const lx = right ? 352 : 88, ly = m.y
          const tx = right ? 360 : 80, anchor = right ? 'start' : 'end'
          return (
            <g key={name}>
              <polyline points={`${px},${py} ${lx - (right ? 14 : -14)},${ly} ${lx},${ly}`} fill="none" stroke={s.col} strokeWidth="1.3" />
              <circle cx={px} cy={py} r="3.2" fill="#fff" stroke={s.col} strokeWidth="1.5" />
              <text x={tx} y={ly - 3} textAnchor={anchor} fill="#fff" fontSize="13" fontWeight="700" fontFamily="DM Sans,sans-serif">{name}</text>
              <text x={tx} y={ly + 11} textAnchor={anchor} fill={s.col} fontSize="10.5" fontWeight="700" fontFamily="DM Sans,sans-serif">{s.head}</text>
              <text x={tx} y={ly + 23} textAnchor={anchor} fill="rgba(255,255,255,0.6)" fontSize="9" fontFamily="DM Sans,sans-serif">{s.sub}</text>
            </g>
          )
        })}
      </svg>}
      {photoCfg && sel && detail
        ? <DetailPanel gk={sel} subs={subs} rec={rec} subDays={subDays} detail={detail} onBack={() => setSel(null)} />
        : <div style={{ fontSize: '.62rem', color: 'rgba(255,255,255,0.45)', textAlign: 'center' }}>Tap a muscle to zoom in · Red = recovering · Green = ready · Amber = not trained in 5+ days</div>}
    </div>
  )
}
