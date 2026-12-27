import { hz } from './music.js'
let context, master, bus
let volume = 0.72
const cache = new Map(),
  voices = new Map()
export function ready() {
  if (!context) {
    context = new AudioContext({ latencyHint: 'interactive' })
    master = context.createGain()
    master.gain.value = volume * 0.76
    const limiter = context.createDynamicsCompressor()
    limiter.threshold.value = -12
    limiter.ratio.value = 3
    limiter.attack.value = 0.004
    limiter.release.value = 0.17
    bus = context.createGain()
    bus.connect(limiter).connect(master).connect(context.destination)
    const impulse = context.createBuffer(2, context.sampleRate * 0.46, context.sampleRate)
    for (let c = 0; c < 2; c++) {
      const a = impulse.getChannelData(c)
      for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 4
    }
    const room = context.createConvolver(),
      wet = context.createGain()
    room.buffer = impulse
    wet.gain.value = 0.12
    bus.connect(room).connect(wet).connect(limiter)
  }
  if (context.state === 'suspended') context.resume()
  return context
}
export function setVolume(x) {
  volume = x
  if (master) master.gain.setTargetAtTime(x * 0.76, context.currentTime, 0.012)
}
export const now = () => context?.currentTime || 0
// Synthesize a single struck or plucked note. Harmonics decay independently,
// with a short pick transient and a second, slightly detuned piano string.
function sample(inst, m) {
  const id = inst + m
  if (cache.has(id)) return cache.get(id)
  const piano = inst === 'piano',
    uke = inst === 'uke',
    sr = context.sampleRate,
    f = hz(m)
  const len = (piano ? 4.3 : uke ? 1.45 : 2.75) * Math.min(1.2, (300 / f) ** 0.23)
  const data = context.createBuffer(1, Math.ceil(sr * len), sr),
    out = data.getChannelData(0)
  const pick = uke ? 0.29 : 0.19
  for (let h = 1; h <= (piano ? 14 : 20) && h * f < Math.min(0.42 * sr, 9500); h++) {
    const amp = piano
      ? [1, 0.51, 0.36, 0.21, 0.19, 0.08, 0.03][h - 1] || 0.12 / h
      : Math.sin(Math.PI * pick * h) / h ** 1.17
    const r = Math.exp((-(piano ? 1.45 : uke ? 4.1 : 2.3) * (f / 260) ** 0.22 * h ** 0.62) / sr)
    const w = (Math.PI * 2 * f * h * Math.sqrt(1 + (piano ? 0.00017 : 0.000025) * h * h)) / sr
    const step = 2 * r * Math.cos(w),
      rr = r * r
    let x = 0,
      y = amp * Math.sin(w) * r
    for (let i = 0; i < out.length; i++) {
      out[i] += y
      let z = step * y - rr * x
      x = y
      y = z
      if (i > sr * 0.07 && (i & 255) === 0 && Math.abs(x) + Math.abs(y) < 0.000002) break
    }
    if (piano && h < 6)
      for (let i = 0; i < out.length; i++)
        out[i] += amp * 0.38 * Math.sin(w * 1.0015 * i) * Math.exp((-2 * h ** 0.55 * i) / sr)
  }
  let last = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / sr
    last = last * 0.7 + 0.3 * (Math.random() - 0.5)
    const body = piano ? 0 : 0.16 * Math.sin(2 * Math.PI * (uke ? 376 : 196) * t) * Math.exp(-22 * t)
    out[i] =
      (out[i] + body + last * (piano ? 0.35 : 1.2) * Math.exp(-115 * t)) *
      Math.min(1, t / (piano ? 0.006 : 0.0018), (len - t) * 18) *
      (piano ? 0.34 : 0.62)
  }
  cache.set(id, data)
  return data
}
export function sound(inst, n, at = now(), level = 0.85, group = 'live') {
  const ctx = ready()
  const buffer = sample(inst, n.m)
  const start = Math.max(at, now()),
    id = group + inst + (inst === 'piano' ? n.m : n.s)
  const old = voices.get(id)
  if (old) {
    old.gain.gain.setTargetAtTime(0, start, 0.022)
    old.src.stop(start + 0.14)
  }
  const src = ctx.createBufferSource(),
    gain = ctx.createGain()
  src.buffer = buffer
  gain.gain.value = level
  src.connect(gain).connect(bus)
  src.start(start)
  voices.set(id, { src, gain, group })
  src.onended = () => {
    if (voices.get(id)?.src === src) voices.delete(id)
  }
}
export function hush() {
  for (const { src, gain } of voices.values()) {
    gain.gain.setTargetAtTime(0, now(), 0.02)
    src.stop(now() + 0.12)
  }
  voices.clear()
}
export function click(strong = false) {
  const ctx = ready(),
    src = ctx.createOscillator(),
    g = ctx.createGain(),
    t = now()
  src.frequency.value = strong ? 1260 : 870
  g.gain.setValueAtTime(0.19, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065)
  src.connect(g).connect(bus)
  src.start(t)
  src.stop(t + 0.07)
}
