import { button, icon } from './icons'
import { nameplate, esc, chapters, fullChapter } from '../content/sections'
import { profile } from '../content/profile'
import { byId, places, type PlaceId } from '../world/plan'
import { presets, type Settings } from '../engine/settings'
import { percent } from './navigation'
import type { Exhibit } from '../world/architecture'

export const close = () => button('close', 'Close and return', 'close', 'panel-close')
const intro = (label: string) => `<p class="kicker">${esc(label)}</p>`
function photo(id: PlaceId) {
  return `<img src="./interface/${id}.webp" alt="${byId(id).name}" draggable="false">`
}
function photoTitle(id: PlaceId, found: boolean) {
  return `<div class="place-photo">${photo(id)}
    <span class="status">${found ? icon('check', 14) : icon('compass', 14)} ${found ? 'Discovered' : 'Unvisited'}</span>
  </div>`
}
function travelAction(id: PlaceId, ready: boolean) {
  return ready
    ? `<button class="primary" data-action="travel:${id}">${icon('tele', 17)} Fast travel</button>`
    : ''
}
function readAction(id: PlaceId) {
  return `<button class="secondary" data-action="read:${id}">${icon('book', 17)} Read section</button>`
}
export function mapCard(id: PlaceId, seen: Set<PlaceId>, waypoint?: PlaceId) {
  const p = byId(id),
    set = waypoint === id
  return `${photoTitle(id, seen.has(id))}
  <div class="map-copy">
    ${intro(p.number + '    /    ' + p.label)}
    <h3>${p.name}</h3>
    <p>${esc(p.note)}</p>
    <div class="map-cta">
      ${travelAction(id, true)}
      <button class="secondary" data-action="pin:${id}">${icon(set ? 'close' : 'pin', 17)} ${set ? 'Clear waypoint' : 'Set waypoint'}</button>
    </div>
    <button class="text-link" data-action="read:${id}">Read section ${icon('forward', 16)}</button>
  </div>`
}
export function mapPanel(id: PlaceId, seen: Set<PlaceId>, waypoint?: PlaceId) {
  return `<header class="map-top">
    <div><p class="kicker">World map</p><h2 id="panel-title">Lake Vesper</h2></div>
    <span class="seen-total">${seen.size} of 6 discovered</span>${close()}
  </header>
  <div class="map-layout">
    <section aria-label="Lake Vesper destinations" class="map-art">
      <div class="map-contained">
        <canvas id="chart" width="1417" height="1092" aria-label="World map with your location shown in gold"></canvas>
        ${places.map(p => `<button class="pin ${seen.has(p.id) ? 'seen' : ''} ${p.id === waypoint ? 'target' : ''}" data-action="select:${p.id}" style="${percent(p.x, p.z)}" aria-pressed="${p.id === id}" aria-label="${p.name}, ${p.label}, ${seen.has(p.id) ? 'discovered' : 'unvisited'}"><b>${p.number}</b><span>${p.name.replace('The ', '').replace('Lakeside ', '')}</span></button>`).join('')}
        <div class="north" aria-hidden="true">N<svg viewBox="0 0 24 35"><path fill="#fff4d5" d="M12 0 23 31 12 24 1 31Z"/><path fill="#2b3f37" d="M12 4 20 27 12 22Z"/></svg></div>
      </div>
      <div class="legend"><span><i></i> You</span><span><i></i> Discovered</span><span><i></i> Unvisited</span></div>
    </section>
    <aside class="map-card" aria-live="polite">${mapCard(id, seen, waypoint)}</aside>
  </div>
  <footer class="map-footer">
    <button data-action="travel:start">${icon('spin', 16)} Return to start</button>
    <button data-action="travel:home">${icon('home', 16)} Return home</button>
    <button data-action="quick">Quick Portfolio ${icon('forward', 17)}</button>
  </footer>`
}
export function quick() {
  return `<div class="contents-head">
    <div class="brand"><img src="./interface/mark.svg" alt="" width="43" height="40">${nameplate}</div>${close()}
  </div>
  <div class="contents-body">
    <h2 id="panel-title">Quick Portfolio</h2>
    <nav class="contents" aria-label="Chapters">
      ${places
        .map(
          p => `<button data-action="read:${p.id}">
        <span class="index">${p.number}</span>
        <span><strong>${p.label}</strong><small>${p.name}</small></span>${icon('forward', 19)}
      </button>`
        )
        .join('')}
    </nav>
    <a class="text-link" href="./portfolio.html">Open the HTML portfolio ${icon('anchor', 15)}</a>
  </div>`
}
export function readPanel(id: PlaceId, ready: boolean, fromMap = false) {
  const p = byId(id),
    i = places.indexOf(p)
  return `<div class="chapter-hero">
    ${photo(id)}
    <div class="chapter-head">${button(fromMap ? 'map' : 'quick', fromMap ? 'Back to map' : 'All sections', 'back')}${close()}</div>
  </div>
  <article class="reading chapter">
    ${intro(p.number + '    /    ' + p.name)}
      <h2 id="panel-title">${esc(p.label)}</h2>${fullChapter(id)}
    ${id === 'workshop' && profile.projects[0]?.title === 'LifeOS' && !profile.projects[0].screenshots.length ? `<figure class="inset"><img src="./interface/lifeos.webp" alt="Project station inside the Workshop"><figcaption>The project display at Lake Vesper</figcaption></figure>` : ''}
    <div class="section-actions">
      ${travelAction(id, ready)}
      <a class="text-link" href="./portfolio.html#${id}">HTML view ${icon('anchor', 15)}</a>
    </div>
    <nav class="turn-pages" aria-label="Other chapters">
      <button data-action="read:${places[(i + 5) % 6].id}" aria-label="Previous section">${icon('previous', 18)} Previous</button>
      <button data-action="read:${places[(i + 1) % 6].id}">${places[(i + 1) % 6].label} ${icon('next', 18)}</button>
    </nav>
  </article>`
}
export function objectPanel(item: Exhibit, index: number, powered = false) {
  const { place: id, part } = item
  const p = byId(id),
    pages = chapters[id],
    page = pages[index] || pages[0]
  const headline = `<div class="object-head">${intro(p.number + '    /    ' + p.name)}${close()}</div>`
  if (part === 101) {
    return `${headline}<div class="reading object">
      <h2 id="panel-title">The flywheel</h2>
      <p>The workshop’s old drive wheel still turns. Use the switch to start or stop it.</p>
      <button class="primary" data-action="power" aria-pressed="${powered}">${icon(powered ? 'pause' : 'play', 17)} ${powered ? 'Stop wheel' : 'Start wheel'}</button>
    </div>`
  }
  if (part === 103 || part === 104) {
    return `${headline}<div class="reading object">
      <h2 id="panel-title">${part === 103 ? 'A note on the bench' : 'The little whale'}</h2>
      <p>${part === 103 ? '“Sit for a while. Wait for the last drop to fall from the leaves.”' : 'An inscription on the base reads, “Even in a mountain lake, there’s room to dream of the sea.”'}</p>
      <button class="secondary" data-action="vista">${icon('eye', 17)} Watch the lake</button>
    </div>`
  }
  return `${headline}
    <article class="reading object">
      ${page.label ? `<span class="object-label">${esc(page.label)}</span>` : ''}
      <h2 id="panel-title">${esc(page.title)}</h2>
      ${page.body}
      ${
        index === 0
          ? `<p class="explore-note">${esc(p.note)}</p>
        <nav class="object-index">${pages
          .slice(1)
          .map(
            (entry, i) => `<button data-action="page:${i + 1}">${esc(entry.title)}${icon('next', 14)}</button>`
          )
          .join('')}</nav>`
          : ''
      }
      ${id === 'observatory' && index === 1 ? `<button class="primary" data-action="vista">${icon('eye', 17)} View from the summit</button>` : ''}
      <footer class="object-actions">
        ${index === 0 ? readAction(id) : `<button class="text-link" data-action="page:0">${icon('back', 17)} ${esc(p.label)}</button>`}
        ${index === 0 ? '<button class="text-link" data-action="close">Explore on foot</button>' : `<button class="text-link" data-action="page:${index + 1 < pages.length ? index + 1 : 1}">Next ${icon('forward', 16)}</button>`}
      </footer>
    </article>`
}
function toggle(k: keyof Settings, label: string, s: Settings) {
  return `<label class="switch"><span>${label}</span><input type="checkbox" role="switch" data-pref="${k}" ${s[k] ? 'checked' : ''}><i aria-hidden="true"></i></label>`
}
function range(k: 'music' | 'effects' | 'sensitivity', label: string, s: Settings) {
  const cam = k === 'sensitivity',
    v = Math.round(s[k] * 100)
  return `<div class="slider"><label for="range-${k}">${label}</label><input id="range-${k}" type="range" data-pref="${k}" min="${cam ? 35 : 0}" max="${cam ? 220 : 100}" step="1" value="${v}"><output for="range-${k}">${v}%</output></div>`
}
export function preferences(s: Settings, current: string, fps: number) {
  const rate = fps > 0 ? ' · ' + fps.toFixed(1) + ' FPS' : ''
  return `<div class="contents-head">${intro('After the Rain')}${close()}</div>
    <div class="contents-body settings">
      <h2 id="panel-title">Settings</h2>
      <div class="control-group">
        <h3>Graphics <span><span id="level">${esc(current)}</span><span id="recent-rate" title="Recent gameplay frame rate">${rate}</span></span></h3>
        <div class="quality" role="group" aria-label="Graphics quality">${presets.map(k => `<button data-action="quality:${k}" aria-pressed="${k === s.quality}">${k}</button>`).join('')}</div>
        ${range('sensitivity', 'Look sensitivity', s)}
        ${toggle('motion', 'Camera motion', s)}
        ${toggle('intro', 'Opening on next visit', s)}
      </div>
      <div class="control-group">
        <h3>Audio</h3>
        <div class="sound-setting">${toggle('muted', 'Mute all sound', s)}</div>
        ${range('music', 'Music', s)}
        ${range('effects', 'Environment', s)}
      </div>
      <div class="control-group">
        <h3>Navigation</h3>
        ${toggle('compass', 'Compass', s)}${toggle('assist', 'Minimap', s)}${toggle('hints', 'Keyboard hints', s)}
      </div>
      <div class="settings-links">
        <button data-action="help">${icon('keyboard')}Controls</button>
        <button data-action="travel:start">${icon('spin', 17)}Respawn</button>
        <button data-action="intro">${icon('play', 17)}Replay opening</button>
        <a href="./credits.html" target="_blank" rel="noreferrer">Credits ${icon('anchor', 15)}</a>
      </div>
      <button data-action="close" class="primary">Resume exploring ${icon('forward', 17)}</button>
    </div>`
}
export function controls() {
  const keys = [
    ['W A S D / Arrows', 'Move'],
    ['Shift', 'Sprint'],
    ['Space', 'Jump'],
    ['Drag', 'Orbit camera'],
    ['Wheel', 'Adjust distance'],
    ['E', 'Interact'],
    ['M', 'World map'],
    ['P', 'Quick Portfolio'],
    ['R', 'Return to start'],
    ['Esc', 'Pause or close']
  ]
  return `<div class="contents-head">${button('settings', 'Settings', 'back')}${close()}</div><div class="contents-body">
    <h2 id="panel-title">Controls</h2>
    <div class="key-table">${keys.map(([key, value]) => `<p>${value}<kbd>${key}</kbd></p>`).join('')}</div>
    <div class="touch-note"><h3>On a touch screen</h3><p>Use the left stick to move. Drag anywhere on the scene to look around and pinch to zoom. Tap the runner to toggle sprint, or the arrow to jump. Tap the small map for travel.</p></div>
  </div>`
}
export function vistaPanel() {
  return `<div class="vista">
    <p id="panel-title">Lake Vesper</p><button class="glass pill" data-action="close">${icon('back', 15)} Return to walk</button>
  </div>`
}
