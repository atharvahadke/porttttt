import { esc, nameplate } from '../content/sections'
import { profile } from '../content/profile'
import { button, icon } from './icons'

export function interfaceHTML() {
  return `<div id="playfield" role="region" aria-label="Lake Vesper">
    <canvas id="world" tabindex="0" aria-label="Walk around Lake Vesper. WASD or arrow keys to move. Press E to interact, M for the map, P for Quick Portfolio, Escape for settings."></canvas>
    <picture>
      <source media="(max-aspect-ratio:3/4)" srcset="./interface/portrait.webp">
      <img id="arrival" alt="" src="./interface/arrival.webp" fetchpriority="high">
    </picture>
    <div class="falloff" aria-hidden="true"></div>
    <div id="flash" aria-hidden="true"></div>
    <div id="loader">
      <div class="loadline">
        <span id="load-text">Preparing the lake</span>
        <span id="count"></span>
      </div>
      <progress value="0" max="1" id="load-progress" aria-label="Starting environment"></progress>
    </div>
    <div id="prologue">
      <p>${esc(profile.title)}</p><h1>${esc(profile.name)}</h1>
    </div>
    <header class="mast">
      <div class="brand" aria-label="${esc(profile.name)} — ${esc(profile.title)}">
        <img alt="" src="./interface/mark.svg" width="48" height="43">${nameplate}
      </div>
      <div id="compass" aria-hidden="true"><canvas id="windrose" width="760" height="100"></canvas></div>
      <nav class="utilities" aria-label="Game controls">
        ${button('audio', 'Turn sound on', 'mute', 'audio')}
        ${button('settings', 'Settings and controls (Esc)', 'settings', 'prefs')}
        <button data-action="quick" class="quick glass" title="Quick Portfolio (P)">${icon('book', 18)}<span>Quick Portfolio</span></button>
      </nav>
    </header>
    <button id="skip" class="glass" data-action="skip" type="button">${icon('skip', 17)}<span>Skip intro</span></button>
    <div class="game-ui">
      <div id="destination" hidden><button data-action="map" id="waypoint" class="glass"></button></div>
      <button id="map-button" type="button" aria-label="Open world map" data-action="map">
        <span class="minimap"><canvas width="324" height="324" id="mini"></canvas><b>N</b></span>
        <span class="small-map glass round" hidden>${icon('route', 19)}</span>
        <span class="location"><span id="location">Lakeside Path</span><span class="map-hint"><kbd>M</kbd> World map</span></span>
      </button>
      <button type="button" id="interact" data-action="interact" hidden><kbd>E</kbd><span></span></button>
      <div class="controls" id="hints">
        <span><span class="keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span> Move</span>
        <span><kbd>Shift</kbd> Sprint</span>
        <span><kbd>Space</kbd> Jump</span>
        <span>${icon('drag', 19)} Look</span>
      </div>
      <div class="tactile">
        <div id="stick" aria-hidden="true"><span></span></div>
        <button type="button" id="sprint" class="round" aria-label="Sprint" aria-pressed="false">${icon('sprint', 25)}</button>
        <button type="button" id="jump" class="round" aria-label="Jump">${icon('jump', 26)}</button>
      </div>
    </div>
    <div class="error-screen" hidden><div id="problem" role="alert"></div></div>
    <div id="notice" role="status" aria-live="polite"></div>
    <div class="sr" id="announce" aria-live="polite"></div>
  </div>
  <dialog id="panel" aria-labelledby="panel-title"></dialog>`
}
