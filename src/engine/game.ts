import * as T from 'three'
import { Stage, contact } from './stage'
import { FollowCamera } from './camera'
import { Controls } from './input'
import { Character } from './character'
import type { Physics } from './physics'
import { Library } from './assets'
import { Palette, Props } from '../world/craft'
import { land, waterfront } from '../world/land'
import { house, lighthouse, type SiteContext, type Exhibit } from '../world/architecture'
import { workshop } from '../world/workshop'
import { laboratory } from '../world/lab'
import { archive } from '../world/archive'
import { signs } from '../world/signs'
import { weather } from '../world/weather'
import { observatory, steps } from '../world/observatory'
import { Nature } from '../world/nature'
import {
  byId,
  coastPath,
  enterAt,
  isBuilding,
  onTrail,
  SPAWN,
  walkingHeight,
  type PlaceId
} from '../world/plan'
import { type Settings } from './settings'
import { clamp, type Triple } from './math'

export type Mode = 'loading' | 'intro' | 'play' | 'inspect' | 'pause' | 'travel'
export type GameEvents = {
  load: (n: number, total: number) => void
  command: (code: string) => void
  changed: () => void
  render: () => void
  missing: (key: string) => void
  activate: () => void
}
export class Game {
  readonly stage: Stage
  readonly input: Controls
  readonly lib = new Library()
  physics!: Physics
  camera!: FollowCamera
  player!: Character
  nature!: Nature
  ctx!: SiteContext
  mode: Mode = 'loading'
  nearby?: Exhibit
  time = 0
  introTime = 0
  vista?: 'lake' | 'summit'
  streamed = false
  private last = 0
  private request = 0
  private shadow!: ReturnType<typeof contact>
  private disposed = false
  private abort = new AbortController()
  constructor(
    canvas: HTMLCanvasElement,
    public settings: Settings,
    public events: GameEvents
  ) {
    this.stage = new Stage(canvas, settings)
    this.lib.onProblem = events.missing
    this.lib.compact = this.stage.perf.level === 0
    this.input = new Controls(canvas, {
      command: events.command,
      interaction: events.activate,
      enabled: () => this.mode === 'play',
      look: (x, y, t) => this.camera.orbit(x, y, t),
      zoom: v => this.camera.zoom(v)
    })
    window.addEventListener(
      'resize',
      () => {
        this.stage.resize()
        this.camera?.resize()
      },
      { signal: this.abort.signal }
    )
    document.addEventListener(
      'visibilitychange',
      () => {
        this.last = performance.now()
        if (document.hidden) this.input.reset()
      },
      { signal: this.abort.signal }
    )
  }
  async start(showOpening: () => boolean) {
    performance.mark('lake:assets:start')
    const [, { Physics }] = await Promise.all([this.lib.load(this.events.load), import('./physics')])
    performance.mark('lake:assets:ready')
    if (this.disposed) return
    // Leave a paint opportunity between texture decoding and world assembly.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    if (this.disposed) return
    this.stage.init(this.lib)
    performance.mark('lake:light')
    this.physics = new Physics()
    this.camera = new FollowCamera(this.physics, this.settings)
    this.ctx = {
      stage: this.stage,
      lib: this.lib,
      physics: this.physics,
      mat: new Palette(this.lib),
      props: new Props(this.lib, this.stage),
      exhibits: [],
      animated: []
    }
    land(this.ctx)
    waterfront(this.ctx)
    house(this.ctx)
    lighthouse(this.ctx)
    workshop(this.ctx)
    laboratory(this.ctx)
    archive(this.ctx)
    steps(this.ctx)
    observatory(this.ctx)
    signs(this.ctx)
    this.nature = new Nature(this.ctx)
    weather(this.ctx)
    this.player = new Character(this.lib.models.get('trekker')!, this.physics, this.stage.scene)
    this.shadow = contact(this.stage.scene, 0, 0.05, 0, 1.09, 0.61, 0.83)
    this.spawn(SPAWN, this.camera.arrivalYaw)
    performance.mark('lake:world')
    this.mode = showOpening() ? 'intro' : 'play'
    this.update(0)
    performance.mark('lake:render')
    this.last = performance.now()
    this.request = requestAnimationFrame(this.frame)
    this.events.changed()
    const props = this.lib.stream(key => {
      if (this.disposed) return
      this.ctx.props.flush(key)
      this.nature.activate(key)
      this.stage.invalidate()
    })
    const surfaces = this.lib.moreSurfaces().then(() => {
      if (this.disposed) return
      this.ctx.mat.refreshReadyMaterials()
      this.stage.invalidate()
    })
    void Promise.all([props, surfaces]).then(() => {
      this.streamed = true
      performance.mark('lake:streamed')
    })
  }
  spawn(at: Triple, yaw: number) {
    this.vista = undefined
    this.input.reset()
    this.physics.warp(at, yaw)
    this.player.snap()
    this.camera.reset(yaw)
    if (this.nearby) {
      this.nearby = undefined
      this.events.changed()
    }
    this.stage.invalidate()
  }
  travel(id: PlaceId | 'start') {
    if (id === 'start') this.spawn(SPAWN, this.camera.arrivalYaw)
    else {
      const p = byId(id)
      this.spawn(enterAt(p), -p.yaw)
    }
    this.mode = 'play'
    this.events.changed()
  }
  skip() {
    if (this.mode !== 'intro') return
    this.mode = 'play'
    this.camera.reset(this.camera.arrivalYaw)
    this.events.changed()
  }
  replay() {
    this.spawn(SPAWN, this.camera.arrivalYaw)
    this.introTime = 0
    this.mode = 'intro'
    this.last = performance.now()
    this.events.changed()
  }
  freeze(exhibit?: Exhibit) {
    this.mode = exhibit ? 'inspect' : 'pause'
    this.input.reset()
    this.physics.stop()
    if (exhibit) {
      this.camera.frame(exhibit)
      this.player.inspect()
    }
  }
  resume() {
    this.vista = undefined
    this.mode = 'play'
    this.camera.frame()
    this.last = performance.now()
    this.events.changed()
  }
  private frame = (now: number) => {
    if (this.disposed) return
    this.request = requestAnimationFrame(this.frame)
    const delta = (now - this.last) * 0.001
    if (this.mode === 'pause' && !this.stage.needsRedraw) return
    this.last = now
    if (document.hidden) return
    const dt = clamp(delta, 0, this.stage.perf.software ? 0.23 : 0.135)
    this.update(dt, clamp(delta, 0, 0.25))
    if (this.mode === 'play') this.stage.perf.sample(delta)
    this.events.render()
  }
  update(dt: number, wallTime = dt) {
    this.time += dt
    const m = this.physics.motion,
      p = this.physics.pos,
      playing = this.mode === 'play'
    if (playing) {
      const move = this.input.movement()
      this.camera.depart(move.forward, move.right, dt)
      this.physics.update(dt, move, this.camera.yaw)
      if (p.y < -0.93 || Math.abs(p.x) > 82 || Math.abs(p.z) > 45) this.spawn(SPAWN, this.camera.arrivalYaw)
      m.surface = this.physics.groundMaterial()
      if (m.surface === 'grass' && onTrail(p.x, p.z))
        m.surface = Math.abs(coastPath(p.z) - p.x) < 2.25 ? 'asphalt' : 'stone'
      let best: Exhibit | undefined,
        bestScore = Infinity
      const room = isBuilding(p.x, p.z, 0.15)
      for (const item of this.ctx.exhibits) {
        if (item.part > 0 && item.part <= 101 && item.place !== room?.id) continue
        if (item.part > 101 && room) continue
        const dx = item.pos.x - p.x,
          dz = item.pos.z - p.z,
          dy = item.pos.y - p.y - 1
        const dist = Math.hypot(dx, dz, dy)
        if (dist > item.range || dist >= bestScore + 0.8) continue
        const score =
          dist +
          (item.part === 0 ? 0.72 : 0) -
          (dx * Math.sin(this.camera.yaw) - dz * Math.cos(this.camera.yaw)) * 0.22
        if (score < bestScore && (!room || item.part !== 0 || dist < 2.8)) {
          bestScore = score
          best = item
        }
      }
      if (best !== this.nearby) {
        this.nearby = best
        this.events.changed()
      }
    }
    this.player.update(dt, this.time)
    const pos = this.player.root.position
    const y = m.grounded ? p.y : (this.physics.floor(p.x, p.y + 0.13, p.z, 2.8) ?? -2)
    this.shadow.position.set(p.x, walkingHeight(p.x, y, p.z, true) + 0.011, p.z)
    this.shadow.material.opacity = 0.81 / (1 + 4 * Math.max(0, pos.y - y))
    this.shadow.rotation.z = -m.heading
    if (this.mode === 'intro') {
      this.introTime += Math.max(0, wallTime)
      this.camera.opening(this.introTime / 6.65)
      if (this.introTime >= 6.65) this.skip()
    } else if (this.vista) this.camera.lookout(this.vista, this.time)
    else this.camera.update(dt)
    const camera = this.camera.lens
    this.player.root.visible =
      !this.vista && !this.camera.closeup && (this.mode === 'intro' || !this.camera.firstPerson)
    this.shadow.visible = this.player.root.visible
    this.stage.uniforms.uPassage.value =
      this.mode === 'intro' || this.vista || this.camera.closeup
        ? 0
        : Math.max(0, Math.min(7.3, camera.position.distanceTo(pos) - 0.74))
    this.nature.update(
      camera.position,
      this.mode === 'intro' || this.vista || this.camera.closeup
        ? Math.atan2(-camera.matrixWorld.elements[8], camera.matrixWorld.elements[10])
        : this.camera.yaw
    )
    this.ctx.props.update(camera.position)
    for (const fn of this.ctx.animated) fn(this.time)
    this.stage.render(camera, p, this.time, m.speed > 0.022 || !m.grounded || this.mode === 'intro')
  }
  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.request)
    this.input.dispose()
    this.abort.abort()
    this.physics?.dispose()
    this.player?.dispose()
    this.stage.dispose()
  }
}
