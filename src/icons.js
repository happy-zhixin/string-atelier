const paths = {
  books: 'M4 4v16m4-16v16m4-14v14m3-15 5 15',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9.2 9a2.9 2.9 0 1 1 4 2.7c-.9.4-1.2 1-1.2 2.1m0 3.2h.01',
  sound: 'M11 4 5.5 9H2v6h3.5l5.5 5zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  mute: 'M11 4 5.5 9H2v6h3.5l5.5 5zM16 9l6 6m0-6-6 6',
  follow: 'M9 17V5l12-2v12M9 9l12-2M9 17c0 4-7 5-7 1s7-5 7-1Zm12-2c0 4-7 5-7 1s7-5 7-1Z',
  ear: 'M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-9v4',
  free: 'M4 3h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2V5q0-2 2-2M7 3v10h2V3m-1 10v8m7-18v10h2V3m-1 10v8',
  guitar:
    'M15 7 11 11m6-2-4 4m2-6 2-4 4-1 1 1-1 4-4 2M12.6 9Q8 6 7 11q-.5 1-2 1c-6 1-2 12 5 10q2-.6 2-3 .2-1.5 2-2 4-1 1-6M10 14a1 1 0 1 1 0 .01M5.7 16.4l2.1 2.1',
  down: 'm6 9 6 6 6-6',
  right: 'm9 6 6 6-6 6',
  left: 'm15 6-6 6 6 6',
  flame:
    'M13 2c1 5-4 7-4 10-2-1-2-3-2-4-3 3-4 5-3 9 2 7 14 7 16-1 1-5-3-10-7-14ZM10 21q-3-3 2-7 5 5 2 7',
  aim: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 12h.01',
  phones: 'M3 17v-5a9 9 0 0 1 18 0v5M3 14q0-2 2-2h2v8H5q-2 0-2-2zm18 0q0-2-2-2h-2v8h2q2 0 2-2z',
  note: 'M10 17V3q1 3 6 4t4 6q-2-3-6-3l-4-1M10 17c0 4-8 5-8 1s8-5 8-1',
  repeat: 'M3 10V8q0-3 3-3h14m-3-3 3 3-3 3M21 14v2q0 3-3 3H4m3-3-3 3 3 3',
  metro: 'M17 12l3 9H3L9 3h5l1 3M7 16h9m-6 0L20 3M9 7h3',
  play: 'M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z',
  stop: 'M5 5h14v14H5z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  prev: 'M5 4h1v16H5zM19 5q0-1-1-.5L8 11q-1 1 0 2l10 6.5q1 .5 1-.5Z',
  next: 'M19 4h-1v16h1zM5 5q0-1 1-.5L16 11q1 1 0 2L6 19.5q-1 .5-1-.5Z',
  speed: 'M3.5 18a10 10 0 1 1 17 0ZM12 14l5-6m-5 6h.01M5 12h1m2-5 .5 1M12 5v1',
  settings:
    'M3 6h9m4 0h5M3 12h3m4 0h11M3 18h10m4 0h4M12 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  keys: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M6 9h.1m3 0h.1m3 0h.1m3 0h.1m3 0h.1M6 12h.1m3 0h.1m3 0h.1m3 0h.1m3 0h.1M8 15h8',
  expand: 'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6',
  shrink: 'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'm4 13 5 5L20 6',
  plus: 'M5 12h14M12 5v14',
  upload: 'M4 15v4q0 2 2 2h12q2 0 2-2v-4M12 3v12M6 9l6-6 6 6',
  save: 'M4 15v4q0 2 2 2h12q2 0 2-2v-4M12 3v12M6 9l6 6 6-6',
  bulb: 'M9 21h6M8 17v-1q0-1-1-2a7 7 0 1 1 10 0q-1 1-1 2v1Z',
  undo: 'M3 5v7h7m-7 0 5-5a8 8 0 1 1 1 12',
  trash: 'M3 6h18m-16 0 1 15h12l1-15M9 6V3h6v3m-5 4v7m4-7v7',
  star: 'm12 2 3 7 7 .5-5.5 5 1.7 7L12 18l-6.2 3.5 1.7-7-5.5-5L9 9Z',
  record: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
}
export const icon = (name, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="${['play', 'pause', 'prev', 'next', 'stop', 'record', 'note'].includes(name) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${['prev', 'next', 'play', 'pause'].includes(name) ? 1 : 1.8}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
export const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
