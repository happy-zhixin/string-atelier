import { pitch, names, instruments, clamp } from './music.js'
import { icon } from './icons.js'

let page, per, staff, start, count
export function scoreHTML() {
  return `<div class="notation"><button data-do="page-prev" class="page-nav" title="上一行" aria-label="上一行">${icon('left')}</button><div class="staff"></div><button data-do="page-next" class="page-nav" title="下一行" aria-label="下一行">${icon('right')}</button></div>`
}
export function barsPerPage() {
  const width = document.querySelector('#stage').clientWidth
  return width < 520 ? 1 : width < 890 ? 2 : 4
}
export function drawStaff(state, beat, force = false) {
  const { song, inst, answers, mode, hint, index, loop } = state
  const ear = mode === 'ear'
  const next = document.querySelector('.staff')
  if (!next) return
  per = ear || !song.patterns ? 1 : barsPerPage()
  const nextPage = Math.min(
    Math.floor((song.beats - 0.01) / (per * 4)),
    Math.floor(Math.max(beat, 0) / (per * 4))
  )
  if (force || staff !== next || nextPage !== page) {
    staff = next
    page = nextPage
    start = page * per * 4
    count = Math.min(per, (song.beats - start) / 4)
    const piano = inst === 'piano'
    const strings = piano ? ['高', '中', '低'] : instruments[inst].tuning.map((n) => names[n % 12])
    const span = 100 / (strings.length - 1)
    let labels = '',
      lines = '',
      bars = ''
    strings.forEach((name, i) => {
      labels += `<span style="top:${span * i}%">${name}</span>`
      lines += `<div class="wire" style="top:${span * i}%"></div>`
    })
    for (let j = 0; j < count; j++) {
      const bar = start / 4 + j
      const selected = loop && bar >= loop[0] && bar <= loop[1]
      bars += `<div class="measure ${selected ? 'selected' : ''}" style="left:${(j * 100) / count}%;width:${100 / count}%">
    <button class="chord" data-do="seek-bar" data-val="${bar}" title="第 ${bar + 1} 小节"><small>${String(bar + 1).padStart(2, '0')}</small>${ear ? '' : song.harmony[bar] || ''}${selected ? icon('repeat', 14) : ''}</button>
    ${ear ? `<span class="ear-label">第 ${bar + 1} / ${song.beats / 4} 小节</span>` : ''}
    </div>`
    }
    for (let i = 0; i < song.notes.length; i++) {
      const n = song.notes[i]
      if (n.at < start || n.at >= start + 4 * count) continue
      const solved = answers.get(i) === 'hit'
      const hide = ear && !solved && !(hint && i === index)
      const row = hide ? (strings.length - 1) / 2 : piano ? clamp(5 - Math.floor(n.m / 12), 0, 2) : n.s
      const text = hide ? '?' : piano ? pitch(n.m) : n.f
      bars += `<button data-do="seek-note" data-val="${i}" class="tab-note ${hide ? 'hidden-note' : ''} ${piano ? 'pitch' : ''} ${answers.get(i) || ''}" style="left:${leftOf(n.at)}%;top:${row * span}%" title="${hide ? '听这个音' : piano ? pitch(n.m) : n.s + 1 + ' 弦 ' + n.f + ' 品 · ' + pitch(n.m)}">${text}</button>`
    }
    staff.innerHTML = `<div class="tuning">${labels}</div><div class="sheet">${lines + bars}<div id="cursor"></div></div>`
    const prev = staff.previousElementSibling,
      after = staff.nextElementSibling
    prev.disabled = !page
    after.disabled = start + per * 4 >= song.beats
  }
  const pos = leftOf(clamp(beat, start, start + count * 4 - 0.001))
  const cursor = staff.querySelector('#cursor')
  cursor.style.left = pos + '%'
  const active = staff.querySelector('[data-do="seek-note"][data-val="' + index + '"]')
  const past = staff.querySelector('.current')
  if (past !== active) {
    past?.classList.remove('current')
    active?.classList.add('current')
  }
}
function leftOf(beat) {
  const t = (beat - start) / 4
  return ((Math.floor(t) + 0.092 + (t % 1) * 0.88) / count) * 100
}
export function resetNoteStyles(answers) {
  document.querySelectorAll('.tab-note').forEach((el) => {
    const val = answers.get(+el.dataset.val)
    el.classList.toggle('hit', val === 'hit')
    el.classList.toggle('miss', val === 'miss')
  })
}
