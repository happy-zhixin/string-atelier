import { icon, esc } from './icons.js'
import {
  instruments,
  adapt,
  studies,
  chords,
  grip,
  customSong,
  pitch,
  clock,
  clamp,
  tabText,
  accuracy,
} from './music.js'
import { ready, now, sound, click, hush, setVolume } from './audio.js'
import { cover } from './art.js'
import { showBoard, bindBoard, flash, keyNote, shortcut, shiftBoard } from './board.js'
import { scoreHTML, drawStaff, barsPerPage, resetNoteStyles } from './score.js'
import { openClip } from './listen.js'
import { findTrack, trackCards, renderTrack, attachFile, importPanel } from './catalog.js'
let along = null,
  pendingTrack = null

const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)]
const modal = $('#modal'),
  menu = $('#menu')
const get = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem('atelier.' + key)) ?? fallback
  } catch {
    return fallback
  }
}
function save(key, data) {
  try {
    localStorage.setItem('atelier.' + key, JSON.stringify(data))
  } catch {
    toast('存储空间不足，这次修改只在当前页面生效')
  }
}
const songs = get('songs', []),
  bests = get('bests', {})
const state = {
  mode: 'follow',
  inst: get('inst', 'guitar'),
  source: studies[0],
  index: 0,
  beat: 0,
  answers: new Map(),
  speed: 1,
  metro: false,
  loop: null,
  keys: get('keys', true),
  style: get('style', 'rhythm'),
  run: '',
  right: 0,
  wrong: 0,
  combo: 0,
  longest: 0,
  hint: false,
  shape: null,
}
const s = state
// The browser holds the original file only for this session. Library storage
// contains transcribed notes, never the audio, blob URL, or full local path.
const recordings = new Map()
let accompaniment,
  usingOriginal = false
function registerClip(id, clip) {
  if (recordings.has(id)) {
    const old = recordings.get(id).player
    old.pause()
    URL.revokeObjectURL(old.src)
  }
  const player = new Audio(URL.createObjectURL(clip.file))
  player.preload = 'auto'
  player.preservesPitch = true
  recordings.set(id, { ...clip, player, enabled: true })
}
function startOriginal() {
  const clip = recordings.get(s.song.id)
  if (!clip?.enabled || s.mode !== 'follow' || s.run === 'wait') return
  const at = clip.start + (s.beat * 60) / s.song.bpm
  if (at >= clip.end) return
  const player = (accompaniment = clip.player)
  player.playbackRate = s.speed
  player.volume = volume * (s.run === 'demo' ? 1 : 0.62)
  player.currentTime = at
  usingOriginal = true
  player.play().catch((e) => {
    if (player === accompaniment && e.name !== 'AbortError') {
      usingOriginal = false
      toast('原音无法播放，已切换到乐器示范')
    }
  })
}
function pauseOriginal() {
  accompaniment?.pause()
  accompaniment = null
  usingOriginal = false
}
let volume = get('volume', 0.72),
  toastTimer,
  reactionTimer,
  frame,
  origin,
  fromBeat,
  toBeat,
  nextSound,
  tick,
  lead,
  recording = null
setVolume(volume)
s.song = adapt(s.source, s.inst)
const modes = [
  ['follow', '歌曲跟练'],
  ['ear', '听音扒谱'],
  ['free', '自由弹奏'],
]
const button = (action, inside, cls = '', title = '', val = '') =>
  `<button data-do="${action}" class="${cls}" ${title ? `title="${title}" aria-label="${title}"` : ''} data-val="${esc(val)}">${inside}</button>`
const key = (k) => `<kbd>${k}</kbd>`
const iButton = (name, title, action = name, size = 18, cls = '') =>
  button(action, icon(name, size), 'square ' + cls, title)
const time = () => 60 / s.song.bpm / s.speed
const current = () => s.song.notes[s.index]
const bar = () => clamp(Math.floor(s.beat / 4), 0, s.song.beats / 4 - 1)
const first = (b) => {
  const i = s.song.notes.findIndex((n) => n.at >= b - 0.0001)
  return i < 0 ? s.song.notes.length : i
}
function toast(text) {
  const el = $('#toast')
  el.textContent = text
  el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('show'), 2450)
}
function reaction(text, type = '') {
  const el = $('#reaction')
  el.className = ''
  el.textContent = text
  void el.offsetWidth
  el.className = 'anim ' + type
  clearTimeout(reactionTimer)
  reactionTimer = setTimeout(() => (el.className = ''), 730)
}
function dialog(title, body, cls = '') {
  menu.hidden = true
  modal.className = cls
  modal.innerHTML = `<div class="dialog-head"><h2 id="modal-title">${title}</h2>${iButton('close', '关闭')}</div>${body}`
  if (!modal.open) modal.showModal()
}
function popup(anchor, body) {
  const name = anchor.dataset.do
  if (!menu.hidden && menu.dataset.name === name) {
    menu.hidden = true
    return
  }
  menu.hidden = false
  menu.dataset.name = name
  menu.innerHTML = body
  const r = anchor.getBoundingClientRect(),
    w = menu.offsetWidth,
    h = menu.offsetHeight
  menu.style.left = clamp(r.left + r.width / 2 - w / 2, 10, innerWidth - w - 10) + 'px'
  menu.style.top = (r.bottom + h + 15 < innerHeight ? r.bottom + 7 : Math.max(10, r.top - h - 7)) + 'px'
}
function option(act, txt, val, selected) {
  return button(
    act,
    txt + (selected ? icon('check', 16) : ''),
    'option' + (selected ? ' chosen' : ''),
    '',
    val
  )
}
function nav() {
  $('nav').innerHTML = modes
    .map(([id, name]) => button('mode', icon(id, 19) + name, s.mode === id ? 'active' : '', '', id))
    .join('')
  $('[data-do="volume"]').innerHTML = icon(volume ? 'sound' : 'mute', 20)
}
function metadata(song) {
  const level = ['自制', '入门', '进阶', '挑战'][song.level]
  return `<span class="level l${song.level}"><b></b><b></b><b></b>${level}</span>${song.key ? '<i></i>' + song.key + ' 大调' : ''}<i></i>4/4 拍<i></i><span class="bpm">${icon('note', 14)}${song.bpm} BPM</span>`
}
function lesson() {
  const free = s.mode === 'free',
    ear = s.mode === 'ear'
  const { song } = s
  const clip = recordings.get(song.id)
  $('#lesson').innerHTML = free
    ? `
  ${along ? `<button class="song-name" data-do="library"><img src="${cover(along.id)}" alt=""><span><strong>${along.title}${icon('down', 16)}</strong><span class="meta">${along.artist} · 原音跟弹</span></span></button>` : '<div><h1>自由弹奏</h1><p class="muted">选一个和弦，扫弦或拨出自己的旋律。</p></div>'}
  <div class="actions">${button('record', icon(recording ? 'stop' : 'record', 15) + (recording ? '结束录制' : '录制旋律'), 'line record')}</div>`
    : `
  <button class="song-name" data-do="library" title="切换曲目">
    <img src="${cover(song.trackId || song.id)}" alt="">
    <span><strong><span>${esc(song.title)}</span>${icon('down', 19)}</strong><span class="meta">${metadata(song)}</span></span>
  </button>
  <div class="actions">
   <div class="stats">
    <div>${icon('flame', 21)}<b id="combo">0</b>连击</div>
    <span class="divide"></span>
    <div>${icon('aim', 20)}<b id="accuracy">—</b>准确率</div>
   </div>
   ${ear ? button('upload', icon('upload') + '导入音频', 'line') : (clip ? button('backing', icon('ear', 16) + '原音', 'line backing' + (clip.enabled ? ' on' : ''), '使用本次导入的音频伴练，仅在当前页面有效') : '') + button('demo', '', 'line')}
  </div>`
  stats()
}
function stats() {
  if (!$('#combo')) return
  $('#combo').textContent = s.combo
  const p = accuracy(s.right, s.wrong)
  $('#accuracy').textContent = p === null ? '—' : p + '%'
}
function stage() {
  if (s.mode === 'free') {
    $('#stage').innerHTML =
      `<div class="free-intro"><b>和弦</b><span id="rec-info">${recording ? '● 0 个音' : s.inst === 'piano' ? '点选和弦，空格重弹' : '数字键切换和弦，空格扫弦'}</span></div>
   <div class="grips">${chords.map((c, i) => button('chord', `<small>${i + 1}</small><strong>${c}</strong>${diagram(c)}`, s.shape === c ? 'chosen' : '', '', c)).join('')}</div>
   <div class="free-row">${button('strum', '↓ 下扫', 'line', '', 'down')}${button('strum', '↑ 上扫', 'line', '', 'up')}${button('clear-shape', '松开和弦', '')}</div>`
    return
  }
  const ear = s.mode === 'ear'
  $('#stage').innerHTML =
    scoreHTML() +
    `
  <div class="progress"><time id="time"></time><input id="seek" type="range" min="0" max="${s.song.beats}" step=".002" aria-label="播放位置"><time>${clock((s.song.beats * 60) / s.song.bpm)}</time></div>
  <div class="transport">
   <div class="settings">
    ${button('speed', icon('speed', 19) + '<b>' + speed(s.speed) + '</b>' + icon('down', 14), '', '播放速度')}
    ${ear ? '' : button('repeat', icon('repeat', 19) + '<span>循环</span>', s.loop ? 'on' : '', '循环小节')}
    ${iButton('metro', '节拍器', 'metro', 20, s.metro ? 'on' : '')}
   </div>
   <div class="player">
    ${iButton('prev', '上一小节', 'prev', 20)}
    ${button('play', '', 'play')}
    ${iButton('next', '下一小节', 'next', 20)}
   </div>
   <div class="choice">${ear ? button('hint', icon('bulb', 18) + '提示', 'line') + button('rehear', '听单音', 'line') : `<div class="segment">${button('style', '等我弹', s.style === 'wait' ? 'chosen' : '', '弹对后再前进', 'wait')}${button('style', '跟节奏', s.style === 'rhythm' ? 'chosen' : '', '按节拍挑战', 'rhythm')}</div>`}</div>
  </div>`
  $('#seek').oninput = (e) => seek(+e.target.value, false)
  $('#seek').onchange = (e) => e.target.blur()
  updateScore(true)
  controls()
}
function speed(rate) {
  return (Number.isInteger(rate) ? rate.toFixed(1) : rate) + '×'
}
function updateScore(force = false) {
  if (s.mode === 'free') return
  drawStaff(s, s.beat, force)
  const progress = $('#seek')
  progress.value = s.beat
  progress.style.setProperty('--fill', Math.max(0.1, (s.beat / s.song.beats) * 100) + '%')
  $('#time').textContent = clock((Math.max(s.beat, 0) * 60) / s.song.bpm)
}
function controls() {
  const play = $('[data-do="play"]'),
    demo = $('[data-do="demo"]')
  if (!play) return
  const isDemo = s.run === 'demo'
  const pause = s.run && !isDemo
  play.innerHTML = icon(pause ? 'pause' : 'play', 24)
  play.title = play.ariaLabel = pause ? '暂停' : s.mode === 'ear' ? '听本小节' : '开始练习'
  if (demo) {
    demo.innerHTML = icon(isDemo ? 'stop' : 'phones', 18) + (isDemo ? '停止示范' : '听示范')
    demo.classList.toggle('on', isDemo)
  }
  const loop = $('[data-do="repeat"]')
  if (loop) {
    loop.classList.toggle('on', !!s.loop)
    loop.querySelector('span').textContent = s.loop ? s.loop.map((b) => b + 1).join('–') : '循环'
  }
}
function diagram(c) {
  const notes = grip(s.inst, c)
  if (s.inst === 'piano')
    return (
      '<span class="triad">' +
      notes
        .slice(-3)
        .map((n) => pitch(n.m))
        .join(' ') +
      '</span>'
    )
  const len = instruments[s.inst].tuning.length,
    w = (len - 1) * 10
  let content = ''
  for (let i = 0; i <= 4; i++) content += `<path d="M0 ${i * 11}h${w}" stroke-width="${i ? 1 : 2}"/>`
  for (let i = 0; i < len; i++) {
    const x = i * 10,
      n = notes.find((n) => n.s === len - 1 - i)
    content +=
      `<path d="M${x} 0v44"/>` +
      (n
        ? `<circle cx="${x}" cy="${n.f ? n.f * 11 - 5 : -7}" r="${n.f ? 3.6 : 2.2}" fill="${n.f ? 'currentColor' : 'none'}"/>`
        : `<path d="M${x - 2} -9l4 4m-4 0 4-4"/>`)
  }
  return `<svg viewBox="-5 -12 ${w + 10} 59" height="63" stroke="currentColor" fill="none">${content}</svg>`
}
function toolBar() {
  const inst = instruments[s.inst]
  $('#bar').innerHTML =
    `<div class="inst-select">${button('instrument', icon(s.inst === 'piano' ? 'free' : 'guitar', 21) + inst.name + icon('down', 16))}
 ${s.inst === 'piano' ? '' : `<span class="divide"></span><span class="tune">标准调弦</span>`}</div>
 <div class="board-options">
 ${s.mode !== 'follow' && s.inst !== 'piano' ? button('shift', '换把位', 'only-mobile', '', '1') : ''}
 ${s.inst === 'piano' ? button('shift', '−8ᵛᵃ', '', '低八度', '-1') + button('shift', '+8ᵛᵃ', '', '高八度', '1') : ''}
 ${button('keys', icon('keys', 19) + '键位提示<span class="toggle ' + (s.keys ? 'on' : '') + '"></span>')}
 <span class="divide"></span>${iButton(document.fullscreenElement || document.body.classList.contains('focus') ? 'shrink' : 'expand', '切换全屏', 'full', 18)}</div>`
}
function getTarget() {
  if (s.mode === 'free' || (s.mode === 'ear' && !s.hint) || s.run === 'ear') return null
  if (s.loop && s.index >= first(4 * (s.loop[1] + 1))) return null
  return current()
}
function board() {
  const target = getTarget()
  const preview =
    target && s.mode === 'follow' && (!s.loop || s.index + 1 < first((s.loop[1] + 1) * 4))
      ? s.song.notes[s.index + 1]
      : null
  showBoard({
    keys: s.keys,
    inst: s.inst,
    target,
    preview,
    shape: s.shape ? grip(s.inst, s.shape) : null,
  })
  guide()
}
function guide() {
  const n = getTarget(),
    mobile = innerWidth < 700
  let text = ''
  if (s.mode === 'free') {
    text = s.shape
      ? '<b>' + s.shape + '</b>　' + (mobile ? '点击下扫或上扫' : '按 ' + key('Space') + ' 扫弦')
      : '点击琴键，或按住滑动弹奏'
    if (!s.shape && s.inst !== 'piano') text = '点击品位拨弦，按住上下滑动可扫弦'
  } else if (s.mode === 'ear' && !s.hint) {
    text = s.run === 'ear' ? '仔细听这一小节，试着记住每个音' : '点播放听一小节，再在乐器上找出旋律'
  } else if (n) {
    const k = shortcut(n)
    const where = s.inst === 'piano' ? pitch(n.m) : `${n.s + 1} 弦 ${n.f ? n.f + ' 品' : '空弦'}`
    text = `<span class="hint-dot"></span>${where}${k && s.keys && !mobile ? '　按 ' + key(k) + ' 或点击亮起的位置' : '　点击亮起的位置'}`
    if (!mobile && s.mode === 'follow')
      text += '<span class="divide"></span>' + key('Space') + (s.run ? ' 暂停' : ' 开始练习')
  } else text = '本段结束'
  $('#guide').innerHTML = text
}
function render() {
  renderTrack(
    along,
    volume,
    (slice) => {
      if (recording) {
        toast('请先结束录制')
        return
      }
      openClip(along.file, s.inst, volume, { dialog, modal, toast, done: keep, track: along, slice })
    },
    toast
  )
  nav()
  lesson()
  stage()
  toolBar()
  board()
}
function stop(silence = true) {
  along?.player.pause()
  cancelAnimationFrame(frame)
  pauseOriginal()
  s.run = ''
  if (silence) hush()
  controls()
}
function reset(beat = 0) {
  stop()
  s.right = s.wrong = s.longest = s.combo = 0
  s.answers.clear()
  s.hint = false
  s.shape = null
  s.beat = beat
  s.index = first(beat)
}
function choose(source, mode = 'follow', track = null) {
  along?.player.pause()
  along = track
  s.mode = mode
  s.source = source
  s.song = adapt(source, s.inst)
  s.loop = null
  reset()
  render()
}
function seek(beat, snap = true) {
  stop()
  beat = clamp(beat, 0, s.song.beats - 0.01)
  if (s.loop && (beat < s.loop[0] * 4 || beat >= (s.loop[1] + 1) * 4)) s.loop = null
  if (s.mode === 'ear') {
    beat = Math.floor(beat / 4) * 4
  }
  s.index = Math.min(first(beat), s.song.notes.length - 1)
  if (s.mode === 'ear') {
    for (let i = s.index; i < first(beat + 4); i++) s.answers.delete(i)
  }
  s.beat = snap ? current().at : beat
  s.hint = false
  s.combo = 0
  updateScore(true)
  stats()
  controls()
  board()
}
function bounds() {
  if (s.mode === 'ear') return [bar() * 4, (bar() + 1) * 4]
  if (s.loop) return [s.loop[0] * 4, (s.loop[1] + 1) * 4]
  return [0, s.song.beats]
}
function start(kind, leadIn = true) {
  ready()
  stop()
  const [a, b] = bounds()
  if (s.beat < a || s.beat >= b || !current()) {
    s.beat = a
    s.index = first(a)
  }
  if (s.loop && first(a) === first(b)) {
    toast('这一段没有音符，请调整循环小节')
    return
  }
  s.run = kind
  if (kind === 'wait') {
    s.beat = current().at
    reaction('等你弹奏')
    controls()
    board()
    updateScore()
    return
  }
  if (kind === 'ear') s.beat = a
  fromBeat = s.beat
  toBeat = b
  lead = kind === 'rhythm' && leadIn ? 3 : 0
  origin = now() + lead * Math.min(0.65, time())
  nextSound = first(fromBeat)
  if (kind !== 'ear') s.index = nextSound
  tick = -100
  controls()
  board()
  step()
}
function step() {
  if (!s.run) return
  const delta = now() - origin
  if (delta < 0) {
    const remaining = Math.ceil(-delta / Math.min(0.65, time()))
    if (-remaining !== tick) {
      tick = -remaining
      click(true)
      reaction(remaining, 'count')
    }
  } else {
    const beat = fromBeat + delta / time()
    const ear = s.run === 'ear',
      rhythm = s.run === 'rhythm'
    s.beat = Math.min(beat, toBeat - 0.001)
    if (!ear && tick < 0) startOriginal()
    if (
      usingOriginal &&
      (s.beat * 60) / s.song.bpm + recordings.get(s.song.id).start >= recordings.get(s.song.id).end
    )
      pauseOriginal()
    if (Math.floor(beat) !== tick) {
      tick = Math.floor(beat)
      if (s.metro) click(tick % 4 === 0)
    }
    while (s.song.notes[nextSound]?.at <= beat + 0.008 && s.song.notes[nextSound].at < toBeat) {
      const n = s.song.notes[nextSound]
      if (!usingOriginal && (!rhythm || s.answers.get(nextSound) !== 'hit'))
        sound(s.inst, n, now(), rhythm ? 0.36 : 0.87, 'guide')
      if (!ear && !rhythm) {
        s.index = nextSound
        board()
        flash(n)
      }
      nextSound++
    }
    if (rhythm)
      while (current() && current().at < toBeat && beat - current().at > tolerance()) {
        judge(false, true)
        s.index++
        board()
      }
    if (beat >= toBeat) {
      endPass()
      return
    }
    updateScore()
  }
  frame = requestAnimationFrame(step)
}
function tolerance() {
  const gap = s.song.notes[s.index + 1]?.at - current().at || 1
  return Math.min(0.21 / time(), gap * 0.55)
}
function endPass() {
  const kind = s.run
  stop(false)
  const a = bounds()[0]
  if (kind === 'ear' || kind === 'demo') {
    s.beat = a
    if (kind === 'demo') s.index = first(a)
    if (kind === 'ear' && current()) s.beat = current().at
    if (s.loop && kind === 'demo') {
      start('demo', false)
      return
    }
    updateScore(true)
    board()
  } else if (s.loop) {
    s.beat = a
    s.index = first(a)
    for (let i = s.index; i < first((s.loop[1] + 1) * 4); i++) s.answers.delete(i)
    updateScore(true)
    board()
    if (kind === 'rhythm') start(kind, false)
    else {
      s.run = 'wait'
      controls()
      guide()
    }
  } else finish()
}
function finish() {
  const score = accuracy(s.right, s.wrong) || 0
  const completed = s.answers.size === s.song.notes.length
  const id = s.song.id + '-' + s.mode
  if (completed && score > (bests[id] || 0)) {
    bests[id] = score
    save('bests', bests)
  }
  s.beat = 0
  s.index = 0
  s.hint = false
  updateScore(true)
  board()
  dialog(
    completed ? '练习完成' : '片段完成',
    `<div class="results">${icon('star', 38)}<strong>${score}%</strong><span>准确率</span><p>弹对 ${s.right} 个音　·　最高 ${s.longest} 连击</p></div>
 <div class="center">${button('again', '再练一次', 'solid')}${button('library', '换首曲子', 'line')}</div>`,
    'compact'
  )
  s.right = s.wrong = s.combo = s.longest = 0
  s.answers.clear()
  stats()
  updateScore(true)
}
function judge(ok, missed = false) {
  if (ok) {
    s.answers.set(s.index, 'hit')
    s.right++
    s.combo++
    s.longest = Math.max(s.longest, s.combo)
    reaction(
      s.combo % 5 === 0
        ? s.combo + ' 连击！'
        : s.run === 'rhythm' && Math.abs(s.beat - current().at) * time() < 0.085
          ? '完美！'
          : '弹对了',
      'good'
    )
  } else {
    if (missed) s.answers.set(s.index, 'miss')
    s.wrong++
    s.combo = 0
    if (missed) reaction('漏音', 'bad')
  }
  stats()
  resetNoteStyles(s.answers)
}
function playNote(n) {
  ready()
  if (s.run === 'demo' || s.run === 'ear') {
    stop()
    if (current()) s.beat = current().at
    board()
    updateScore()
  }
  sound(s.inst, n)
  if (s.mode === 'free') {
    flash(n)
    capture(n)
    return
  }
  if (!current() || (s.run === 'rhythm' && (now() < origin - 0.1 || current().at >= toBeat))) {
    flash(n)
    return
  }
  const target = current()
  if (!s.run && s.mode === 'follow' && s.style === 'rhythm') {
    s.style = 'wait'
    for (const btn of all('[data-do="style"]'))
      btn.classList.toggle('chosen', btn.dataset.val === 'wait')
  }
  const off =
    s.run === 'rhythm' && now() - origin - (target.at - fromBeat) * time() < -tolerance() * time()
  if (off) {
    flash(n, 'bad')
    reaction('太早了', 'bad')
    s.combo = 0
    s.wrong++
    stats()
    return
  }
  if (n.m !== target.m) {
    flash(n, 'bad')
    judge(false)
    reaction(n.m < target.m ? '再高一点' : '再低一点', 'bad')
    return
  }
  const ear = s.mode === 'ear'
  const end = bounds()[1]
  judge(true)
  flash(n, 'good')
  s.index++
  s.hint = false
  if (s.run === 'rhythm') {
    board()
    updateScore()
    return
  }
  if (!current() || current().at >= end) {
    if (ear && current()) {
      s.beat = current().at
      reaction('下一小节', 'good')
    } else {
      endPass()
      return
    }
  } else s.beat = current().at
  updateScore(ear)
  board()
}
function capture(n) {
  if (!recording) return
  const { notes } = recording
  if (!notes.length) recording.start = now()
  const at = (now() - recording.start) * 1.4
  if (!notes.length || at - notes.at(-1).at > 0.08) notes.push({ ...n, at })
  $('#rec-info').textContent = '● ' + notes.length + ' 个音'
  if (notes.length >= 300) endRecording()
}
function strum(up) {
  const shape = s.shape
    ? grip(s.inst, s.shape)
    : instruments[s.inst].tuning.map((m, i) => ({ m, s: i, f: 0 })).reverse()
  if (!shape.length) {
    toast('请先选择一个和弦')
    return
  }
  ready()
  if (up) shape.reverse()
  shape.forEach((n, i) => {
    sound(s.inst, n, now() + i * 0.042, 0.68)
    flash(n)
  })
  if (recording) capture(shape[0])
}
function keep(song, clip) {
  if (clip) registerClip(song.id, clip)
  songs.unshift(song)
  save('songs', songs)
  choose(song)
  toast(clip ? '谱子已保存，原音伴练在本次页面有效' : '已保存到本机曲库')
}
function endRecording() {
  if (!recording) return
  const { notes, inst } = recording
  recording = null
  if (notes.length) keep(customSong('我的旋律 ' + (songs.length + 1), inst, 84, notes))
  else {
    render()
    toast('没有录到音符')
  }
}

function library() {
  stop()
  guide()
  const entries = (tracks) =>
    tracks
      .map((song) => {
        const score = bests[song.id + '-' + (s.mode === 'ear' ? 'ear' : 'follow')]
        const custom = !song.patterns
        return `<div class="track">
   ${button('select', `<img src="${cover(song.trackId || song.id)}" alt=""><span><b>${esc(song.title)}</b><span class="meta">${metadata(song)}</span></span>`, 'track-pick', '', song.id)}
   ${score ? '<span class="best">最佳 ' + score + '%</span>' : ''}
   ${custom ? button('download', icon('save'), 'square', '导出演奏谱', song.id) + button('discard', icon('trash'), 'square', '删除曲目', song.id) : s.song.id === song.id ? icon('check') : ''}
  </div>`
      })
      .join('')
  dialog(
    '曲库',
    `<div class="library-list">${trackCards()}<h3>分解和弦练习</h3>${entries(studies)}
 ${songs.length ? '<h3>我的谱子</h3>' + entries(songs) : ''}</div>
 ${button('upload', icon('upload') + '导入本地音频扒谱', 'line wide')}`
  )
}
function help() {
  stop()
  guide()
  dialog(
    '玩法与快捷键',
    `<div class="help">
 <h3>${icon('follow')}歌曲跟练</h3>
 <p>先听示范，再按空格开始。上方的谱从细弦到粗弦排列，数字是品位，0 表示空弦。橙色圆点是当前音，空心圈是下一音。</p>
 <p>直接点指板会进入「等我弹」，弹对再走。「跟节奏」倒数三拍后开始，尽量在光标经过音符时弹奏。点谱上的数字可以跳转，点「循环」可选起止小节。</p>
 <p>直接点亮起的品位，或按对应琴弦的字母键自动按品。木吉他从上到下用 A S D F G H，尤克里里用 A S D F。钢琴按琴键上的字母演奏。</p>
 <h3>${icon('ear')}听音扒谱</h3>
 <p>播放当前小节，在指板上试出每个音。可以反复听单音，也可以请求提示。导入音频后可截取一段、提取单音和校正。音频不上传，保存的是音符和节奏。导入后点「原音」可以切换原音伴练，刷新页面后只保留谱子。</p>
 <h3>${icon('free')}自由弹奏</h3>
 <p>弦乐器按 1 – 8 切换和弦，空格下扫，↑ 反扫。拖过琴弦也能扫弦。录制用于单音旋律，整组和弦只记第一音。</p>
 <p>← → 切小节　·　空格播放或暂停　·　Esc 关闭面板</p>
 </div>`
  )
}
function repeatMenu(el) {
  const ops = (which) =>
    Array.from(
      { length: s.song.beats / 4 },
      (_, i) => `<option value="${i}" ${i === which ? 'selected' : ''}>${i + 1}</option>`
    ).join('')
  popup(
    el,
    `<div class="loop-form"><b>循环小节</b><div><select id="from" aria-label="起始小节">${ops(s.loop?.[0] ?? bar())}</select>至<select id="to" aria-label="结束小节">${ops(s.loop?.[1] ?? bar())}</select></div>
 <div>${button('unloop', '关闭')}${button('loop', '确定', 'solid')}</div></div>`
  )
}
function play() {
  if (s.run) {
    stop()
    board()
    return
  }
  start(s.mode === 'ear' ? 'ear' : s.style)
}
function changeBar(j) {
  if (s.mode === 'free') return
  seek(clamp(j, 0, s.song.beats / 4 - 1) * 4)
}
function download(song) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob(['\uFEFF', tabText(adapt(song, s.inst), s.inst)], { type: 'text/plain;charset=utf-8' })
  )
  a.download = song.title + '.txt'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
function action(act, val, el) {
  if (!['speed', 'volume', 'instrument', 'repeat'].includes(act)) menu.hidden = true
  if (recording && ['mode', 'select', 'instrument', 'upload', 'library'].includes(act)) {
    toast('请先结束录制，保存当前旋律')
    return
  }
  const song = [...songs, ...studies].find((d) => d.id === val)
  switch (act) {
    case 'mode':
      if (val !== s.mode) choose(s.source, val)
      break
    case 'help':
      help()
      break
    case 'library':
      library()
      break
    case 'close':
      modal.close()
      break
    case 'select':
      modal.close()
      choose(song, s.mode === 'ear' ? 'ear' : 'follow')
      break
    case 'download':
      download(song)
      break
    case 'discard':
      dialog(
        '删除这份谱子？',
        `<p>${esc(song.title)} 将从这台设备的曲库中移除。</p><div class="center">${button('library', '取消', 'line')}${button('remove', '删除', 'solid', '', val)}</div>`,
        'compact'
      )
      break
    case 'remove':
      if (recordings.has(val)) {
        const { player } = recordings.get(val)
        player.pause()
        URL.revokeObjectURL(player.src)
        recordings.delete(val)
      }
      songs.splice(songs.indexOf(song), 1)
      save('songs', songs)
      if (s.source === song) choose(studies[0], s.mode)
      library()
      break
    case 'volume':
      popup(
        el,
        `<div class="volume">${button('mute', icon(volume ? 'sound' : 'mute'), 'square', '开关声音')}<input type="range" aria-label="音量" min="0" max="100" value="${Math.round(volume * 100)}"><output>${Math.round(volume * 100)}</output></div>`
      )
      $('.volume input').oninput = (e) => {
        changeVolume(+e.target.value / 100)
        $('.volume output').textContent = e.target.value
        $('.volume button').innerHTML = icon(volume ? 'sound' : 'mute')
      }
      break
    case 'mute':
      changeVolume(volume ? 0 : 0.72)
      break
    case 'instrument':
      popup(
        el,
        Object.entries(instruments)
          .map(([id, i]) => option('inst', i.name, id, s.inst === id))
          .join('')
      )
      break
    case 'inst':
      if (s.inst !== val) {
        const b = s.beat
        s.inst = val
        save('inst', val)
        s.song = adapt(s.source, val)
        reset(b)
        if (!current()) {
          s.index = 0
          s.beat = 0
        }
        render()
      }
      break
    case 'full':
      if (document.fullscreenElement) document.exitFullscreen()
      else if (document.documentElement.requestFullscreen)
        document.documentElement.requestFullscreen().catch(() => {
          document.body.classList.toggle('focus')
          toolBar()
        })
      else {
        document.body.classList.toggle('focus')
        toolBar()
      }
      break
    case 'keys':
      s.keys = !s.keys
      save('keys', s.keys)
      toolBar()
      board()
      break
    case 'shift':
      shiftBoard(+val)
      break
    case 'style':
      if (s.style !== val) {
        s.style = val
        save('style', val)
        reset(bounds()[0])
        render()
        toast(val === 'wait' ? '弹对后再前进，可直接按亮起的键' : '按空格开始，倒数三拍后跟着弹')
      }
      break
    case 'play':
      play()
      break
    case 'backing': {
      const clip = recordings.get(s.song.id)
      clip.enabled = !clip.enabled
      el.classList.toggle('on', clip.enabled)
      if (!clip.enabled) pauseOriginal()
      else if (s.run && now() >= origin) startOriginal()
      toast(clip.enabled ? '示范和节奏跟练使用本次导入的原音' : '已切换为乐器示范')
      break
    }
    case 'demo':
      if (s.run === 'demo') {
        stop()
        board()
      } else start('demo')
      break
    case 'again':
      modal.close()
      reset()
      render()
      start(s.mode === 'ear' ? 'ear' : s.style)
      break
    case 'speed':
      popup(
        el,
        [0.5, 0.65, 0.75, 0.85, 1, 1.25, 1.5]
          .map((v) => option('rate', speed(v), v, s.speed === v))
          .join('')
      )
      break
    case 'rate': {
      const kind = s.run
      stop()
      s.speed = +val
      stage()
      if (kind) start(kind, false)
      break
    }
    case 'repeat':
      repeatMenu(el)
      break
    case 'loop': {
      const a = +$('#from').value,
        b = +$('#to').value
      s.loop = [Math.min(a, b), Math.max(a, b)]
      reset(s.loop[0] * 4)
      render()
      break
    }
    case 'unloop':
      s.loop = null
      controls()
      updateScore(true)
      break
    case 'metro':
      s.metro = !s.metro
      el.classList.toggle('on', s.metro)
      if (s.metro) click(true)
      toast('节拍器已' + (s.metro ? '开启' : '关闭'))
      break
    case 'seek-note': {
      const n = s.song.notes[+val]
      if (s.mode !== 'ear') seek(n.at)
      else {
        stop()
        board()
      }
      sound(s.inst, n)
      break
    }
    case 'seek-bar':
      changeBar(+val)
      break
    case 'prev':
      changeBar(bar() - 1)
      break
    case 'next':
      changeBar(bar() + 1)
      break
    case 'page-prev':
    case 'page-next': {
      const group = s.mode === 'ear' || !s.song.patterns ? 1 : barsPerPage()
      changeBar((Math.floor(bar() / group) + (act === 'page-prev' ? -1 : 1)) * group)
      break
    }
    case 'hint':
      stop()
      s.hint = true
      board()
      updateScore(true)
      if (current()) sound(s.inst, current())
      break
    case 'rehear':
      stop()
      if (current()) sound(s.inst, current())
      board()
      break
    case 'chord':
      s.shape = val
      stage()
      board()
      strum(false)
      break
    case 'strum':
      strum(val === 'up')
      break
    case 'clear-shape':
      s.shape = null
      stage()
      board()
      break
    case 'record':
      if (recording) endRecording()
      else {
        ready()
        recording = { inst: s.inst, notes: [] }
        lesson()
        stage()
        toast('开始录制单音旋律，最多 300 个音')
      }
      break
    case 'artist': {
      const track = findTrack(val)
      if (track?.file) {
        modal.close()
        choose(s.source, 'free', track)
      } else if (track) dialog('原音跟弹', importPanel(track), 'compact')
      break
    }
    case 'pick-audio':
      if (recording) {
        toast('请先结束录制')
        return
      }
      pendingTrack = findTrack(val)
      stop()
      $('#upload').click()
      break
    case 'upload':
      pendingTrack = null
      stop()
      if (modal.open) modal.close()
      $('#upload').click()
      break
  }
}
function changeVolume(v) {
  volume = v
  if (along) along.player.volume = v * 0.8
  setVolume(v)
  save('volume', v)
  if (accompaniment) accompaniment.volume = v * (s.run === 'demo' ? 1 : 0.62)
  $('[data-do="volume"]').innerHTML = icon(v ? 'sound' : 'mute', 20)
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-do]')
  if (!el) {
    if (!menu.contains(e.target)) menu.hidden = true
    if (e.target === modal) {
      const r = modal.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        modal.close()
    }
    return
  }
  action(el.dataset.do, el.dataset.val, el)
})
$('#upload').onchange = (e) => {
  const file = e.target.files[0]
  const track = pendingTrack
  pendingTrack = null
  if (file && track) {
    attachFile(
      track,
      file,
      () => {
        modal.close()
        for (const song of songs.filter((t) => t.trackId === track.id && t.range)) {
          const [start, end] = song.range
          if (end <= track.player.duration + 0.2) registerClip(song.id, { file, start, end })
        }
        choose(s.source, 'free', track)
      },
      () => {
        modal.close()
        toast('无法播放该文件，请尝试 MP3 或 WAV')
      }
    )
  } else if (file) openClip(file, s.inst, volume, { dialog, modal, toast, done: keep })
  e.target.value = ''
}
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    menu.hidden = true
    document.body.classList.remove('focus')
    return
  }
  if (e.altKey || e.ctrlKey || e.metaKey || modal.open || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName))
    return
  if (e.key === ' ') {
    e.preventDefault()
    if (!e.repeat) s.mode === 'free' ? strum(false) : play()
    return
  }
  if (e.repeat) return
  if (s.mode === 'free') {
    if (/^[1-8]$/.test(e.key) && (s.inst !== 'piano' || e.code.startsWith('Numpad'))) {
      action('chord', chords[+e.key - 1])
      return
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      strum(e.key === 'ArrowUp')
      return
    }
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    changeBar(bar() + (e.key === 'ArrowLeft' ? -1 : 1))
    return
  }
  const n = keyNote(e.key.toUpperCase())
  if (n) playNote(n)
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (s.run || along)) {
    stop()
    board()
  }
})
document.addEventListener('fullscreenchange', toolBar)
document.querySelector('.brand').onclick = (e) => {
  e.preventDefault()
  action('mode', 'follow')
}
for (const el of all('[data-icon]')) el.outerHTML = icon(el.dataset.icon, 19)
bindBoard(playNote)
render()
const requested = findTrack(new URLSearchParams(location.search).get('song'))
if (requested) action('artist', requested.id)
new ResizeObserver(() => {
  menu.hidden = true
  board()
  updateScore(true)
}).observe($('#board'))
