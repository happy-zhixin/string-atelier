// Beats are quarter notes. String 0 is the top line on TAB (high E on a guitar).
export const instruments = {
  guitar: { name: '木吉他', tuning: [64, 59, 55, 50, 45, 40], keys: 'ASDFGH' },
  uke: { name: '尤克里里', tuning: [69, 64, 60, 67], keys: 'ASDF' },
  piano: { name: '钢琴', tuning: [], keys: '' },
}
export const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
export const pitch = (m) => names[m % 12] + (Math.floor(m / 12) - 1)
export const hz = (m) => 440 * 2 ** ((m - 69) / 12)
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
export const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
export const chords = ['C', 'G', 'Am', 'F', 'Em', 'Dm', 'D', 'A']
const grips = {
  guitar: ['x32010', '320003', 'x02210', '133211', '022000', 'xx0231', 'xx0232', 'x02220'],
  uke: ['0003', '0232', '2000', '2010', '0432', '2210', '2220', '2100'],
  piano: [
    [48, 55, 60, 64, 67],
    [43, 55, 59, 62, 67],
    [45, 52, 57, 60, 64],
    [41, 48, 53, 57, 60],
    [40, 47, 52, 55, 59],
    [50, 57, 62, 65, 69],
    [50, 57, 62, 66, 69],
    [45, 52, 57, 61, 64],
  ],
}
export function grip(inst, c) {
  const row = grips[inst][chords.indexOf(c)]
  if (inst === 'piano') return row.map((m) => ({ m }))
  const t = instruments[inst].tuning
  return [...row]
    .map((f, j) => ({ s: t.length - 1 - j, f: +f, m: t[t.length - 1 - j] + Number(f) }))
    .filter((n) => Number.isFinite(n.f))
}
export function locate(m, inst) {
  const t = instruments[inst].tuning
  if (!t.length) return { m }
  while (m < Math.min(...t)) m += 12
  while (m > Math.max(...t) + 12) m -= 12
  const s = t.findIndex((b) => m >= b && m - b <= 12)
  return { m, s, f: m - t[s] }
}
// Each row is an original arpeggio drill. Patterns refer to the notes of
// the current chord, so the same rhythm can teach a different hand position.
export const studies = [
  {
    id: 'dusk',
    title: '落日来信',
    level: 1,
    key: 'C',
    bpm: 84,
    harmony: 'C G Am F C Em F C',
    patterns: ['0-123-43', '0-213-23', '0-123432', '0-213-2-'],
  },
  {
    id: 'mist',
    title: '山间晨雾',
    level: 1,
    key: 'G',
    bpm: 72,
    harmony: 'G Em C D G C D G',
    patterns: ['0-2-3-2-', '0-3-4-3-', '0-2-3-4-', '0-3-2---'],
  },
  {
    id: 'tide',
    title: '沿海慢车',
    level: 2,
    key: 'D',
    bpm: 96,
    harmony: 'D A G D Em G A D G D A D',
    patterns: ['01234321', '01324312', '02134323', '01232-1-'],
  },
  {
    id: 'midnight',
    title: '蓝调夜航',
    level: 3,
    key: 'C',
    bpm: 112,
    harmony: 'Am Em F G Am C Dm Em F G Em Am',
    patterns: ['0-312432', '02132421', '01432132', '03124213'],
  },
]
export function makeStudy(def, inst) {
  const harmony = def.harmony.split(' '),
    notes = []
  harmony.forEach((c, bar) => {
    const shape = grip(inst === 'piano' ? 'guitar' : inst, c)
    const line = def.patterns[bar % def.patterns.length]
    ;[...line].forEach((digit, j) => {
      if (digit === '-') return
      let i = +digit
      if (shape.length === 4) i = [0, 1, 2, 3, 2][i]
      if (shape.length === 6 && i > 0) i++
      const n = shape[i]
      notes.push({ ...n, at: bar * 4 + j / 2 })
    })
  })
  return { ...def, harmony, notes, beats: harmony.length * 4 }
}
export function adapt(song, inst) {
  if (song.patterns) return makeStudy(song, inst)
  return {
    ...song,
    notes: song.notes.map((n) => ({
      ...n,
      ...(song.inst === inst && inst !== 'piano' ? {} : locate(n.m, inst)),
    })),
  }
}
export function customSong(title, inst, bpm, notes) {
  const beats = Math.ceil((notes.at(-1).at + 0.12) / 4) * 4
  return {
    title: title.slice(0, 45),
    inst,
    id: 'take' + Date.now(),
    bpm,
    notes,
    beats,
    key: '',
    level: 0,
    harmony: [],
  }
}
export function accuracy(right, wrong) {
  return right + wrong ? Math.round((100 * right) / (right + wrong)) : null
}
export function tabText(song, inst) {
  const tuning = instruments[inst].tuning,
    rows = tuning.length || 1
  const lines = [song.title, instruments[inst].name + ' · ' + song.bpm + ' BPM · 4/4', '']
  for (let bar = 0; bar < song.beats / 4; bar += 4) {
    let staff = Array.from({ length: rows }, (_, i) =>
      tuning.length ? names[tuning[i] % 12] + ' |' : '♪ |'
    )
    for (let k = bar; k < Math.min(bar + 4, song.beats / 4); k++) {
      let pos = 0
      for (const n of song.notes.filter((n) => Math.floor(n.at / 4) === k)) {
        const col = Math.max(pos, Math.round(8 * (n.at - k * 4)))
        staff = staff.map(
          (str, s) =>
            str +
            '-'.repeat(col - pos) +
            (tuning.length ? (n.s === s ? String(n.f) : '-') : pitch(n.m)).padEnd(3, '-')
        )
        pos = col + 3
      }
      staff = staff.map((str) => str + '-'.repeat(Math.max(1, 32 - pos)) + '|')
    }
    lines.push(...staff, '')
  }
  return lines.join('\n')
}
