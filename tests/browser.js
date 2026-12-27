// Run against a local static server, or set BASE_URL to a deployed site.
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { adapt, studies, hz } from '../src/music.js'
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined })
const errors = []
function wav() {
  const rate = 44100,
    ns = (4 * rate) / 2,
    bytes = ns * 2,
    b = Buffer.alloc(44 + bytes)
  b.write('RIFF')
  b.writeUInt32LE(36 + bytes, 4)
  b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20)
  b.writeUInt16LE(1, 22)
  b.writeUInt32LE(rate, 24)
  b.writeUInt32LE(rate * 2, 28)
  b.writeUInt16LE(2, 32)
  b.writeUInt16LE(16, 34)
  b.write('data', 36)
  b.writeUInt32LE(bytes, 40)
  for (let i = 0; i < ns; i++) {
    const t = i % (rate / 2),
      f = hz([48, 55, 64, 52][Math.floor((i * 2) / rate)])
    b.writeInt16LE(
      t < rate * 0.42 ? Math.round(12000 * Math.sin((t * 2 * Math.PI * f) / rate)) : 0,
      44 + 2 * i
    )
  }
  return b
}
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  await p.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      window.lastSound = this
      return play.call(this)
    }
  })
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  p.setDefaultTimeout(4500)
  const $ = (s) => p.locator(s).first()
  const click = (act, v) =>
    $('[data-do="' + act + '"]' + (v === undefined ? '' : '[data-val="' + v + '"]')).click()
  const hit = async () => {
    const r = await $('.dot.target').boundingBox()
    assert.ok(r, 'Expected a highlighted position')
    await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2)
  }
  await p.goto(process.env.BASE_URL || 'http://127.0.0.1:8139/')
  await $('.tab-note.current').waitFor()
  await click('demo')
  await p.waitForTimeout(990)
  assert.notEqual(await $('.tab-note.current').getAttribute('data-val'), '0')
  await click('demo')
  await click('style', 'wait')
  await hit()
  assert.equal(await $('#combo').innerText(), '1')
  await p.keyboard.press('f')
  assert.equal(await $('#combo').innerText(), '2')
  await p.keyboard.press('a')
  assert.equal(await $('#accuracy').innerText(), '67%')
  await click('seek-note', '0')
  for (const n of adapt(studies[0], 'guitar').notes) {
    await p.keyboard.press('asdfgh'[n.s])
  }
  await $('.results').waitFor()
  await click('again')
  await click('play')
  await click('repeat')
  await click('loop')
  for (let i = 0; i < 6; i++) await hit()
  assert.equal(await $('.tab-note.current').getAttribute('data-val'), '0')
  await click('repeat')
  await click('unloop')
  await click('style', 'rhythm')
  await click('speed')
  await click('rate', '1.5')
  await click('metro')
  await click('play')
  await p.waitForTimeout(1520)
  await p.keyboard.press('g')
  await p.waitForTimeout(1000)
  await click('play')
  assert.ok((await $('.tab-note.miss').count()) > 0)
  console.log('✓ Demo, keyboard, pointer, accuracy, completion, looping, timed misses')
  await click('mode', 'ear')
  assert.equal(await $('.tab-note.current').innerText(), '?')
  await click('play')
  await p.waitForTimeout(200)
  await click('play')
  await click('hint')
  await hit()
  assert.equal(await $('#combo').innerText(), '1')
  await click('mode', 'free')
  await click('chord', 'C')
  assert.equal(await p.locator('.dot.shape').count(), 5)
  await click('strum', 'up')
  await click('clear-shape')
  await click('record')
  await p.keyboard.press('g')
  await p.waitForTimeout(300)
  await p.keyboard.press('s')
  await click('record')
  assert.equal(await p.locator('.tab-note').count(), 2)
  await p.reload()
  await click('library')
  assert.equal(await p.locator('.track').count(), 5)
  await click('discard')
  await click('remove')
  await click('close')
  console.log('✓ Hidden notes, hint, strum, recording, library persistence')
  await p.locator('#upload').setInputFiles({ name: 'test.wav', mimeType: 'audio/wav', buffer: wav() })
  await $('#detect').click()
  await $('.draft button').waitFor()
  assert.deepEqual(await p.locator('.draft button').allTextContents(), ['C3', 'G3', 'E4', 'E3'])
  await $('#rate').selectOption('.5')
  await $('#hear').click()
  await p.waitForTimeout(100)
  await $('#hear').click()
  await $('#raise').click()
  await $('#minus').click()
  await $('#insert').click()
  await $('#remove').click()
  await $('#preview').click()
  await $('#use').click()
  assert.equal(await p.locator('.tab-note').count(), 4)
  await click('demo')
  await p.waitForTimeout(330)
  assert.ok(await p.evaluate(() => !window.lastSound.paused && window.lastSound.currentTime > 0))
  await click('demo')
  await click('backing')
  assert.equal(await $('.backing').evaluate((el) => el.classList.contains('on')), false)
  await click('library')
  const downloaded = p.waitForEvent('download')
  await click('download')
  assert.equal((await downloaded).suggestedFilename(), 'test.txt')
  await click('select', 'dusk')
  console.log('✓ Real WAV import, pitch detection, loop playback, editing and TAB download')
  for (const width of [320, 390, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 850 })
    await p.waitForTimeout(90)
    for (const inst of ['uke', 'piano', 'guitar']) {
      await click('instrument')
      await click('inst', inst)
      await click('seek-note', '0')
      await hit()
      assert.equal(await $('#combo').innerText(), '1')
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'Page overflow at ' + width + ' / ' + inst
      )
    }
  }
  console.log('✓ Guitar, uke and piano at 320, 390, 768, 1024 and 1440 px')
  for (const [id, title] of [
    ['libai', '李白'],
    ['model', '模特'],
  ]) {
    await p.goto((process.env.BASE_URL || 'http://127.0.0.1:8139/') + '?song=' + id)
    await $('.panel-track').waitFor()
    assert.equal(await $('.panel-track h2').textContent(), title)
    const pick = p.waitForEvent('filechooser')
    await click('pick-audio', id)
    await (await pick).setFiles({ name: 'instrument-test.wav', mimeType: 'audio/wav', buffer: wav() })
    await $('#along-play').click()
    await $('#along-rate').selectOption('.75')
    await $('#point').click()
    await p.waitForTimeout(560)
    await $('#point').click()
    assert.ok((await $('#point').innerText()).includes('×'))
    await $('#slice').click()
    await $('#detect').waitFor()
    assert.equal(await $('#modal-title').innerText(), title + ' · 片段扒谱')
    await click('close')
    await click('mode', 'follow')
  }
  console.log('✓ Both song links, local playback, speed, A/B and clip editor')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
