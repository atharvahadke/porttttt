import { loadSettings, presets, readLocal, saveLocal, persist, type Quality } from './engine/settings'
import type { Game, GameEvents } from './engine/game'
import { Soundscape } from './engine/audio'
import { arc, smooth } from './engine/math'
import { byId, enterAt, places, type PlaceId } from './world/plan'
import type { Exhibit } from './world/architecture'
import { Atlas, Navigator, currentPlace, vicinity } from './ui/navigation'
import { icon } from './ui/icons'
import * as panels from './ui/panels'

const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const canvas = element<HTMLCanvasElement>('world')
const dialog = element<HTMLDialogElement>('panel')
const status = element('notice'),
  prompt = element('interact')
const destination = element('destination'),
  waypointButton = element('waypoint')
const placeLabel = element('location')
const skipButton = element<HTMLButtonElement>('skip')
const soundButton = document.querySelector<HTMLButtonElement>('.audio')!
const bar = element<HTMLProgressElement>('load-progress')
const { body } = document
const q = new URLSearchParams(location.search)
const settings = loadSettings()
const preset = q.get('quality') as Quality
if (presets.includes(preset)) settings.quality = preset
const audio = new Soundscape(settings, notify)
const atlas = new Atlas(element('mini'), element('windrose'))
const routes = new Navigator()
const discoveryKey = 'rain:seen:1'
const stored: unknown = readLocal(discoveryKey, [])
const seen = new Set<PlaceId>(places.filter(p => Array.isArray(stored) && stored.includes(p.id)).map(p => p.id))
let game: Game | undefined
let ready = false,
  failed = false,
  travelling = false
let pendingClose = false
let waypoint: PlaceId | undefined
let selected: PlaceId = 'home'
let firstPlay = true
let menu = '',
  reading: PlaceId | undefined
let fromMap = false
let viewing: Exhibit | undefined
let noticeTimeout = 0,
  notifiedAsset = false
let skip = q.has('skip') || (!q.has('intro') && (!settings.intro || !settings.motion))

function notify(text: string) {
  window.clearTimeout(noticeTimeout)
  status.textContent = text
  status.classList.add('show')
  noticeTimeout = window.setTimeout(() => status.classList.remove('show'), 3400)
}
function audioButton() {
  const label = settings.muted ? 'Turn sound on' : 'Mute sound'
  soundButton.title = label
  soundButton.setAttribute('aria-label', label)
  soundButton.setAttribute('aria-pressed', String(!settings.muted))
  soundButton.innerHTML = icon(settings.muted ? 'mute' : 'sound')
}
function applySettings() {
  body.classList.toggle('reduce', !settings.motion)
  element('hints').hidden = !settings.hints
  element('compass').hidden = !settings.compass
  document.querySelector<HTMLElement>('.minimap')!.hidden = !settings.assist
  document.querySelector<HTMLElement>('.small-map')!.hidden = settings.assist
  audioButton()
  skipButton.hidden = skip && game?.mode !== 'intro'
}
function discover(id: PlaceId) {
  if (seen.has(id)) return
  seen.add(id)
  saveLocal(discoveryKey, Array.from(seen))
}
function setTarget(value?: PlaceId) {
  waypoint = value
  destination.hidden = !value
  if (value) waypointButton.innerHTML = icon('tele', 16) + byId(value).name + ' <small></small>'
}
function paint() {
  if (!ready || !game) return
  const { mode, camera, physics } = game
  audio.update(game)
  if (mode === 'intro') {
    body.style.setProperty(
      '--reveal',
      String(smooth(0.55, 1.49, game.introTime) * smooth(4.62, 3.42, game.introTime))
    )
  }
  if (mode !== 'play') return
  const position = physics.pos
  const location = vicinity(position)
  if (placeLabel.textContent !== location) placeLabel.textContent = location
  const place = currentPlace(position)
  if (place) discover(place.id)
  if (waypoint) {
    const [x, , z] = enterAt(byId(waypoint))
    if (place?.id === waypoint || Math.hypot(position.x - x, position.z - z) < 1.75) {
      notify('Arrived at ' + byId(waypoint).name)
      discover(waypoint)
      setTarget()
      audio.cue('arrival')
    }
  }
  const guide = waypoint ? routes.guide(position, waypoint) : undefined
  if (guide) {
    waypointButton.style.setProperty(
      '--bearing',
      (arc(camera.yaw, guide.bearing) - Math.PI / 4).toFixed(3) + 'rad'
    )
    const metres = Math.max(1, Math.round(guide.metres)) + ' m'
    const label = waypointButton.querySelector('small')!
    if (label.textContent !== metres) label.textContent = metres
  }
  if (settings.compass || settings.assist) atlas.update(position, camera.yaw, waypoint, guide)
}

function changed() {
  if (!ready || !game) return
  const { mode, nearby } = game
  if (mode === 'play' || mode === 'intro') {
    body.dataset.scene = mode
    if (mode === 'play' && firstPlay) {
      firstPlay = false
      settings.intro = false
      persist(settings)
    }
  }
  if (nearby) {
    prompt.querySelector('span')!.textContent = nearby.title
    element('announce').textContent = 'Press E to ' + nearby.title
  } else element('announce').textContent = ''
  prompt.hidden = !nearby
  paint()
}

function show(html: string, kind: string, appearance = '') {
  if (ready && game) {
    if (game.mode === 'intro') game.skip()
    if (kind !== 'object' && kind !== 'vista' && game.mode !== 'pause') game.freeze()
  }
  menu = kind
  dialog.className = appearance
  dialog.innerHTML = html
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  const title = element('panel-title')
  title.tabIndex = -1
  title.focus({ preventScroll: true })
}
function dismiss(resume = true) {
  viewing = reading = undefined
  menu = ''
  if (dialog.open) dialog.close()
  dialog.innerHTML = ''
  dialog.className = ''
  if (resume && ready && game) {
    game.resume()
    canvas.focus({ preventScroll: true })
  }
}
function close() {
  if (menu === 'vista') transition(() => dismiss())
  else dismiss()
  audio.cue('close')
}
function openMap() {
  if (!ready || !game) return
  if (menu !== 'read')
    selected = waypoint ?? game.nearby?.place ?? currentPlace(game.physics.pos)?.id ?? selected
  show(panels.mapPanel(selected, seen, waypoint), 'map', 'map')
  const pos = game.physics.pos
  atlas.draw(element('chart'), pos, game.camera.yaw, waypoint ? routes.guide(pos, waypoint) : undefined)
}
function selectPin(id: PlaceId) {
  selected = id
  for (const b of dialog.querySelectorAll<HTMLButtonElement>('.pin'))
    b.setAttribute('aria-pressed', String(b.dataset.action === 'select:' + id))
  dialog.querySelector('.map-card')!.innerHTML = panels.mapCard(id, seen, waypoint)
}
function quick() {
  show(panels.quick(), 'quick')
}
function read(id: PlaceId) {
  reading = id
  if (menu !== 'read') fromMap = menu === 'map'
  show(panels.readPanel(id, ready, fromMap), 'read')
}
function object(index: number) {
  if (!viewing || !ready || !game) return
  show(panels.objectPanel(viewing, index, game.ctx.powerOn), 'object', 'inspect')
}
function interact() {
  if (!game?.nearby || game.mode !== 'play') return
  viewing = game.nearby
  game.freeze(viewing)
  if (viewing.part < 102) discover(viewing.place)
  if (viewing.part === 102) vista()
  else {
    object(viewing.part)
    audio.cue(
      viewing.place === 'lighthouse' && viewing.part === 1 ? 'radio' : viewing.part === 0 ? 'open' : 'paper'
    )
  }
}
function vista() {
  if (!viewing || !game) return
  const view = viewing.place === 'observatory' ? 'summit' : 'lake'
  if (dialog.open) dialog.close()
  transition(() => {
    if (!game) return
    game.vista = view
    game.stage.invalidate()
    show(panels.vistaPanel(), 'vista', 'panorama')
  })
}
function transition(fn: () => void) {
  if (travelling) return
  travelling = true
  game?.input.reset()
  body.classList.add('travel')
  window.setTimeout(
    () => {
      fn()
      requestAnimationFrame(() => {
        body.classList.remove('travel')
        travelling = false
        if (pendingClose) {
          pendingClose = false
          if (dialog.open) close()
        }
      })
    },
    settings.motion ? 250 : 0
  )
}
function travel(id: PlaceId | 'start' | 'intro') {
  if (!game || !ready || travelling) return
  const world = game
  dismiss(false)
  world.freeze()
  transition(() => {
    if (id === 'intro') {
      skipButton.hidden = false
      body.style.setProperty('--reveal', '0')
      world.replay()
    } else {
      if (id !== 'start') {
        discover(id)
        selected = id
      }
      if (waypoint === id || id === 'start') setTarget()
      world.travel(id)
      if (id === 'start') notify('Returned to Lakeside Path')
      audio.cue('arrival')
    }
    canvas.focus({ preventScroll: true })
  })
}
function chooseSkip() {
  skip = true
  skipButton.hidden = true
  game?.skip()
  canvas.focus({ preventScroll: true })
}
function preferences() {
  if (!game || !ready) return
  const perf = game.stage.perf
  show(panels.preferences(settings, perf.spec.name, perf.fps), 'settings')
}
function command(code: string) {
  if (travelling) {
    if (code === 'Escape') pendingClose = true
    return
  }
  if (dialog.open) {
    if (code === 'Escape' || (code === 'KeyM' && menu === 'map') || (code === 'KeyP' && menu === 'quick'))
      close()
    else if (code === 'KeyM') openMap()
    else if (code === 'KeyP') quick()
    return
  }
  if (code === 'KeyP') {
    quick()
    return
  }
  if (!game || !ready || game.mode === 'intro') {
    if (!failed && ['Enter', 'Space', 'Escape'].includes(code)) chooseSkip()
    return
  }
  if (game.mode !== 'play') return
  switch (code) {
    case 'Space':
      game.physics.jump()
      break
    case 'KeyM':
      openMap()
      break
    case 'KeyE':
      interact()
      break
    case 'KeyR':
      travel('start')
      break
    case 'Escape':
      preferences()
      break
  }
}
function quality(value: Quality) {
  if (!game || !presets.includes(value)) return
  settings.quality = value
  game.stage.perf.use(value)
  game.stage.resize()
  game.stage.invalidate()
  element('level').textContent = game.stage.perf.spec.name
  element('recent-rate').textContent = ''
  for (const b of dialog.querySelectorAll<HTMLButtonElement>('.quality button'))
    b.setAttribute('aria-pressed', String(b.dataset.action === 'quality:' + value))
  persist(settings)
}
function preference(node: HTMLInputElement) {
  const key = node.dataset.pref
  switch (key) {
    case 'motion':
    case 'compass':
    case 'assist':
    case 'intro':
    case 'hints':
    case 'muted':
      settings[key] = node.checked
      break
    case 'effects':
    case 'music':
    case 'sensitivity':
      settings[key] = node.valueAsNumber / 100
      node.parentElement!.querySelector('output')!.textContent = node.value + '%'
      break
    default:
      return
  }
  applySettings()
  audio.activate()
  persist(settings)
}

function action(label: string) {
  if (travelling) {
    if (label === 'close') pendingClose = true
    return
  }
  const [key, value] = label.split(':')
  const id = value as PlaceId
  switch (key) {
    case 'close':
      close()
      break
    case 'audio':
      settings.muted = !settings.muted
      audioButton()
      audio.activate()
      persist(settings)
      if (ready && !dialog.open) canvas.focus({ preventScroll: true })
      break
    case 'quick':
      quick()
      break
    case 'skip':
      chooseSkip()
      break
    case 'settings':
      preferences()
      break
    case 'quality':
      quality(value as Quality)
      break
    case 'help':
      show(panels.controls(), 'help')
      break
    case 'map':
      openMap()
      break
    case 'interact':
      interact()
      break
    case 'intro':
      travel('intro')
      break
    case 'read':
      read(id)
      break
    case 'page':
      object(Number(value))
      audio.cue('paper')
      break
    case 'vista':
      vista()
      break
    case 'travel':
      travel(id)
      break
    case 'pin':
      setTarget(waypoint === id ? undefined : id)
      dismiss()
      audio.cue('open')
      break
    case 'select':
      selectPin(id)
      break
    case 'power':
      if (game && viewing) {
        game.ctx.powerOn = !game.ctx.powerOn
        object(viewing.part)
        dialog.querySelector<HTMLButtonElement>('[data-action="power"]')?.focus()
        audio.cue('switch')
      }
      break
    case 'retry':
      location.reload()
      break
  }
}

document.addEventListener('click', e => {
  const button = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-action]') : null
  if (button?.dataset.action) action(button.dataset.action)
})
dialog.addEventListener('input', e => {
  if (e.target instanceof HTMLInputElement) preference(e.target)
})
dialog.addEventListener('cancel', e => {
  e.preventDefault()
  command('Escape')
})
dialog.addEventListener('click', e => {
  if (e.target !== dialog || travelling) return
  const r = dialog.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
})
window.addEventListener('keydown', e => {
  if (!game && !e.repeat && !e.ctrlKey && !e.metaKey && ['KeyP', 'Escape'].includes(e.code)) {
    e.preventDefault()
    command(e.code)
  }
})
// Unlock a saved sound preference only on a trusted gesture.
for (const name of ['pointerdown', 'keydown']) {
  window.addEventListener(name, () => audio.activate(), { once: true, capture: true })
}
let missing = false
function assetWarning() {
  missing = true
  if (!notifiedAsset && ready) {
    notifiedAsset = true
    notify('Some details couldn’t load. You can keep exploring or reload to try again.')
  }
}

function problem(message: string) {
  failed = true
  ready = false
  if (game) {
    game.dispose()
    game = undefined
  }
  body.dataset.scene = 'error'
  document.querySelector<HTMLElement>('.error-screen')!.hidden = false
  element('problem').innerHTML = `<h2>Visit the portfolio</h2>
    <p>${message} All six sections are available here.</p>
    <div class="links">
    <button class="primary" data-action="quick">Quick Portfolio ${icon('forward', 16)}</button>
    <button class="secondary" data-action="retry">Try again</button>
    <a class="text-link" href="./portfolio.html">Read in HTML ${icon('anchor', 14)}</a></div>`
  if (menu === 'read' && reading) read(reading)
}
const events: GameEvents = {
  load(n, total) {
    bar.max = total
    bar.value = n
    element('count').textContent = n + ' / ' + total
    element('load-text').textContent = n === total ? 'Lighting the shoreline' : 'Loading the lakeside'
  },
  command,
  changed,
  render: paint,
  missing: assetWarning,
  activate: () => audio.activate()
}
async function start() {
  const antialias =
    settings.quality !== 'Low' && (settings.quality !== 'Auto' || navigator.hardwareConcurrency > 3)
  if (
    !canvas.getContext('webgl2', {
      powerPreference: 'high-performance',
      alpha: false,
      antialias,
      stencil: false
    })
  ) {
    problem('The 3D lake needs WebGL 2 and graphics acceleration.')
    return
  }
  const { Game } = await import('./engine/game')
  game = new Game(canvas, settings, events)
  canvas.addEventListener(
    'webglcontextlost',
    e => {
      e.preventDefault()
      problem('The graphics connection was interrupted. Reload to reopen the lake.')
    },
    { once: true }
  )
  game.input.bindTouch(element('stick'), element('sprint'), element('jump'))
  if (game.stage.perf.software && !q.has('intro')) {
    skip = true
    skipButton.hidden = true
  }
  if (import.meta.env.DEV || q.has('qa')) Object.assign(window, { game, soundscape: audio, routes })
  await game.start(() => !skip && !dialog.open)
  if (failed || !game) return
  ready = true
  game.player.onStep = (left, force) => audio.step(game!.physics.motion.surface, left, force)
  changed()
  if (dialog.open) {
    game.freeze()
    if (menu === 'read' && reading) {
      const actions = dialog.querySelector('.section-actions')!
      const button = document.createElement('button')
      button.className = 'primary'
      button.dataset.action = 'travel:' + reading
      button.innerHTML = icon('tele', 17) + ' Fast travel'
      actions.prepend(button)
    }
  }
  if (missing) assetWarning()
}
applySettings()
requestAnimationFrame(() =>
  start().catch(error => {
    if (failed) return
    console.warn('The lake could not open.', error)
    problem('A required part of the 3D lake could not load. Check your connection and try again.')
  })
)
