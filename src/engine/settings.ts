import { clamp } from './math'

export const presets = ['Auto', 'Low', 'Medium', 'High', 'Ultra'] as const
export type Quality = (typeof presets)[number]
export type Settings = {
  quality: Quality
  muted: boolean
  music: number
  effects: number
  sensitivity: number
  motion: boolean
  compass: boolean
  assist: boolean
  intro: boolean
  hints: boolean
}
const key = 'rain:preferences:1'
export function readLocal<V>(name: string, defaultValue: V): V {
  try {
    const raw = localStorage.getItem(name)
    return raw ? (JSON.parse(raw) as V) : defaultValue
  } catch {
    return defaultValue
  }
}
export function saveLocal(name: string, value: unknown) {
  try {
    localStorage.setItem(name, JSON.stringify(value))
  } catch {
    /* private browsing */
  }
}
export function loadSettings(): Settings {
  const defaults: Settings = {
    quality: 'Auto',
    muted: true,
    music: 0.23,
    effects: 0.73,
    sensitivity: 1,
    motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    compass: true,
    assist: true,
    intro: true,
    hints: true
  }
  const saved = readLocal<Partial<Settings>>(key, {})
  const value = { ...defaults, ...saved }
  if (!presets.includes(value.quality)) value.quality = 'Auto'
  return value
}
export const persist = (settings: Settings) => saveLocal(key, settings)

export const levels = [
  { name: 'Low', scale: 1, mp: 1.1, shadow: 1024, reflection: 384, stride: 4, range: 32, cover: 0.46 },
  { name: 'Medium', scale: 1.1, mp: 1.78, shadow: 1536, reflection: 640, stride: 2, range: 44, cover: 0.72 },
  { name: 'High', scale: 1.5, mp: 2.45, shadow: 2048, reflection: 920, stride: 2, range: 62, cover: 0.95 },
  { name: 'Ultra', scale: 2, mp: 5.3, shadow: 4096, reflection: 1480, stride: 1, range: 83, cover: 1 }
]
export class Performance {
  level = 1
  auto = true
  software = false
  fps = 0
  private frames = 0
  private sum = 0
  private streak = 0
  private scale = 1
  private preferred = 1
  constructor(
    gl: WebGL2RenderingContext,
    public change: () => void
  ) {
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
    this.software = /swiftshader|llvmpipe|software|lavapipe/i.test(gpu)
    const limited = navigator.hardwareConcurrency <= 4 || matchMedia('(pointer:coarse)').matches
    this.preferred = this.software || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192 ? 0 : limited ? 1 : 2
    this.level = this.preferred
  }
  get spec() {
    return levels[this.level]
  }
  ratio(inMotion = false) {
    const pixels = innerWidth * innerHeight
    if (this.software && this.auto && this.level === 0) {
      // Software rasterizers need a smaller drawing buffer while navigating.
      // The UI always stays at the screen's native resolution.
      const budget = inMotion ? 215000 : 780000
      return Math.min(devicePixelRatio, 1, Math.sqrt(budget / pixels))
    }
    return Math.min(this.spec.scale, devicePixelRatio, Math.sqrt((this.spec.mp * 1e6) / pixels)) * this.scale
  }
  use(preset: Quality) {
    this.auto = preset === 'Auto'
    this.level = this.auto ? this.preferred : presets.indexOf(preset) - 1
    this.scale = 1
    this.streak = 0
    this.fps = this.sum = this.frames = 0
  }
  sample(dt: number) {
    if (dt <= 0 || document.hidden) return
    this.sum += dt
    this.frames++
    if (this.sum < 1.65 || this.frames < 6) return
    this.fps = this.frames / this.sum
    this.sum = this.frames = 0
    if (!this.auto || this.software) return
    const pressure = this.fps < 29 ? -1 : this.fps > 54 ? 1 : 0
    this.streak = pressure * (this.streak * pressure > 0 ? Math.abs(this.streak) + 1 : 1)
    if (this.streak <= -2) {
      this.streak = 0
      if (this.level > 0) {
        this.level--
        this.scale = 1
      } else if (this.scale > 0.7) {
        this.scale = clamp(this.scale - 0.12, 0.69, 1)
      } else return
      this.fps = 0
      this.change()
    } else if (this.streak >= 5) {
      this.streak = 0
      if (this.scale < 1) this.scale = Math.min(1, this.scale + 0.1)
      else if (this.level < 2) this.level++
      else return
      this.fps = 0
      this.change()
    }
  }
}
