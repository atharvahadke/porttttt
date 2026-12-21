import * as T from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

export const asset = (url: string) => new URL(import.meta.env.BASE_URL + url, document.baseURI).href
const vegetation = [
  'elder',
  'fir',
  'birch',
  'maple',
  'beech',
  'fern',
  'heath',
  'shrub',
  'flower_empodium',
  'grass_medium_02',
  'celandine_01'
]
const scenery = ['bench', 'moss', 'ring', 'lantern', 'boulder']
export const setNames = [
  'path',
  'setts',
  'granite',
  'pavers',
  'cedar',
  'concrete',
  'stone',
  'forest',
  'grass',
  'brick',
  'deck',
  'slate',
  'metal'
]
export const props = [
  'clock',
  'pendulum',
  'chandelier',
  'whale',
  'sofa',
  'planter',
  'walllamp',
  'palms',
  'book',
  'laptop',
  'flasks',
  'microscope',
  'radio',
  'books',
  'lamp',
  'stool',
  'chair',
  'table',
  'sconce',
  'shelf',
  'plant',
  'box',
  'optics',
  'camera',
  'pendant',
  'crate',
  'tools'
]
const priority = ['trekker', 'elder', 'fir', 'maple', 'fern', 'moss', 'bench', 'heath']
const baseTextures = ['path', 'setts', 'cedar', 'concrete', 'stone', 'grass', 'deck', 'forest', 'slate']
const mapPath = (key: string) =>
  key === 'trekker'
    ? 'characters'
    : vegetation.includes(key)
      ? 'vegetation'
      : scenery.includes(key)
        ? 'environment'
        : 'buildings'
export type Maps = { map: T.Texture; normalMap?: T.Texture; roughnessMap?: T.Texture; aoMap?: T.Texture }
type Load = () => Promise<unknown>

async function fetchData(url: string) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(asset(url), { cache: attempt ? 'reload' : 'default' })
      if (!res.ok) throw Error('HTTP ' + res.status)
      if (res.headers.get('Content-Type')?.includes('text/html')) throw Error('Missing file')
      return await res.arrayBuffer()
    } catch (e) {
      if (attempt === 1) throw new Error('Could not load ' + url, { cause: e })
    }
  }
  throw Error(url)
}
export class Library {
  compact = false
  private gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  models = new Map<string, GLTF>()
  tex = new Map<string, T.Texture>()
  private requested = new Map<string, Promise<GLTF>>()
  private pending = new Map<string, Promise<T.Texture>>()
  failures = new Set<string>()
  onProblem: (name: string) => void = () => {}
  model(key: string): Promise<GLTF> {
    const saved = this.requested.get(key)
    if (saved) return saved
    const small = this.compact && (key === 'moss' || key === 'trekker')
    const uri = mapPath(key) + '/' + key + (small ? '-mobile' : '') + '.glb'
    const task = fetchData(uri)
      .catch(err => {
        if (!small) throw err
        return fetchData(mapPath(key) + '/' + key + '.glb')
      })
      .then(bytes => this.gltf.parseAsync(bytes, ''))
      .then(m => {
        this.models.set(key, m)
        return m
      })
      .catch(error => {
        this.requested.delete(key)
        this.failed(uri)
        throw error
      })
    this.requested.set(key, task)
    return task
  }
  private failed(key: string) {
    this.failures.add(key)
    this.onProblem(key)
  }
  texture(key: string, url: string, srgb = true) {
    const existing = this.pending.get(key)
    if (existing) return existing
    const task = fetchData(url)
      .then(async bytes => {
        const blob = new Blob([bytes], { type: 'image/webp' })
        const image = new Image()
        const objectUrl = URL.createObjectURL(blob)
        try {
          image.src = objectUrl
          await image.decode()
        } finally {
          URL.revokeObjectURL(objectUrl)
        }
        const tex = new T.Texture(image)
        tex.name = key
        tex.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace
        tex.wrapT = tex.wrapS = T.RepeatWrapping
        // Both sky textures clamp at the horizon. Isotropic sampling avoids
        // undefined derivatives on drivers with anisotropic filtering enabled.
        tex.anisotropy = key === 'west' || key === 'east' ? 1 : this.compact ? 2 : 4
        tex.needsUpdate = true
        this.tex.set(key, tex)
        return tex
      })
      .catch(error => {
        this.pending.delete(key)
        this.failed(url)
        throw error
      })
    this.pending.set(key, task)
    return task
  }
  maps(key: string): Maps {
    const orm = this.tex.get(key + '-orm')
    return {
      map: this.tex.get(key + '-color') || this.tex.get('concrete-color')!,
      ...(this.tex.has(key + '-normal') ? { normalMap: this.tex.get(key + '-normal') } : {}),
      ...(orm ? { roughnessMap: orm, aoMap: orm } : {})
    }
  }
  private surface(k: string, ch: string) {
    const name = k + '-' + ch
    return this.texture(name, 'textures/' + name + '.webp', ch === 'color')
  }
  private async hdr() {
    const face = this.compact ? 128 : 256
    const bytes = await fetchData('hdris/shore' + (this.compact ? '-small' : '') + '.ibl')
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    const code = new Uint8Array(await new Response(stream).arrayBuffer())
    const w = face * 3,
      h = face * 4,
      n = w * h * 3
    if (code.length !== 2 * n) throw Error('Incorrect environment map size')
    const pixels = new Uint16Array(w * h * 4)
    // Undo the per-row channel prediction used by tools/bake-light.mjs.
    let i = 0,
      j = 0
    const sums = new Int32Array(3)
    for (let y = 0; y < h; y++) {
      sums.fill(0)
      for (let x = 0; x < w; x++) {
        for (let c = 0; c < 3; c++) {
          sums[c] += code[i] + (code[i + n] << 8)
          pixels[j++] = sums[c] << 4
          i++
        }
        pixels[j++] = 0x3c00
      }
    }
    const t = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.HalfFloatType)
    t.mapping = T.CubeUVReflectionMapping
    t.minFilter = t.magFilter = T.LinearFilter
    t.colorSpace = T.LinearSRGBColorSpace
    t.needsUpdate = true
    this.tex.set('shore', t)
  }
  async load(progress: (n: number, total: number) => void) {
    // Each increment represents one fully decoded file. Nothing is timer driven.
    const required = new Set(['trekker', 'west', 'east', 'concrete-color'])
    const list: Array<[string, Load]> = [
      ['west', () => this.texture('west', 'environment/west.webp')],
      ['east', () => this.texture('east', 'environment/east.webp')],
      ['shore', () => this.hdr()],
      ['meadow', () => this.texture('meadow', 'vegetation/meadow.webp')],
      ...priority.map((k): [string, Load] => [k, () => this.model(k)])
    ]
    for (const k of vegetation.slice(0, 5))
      list.push(['far-' + k, () => this.texture('far-' + k, 'vegetation/' + k + '.webp')])
    for (const k of baseTextures)
      for (const ch of ['color', 'normal', 'orm']) {
        if ((k === 'forest' || (k === 'grass' && this.compact)) && ch !== 'color') continue
        list.push([k + '-' + ch, () => this.surface(k, ch)])
      }
    let n = 0,
      done = 0
    progress(done, list.length)
    const worker = async () => {
      while (n < list.length) {
        const [key, job] = list[n++]
        try {
          await job()
        } catch (error) {
          if (required.has(key)) throw error
          this.failed(key)
        }
        progress(++done, list.length)
      }
    }
    await Promise.all(Array.from({ length: 6 }, () => worker()))
  }
  async moreSurfaces() {
    const other = setNames.filter(k => !baseTextures.includes(k))
    await Promise.all(
      other.flatMap(k => ['color', 'normal', 'orm'].map(ch => this.surface(k, ch).catch(() => undefined)))
    )
  }
  async stream(callback: (key: string) => void) {
    const queue = [...vegetation, ...scenery, ...props].filter(k => !this.models.has(k))
    const worker = async () => {
      while (queue.length) {
        const key = queue.shift()!
        try {
          await this.model(key)
          callback(key)
        } catch {
          this.failed(key)
        }
        await new Promise<void>(resolve => window.setTimeout(resolve, 45))
      }
    }
    await Promise.all([worker(), worker(), worker()])
  }
}
