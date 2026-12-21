const glyph = {
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zm13 0c2 1.5 2 4.5 0 6m3-9c4 3.25 4 8.75 0 12"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zm13 1 5 5m-5 0 5-5"/>',
  settings:
    '<path d="m9.4 4 .7-2h3.8l.7 2 2.2 1.2 2.1-.4 2 3.2-1.45 1.94v3.99L21 16l-2.1 3.2-2.1-.4-2.2 1.2-.7 2h-3.8l-.7-2-2.2-1.2-2.1.4L3 16l1.55-2.07V9.94L3.1 8l2-3.2 2.1.4z"/><circle cx="12" cy="12" r="3.4"/>',
  book: '<path d="M12 6C9 4.2 5.4 4 2 5v14c3.4-1 7-.8 10 1 3-1.8 6.6-2 10-1V5c-3.4-1-7-.8-10 1v14M6 9h2m8 0h2"/>',
  route: '<path d="M3 5 9 3l6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',
  pin: '<path d="M19 10c0 5.2-7 12-7 12S5 15.2 5 10a7 7 0 0 1 14 0"/><circle cx="12" cy="10" r="2.5"/>',
  forward: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
  back: '<path d="M21 12H3m7-7-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  previous: '<path d="m15 5-7 7 7 7"/>',
  pointer: '<path d="m5 20 4-10 11-6-5 11z"/><circle cx="12" cy="12" r="1"/>',
  tele: '<path d="m3 11 18-8-7 18-3.6-7.2zM10.4 13.8 21 3"/>',
  check: '<path d="m4 12 6 6L20 6"/>',
  skip: '<path d="M5 5v14l11-7zM19 5v14"/>',
  drag: '<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 6v4"/>',
  jump: '<path d="M5 11 12 4l7 7M12 4v13M5 21h14"/>',
  sprint:
    '<circle cx="15.5" cy="4" r="1.8"/><path d="m3 11 4-4 5.7 1.2 4.3 4.3 4.3-1.5M13 8l-3.5 7 4 2.1 2 4.5m-5.7-7.1L7 19.3l-5 .5"/>',
  home: '<path d="m2 11 10-8 10 8m-3.3-2.2V21h-5v-6h-3.4v6h-5V8.8"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="3"/>',
  play: '<path d="M6 4v16l13-8z"/>',
  keyboard:
    '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.1m4 0h.1m4 0h.1m4 0h.1m-12 3h.1m4 0h.1m4 0h.1m4 0h.1M8 15h8"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M11 11h1v5m0-9v.5"/>',
  anchor: '<path d="M6 18 18 6M7 6h11v11"/>',
  spin: '<path d="M20 7a8.7 8.7 0 1 0 1 8m-.5-12V8h-5"/>',
  eye: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12"/><circle cx="12" cy="12" r="2.5"/>',
  star: '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 7-2.5 6.5L7 17l3.5-7.5z"/>',
  expand: '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>'
}
export type Glyph = keyof typeof glyph
export function icon(name: Glyph, w = 20) {
  return `<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${glyph[name]}</svg>`
}
export function button(cmd: string, label: string, g: Glyph, extra = '') {
  return `<button type="button" class="round ${extra}" aria-label="${label}" title="${label}" data-action="${cmd}">${icon(g)}</button>`
}
