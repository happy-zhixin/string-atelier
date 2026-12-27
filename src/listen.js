import { pitch, locate, clamp, customSong, clock } from './music.js'
import { ready, sound, now, hush } from './audio.js'
import { esc, icon } from './icons.js'

export async function openClip(file, inst, volume, api) {
  const { dialog, modal, done } = api
  function toast(text) {
    const msg = modal.querySelector('.clip-warning')
    if (msg) msg.textContent = text
    else api.toast(text)
  }
  const ctx = ready()
  dialog('正在读取音频', '<p class="muted">音频仅在这台设备上处理。</p>')
  const handle = modal.querySelector('.muted')
  let buffer
  try {
    buffer = await ctx.decodeAudioData(await file.arrayBuffer())
  } catch {
    if (handle.isConnected) {
      modal.close()
      toast('无法解码这个文件，请尝试 MP3 或 WAV')
    }
    return
  }
  if (!handle.isConnected) return
  const data = buffer.getChannelData(0),
    duration = buffer.duration
  const url = URL.createObjectURL(file)
  const player = new Audio(url)
  player.volume = volume
  player.preservesPitch = true
  let start = api.slice?.start ?? 0,
    end = api.slice?.end ?? Math.min(duration, 12),
    bpm = 84,
    worker,
    active = -1,
    draft = [],
    frame
  const title = api.track ? api.track.title + ' · ' + clock(start) : file.name.replace(/\.[^.]+$/, '')
  const field = (id, label, val, max) =>
    `<label>${label}<input type="number" step=".01" id="${id}" value="${val}" min="0" max="${max}"></label>`
  dialog(
    api.track ? api.track.title + ' · 片段扒谱' : '音频扒谱',
    `
 <p class="clip-name">${esc(file.name)} · ${clock(duration)}</p>
 <div class="wave"><canvas width="1200" height="136"></canvas><span></span><b></b></div>
 <p class="muted">拖选一段波形，最长 30 秒。原音只在本机播放。</p>
 <div class="clip-range">${field('a', '起点 (秒)', start, duration)}${field('b', '终点 (秒)', +end.toFixed(2), duration)}${field('bpm', 'BPM', bpm, 220)}
 <label>速度<select id="rate"><option value="1">1.0×</option><option value=".75">0.75×</option><option value=".5">0.5×</option></select></label></div>
 <div class="clip-actions"><button id="hear" class="line">${icon('repeat')}循环听</button><button id="detect" class="solid">${icon('ear')}提取单音</button></div>
 <div class="draft"></div><div class="clip-warning" role="status"></div>
 <div class="edit-line"><button id="minus">降半音</button><button id="raise">升半音</button><button id="insert">加音</button><button id="remove">删除</button><button id="preview">${icon('play', 13)}试听谱</button></div>
 <p class="muted">适合清晰的独奏或哼唱，多声部容易误判。点音符试听并校正，或手动加音。保存后可以在曲库导出谱子。</p>
 <button class="solid wide" id="use">保存并跟练</button>`,
    'clip'
  )
  const $ = (s) => modal.querySelector(s)
  const wave = $('.wave'),
    cv = $('canvas'),
    pen = cv.getContext('2d')
  pen.fillStyle = '#a25d44'
  for (let i = 0; i < 600; i++) {
    let peak = 0
    for (
      let j = Math.floor((i * data.length) / 600);
      j < ((i + 1) * data.length) / 600;
      j += Math.max(1, Math.floor(data.length / 120000))
    )
      peak = Math.max(peak, Math.abs(data[j]))
    pen.fillRect(2 * i, 67 - peak * 61, 1.6, 2 + peak * 122)
  }
  function redraw() {
    $('.draft').innerHTML = draft.length
      ? draft
          .map(
            (n, i) =>
              `<button class="${i === active ? 'chosen' : ''}" data-i="${i}">${pitch(n.m)}</button>`
          )
          .join('')
      : '<span class="muted">在这里校对提取的音符</span>'
    $('#use').disabled = !draft.length
    for (const el of modal.querySelectorAll('.edit-line button'))
      el.disabled = !draft.length && el.id !== 'insert'
    $('.chosen')?.scrollIntoView({ block: 'nearest' })
  }
  function stop() {
    player.pause()
    cancelAnimationFrame(frame)
    hush()
    $('#hear').innerHTML = icon('repeat') + '循环听'
  }
  function refresh() {
    stop()
    worker?.terminate()
    $('#detect').disabled = false
    $('#detect').innerHTML = icon('ear') + '提取单音'
    start = clamp(start, 0, Math.max(0, duration - 0.15))
    end = clamp(end, Math.min(duration, start + 0.15), Math.min(start + 30, duration))
    $('#a').value = start.toFixed(2)
    $('#b').value = end.toFixed(2)
    $('.wave span').style.cssText =
      'left:' + (start / duration) * 100 + '%;width:' + ((end - start) / duration) * 100 + '%'
    $('.wave b').style.left = (start / duration) * 100 + '%'
  }
  function tick() {
    if (player.currentTime >= end || player.ended) {
      player.currentTime = start
      if (player.paused) player.play().catch(stop)
    }
    $('.wave b').style.left = (player.currentTime / duration) * 100 + '%'
    frame = requestAnimationFrame(tick)
  }
  const time = (e) =>
    clamp((e.clientX - wave.getBoundingClientRect().left) / wave.clientWidth, 0, 1) * duration
  let from
  wave.onpointerdown = (e) => {
    wave.setPointerCapture(e.pointerId)
    start = from = time(e)
    end = start + Math.min(12, duration)
    refresh()
  }
  wave.onpointermove = (e) => {
    if (!wave.hasPointerCapture(e.pointerId)) return
    start = Math.min(from, time(e))
    end = Math.max(from, time(e))
    refresh()
  }
  $('#a').onchange = (e) => {
    start = +e.target.value
    refresh()
  }
  $('#b').onchange = (e) => {
    end = +e.target.value
    refresh()
  }
  $('#bpm').onchange = (e) => {
    bpm = clamp(+e.target.value, 40, 220)
    e.target.value = bpm
  }
  $('#rate').onchange = (e) => (player.playbackRate = +e.target.value)
  $('#hear').onclick = async () => {
    if (!player.paused) {
      stop()
      return
    }
    stop()
    player.currentTime = start
    try {
      await player.play()
      $('#hear').innerHTML = icon('pause') + '暂停'
      tick()
    } catch {
      stop()
      toast('这个浏览器无法播放该格式')
    }
  }
  $('#detect').onclick = () => {
    stop()
    $('.clip-warning').textContent = ''
    $('#detect').disabled = true
    $('#detect').textContent = '分析中…'
    worker = new Worker(new URL('./listen-worker.js', import.meta.url))
    worker.onmessage = (e) => {
      draft = e.data
      active = draft.length ? 0 : -1
      refresh()
      redraw()
      if (!draft.length) toast('没找到稳定单音，可以换一段或手动加音')
    }
    worker.onerror = () => {
      refresh()
      toast('提取失败，可以手动加音')
    }
    worker.postMessage({
      samples: data.slice(Math.floor(start * buffer.sampleRate), Math.floor(end * buffer.sampleRate)),
      rate: buffer.sampleRate,
    })
  }
  function playNote() {
    stop()
    redraw()
    if (active >= 0) sound(inst, locate(draft[active].m, inst))
  }
  $('.draft').onclick = (e) => {
    if (e.target.dataset.i !== undefined) {
      active = +e.target.dataset.i
      playNote()
    }
  }
  $('#insert').onclick = () => {
    const prev = draft[active],
      next = draft[active + 1]
    const t = !prev ? 0 : next ? (prev.t + next.t) / 2 : prev.t + 30 / bpm
    draft.splice(++active, 0, { m: prev?.m || 60, t })
    playNote()
  }
  $('#remove').onclick = () => {
    draft.splice(active, 1)
    active = Math.min(draft.length - 1, active)
    redraw()
  }
  $('#raise').onclick = () => {
    draft[active].m = Math.min(86, draft[active].m + 1)
    playNote()
  }
  $('#minus').onclick = () => {
    draft[active].m = Math.max(38, draft[active].m - 1)
    playNote()
  }
  const notes = () =>
    draft.map((n, i) => ({ ...locate(n.m, inst), at: ((n.t - draft[0].t) * bpm) / 60 }))
  $('#preview').onclick = () => {
    stop()
    const t = now() + 0.05
    for (const n of notes()) sound(inst, n, t + (n.at * 60) / bpm, 0.8, 'preview' + n.at)
  }
  $('#use').onclick = () => {
    stop()
    const song = customSong(
      api.track ? api.track.title + ' · ' + clock(start) : title,
      inst,
      bpm,
      notes()
    )
    if (api.track) {
      song.trackId = api.track.id
      song.range = [start + draft[0].t, end]
    }
    modal.close()
    done(song, { file, start: start + draft[0].t, end })
  }
  modal.addEventListener(
    'close',
    () => {
      cancelAnimationFrame(frame)
      player.pause()
      hush()
      URL.revokeObjectURL(url)
      worker?.terminate()
    },
    { once: true }
  )
  refresh()
  redraw()
}
