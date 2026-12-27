import { instruments, names, pitch, clamp } from './music.js'
import { geometry, paint } from './art.js'
const board = document.querySelector('#board')
let g,
  config,
  offset = 0,
  lastInst,
  pianoBase = 36,
  pianoKeys = []
let cached = ''
const pos = (x, y) => `style="left:${x}px;top:${y}px"`
const black = (m) => [1, 3, 6, 8, 10].includes(m % 12)
function drawKeyboard(w) {
  const { keys } = config
  const whites = w < 640 ? 10 : 17
  const h = board.clientHeight - 18
  let j = 0,
    low = pianoBase
  const whiteKeys = 'ZXCVBNM' + 'QWERTYU' + 'IOP',
    blackKeys = 'SDGHJ2356790'
  let dark = 0
  pianoKeys = []
  while (j < whites) {
    let m = low++
    const sharp = black(m),
      width = w / whites
    const key = (sharp ? blackKeys[dark++] : whiteKeys[j]) || ''
    pianoKeys.push({ m, key, x: width * (j + (sharp ? 0 : 0.5)), y: sharp ? h * 0.4 : h * 0.77, sharp })
    if (!sharp) j++
  }
  board.innerHTML =
    '<div class="piano">' +
    pianoKeys
      .map(
        ({ x, sharp, m, key }) =>
          `<button class="ivory ${sharp ? 'ebony' : ''}" tabindex="-1" style="left:${x}px;width:${(w / whites) * (sharp ? 0.58 : 1)}px" aria-label="${pitch(m)}" data-m="${m}">${keys ? key : ''}<small>${m % 12 === 0 ? pitch(m) : ''}</small></button>`
      )
      .join('') +
    '</div><div class="dots"></div>'
}
function xy(n) {
  if (config.inst === 'piano') return pianoKeys.find((k) => k.m === n.m)
  const col = n.f === 0 ? 0 : n.f - offset
  if (n.f > 0 && (col < 1 || col > g.n)) return
  return {
    x: (g.edge[col] + g.edge[col + 1]) / 2,
    y: g.y[n.s],
    key: config.keys ? instruments[config.inst].keys[n.s] : '',
  }
}
export function showBoard(c) {
  config = c
  const w = board.clientWidth,
    h = board.clientHeight - 24
  if (!w) return
  const { inst, keys, target, preview, shape } = c
  if (inst !== lastInst) {
    offset = 0
    pianoBase = w < 640 ? 48 : 36
    lastInst = inst
  }
  const piano = inst === 'piano',
    { tuning } = instruments[inst]
  g = geometry(w, h, tuning.length)
  if (g.n === 12 || shape?.length) offset = 0
  if (!piano && target?.f > 0) offset = target.f <= g.n ? 0 : 6
  if (piano) {
    const span = w < 640 ? 16 : 28
    if (target && (target.m < pianoBase || target.m > pianoBase + span))
      pianoBase = Math.floor(target.m / 12) * 12
    if (c.base != null) pianoBase = c.base
    if (!target && shape?.length) pianoBase = Math.floor(shape[0].m / 12) * 12
  }
  const hash = [w, h, inst, keys, offset, pianoBase].join('/')
  if (hash !== cached) {
    cached = hash
    if (piano) drawKeyboard(w)
    else {
      let html = '<canvas aria-hidden="true"></canvas>'
      const { edge, left, small } = g
      g.y.forEach((y, s) => {
        const n = tuning[s]
        if (!small && keys)
          html += `<kbd class="side" ${pos(left - 24, y)}>${instruments[inst].keys[s]}</kbd>`
        html += `<span class="open" ${pos((left + edge[1]) / 2, y)}>${names[n % 12]}</span>`
      })
      for (let j = 0; j < edge.length - 1; j++) {
        html += `<span class="fret" ${pos((edge[j] + edge[j + 1]) / 2, g.bottom + 22)}>${j ? offset + j : '0'}</span>`
      }
      board.innerHTML = html + '<div class="dots"></div>'
      paint(board.querySelector('canvas'), g, inst === 'uke')
    }
  }
  const dots = board.querySelector('.dots')
  dots.innerHTML = ''
  for (const n of shape || []) marker(n, 'shape')
  if (preview && (!target || target.m !== preview.m)) marker(preview, 'preview')
  if (target) marker(target, 'target')
  board.querySelectorAll('kbd.side').forEach((k, i) => k.classList.toggle('lit', target?.s === i))
  board
    .querySelectorAll('.ivory')
    .forEach((k) => k.classList.toggle('lit', target?.m === Number(k.dataset.m)))
}
export function shiftBoard(d) {
  if (config.inst === 'piano') config.base = clamp(pianoBase + d * 12, 24, 96)
  else offset = offset === 6 ? 0 : 6
  showBoard({ ...config, target: null, shape: null })
}
function marker(n, type, duration = 0) {
  const p = xy(n)
  if (!p) return
  const el = document.createElement('span')
  el.className = 'dot ' + type
  el.style.left = p.x + 'px'
  el.style.top = p.y + 'px'
  el.textContent =
    type === 'preview' ? '' : type === 'target' && config.keys && p.key ? p.key : names[n.m % 12]
  if (type === 'target') el.dataset.note = n.m
  ;(duration ? board : board.querySelector('.dots')).append(el)
  if (duration) setTimeout(() => el.remove(), duration)
}
export function flash(n, kind = 'play') {
  marker(n, 'flash ' + kind, 450)
  if (config.inst === 'piano') {
    const k = board.querySelector('[data-m="' + n.m + '"]')
    if (k) {
      k.classList.add('pressed')
      setTimeout(() => k.classList.remove('pressed'), 150)
    }
  }
}
function at(x, y) {
  if (config.inst === 'piano') {
    const node = document.elementFromPoint(x, y)?.closest('[data-m]')
    return node ? { m: +node.dataset.m } : null
  }
  const r = board.getBoundingClientRect()
  x -= r.left
  y -= r.top
  if (x < 0 || x > g.w || y < g.top - 5 || y > g.bottom + 5) return null
  const s = clamp(Math.round((y - g.y[0]) / (g.y[1] - g.y[0])), 0, g.y.length - 1)
  if (x < g.left && config.target?.s === s) return config.target
  const col = g.edge.findIndex((v) => v > x) - 1
  const f = col < 0 ? (config.shape?.find((n) => n.s === s)?.f ?? 0) : col === 0 ? 0 : col + offset
  return { m: instruments[config.inst].tuning[s] + f, s, f }
}
export function keyNote(letter) {
  const { inst, target, shape } = config
  if (inst === 'piano') {
    const k = pianoKeys.find((n) => n.key === letter)
    return k ? { m: k.m } : null
  }
  const s = instruments[inst].keys.indexOf(letter)
  if (s === -1) return
  if (target?.s === s) return target
  const f = shape?.find((n) => n.s === s)?.f ?? 0
  return { s, f, m: instruments[inst].tuning[s] + f }
}
export function shortcut(n) {
  return xy(n)?.key
}
export function bindBoard(onNote) {
  const fingers = new Map()
  function pluck(e) {
    const note = at(e.clientX, e.clientY)
    const id = note?.m + '-' + note?.s
    if (note && id !== fingers.get(e.pointerId)) {
      fingers.set(e.pointerId, id)
      onNote(note)
    }
  }
  board.onpointerdown = (e) => {
    if (e.button !== 0) return
    e.preventDefault()
    board.setPointerCapture(e.pointerId)
    pluck(e)
  }
  board.onpointermove = (e) => {
    if (board.hasPointerCapture(e.pointerId)) pluck(e)
  }
  board.onlostpointercapture = (e) => fingers.delete(e.pointerId)
  board.addEventListener('click', (e) => {
    if (e.detail === 0 && e.target.closest('[data-m]'))
      onNote({ m: +e.target.closest('[data-m]').dataset.m })
  })
}
