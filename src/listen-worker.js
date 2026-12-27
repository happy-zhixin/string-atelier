// Normalized autocorrelation over a downsampled mono signal. Prefer the first
// strong peak to avoid octave errors. Unvoiced and uncertain frames stay blank.
function fundamental(a, start, sr, gate) {
  const win = Math.floor(sr * 0.052)
  let energy = 0
  for (let k = 0; k < win; k++) energy += a[start + k] ** 2
  if (energy < win * gate ** 2) return 0
  const corr = new Float32Array(Math.ceil(sr / 70) + 2)
  let high = 0
  for (let lag = Math.floor(sr / 1175) - 1; lag < corr.length; lag++) {
    let sum = 0,
      other = 0
    for (let k = 0; k < win; k++) {
      const y = a[start + k + lag]
      sum += a[start + k] * y
      other += y * y
    }
    const v = (corr[lag] = (2 * sum) / (energy + other))
    if (v > high && lag >= sr / 1175) high = v
  }
  for (let j = Math.floor(sr / 1175); j < corr.length - 1; j++) {
    const l = corr[j - 1],
      p = corr[j],
      r = corr[j + 1]
    if (p < Math.max(0.7, high * 0.9) || p < l || p <= r) continue
    const period = j + (0.5 * (l - r)) / (l - 2 * p + r)
    const midi = Math.round(69 + 12 * Math.log2(sr / period / 440))
    if (midi >= 38 && midi <= 86) return midi
  }
  return 0
}
self.onmessage = ({ data: { samples, rate } }) => {
  const step = Math.max(1, Math.round(rate / 9000)),
    sr = rate / step
  const a = new Float32Array(Math.floor(samples.length / step))
  let peak = 0
  for (let i = 0; i < a.length; i++) {
    let v = 0
    for (let j = 0; j < step; j++) v += samples[i * step + j]
    a[i] = v / step
    peak = Math.max(peak, Math.abs(a[i]))
  }
  const raw = []
  for (let k = 0; k < a.length - sr * 0.069; k += sr * 0.02)
    raw.push(fundamental(a, Math.floor(k), sr, Math.max(0.0015, peak * 0.035)))
  let prev = 0,
    last = 0
  const notes = []
  raw.push(0, 0, 0, 0)
  for (let i = 0; i < raw.length; i++) {
    const m = raw[i]
    if (m === prev) continue
    if (raw[i + 1] !== m || raw[i + 2] !== m) continue
    if (m && (m !== notes.at(-1)?.m || i - last >= 4)) notes.push({ m, t: i * 0.02 })
    if (!m) last = i
    prev = m
  }
  self.postMessage(notes)
}
