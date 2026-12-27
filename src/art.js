import { clamp } from './music.js'
function dice(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
// A small family of screen-printed landscapes, drawn locally at high resolution.
const covers = new Map()
export function cover(id) {
  const k = { dusk: 0, mist: 1, tide: 2, midnight: 3, libai: 5, model: 6 }[id] ?? 4
  if (covers.has(k)) return covers.get(k)
  const seed = dice(71 + k),
    c = document.createElement('canvas')
  c.width = c.height = 320
  const ctx = c.getContext('2d')
  const [sky, sand, sun, a, b, d, ink] = [
    ['#eeaa75', '#ffdfad', '#ffefbc', '#da7345', '#a3442a', '#61322b', '#302728'],
    ['#a6b8a4', '#f6efd1', '#fff8d9', '#9fab91', '#538376', '#325a55', '#1c3536'],
    ['#6a9cb3', '#f6d2a5', '#fff4c9', '#628c92', '#376277', '#214462', '#152d44'],
    ['#283251', '#aa8ba3', '#ffe9b2', '#896f8b', '#404368', '#262a4b', '#15152c'],
    ['#cb9772', '#fde4af', '#fff0d0', '#c49356', '#a2633f', '#64412d', '#412927'],
    ['#7f9caa', '#dfded1', '#feefe0', '#83969b', '#446777', '#334353', '#1b2e39'],
    ['#b18a90', '#ecc2ad', '#f7dcc2', '#8e666a', '#79494e', '#56313b', '#321e2a'],
  ][k]
  const grad = ctx.createLinearGradient(0, 0, 0, 200)
  grad.addColorStop(0, sky)
  grad.addColorStop(1, sand)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 320, 320)
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  const sx = [196, 115, 92, 204, 146, 120, 202][k]
  ctx.fillStyle = sun
  ctx.beginPath()
  ctx.arc(sx, 103, k === 3 ? 28 : 55, 0, 7)
  ctx.fill()
  for (let i = 0; i < 60; i++)
    rect(seed() * 320, seed() * 125 + 24, seed() * 65, seed() * 3, '#fff5d935')
  function ridge(color, y, amp, phase) {
    ctx.beginPath()
    ctx.moveTo(0, 320)
    for (let x = 0; x <= 320; x++)
      ctx.lineTo(
        x,
        y +
          amp *
            (Math.sin(x * 0.014 + phase) +
              0.22 * Math.cos(x * 0.054 + phase) +
              0.05 * Math.sin(x * 0.22)) +
          seed() * 4
      )
    ctx.lineTo(320, 320)
    ctx.fillStyle = color
    ctx.fill()
  }
  ridge(a, 144, 26, k + 1.8)
  ridge(b, 177, 31, k - 1)
  ridge(d, 201, 21, k + 3)
  rect(0, 212, 320, 108, sand)
  for (let i = 0; i < 400; i++) {
    let x = seed() * 350 - 30
    rect(
      x,
      212 + seed() * 108,
      seed() * 47,
      seed() * 5,
      Math.abs(x - sx + 10) < seed() * 45 ? sun : [sky, a, b][i % 3]
    )
  }
  ridge(d, 284, 41, 4.6 + k)
  ridge(ink, 296, 34, k + 2.8)
  for (let j = 0; j < 26; j++) {
    const x = j < 12 ? seed() * 69 : 256 + seed() * 67,
      y = 301,
      h = (seed() * 0.82 + 0.18) * (x > 200 ? 102 : 190)
    rect(x, y - h, 2, h, ink)
    for (let i = 0; i < h; i += 1.6) {
      const w = (0.05 + seed() * 0.13) * i
      rect(x - w, y - h + i, w * 2, 3, ink)
    }
  }
  ctx.lineWidth = 3.5
  ctx.strokeStyle = ink
  for (let i = 0; i < 3; i++) {
    const x = (sx > 155 ? 54 : 190) + i * 26,
      y = [77, 55, 70][i]
    ctx.beginPath()
    ctx.moveTo(x - 11, y - 4)
    ctx.quadraticCurveTo(x - 3, y - 5, x, y + 3)
    ctx.quadraticCurveTo(x + 3, y - 4, x + 11, y - 7)
    ctx.stroke()
  }
  const im = ctx.getImageData(0, 0, 320, 320)
  for (let i = 0; i < im.data.length; i += 4) {
    let noise = seed() * 38 - 19
    for (let j = 0; j < 3; j++) im.data[i + j] += noise
  }
  ctx.putImageData(im, 0, 0)
  const url = c.toDataURL()
  covers.set(k, url)
  return url
}
function grain(w, h, light, uke) {
  const rand = dice(light ? 91 : 31)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d'),
    im = ctx.createImageData(w, h)
  const v = Array.from({ length: h + 300 }, () => rand() - 0.5)
  const base = light ? (uke ? [178, 104, 54] : [225, 166, 96]) : uke ? [104, 56, 32] : [76, 44, 32]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = 4 * (y * w + x),
        z =
          y + 80 + Math.sin(x * 0.005 + y * 0.025) * 2 + Math.cos(x * 0.0013 + y * 0.04) * 3 + 0.002 * x
      const f = Math.floor(z)
      const wave = (v[f] * (1 - z + f) + v[f + 1] * (z - f)) * 26
      const streak =
        wave +
        v[Math.floor(z * 0.3)] * 8 +
        Math.sin(z * 0.21 + Math.sin(x * 0.007)) * 3 +
        Math.sin(z * 0.067) * 4
      const l = light ? streak * 0.61 + rand() * 9 - 5 : streak + rand() * 12 - 6 - 14 * (y / h) ** 2
      for (let c = 0; c < 3; c++) im.data[i + c] = base[c] + l * [1, 0.83, 0.67][c]
      im.data[i + 3] = 255
    }
  ctx.putImageData(im, 0, 0)
  for (let i = 0; i < (w * h) / 100; i++) {
    ctx.fillStyle = rand() > 0.43 ? '#160a042d' : '#ffddad22'
    ctx.fillRect(w * rand(), h * rand(), 1 + rand() ** 3 * 27, rand() * 1.8)
  }
  return canvas
}
function gradient(ctx, x, y, w, h, stops) {
  let g = ctx.createLinearGradient(x, y, x + w, y + h)
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c))
  return g
}
export function geometry(w, h, count) {
  const small = w < 640,
    left = small ? 5 : 42,
    end = w * (small ? 0.973 : 0.815),
    top = small ? 13 : 26,
    bottom = h - top
  const n = small ? 6 : 12,
    nut = left + (small ? 39 : 54)
  const edge = [left, nut]
  for (let i = 1; i <= n; i++)
    edge.push(nut + ((end - nut) * (1 - 2 ** (-i / 12))) / (1 - 2 ** (-n / 12)))
  const y = Array.from({ length: count }, (_, i) => top + 16 + ((bottom - top - 32) * i) / (count - 1))
  return { w, h, left, end, top, bottom, nut, edge, y, n, small }
}
export function paint(canvas, g, uke) {
  const { w, h, left, end, top, bottom, nut, edge, y, small } = g
  const ratio = clamp(window.devicePixelRatio || 1, 1.6, 2.5)
  canvas.width = Math.round(w * ratio)
  canvas.height = Math.round(h * ratio)
  const ctx = canvas.getContext('2d')
  ctx.scale(ratio, ratio)
  const fill = (x, y, w, h, c) => {
    ctx.fillStyle = c
    ctx.fillRect(x, y, w, h)
  }
  function circle(x, y, r, c) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = c
    ctx.fill()
  }
  const H = bottom - top
  if (!small) {
    ctx.save()
    const x = end - w * 0.032
    ctx.beginPath()
    ctx.moveTo(x + 27, 0)
    ctx.bezierCurveTo(x - 28, h * 0.34, x - 28, h * 0.66, x + 27, h)
    ctx.lineTo(w, h)
    ctx.lineTo(w, 0)
    ctx.closePath()
    ctx.shadowColor = '#48230e59'
    ctx.shadowBlur = 10
    ctx.shadowOffsetY = 5
    ctx.fillStyle = '#462007'
    ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.clip()
    const wood = grain(Math.ceil((w - x + 38) * 2), Math.ceil(h * 2), true, uke)
    ctx.drawImage(wood, x - 36, 0, w - x + 38, h)
    fill(
      x - 36,
      0,
      w - x + 38,
      h,
      gradient(ctx, x - 34, 0, w - x + 34, h, ['#49200a62', '#ffd98b19', '#ffefc335', '#83380f28'])
    )
    ctx.lineWidth = 10
    ctx.strokeStyle = '#673717'
    ctx.stroke()
    ctx.lineWidth = 6
    ctx.strokeStyle = '#fce1a8'
    ctx.stroke()
    ctx.lineWidth = 3
    ctx.strokeStyle = '#6c391d'
    ctx.stroke()
    const cx = w * 0.983,
      cy = h / 2,
      r = Math.min(h * 0.407, w * 0.105)
    for (const [j, col] of [
      [15, '#412312'],
      [14, '#f4d296'],
      [12, '#411f10'],
      [10, '#bc8048'],
      [9, '#261917'],
      [4.5, '#ebbb73'],
      [3, '#462011'],
      [1, '#f4d296'],
      [-1, '#4c2a15'],
      [-3, '#1a100d'],
    ])
      circle(cx, cy, r + j, col)
    for (let j = 0; j < 200; j++) {
      const a = (j * 2 * Math.PI) / 200
      circle(
        cx + Math.sin(a) * (r + 6.8),
        cy + Math.cos(a) * (r + 6.8),
        1.35,
        j % 2 ? '#d8a461' : '#936439'
      )
    }
    const hole = ctx.createRadialGradient(cx, cy + r * 0.8, 0, cx, cy, r)
    hole.addColorStop(0, '#4d2c1d')
    hole.addColorStop(0.68, '#211511')
    hole.addColorStop(1, '#0d0807')
    circle(cx, cy, r - 5, hole)
    ctx.restore()
  }
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(left, top, end - left, H, 5)
  ctx.shadowColor = '#34170860'
  ctx.shadowBlur = 12
  ctx.shadowOffsetY = 7
  ctx.fillStyle = '#321e12'
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.clip()
  ctx.drawImage(
    grain(Math.ceil((end - left) * 2), Math.ceil(H * 2), false, uke),
    left,
    top,
    end - left,
    H
  )
  fill(
    left,
    top,
    end - left,
    H,
    gradient(ctx, 0, top, 0, H, ['#ffdfae18', '#361a1011', '#0a020023', '#08030260'])
  )
  for (const j of [0, H - 4])
    fill(
      left,
      top + j,
      end - left,
      4,
      gradient(ctx, 0, top + j, 0, 4, ['#291509', '#e3cda7', '#9e805f', '#2d1c12'])
    )
  fill(left, top, nut - left, H, '#11060152')
  const pearl = grain(40, 40, true, false)
  for (let i = 1; i < edge.length; i++) {
    const x = edge[i],
      b = i === 1 ? 8 : 4
    fill(
      x - b * 0.5 - 3,
      top,
      b + 6,
      H,
      gradient(ctx, x - b * 0.5 - 3, 0, b + 6, 0, ['#0000', '#130700ae', '#0000'])
    )
    fill(
      x - b * 0.5,
      top,
      b,
      H,
      gradient(
        ctx,
        x - b * 0.5,
        0,
        b,
        0,
        i === 1
          ? ['#aa9173', '#fff7de', '#e2ceab', '#bda686']
          : ['#6d6054', '#e8e1cd', '#f8f4e6', '#bcb4a4', '#69594a']
      )
    )
    if ([3, 5, 7, 9, 12].includes(i - 1)) {
      const mid = (x + edge[i - 1]) / 2
      for (const cy of i === 13 ? [y[1], y.at(-2)] : [h / 2]) {
        const yy = i === 13 ? h / 2 + (cy < h / 2 ? -1 : 1) * (y[1] - y[0]) : cy
        const radius = small ? 5 : 6.7
        circle(mid, yy, radius + 0.8, '#36251e')
        circle(
          mid,
          yy,
          radius,
          gradient(ctx, mid - 4, yy - 4, 10, 10, ['#f5e7c9', '#b5ad9d', '#fff8de'])
        )
        ctx.globalAlpha = 0.14
        ctx.drawImage(pearl, mid - 4, yy - 4, 8, 8)
        ctx.globalAlpha = 1
      }
    }
  }
  ctx.restore()
  y.forEach((cy, i) => {
    const thick = uke ? 2.3 : 1.25 + i * 0.49
    ctx.shadowColor = '#080303dd'
    ctx.shadowBlur = 3
    ctx.shadowOffsetY = 2.2
    const coil =
      uke || i < 3
        ? ['#81786d', '#f9f5e4', '#ded6c9', '#6a5a52']
        : ['#6d4528', '#fbdfae', '#e8c691', '#90663b']
    fill(
      left,
      cy - thick / 2,
      (small ? end : w) - left,
      thick,
      gradient(ctx, 0, cy - thick / 2, 0, thick, coil)
    )
    ctx.shadowColor = 'transparent'
    if (!uke && i > 2)
      for (let x = left; x < (small ? end : w); x += 1.65)
        fill(x, cy - thick / 2, 0.55, thick, '#482a1970')
  })
}
