import { bank, isBuilding, type PlaceId } from '../world/plan'
import type { Settings } from './settings'
import type { Game } from './game'
import type { Surface } from './physics'
import { clamp, smooth, tau } from './math'

type Track = 'soles' | 'water' | 'canopy' | 'between-showers'
type Cue = 'paper' | 'open' | 'close' | 'switch' | 'radio' | 'arrival'
const stepIndex: Record<Surface, number> = { asphalt: 0, stone: 3, timber: 6, grass: 9, metal: 6 }
const ramp = (param: AudioParam, target: number, t: number, seconds = 0.13) =>
  param.setTargetAtTime(target, t, seconds)

/** Create audio from a user gesture. All samples are local and optional.
 * A wet return is shared by one-shots within each interior. Outside sounds
 * travel through a separate low-pass bus before reaching the effects fader.
 */
export class Soundscape {
  private ctx?: AudioContext
  private master!: GainNode
  private music!: GainNode
  private effects!: GainNode
  private live!: GainNode
  private wet!: GainNode
  private outside!: BiquadFilterNode
  private water!: GainNode
  private shorePan!: StereoPannerNode
  private forest!: GainNode
  private forestPan!: StereoPannerNode
  private breeze!: GainNode
  private machine!: GainNode
  private machinePan!: StereoPannerNode
  private room!: GainNode
  private tone!: OscillatorNode
  private noise!: AudioBuffer
  private soles?: AudioBuffer
  private stepToken = 0
  private current?: PlaceId
  private last = -1
  private nextEvent = 0
  private active = false
  private muted = true
  private suspendTimer = 0
  private errorSent = false
  constructor(
    private settings: Settings,
    private notify: (message: string) => void
  ) {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden || this.settings.muted) void this.ctx?.suspend().catch(() => {})
      else if (this.ctx) this.activate()
    })
  }
  private gain(out: AudioNode, level = 0) {
    const g = this.ctx!.createGain()
    g.gain.value = level
    g.connect(out)
    return g
  }
  private pan(out: AudioNode, pan = 0) {
    const node = this.ctx!.createStereoPanner()
    node.pan.value = pan
    node.connect(out)
    return node
  }
  private filter(out: AudioNode, type: BiquadFilterType, frequency: number, q = 0.5) {
    const node = this.ctx!.createBiquadFilter()
    node.type = type
    node.frequency.value = frequency
    node.Q.value = q
    node.connect(out)
    return node
  }
  private bufferNode(buffer: AudioBuffer, out: AudioNode, loop = false) {
    const node = this.ctx!.createBufferSource()
    node.buffer = buffer
    node.loop = loop
    node.connect(out)
    if (loop) node.start()
    return node
  }
  private start() {
    const ctx = (this.ctx = new AudioContext({ latencyHint: 'interactive' }))
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -8
    limiter.knee.value = 10
    limiter.ratio.value = 5
    limiter.connect(ctx.destination)
    this.master = this.gain(limiter)
    this.music = this.gain(this.master)
    this.effects = this.gain(this.master)
    this.live = this.gain(this.effects, 1)
    this.outside = this.filter(this.effects, 'lowpass', 15500)
    this.shorePan = this.pan(this.outside, -0.57)
    this.forestPan = this.pan(this.outside, 0.25)
    this.water = this.gain(this.shorePan, 0.32)
    this.forest = this.gain(this.forestPan, 0.255)
    this.breeze = this.gain(this.outside, 0.026)
    this.room = this.gain(this.live)
    this.machinePan = this.pan(this.live)
    this.machine = this.gain(this.machinePan)
    // A short, damped stereo impulse. No network request for room acoustics.
    const verb = ctx.createConvolver()
    const ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 0.79), ctx.sampleRate)
    for (let k = 0; k < ir.numberOfChannels; k++) {
      const a = ir.getChannelData(k)
      for (let i = Math.floor(ctx.sampleRate * 0.023); i < a.length; i++) {
        a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / a.length, 4)
      }
    }
    verb.buffer = ir
    this.live.connect(verb)
    this.wet = this.gain(this.effects)
    verb.connect(this.filter(this.wet, 'lowpass', 4960))
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const noise = this.noise.getChannelData(0)
    for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1
    this.bufferNode(this.noise, this.filter(this.breeze, 'bandpass', 451, 0.87), true)
    // A softly beating motor under the mechanical installation.
    for (const f of [54, 56.94, 109.5]) {
      const osc = ctx.createOscillator()
      osc.frequency.value = f
      osc.connect(this.machine)
      osc.start()
    }
    this.tone = ctx.createOscillator()
    this.tone.frequency.value = 110
    this.tone.connect(this.room)
    this.tone.start()
    for (const track of ['soles', 'water', 'canopy', 'between-showers'] as const) void this.load(track)
    this.active = true
  }
  private async load(track: Track) {
    const url = new URL(import.meta.env.BASE_URL + 'audio/' + track + '.mp3', document.baseURI)
    try {
      const res = await fetch(url)
      if (!res.ok) throw Error('Sample unavailable')
      const buffer = await this.ctx!.decodeAudioData(await res.arrayBuffer())
      if (track === 'soles') this.soles = buffer
      else {
        const target = track === 'water' ? this.water : track === 'canopy' ? this.forest : this.music
        const g = this.gain(target)
        this.bufferNode(buffer, g, true)
        ramp(g.gain, 1, this.ctx!.currentTime, 0.45)
      }
    } catch {
      if (!this.errorSent) this.notify('Some sounds couldn’t load. Exploration is still available.')
      this.errorSent = true
    }
  }
  activate() {
    if (!this.ctx && this.settings.muted) return
    try {
      if (!this.ctx) this.start()
      const ctx = this.ctx!
      const mute = this.settings.muted
      if (this.muted !== mute) {
        window.clearTimeout(this.suspendTimer)
        this.muted = mute
        ramp(this.master.gain, mute ? 0 : 0.82, ctx.currentTime, mute ? 0.024 : 0.14)
        if (mute)
          this.suspendTimer = window.setTimeout(() => {
            void ctx.suspend().catch(() => {})
          }, 190)
      }
      if (!mute && !document.hidden && ctx.state !== 'running') void ctx.resume().catch(() => {})
      if (this.music.gain.value !== this.settings.music)
        ramp(this.music.gain, this.settings.music, ctx.currentTime, 0.035)
      if (this.effects.gain.value !== this.settings.effects)
        ramp(this.effects.gain, this.settings.effects, ctx.currentTime, 0.035)
    } catch {
      this.settings.muted = true
      this.active = false
      this.notify('Audio isn’t supported in this browser.')
    }
  }
  private get playing() {
    return this.active && !this.settings.muted && this.ctx?.state === 'running'
  }
  private note(f: number, volume: number, duration: number, start = 0, pan = 0, end = f) {
    const ctx = this.ctx!,
      t = ctx.currentTime + start
    const node = ctx.createOscillator()
    node.frequency.setValueAtTime(f, t)
    node.frequency.exponentialRampToValueAtTime(end, t + duration)
    const out = this.gain(this.pan(this.live, pan))
    out.gain.setValueAtTime(0, t)
    out.gain.linearRampToValueAtTime(volume, t + 0.008)
    out.gain.exponentialRampToValueAtTime(0.00001, t + duration)
    node.connect(out)
    node.start(t)
    node.stop(t + duration + 0.05)
  }
  private rustle(f: number, level: number, duration: number, start = 0, pan = 0, slide = 1) {
    const t = this.ctx!.currentTime + start
    const out = this.gain(this.pan(this.live, pan))
    const filter = this.filter(out, 'bandpass', f, 0.91)
    filter.frequency.exponentialRampToValueAtTime(f * slide, t + duration)
    const source = this.bufferNode(this.noise, filter)
    out.gain.setValueAtTime(0, t)
    out.gain.linearRampToValueAtTime(level, t + duration * 0.22)
    out.gain.exponentialRampToValueAtTime(0.00001, t + duration)
    source.start(t, Math.random())
    source.stop(t + duration)
  }
  cue(kind: Cue) {
    if (!this.playing) return
    if (kind === 'switch') {
      this.rustle(3764, 0.235, 0.153)
      this.note(382, 0.138, 0.18, 0, 0, 112)
      this.rustle(1228, 0.12, 0.184, 0.067)
    } else if (kind === 'paper') {
      this.rustle(1970, 0.092, 0.27, 0, -0.24, 1.82)
      this.rustle(2562, 0.056, 0.242, 0.13, 0.23, 0.56)
      this.note(134, 0.042, 0.08, 0.21)
    } else if (kind === 'radio') {
      this.rustle(3300, 0.12, 0.23)
      this.note(814, 0.047, 0.16, 0.14)
      this.note(814, 0.048, 0.271, 0.262)
    } else if (kind === 'close') {
      this.note(392, 0.049, 0.23, 0, 0, 358)
    } else {
      this.note(587.33, 0.07, 0.82)
      this.note(880, 0.041, 0.87, 0.117)
      if (kind === 'arrival') this.note(1174.66, 0.028, 1.15, 0.271)
    }
  }
  step(surface: Surface, left: boolean, force: number) {
    if (!this.playing) return
    const pan = left ? -0.115 : 0.115
    if (this.soles) {
      // One decoded bank, three 500 ms variants per substrate.
      this.stepToken = (this.stepToken + 1 + (Math.random() < 0.36 ? 1 : 0)) % 3
      const segment = stepIndex[surface] + this.stepToken
      const out = this.gain(this.pan(this.live, pan), force * 0.62)
      const step = this.bufferNode(this.soles, out)
      step.playbackRate.value = 0.92 + Math.random() * 0.147 + (surface === 'metal' ? 0.11 : 0) + force * 0.079
      step.start(0, segment * 0.5, 0.493)
    } else this.rustle(550, 0.116, 0.221, 0, pan)
    this.note(112, 0.071 * force, 0.119, 0, pan, 53)
    if (surface === 'metal') this.note(392, 0.043 * force, 0.29, 0.017, pan, 368)
    if (force > 0.75) this.rustle(2150, 0.046 * force, 0.316, 0.033, -pan, 0.66)
  }

  update(game: Game) {
    if (!this.playing) return
    const now = this.ctx!.currentTime
    if (now - this.last < 0.064) return
    this.last = now
    const { x, z, y } = game.vista || game.mode === 'intro' ? game.camera.lens.position : game.physics.pos
    const el = game.camera.lens.matrixWorld.elements
    const yaw = Math.atan2(-el[8], el[10])
    const panTo = (xx: number, zz: number) => {
      const dx = xx - x,
        dz = zz - z
      return clamp((dx * Math.cos(yaw) + dz * Math.sin(yaw)) / Math.max(1, Math.hypot(dx, dz)), -1, 1)
    }
    const room = isBuilding(x, z)?.id
    const coast = bank(z)
    const island = Math.hypot(x + 27, z + 32)
    const fromWater = Math.hypot(y, island < 7 ? Math.max(0, 5.7 - island) : Math.max(0, x - coast))
    const nearWater = 1 - smooth(0.5, 23, fromWater)
    const farSide = x < coast - 2
    const shore = farSide ? x + (x < -27 ? -3 : 3) : coast - 2
    const breeze = 0.71 + 0.23 * Math.sin(now * 0.251) + 0.24 * Math.sin(now * 0.451)
    ramp(this.shorePan.pan, panTo(shore, z + 1) * 0.68, now)
    ramp(this.forestPan.pan, panTo(x + 11, z - 8) * 0.48, now)
    ramp(this.water.gain, (room ? 0.13 : 0.43) * nearWater, now, 0.31)
    ramp(this.breeze.gain, (room ? 0.029 : 0.065) * breeze * (1 + y * 0.048), now)
    ramp(this.forest.gain, (room ? 0.086 : 0.271) * (0.73 + 0.27 * smooth(-3, 9, x)), now)
    ramp(this.outside.frequency, room ? 1420 : 15500, now, 0.22)
    ramp(this.wet.gain, room === 'archive' || room === 'workshop' ? 0.39 : room ? 0.242 : 0.015, now)
    const wheel = game.ctx.powerOn ? 1 - smooth(2, 11, Math.hypot(x - 14.3, z + 14.3)) : 0
    ramp(this.machine.gain, 0.019 * wheel, now, 0.29)
    ramp(this.machinePan.pan, panTo(14.3, -14.3) * 0.74, now)
    ramp(
      this.room.gain,
      room === 'lighthouse' ? 0.009 : room === 'lab' ? 0.012 : room === 'workshop' ? 0.006 : 0,
      now
    )
    if (room !== this.current) {
      this.current = room
      this.nextEvent = now + 0.8
      ramp(this.tone.frequency, room === 'lab' ? 80 : room === 'workshop' ? 82 : 100, now)
    }
    if (now < this.nextEvent) return
    this.nextEvent = now + 2.4 + Math.random() * 3.7
    if (room === 'home') {
      this.rustle(1680, 0.061, 0.083, 0, panTo(12, 13))
      this.nextEvent = now + 1
    } else if (room === 'archive') {
      this.rustle(1830, 0.027, 0.58, 0, panTo(29, 22), 0.65)
    } else if (room === 'lab') {
      this.note(823, 0.023, 0.116, 0, panTo(31, -9), 1135)
      this.note(889, 0.015, 0.152, 0.143, panTo(31, -9), 1392)
    } else if (room === 'lighthouse') {
      this.rustle(1815, 0.046, 0.315, 0, panTo(-28, -32), 1.81)
      this.note(719, 0.012, 0.265, 0.104, panTo(-28, -32))
    } else if (room === 'observatory') {
      this.note(1568, 0.013, 1.91, 0, panTo(43, 4))
      this.note(1975, 0.01, 1.75, 0.4, panTo(43, 4))
      this.nextEvent += 4
    } else if (room === 'workshop') {
      this.note(128, 0.029, 0.39, 0, panTo(15, -18), 112)
    } else if (nearWater > 0.4) {
      this.note(1460, 0.011, 0.12, 0, panTo(shore, z - 3), 2210)
    }
  }
}
