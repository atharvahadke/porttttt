import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Library } from '../engine/assets'
import type { Physics, Surface } from '../engine/physics'
import { softDisc, type Stage } from '../engine/stage'
import { local, pi, type Triple } from '../engine/math'

export type WorldContext = { stage: Stage; lib: Library; physics: Physics; mat: Palette; props: Props }
type Material = T.Material
const textureMetres = new Map<Material, number>()
export class Palette {
  private items = new Map<string, Material>()
  constructor(private lib: Library) {}
  get(label: string, color = 0xffffff, size = 3, roughness = 0.82, metalness = 0) {
    const key = [label, color, size, roughness, metalness].join('/')
    let m = this.items.get(key)
    if (!m) {
      const maps = label === 'alloy' || label === 'solid' ? {} : this.lib.maps(label)
      m = new T.MeshStandardMaterial({
        ...maps,
        vertexColors: true,
        color,
        roughness,
        metalness,
        normalScale: new T.Vector2(0.72, 0.72),
        aoMapIntensity: 0.7
      })
      m.name = label
      textureMetres.set(m, size)
      this.items.set(key, m)
    }
    return m as T.MeshStandardMaterial
  }
  refreshReadyMaterials() {
    for (const m of this.items.values()) {
      if (!(m instanceof T.MeshStandardMaterial) || !this.lib.tex.has(m.name + '-color')) continue
      const maps = this.lib.maps(m.name)
      if (m.map === maps.map) continue
      Object.assign(m, maps)
      m.needsUpdate = true
    }
  }
  get iron() {
    return this.get('alloy', 0x343738, 1, 0.46, 0.68)
  }
  get zinc() {
    return this.get('alloy', 0x97948a, 1, 0.37, 0.78)
  }
  get black() {
    return this.get('solid', 0x242728, 1, 0.55, 0.24)
  }
  get cedar() {
    return this.get('cedar', 0xeac098, 3.2)
  }
  get oak() {
    return this.get('deck', 0xdfa875, 2.64)
  }
  get timber() {
    return this.get('deck', 0x755949, 2.6)
  }
  get stone() {
    return this.get('stone', 0xaba99e, 3.1)
  }
  get concrete() {
    return this.get('concrete', 0xb6b3a7, 3.3)
  }
  get slate() {
    return this.get('slate', 0x756e64, 3.2)
  }
  get ivory() {
    return this.get('concrete', 0xfff6df, 2.9)
  }
  get brass() {
    return this.get('alloy', 0xb4935d, 1, 0.37, 0.8)
  }
  get glass() {
    if (!this.items.has('glass'))
      this.items.set(
        'glass',
        new T.MeshStandardMaterial({
          name: 'glass',
          color: 0x85aec0,
          roughness: 0.13,
          metalness: 0.49,
          transparent: true,
          opacity: 0.245,
          depthWrite: false,
          side: T.DoubleSide,
          envMapIntensity: 1.58,
          vertexColors: true
        })
      )
    return this.items.get('glass')!
  }
  light(color = 0xffd28e, power = 1.45) {
    const key = 'glow' + color + power
    if (!this.items.has(key))
      this.items.set(
        key,
        new T.MeshBasicMaterial({
          name: 'light',
          vertexColors: true,
          color: new T.Color(color).multiplyScalar(power),
          toneMapped: false
        })
      )
    return this.items.get(key)!
  }
}

export class Assembly {
  readonly root = new T.Group()
  private bins = new Map<Material, T.BufferGeometry[]>()
  private origin: Triple
  constructor(
    readonly ctx: WorldContext,
    name: string,
    x = 0,
    y = 0,
    z = 0,
    readonly yaw = 0
  ) {
    this.root.name = name
    this.origin = [x, y, z]
    this.root.position.set(x, y, z)
    this.root.rotation.y = yaw
    ctx.stage.scene.add(this.root)
  }
  world(x: number, y: number, z: number): Triple {
    const [a, b] = local(this.origin[0], this.origin[2], this.yaw, x, z)
    return [a, y + this.origin[1], b]
  }
  block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    surface: Surface = 'stone',
    view = true
  ) {
    return this.ctx.physics.box(...this.world(x, y, z), w, h, d, this.yaw + yaw, surface, view)
  }
  add(
    m: Material,
    geom: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    q?: T.Quaternion,
    tint = 0xffffff,
    autoUV = true
  ) {
    const geo = geom.index ? geom.toNonIndexed() : geom
    if (!geo.getAttribute('normal')) geo.computeVertexNormals()
    if (q) geo.applyQuaternion(q)
    geo.translate(x, y, z)
    const p = geo.getAttribute('position'),
      n = geo.getAttribute('normal')
    const c = new T.Color(tint),
      cols = new Float32Array(p.count * 3)
    let uv = geo.getAttribute('uv')
    if (!uv) {
      uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
      geo.setAttribute('uv', uv)
    }
    const metres = textureMetres.get(m) ?? 1
    for (let i = 0; i < p.count; i++) {
      const axisY = Math.abs(n.getY(i)),
        axisX = Math.abs(n.getX(i))
      if (autoUV)
        uv.setXY(
          i,
          (axisX > 0.6 ? p.getZ(i) : p.getX(i)) / metres,
          (axisY > 0.6 ? p.getZ(i) : p.getY(i)) / metres
        )
      const shade = n.getY(i) < -0.5 ? 0.79 : 1
      cols.set([c.r * shade, c.g * shade, c.b * shade], i * 3)
    }
    geo.setAttribute('color', new T.BufferAttribute(cols, 3))
    for (const attr in geo.attributes)
      if (!['position', 'normal', 'color', 'uv'].includes(attr)) geo.deleteAttribute(attr)
    if (!this.bins.has(m)) this.bins.set(m, [])
    this.bins.get(m)!.push(geo)
    return this
  }
  part(
    m: Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    tint = 0xffffff,
    bevel = 0
  ) {
    const g = bevel ? new RoundedBoxGeometry(w, h, d, 1, bevel) : new T.BoxGeometry(w, h, d)
    return this.add(m, g, x, y, z, yaw ? new T.Quaternion().setFromAxisAngle(Y, yaw) : undefined, tint)
  }
  beam(m: Material, start: Triple, end: Triple, w: number, d = w, tint = 0xffffff) {
    const a = new T.Vector3(...start),
      b = new T.Vector3(...end)
    const dir = b.clone().sub(a),
      mid = a.lerp(b, 0.5)
    return this.add(
      m,
      new T.BoxGeometry(w, dir.length(), d),
      mid.x,
      mid.y,
      mid.z,
      new T.Quaternion().setFromUnitVectors(Y, dir.normalize()),
      tint
    )
  }
  pipe(m: Material, start: Triple, end: Triple, r: number, top = r, n = 12, tint = 0xffffff) {
    const a = new T.Vector3(...start),
      b = new T.Vector3(...end)
    const dir = b.clone().sub(a),
      mid = a.lerp(b, 0.5)
    return this.add(
      m,
      new T.CylinderGeometry(top, r, dir.length(), n),
      mid.x,
      mid.y,
      mid.z,
      new T.Quaternion().setFromUnitVectors(Y, dir.normalize()),
      tint,
      false
    )
  }
  cord(m: Material, a: Triple, b: Triple, sag = 0.12, r = 0.014) {
    const mid = a.map((v, i) => (v + b[i]) * 0.5 - (i === 1 ? sag : 0)) as Triple
    const line = new T.QuadraticBezierCurve3(new T.Vector3(...a), new T.Vector3(...mid), new T.Vector3(...b))
    this.add(m, new T.TubeGeometry(line, 8, r, 6), 0, 0, 0, undefined, 0xffffff, false)
  }
  torus(m: Material, x: number, y: number, z: number, r: number, section: number, flat = true) {
    this.add(
      m,
      new T.TorusGeometry(r, section, 6, 48),
      x,
      y,
      z,
      flat ? new T.Quaternion().setFromAxisAngle(X, pi / 2) : undefined
    )
  }
  halo(x: number, y: number, z: number, diameter: number, amount = 0.32, tint = 0xffb660) {
    if (!bloom) bloom = softDisc('255,255,255')
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: bloom,
        color: tint,
        opacity: amount,
        blending: T.AdditiveBlending,
        toneMapped: false,
        transparent: true,
        depthWrite: false
      })
    )
    s.scale.setScalar(diameter)
    s.position.set(x, y, z)
    s.layers.enable(1)
    s.renderOrder = 12
    this.root.add(s)
    return s
  }
  display(tex: T.Texture, x: number, y: number, z: number, w: number, h: number, yaw = 0, lit = false) {
    const mat = lit
      ? new T.MeshBasicMaterial({ map: tex, toneMapped: false })
      : new T.MeshStandardMaterial({ map: tex, roughness: 0.64, emissive: 0x222222, emissiveMap: tex })
    const panel = new T.Mesh(new T.PlaneGeometry(w, h), mat)
    panel.position.set(x, y, z)
    panel.rotation.y = yaw
    panel.layers.enable(1)
    this.root.add(panel)
    return panel
  }
  prop(key: string, x: number, y: number, z: number, size: number, yaw = 0, range = 23) {
    this.ctx.props.place(key, this.root, [x, y, z], size, yaw, range)
  }
  finish(reflect = true, shadow = true) {
    for (const [m, pieces] of this.bins) {
      if (!pieces.length) continue
      const combined = mergeGeometries(pieces, false)
      combined.computeBoundingSphere()
      const mesh = new T.Mesh(combined, m)
      mesh.name = this.root.name + ' · ' + m.name
      mesh.castShadow = shadow && !m.transparent && m.name !== 'light'
      mesh.receiveShadow = shadow
      if (reflect) mesh.layers.enable(1)
      this.root.add(mesh)
      for (const p of pieces) p.dispose()
    }
    this.bins.clear()
    return this.root
  }
}
const Y = new T.Vector3(0, 1, 0),
  X = new T.Vector3(1, 0, 0)
let bloom: T.Texture
export function printTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export class Props {
  private jobs = new Map<string, Array<() => void>>()
  private objects: { root: T.Group; pos: T.Vector3; range: number }[] = []
  constructor(
    private lib: Library,
    private stage: Stage
  ) {}
  place(key: string, parent: T.Object3D, at: Triple, span: number, yaw = 0, range = 25) {
    const add = () => {
      const model = this.lib.models.get(key)
      if (!model) return
      const group = model.scene.clone()
      const box = new T.Box3().setFromObject(group)
      const size = box.getSize(new T.Vector3())
      const center = box.getCenter(new T.Vector3())
      const s = span / Math.max(size.x, size.y, size.z)
      group.position.add(new T.Vector3(-center.x, -box.min.y, -center.z))
      const base = new T.Group()
      base.add(group)
      base.position.set(...at)
      base.scale.setScalar(s)
      base.rotation.y = yaw
      base.name = key
      group.traverse(o => {
        if (!(o instanceof T.Mesh)) return
        o.castShadow = o.receiveShadow = true
        if (span > 1.46 && range > 24) o.layers.enable(1)
      })
      parent.add(base)
      const pos = base.getWorldPosition(new T.Vector3())
      this.objects.push({ root: base, pos, range })
    }
    if (this.lib.models.has(key)) add()
    else {
      if (!this.jobs.has(key)) this.jobs.set(key, [])
      this.jobs.get(key)!.push(add)
    }
  }
  track(root: T.Group, range: number) {
    this.objects.push({ root, range, pos: root.getWorldPosition(new T.Vector3()) })
  }
  flush(key: string) {
    this.jobs.get(key)?.forEach(job => job())
    this.jobs.delete(key)
  }
  update(pos: T.Vector3) {
    const tier = this.stage.perf.level
    for (const obj of this.objects) {
      const range = obj.range * (tier === 0 ? 0.65 : tier === 1 ? 0.85 : 1)
      obj.root.visible = obj.pos.distanceToSquared(pos) < range * range
    }
  }
}

type Pool = [x: number, z: number, width: number, depth: number, strength?: number]

/** Bake furniture occlusion, cool corners and lamp pools into a local floor
 * overlay. This runs once per room and needs no extra shadow-casting lights. */
export function lightFloor(
  a: Assembly,
  w: number,
  d: number,
  hot: Pool[],
  shades: Pool[],
  x = 0,
  z = 0,
  disc = false
) {
  const map = printTexture(640, 512, g => {
    g.fillStyle = '#ded7cf'
    g.fillRect(0, 0, 640, 512)
    g.scale(640 / w, 512 / d)
    g.translate(w * 0.5 - x, d * 0.5 - z)
    const spot = ([u, v, width, depth, amount = 0.58]: Pool, lit: boolean) => {
      g.save()
      g.translate(u, v)
      g.scale(width * 0.5, depth * 0.5)
      const glow = g.createRadialGradient(0, 0, 0, 0, 0, 1)
      const c = lit ? '255,218,168' : '17,21,23'
      for (const [offset, alpha] of [
        [0, 1],
        [0.26, 0.83],
        [0.68, 0.24],
        [1, 0]
      ]) {
        glow.addColorStop(offset, 'rgba(' + c + ',' + amount * alpha + ')')
      }
      g.fillStyle = glow
      g.fillRect(-1, -1, 2, 2)
      g.restore()
    }
    g.globalCompositeOperation = 'screen'
    for (const s of hot) spot(s, true)
    g.globalCompositeOperation = 'source-over'
    for (const s of shades) spot(s, false)
    if (!disc) {
      for (const direction of [-1, 1]) {
        const x0 = x + (direction * w) / 2,
          z0 = z + (direction * d) / 2
        const lx = g.createLinearGradient(x0, 0, x0 - direction * 0.73, 0)
        const lz = g.createLinearGradient(0, z0, 0, z0 - direction * 0.73)
        for (const l of [lx, lz]) {
          l.addColorStop(0, 'rgba(14,11,9,.65)')
          l.addColorStop(0.29, 'rgba(16,13,8,.25)')
          l.addColorStop(1, 'rgba(15,10,4,0)')
          g.fillStyle = l
          g.fillRect(x - w / 2, z - d / 2, w, d)
        }
      }
    }
  })
  const mat = new T.MeshBasicMaterial({
    map,
    blending: T.MultiplyBlending,
    premultipliedAlpha: true,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  })
  const floor = new T.Mesh(disc ? new T.CircleGeometry(w / 2, 64) : new T.PlaneGeometry(w, d), mat)
  floor.position.set(x, 0.004, z)
  floor.rotation.x = -pi / 2
  floor.renderOrder = 1
  a.root.add(floor)
}

/** Thin cast-iron pencil round protecting the edge of each threshold. */
export function threshold(a: Assembly, x: number, z: number, w: number, raise = 0.09) {
  const { mat } = a.ctx
  a.part(mat.concrete, x, -raise - 0.052, z, w, 0.104, 0.52, 0, 0xfff1d5, 0.014)
  a.part(mat.iron, x, -raise - 0.014, z + 0.227, w - 0.03, 0.032, 0.05)
  for (const off of [0.13, 0.06, -0.01]) a.part(mat.brass, x, -raise + 0.002, z + off, w - 0.09, 0.003, 0.013)
  a.block(x, -raise - 0.07, z, w, 0.14, 0.52)
}

/** Detail assembled in a second batch is culled outside the surrounding block. */
export function interior(ctx: WorldContext, a: Assembly) {
  const [x, y, z] = a.world(0, 0, 0)
  const room = new Assembly(ctx, a.root.name + ' · interior', x, y, z, a.yaw)
  ctx.props.track(room.root, 29)
  return room
}
