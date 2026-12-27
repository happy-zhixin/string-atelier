import test from 'node:test'
import assert from 'node:assert/strict'
import {
  studies,
  instruments,
  adapt,
  accuracy,
  pitch,
  tabText,
  customSong,
  locate,
  hz,
} from '../src/music.js'

test('all exercises map to valid pitches, strings and times', () => {
  for (const inst of Object.keys(instruments)) {
    for (const def of studies) {
      const song = adapt(def, inst)
      assert.equal(song.beats, song.harmony.length * 4)
      assert.equal(song.notes[0].at, 0)
      let last = -1
      for (const n of song.notes) {
        assert.ok(n.at > last && n.at < song.beats)
        assert.ok(Number.isInteger(n.m))
        if (inst !== 'piano') assert.equal(n.m, instruments[inst].tuning[n.s] + n.f)
        last = n.at
      }
      assert.ok(tabText(song, inst).includes(def.title))
    }
  }
})
test('user melodies adapt to the available range without losing pitch class', () => {
  for (const inst of ['guitar', 'uke']) {
    const melody = Array.from({ length: 68 }, (_, j) => ({ m: 30 + j, at: j / 2 }))
    const target = adapt(customSong('test', 'piano', 84, melody), inst)
    target.notes.forEach((n, j) => {
      assert.ok(n.f >= 0 && n.f <= 12)
      assert.equal(n.m % 12, (30 + j) % 12)
      assert.equal(n.m, n.f + instruments[inst].tuning[n.s])
    })
  }
  assert.equal(pitch(60), 'C4')
  assert.equal(accuracy(0, 0), null)
  assert.equal(accuracy(7, 1), 88)
  assert.equal(locate(64, 'guitar').s, 0)
})
test('pitch estimator identifies separated notes with a harmonic', async () => {
  const rate = 44100,
    pitches = [48, 55, 64, 52]
  const samples = new Float32Array(rate * 2)
  for (let j = 0; j < pitches.length; j++) {
    for (let i = 0; i < rate * 0.42; i++) {
      const t = (2 * Math.PI * hz(pitches[j]) * i) / rate
      samples[(j * rate) / 2 + i] = 0.45 * Math.sin(t) + 0.1 * Math.sin(2 * t)
    }
  }
  let found
  globalThis.self = { postMessage: (notes) => (found = notes) }
  await import('../src/listen-worker.js')
  self.onmessage({ data: { samples, rate } })
  assert.deepEqual(
    found.map((n) => n.m),
    pitches
  )
})
