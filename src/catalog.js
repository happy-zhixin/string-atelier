import { icon } from './icons.js'
import { cover } from './art.js'
import { clock } from './music.js'

// Only titles and original landscape thumbnails are distributed. Source recordings
// stay in this tab. Both full-track practice and excerpts use the selected File.
export const catalog = [
  { id: 'libai', title: '李白', artist: '李荣浩' },
  { id: 'model', title: '模特', artist: '李荣浩' },
]
export const findTrack = (id) => catalog.find((t) => t.id === id)
export function trackCards() {
  return (
    '<div class="catalog">' +
    catalog
      .map(
        (t) => `
 <button class="catalog-card" data-do="artist" data-val="${t.id}">
  <img src="${cover(t.id)}" alt="">
  <span><b>${t.title}</b><small>${t.artist}</small></span>
  <em>${t.file ? '跟弹' : '导入音频'}</em>
 </button>`
      )
      .join('') +
    '</div>'
  )
}
export function importPanel(track) {
  return `<div class="panel-track">
  <img src="${cover(track.id)}" alt=""><div><h2>${track.title}</h2><p>${track.artist}</p></div>
 </div>
 <p>选择你有权使用的《${track.title}》录音，就能跟着整首歌弹奏，也可以圈选片段，放慢速度听音扒谱。</p>
 <p class="muted">支持浏览器能播放的 MP3、WAV 或 M4A 等文件。音频仅在本机使用，刷新后需要重新选择。</p>
 <button class="solid wide" data-do="pick-audio" data-val="${track.id}">${icon('upload')}选择本机音频</button>
 <button class="wide line" data-do="library">返回曲库</button>`
}
export function attachFile(track, file, onReady, onError) {
  const url = URL.createObjectURL(file)
  const player = new Audio(url)
  player.preload = 'auto'
  player.preservesPitch = true
  player.addEventListener(
    'error',
    () => {
      URL.revokeObjectURL(url)
      onError()
    },
    { once: true }
  )
  player.addEventListener(
    'loadedmetadata',
    () => {
      if (!Number.isFinite(player.duration) || !player.duration) {
        URL.revokeObjectURL(url)
        onError()
        return
      }
      if (track.player) {
        track.player.pause()
        URL.revokeObjectURL(track.player.src)
      }
      Object.assign(track, { file, player, a: null, b: null })
      onReady()
    },
    { once: true }
  )
}
export function renderTrack(track, volume, onEdit, toast) {
  const box = document.querySelector('#along')
  box.hidden = !track
  if (!track) {
    box.innerHTML = ''
    return
  }
  const { player } = track
  box.dataset.id = track.id
  player.volume = volume * 0.8
  box.innerHTML = `
 <div class="along-transport">
 <button class="play" id="along-play" aria-label="播放原音">${icon('play', 17)}</button>
 <time></time><input id="along-seek" aria-label="原音进度" type="range" min="0" step=".01" max="${player.duration}">
 <time>${clock(player.duration)}</time>
 </div><div class="along-options">
 <select id="along-rate" aria-label="原音速度"><option value="1">1.0×</option><option value=".85">0.85×</option><option value=".75">0.75×</option><option value=".5">0.5×</option></select>
 <button class="line" id="point" title="设定循环起点和终点"></button>
 <button class="line" id="slice">${icon('ear', 16)}片段扒谱</button>
 <button class="square" data-do="pick-audio" data-val="${track.id}" title="更换本机音频">${icon('upload', 16)}</button>
 </div>`
  const q = (selector) => box.querySelector(selector)
  const update = () => {
    if (box.hidden || box.dataset.id !== track.id) return
    q('#along-play').innerHTML = icon(player.paused ? 'play' : 'pause', 17)
    q('#along-play').ariaLabel = player.paused ? '播放原音' : '暂停原音'
    q('#along-seek').value = player.currentTime
    q('time').textContent = clock(player.currentTime)
    const loop = q('#point')
    loop.classList.toggle('on', track.a !== null)
    loop.innerHTML =
      icon('repeat', 16) +
      (track.a === null
        ? '设 A 点'
        : track.b === null
          ? '设 B 点'
          : clock(track.a) + '–' + clock(track.b) + ' ×')
  }
  q('#along-play').onclick = () => {
    if (!player.paused) {
      player.pause()
      return
    }
    if (track.b !== null && (player.currentTime < track.a || player.currentTime >= track.b))
      player.currentTime = track.a
    player.play().catch(() => toast('原音播放失败，请重新导入文件'))
  }
  q('#along-rate').value = String(player.playbackRate)
  q('#along-rate').onchange = (e) => {
    player.playbackRate = +e.target.value
    e.target.blur()
  }
  q('#along-seek').oninput = (e) => {
    player.currentTime = +e.target.value
    update()
  }
  q('#along-seek').onchange = (e) => e.target.blur()
  q('#point').onclick = () => {
    if (track.b !== null) {
      track.a = track.b = null
    } else if (track.a === null) track.a = player.currentTime
    else if (Math.abs(track.a - player.currentTime) < 0.15) {
      track.a = null
      toast('已取消 A 点，两个标记之间至少留 0.15 秒')
    } else {
      const t = player.currentTime
      track.b = Math.max(track.a, t)
      track.a = Math.min(track.a, t)
      player.currentTime = track.a
    }
    update()
  }
  q('#slice').onclick = () => {
    player.pause()
    const start = track.a ?? Math.min(player.currentTime, Math.max(0, player.duration - 1))
    const end = Math.min(start + 30, track.b ?? start + 12, player.duration)
    onEdit({ start, end })
  }
  player.onplay = player.onpause = update
  player.ontimeupdate = () => {
    if (!player.paused && track.b !== null && player.currentTime >= track.b) player.currentTime = track.a
    update()
  }
  player.onended = () => {
    if (track.b !== null) {
      player.currentTime = track.a
      player.play().catch(() => {})
    }
  }
  update()
}
