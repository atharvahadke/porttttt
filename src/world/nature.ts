import * as T from 'three'
import { canopyVisibility } from '../engine/sightline'
import { clamp, pi, random, smooth, tau } from '../engine/math'
import { softDisc } from '../engine/stage'
import { bank, baseHeight, coastPath, isBuilding, onDeck, isPier, LAKE, onTrail } from './plan'
import type { WorldContext } from './craft'

type Item = {
  x: number
  y: number
  z: number
  h: number
  turn: number
  tone: T.Color
  wide: number
  id: number
}
type Draw = {
  list: Item[]
  cut: number
  batches: T.InstancedMesh[]
  local: T.Matrix4[]
  fallback: boolean
  range: number
}
const dummy = new T.Object3D(),
  temp = new T.Matrix4(),
  color = new T.Color()
const breeds = ['fir', 'elder', 'maple', 'beech', 'birch']
const pos = new T.Vector3(),
  size = new T.Vector3()
function batch(
  ctx: WorldContext,
  geo: T.BufferGeometry,
  mat: T.Material,
  count: number,
  reflect: boolean,
  cast = true
) {
  const set = new T.InstancedMesh(geo, mat, count)
  set.count = 0
  set.castShadow = cast
  set.receiveShadow = true
  set.instanceMatrix.setUsage(T.DynamicDrawUsage)
  set.frustumCulled = false
  if (reflect) set.layers.enable(1)
  ctx.stage.scene.add(set)
  return set
}
function wind(ctx: WorldContext, mat: T.Material, tree = false, leaves = true) {
  mat.onBeforeCompile = s => {
    s.uniforms.uTime = ctx.stage.uniforms.uTime
    s.uniforms.uPassage = ctx.stage.uniforms.uPassage
    s.vertexShader =
      'uniform float uTime; varying vec3 groveView;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
      vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
      float gust=sin(mvPosition.x*.72+mvPosition.z*.39+uTime*1.35)+.48*sin(mvPosition.x*2.14+uTime*2.4);
      float bend=min(${leaves ? '.095' : '0.'},.011*abs(mvPosition.y-instanceMatrix[3].y));
      mvPosition.x+=gust*bend;
      mvPosition.z+=gust*bend*.43;
      mvPosition=modelViewMatrix*mvPosition;
      groveView=mvPosition.xyz;
      gl_Position=projectionMatrix*mvPosition;
    `
      )
    // A leaf beside the lens can cover the whole view during an orbit.
    s.fragmentShader =
      'uniform float uPassage; varying vec3 groveView;\n' +
      s.fragmentShader.replace(
        '#include <alphatest_fragment>',
        `
      ${tree ? canopyVisibility : ''}
      ${leaves ? 'diffuseColor.a*=smoothstep(.35,1.45,length(groveView));' : ''}
      #include <alphatest_fragment>
    `
      )
  }
  mat.customProgramCacheKey = () => 'breeze-' + tree + '-' + leaves
}
function finish(b: T.InstancedMesh) {
  b.visible = b.count > 0
  if (!b.visible) return
  b.instanceMatrix.needsUpdate = true
  if (b.instanceColor) b.instanceColor.needsUpdate = true
}
export class Nature {
  private trees = new Map<string, Item[]>()
  private stones: Item[] = []
  private plants = new Map<string, Item[]>()
  private shadow!: T.InstancedMesh
  private meshes: Draw[] = []
  private far = new Map<string, T.InstancedMesh>()
  private ready = new Set<string>()
  private last = new T.Vector3(900, 0, 0)
  private lastYaw = Infinity
  private lastLevel = -1
  private focusEye = new T.Vector3()
  private surround?: T.InstancedMesh
  private reeds?: T.Mesh
  private tufts: { x: number; z: number; mat: T.Matrix4; tone: T.Color }[] = []
  private rand = random(1866)
  constructor(private ctx: WorldContext) {
    this.plant()
    this.understory()
    this.grass()
    this.meadow()
    this.litter()
    for (const [species, list] of this.trees) {
      const map = ctx.lib.tex.get('far-' + species)
      if (map) {
        const mat = new T.MeshBasicMaterial({ map, color: 0xaaa9a1, alphaTest: 0.36, side: T.DoubleSide })
        const b = batch(ctx, new T.PlaneGeometry(1, 1), mat, list.length, true, false)
        b.name = 'Distant ' + species
        this.far.set(species, b)
      }
    }
    this.shadow = batch(
      ctx,
      new T.PlaneGeometry(1, 1).rotateX(-pi / 2),
      new T.MeshBasicMaterial({
        map: softDisc(),
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1
      }),
      1200,
      false,
      false
    )
    for (const key of ctx.lib.models.keys()) this.activate(key)
  }
  private plant() {
    const r = this.rand
    const add = (key: string, x: number, z: number, h: number, tint?: number, wide = 1, ghost = false) => {
      const y = baseHeight(x, z)
      const list = this.trees.get(key) || []
      if (!ghost && (y < -0.36 || onDeck(x, z))) return
      if (!ghost) this.ctx.physics.post(x, y - 0.13, z, clamp(h * 0.016, 0.103, 0.28), h * 0.72)
      const autumn = key === 'maple' && r() < 0.5
      const tone = new T.Color(
        tint ?? (autumn ? [0xe39438, 0xce7030, 0xc79441][Math.floor(r() * 3)] : 0xa0ae96)
      )
      list.push({
        x,
        z,
        y: y - 0.068,
        h,
        tone: tone.multiplyScalar(0.8 + 0.4 * r()),
        turn: r() * tau,
        wide,
        id: list.length
      })
      this.trees.set(key, list)
    }
    // Frame the lake with a pocket of broad leaves and tall evergreens.
    add('maple', 4.45, 19.94, 11.66, 0xd9a950, 1.06)
    add('fir', 7.71, 20.3, 9.1, 0x839875)
    add('elder', 8.6, 17.1, 16, 0x92a390, 1.03)
    add('maple', 5.55, 1.2, 8.9, 0xe7a446, 1.1)
    add('elder', 5.6, -0.2, 14)
    add('fir', 3.45, -7, 8)
    add('maple', -3.24, 23.58, 11.84, 0xd69345, 0.89)

    add('maple', -3.73, -3.2, 7.9, 0xce883a)
    add('fir', -4.15, -9.3, 6.67)
    add('elder', -6.4, -12, 8.72)
    add('elder', -31.82, -28.35, 10.85)
    add('fir', -32.67, -31.12, 7.43)
    add('fir', -23.42, -36.92, 8.4)
    add('fir', -24.13, -27.95, 4.42)
    add('maple', -29.6, -37.23, 5.32, 0xe3a44a)
    add('fir', -25.12, -37.11, 6.24)
    const planted: Point2[] = Array.from(this.trees.values())
      .flat()
      .map(p => [p.x, p.z])
    for (let i = 0; i < 1250; i++) {
      const x = r() * 68 - 9,
        z = r() * 76 - 40
      const outside = x > 35 || z < -24 || z > 27
      if (!outside && r() > 0.41) continue
      if (
        (z > 0 && z < 29 && x < 4.7) ||
        baseHeight(x, z) < -0.05 ||
        isBuilding(x, z, 2.7) ||
        onTrail(x, z, 1.7) ||
        isPier(x, z)
      )
        continue
      if (planted.some(t => Math.hypot(t[0] - x, t[1] - z) < (outside ? 2.35 : 3.08))) continue
      planted.push([x, z])
      const type =
        r() < (outside ? 0.7 : 0.47) ? (r() > 0.42 ? 'fir' : 'elder') : breeds[2 + Math.floor(r() * 3)]
      const h = type === 'elder' ? 8 + r() * 11 : type === 'fir' ? 4 + r() * 9 : 5 + r() * 6
      // Keep a view corridor across the water from the upper terrace.
      const wide = 0.77 + 0.43 * r()
      if (x > 33.3 && x < 42 && z > -8 && z < 2.1) {
        add('fir', x, z, Math.min(h, 2.61), undefined, wide)
      } else add(type, x, z, h, undefined, wide)
    }
    // A sloping treeline behind the traversable shore makes the coast read in layers.
    for (let i = 0; i < 272; i++) {
      const along = r() * 128 - 39
      const x = i < 155 ? 59 + r() * 16 : along,
        z = i < 155 ? along : r() > 0.5 ? 40 + r() * 5 : -41 - r() * 5
      if (z < 0 && x < 3) continue
      add(r() < 0.5 ? 'elder' : 'fir', x, z, 9 + r() * 19, 0x869b86, 0.72 + r() * 0.49, true)
    }
  }
  private understory() {
    const r = this.rand
    const rock = (x: number, z: number, h: number, y = baseHeight(x, z), wide = 1) => {
      this.stones.push({
        x,
        z,
        y: y - h * 0.1,
        h,
        tone: new T.Color(0xc1beb0).multiplyScalar(0.66 + r() * 0.41),
        turn: r() * tau,
        wide,
        id: Math.floor(r() * 6)
      })
    }
    for (let z = -37; z < 37; z += 0.39 + 0.87 * r()) {
      const x = bank(z) - 0.43 - r() * 0.42
      if (Math.abs(z + 32) > 2.83 && Math.abs(z - 32) > 1.83) {
        rock(x, z, 0.63 + r() * 1.24)
        rock(x - 0.66, z + 0.32, 0.65 + r() * 0.9, LAKE - 0.14)
      }
    }
    for (let i = 0; i < 54; i++) {
      const t = (i / 54) * tau
      if (Math.cos(t) > 0.89) continue
      rock(-27 + Math.cos(t) * 7, -32 + Math.sin(t) * 6.45, 0.49 + r() * 0.77, -0.55)
    }
    for (let i = 0; i < 64; i++) {
      const x = r() * 54 - 1,
        z = -30 + r() * 63
      if (onDeck(x, z) || onTrail(x, z, 1.17) || isBuilding(x, z, 2) || baseHeight(x, z) < -0.3) continue
      const h = 0.18 + r() * 0.84
      rock(x, z, h)
      if (h > 0.51) this.ctx.physics.post(x, baseHeight(x, z) - 0.06, z, 0.57 * h, h * 0.64, 'stone')
    }
    const put = (key: string, x: number, z: number, h: number) => {
      if (
        onDeck(x, z) ||
        (Math.abs(z - 32) < 1.24 && x < coastPath(z) - 2) ||
        baseHeight(x, z) < -0.56 ||
        isBuilding(x, z, 0.68) ||
        onTrail(x, z, 0.13)
      )
        return
      const list = this.plants.get(key) ?? []
      const tint = new T.Color().setRGB(0.55 + r() * 0.21, 0.53 + r() * 0.24, 0.35 + r() * 0.2)
      list.push({
        x,
        y: baseHeight(x, z) - 0.023,
        z,
        h,
        tone: tint,
        turn: r() * tau,
        wide: 0.91 + r() * 0.32,
        id: Math.floor(r() * 4)
      })
      this.plants.set(key, list)
    }
    for (let i = 0; i < 152; i++) {
      let z = -32 + r() * 66
      const x = coastPath(z) + (r() > 0.56 ? 1 : -1) * (2.71 + r() * 0.93)
      put(r() < 0.46 ? 'heath' : 'fern', x, z, 0.16 + r() * 0.42)
    }
    for (let i = 0; i < 450; i++) {
      const x = r() * 55 - 3,
        z = -32 + r() * 66
      put(r() < 0.17 ? 'shrub' : r() < 0.52 ? 'heath' : 'fern', x, z, 0.25 + r() * 0.7)
    }
    for (let i = 0; i < 690; i++) {
      const z = -32 + r() * 67
      const x = coastPath(z) + (r() < 0.5 ? 1 : -1) * (2.48 + r() * 1.45)
      const h = 0.15 + r() * 0.31
      put(r() < 0.39 ? 'flower_empodium' : r() < 0.55 ? 'grass_medium_02' : 'celandine_01', x, z, h)
    }
    for (const [x, z] of [
      [3.1, 16.73],
      [3.9, 18.7],
      [4.87, 12.9],
      [4.9, 13.94],
      [-1.41, 11.68],
      [4.5, 6.92],
      [-2.56, 20.11],
      [-2.01, 17.82]
    ]) {
      rock(x + (x > 0 ? 0.7 : -0.5), z, 0.4 + r() * 0.42)
      put('fern', x + 0.25, z + 0.12, 0.66)
    }
  }
  activate(key: string) {
    if (this.ready.has(key)) return
    const tree = this.trees.get(key)
    const set = tree ?? this.plants.get(key) ?? (key === 'moss' ? this.stones : null)
    const group = this.ctx.lib.models.get(key)?.scene
    if (!set || !group) return
    this.ready.add(key)
    group.updateMatrixWorld(true)
    const parts: T.Mesh[] = []
    group.traverse(o => {
      if (o instanceof T.Mesh) parts.push(o)
    })
    const groups = tree || key === 'shrub' ? [parts] : parts.map(m => [m])
    for (let k = 0; k < groups.length; k++) {
      const objects = groups[k]
      const bb = new T.Box3()
      for (const obj of objects) bb.expandByObject(obj)
      bb.getSize(size)
      bb.getCenter(pos)
      const norm = new T.Matrix4().makeTranslation(tree ? 0 : -pos.x, -bb.min.y, tree ? 0 : -pos.z)
      const toUnit = 1 / (tree ? size.y : Math.max(size.x, size.y, size.z) * 0.85)
      norm.premultiply(new T.Matrix4().makeScale(toUnit, toUnit, toUnit))
      const list = set.filter(it => it.id % groups.length === k)
      const batches: T.InstancedMesh[] = [],
        local: T.Matrix4[] = []
      for (const obj of objects) {
        const src = obj.material as T.MeshStandardMaterial
        const leaves = src.alphaTest > 0 || !!this.plants.get(key)
        let material: T.Material
        if (leaves) {
          const mat = new T.MeshLambertMaterial({
            map: src.map,
            alphaTest: 0.36,
            side: T.DoubleSide,
            color: 0xe5edca,
            emissive: 0x665839,
            emissiveMap: src.map
          })
          mat.shadowSide = T.DoubleSide
          wind(this.ctx, mat, !!tree)
          material = mat
        } else {
          material = src.clone()
          ;(material as T.MeshStandardMaterial).roughness = 0.93
          material.transparent = false
          if (tree) wind(this.ctx, material, true, false)
        }
        const b = batch(
          this.ctx,
          obj.geometry,
          material,
          list.length,
          !!tree || key === 'moss',
          !!tree || key === 'moss'
        )
        b.name = 'Grove · ' + key
        b.userData.canopy = !!tree
        batches.push(b)
        local.push(norm.clone().multiply(obj.matrixWorld))
      }
      this.meshes.push({
        list,
        cut: tree ? 0.49 : key === 'moss' ? 0.71 : key === 'shrub' ? 0.17 : 0.296,
        batches,
        local,
        fallback: !!tree,
        range: 0
      })
    }
    this.last.x = 900
    this.ctx.stage.invalidate()
  }
  update(eye: T.Vector3, yaw: number) {
    const { perf } = this.ctx.stage
    if (
      this.last.distanceToSquared(eye) < 1.23 &&
      Math.abs(yaw - this.lastYaw) < 0.39 &&
      perf.level === this.lastLevel
    )
      return
    this.last.copy(eye)
    this.lastYaw = yaw
    this.lastLevel = perf.level
    const limit = perf.spec.range,
      low = perf.level === 0
    const sn = Math.sin(yaw),
      cs = Math.cos(yaw)
    const inFront = (x: number, z: number, pad: number) => {
      const dx = x - eye.x,
        dz = z - eye.z
      const ahead = dx * sn - dz * cs + pad
      return (
        ahead > 0 &&
        Math.abs(dx * cs + dz * sn) < ahead * Math.max(1.27, (innerWidth / innerHeight) * 0.8) + pad
      )
    }
    if (this.surround) {
      const b = this.surround
      b.count = 0
      for (const t of this.tufts) {
        if ((t.x - eye.x) ** 2 + (t.z - eye.z) ** 2 > limit * limit * 0.48 || !inFront(t.x, t.z, 3)) continue
        b.setMatrixAt(b.count, t.mat)
        b.setColorAt(b.count++, t.tone)
      }
      finish(b)
    }
    if (this.reeds) this.reeds.visible = !(low && perf.software)
    this.shadow.count = 0
    function dist(it: Item) {
      return Math.hypot(it.x - eye.x, it.y - eye.y, it.z - eye.z)
    }
    for (const b of this.meshes) {
      for (const m of b.batches) m.count = 0
      const range =
        limit * b.cut * (low ? (b.fallback ? 0.72 : b.cut > 0.6 ? 0.66 : perf.software ? 0.68 : 0.85) : 1)
      for (const it of b.list) {
        const distance = dist(it)
        if (distance > range || !inFront(it.x, it.z, it.h * 0.57 + (b.fallback ? 1.71 : 1.12))) continue
        dummy.position.set(it.x, it.y, it.z)
        dummy.scale.set(it.h * it.wide, it.h, it.h * it.wide)
        dummy.rotation.set(0, it.turn, 0)
        dummy.updateMatrix()
        for (let i = 0; i < b.batches.length; i++) {
          const o = b.batches[i]
          o.setMatrixAt(o.count, temp.multiplyMatrices(dummy.matrix, b.local[i]))
          o.setColorAt(o.count, it.tone)
          o.count++
        }
        if (distance < 25) {
          const radius = b.fallback ? it.h * 0.46 : it.h * 2.54
          dummy.position.y = baseHeight(it.x, it.z) + 0.017
          dummy.scale.set(radius, 1, radius)
          dummy.updateMatrix()
          this.shadow.setMatrixAt(this.shadow.count++, dummy.matrix)
        }
      }
      for (const m of b.batches) finish(m)
    }
    finish(this.shadow)
    for (const [key, b] of this.far) {
      b.count = 0
      const live = this.ready.has(key)
      for (const it of this.trees.get(key)!) {
        const distance = dist(it)
        if (
          (live && distance <= limit * 0.49 * (low ? 0.72 : 1) && inFront(it.x, it.z, it.h * 0.57 + 1.71)) ||
          distance > 124 ||
          !inFront(it.x, it.z, it.h * 0.76 + 3)
        )
          continue
        const angle = Math.atan2(eye.x - it.x, eye.z - it.z)
        dummy.position.set(it.x, it.y + it.h * 0.492, it.z)
        dummy.rotation.set(0, angle, 0)
        dummy.scale.set(it.h * 1.08 * it.wide, it.h * 1.08, 1)
        dummy.updateMatrix()
        b.setMatrixAt(b.count, dummy.matrix)
        b.setColorAt(b.count, color.copy(it.tone).multiplyScalar(0.74 + smooth(24, 7, distance) * 0.2))
        b.count++
      }
      finish(b)
    }
  }
  private meadow() {
    const r = random(817),
      map = this.ctx.lib.tex.get('meadow')
    if (!map) return
    const mat = new T.MeshBasicMaterial({ map, alphaTest: 0.49, side: T.DoubleSide, color: 0xaeb598 })
    const geometry = new T.PlaneGeometry(1, 1, 2, 1).translate(0, 0.5, 0)
    const corners = geometry.getAttribute('position')
    for (let i = 0; i < corners.count; i++) {
      corners.setZ(i, (0.23 - Math.abs(corners.getX(i))) * corners.getY(i) * 0.52)
    }
    wind(this.ctx, mat)
    const blades = batch(this.ctx, geometry, mat, 7200, false, false)
    this.surround = blades
    blades.name = 'Wild yarrow'
    for (let i = 0; i < 3120; i++) {
      let x, z
      if (i < 940) {
        z = r() * 67 - 32
        x = coastPath(z) + (r() > 0.5 ? 1 : -1) * (2.54 + r() * 1.4)
      } else {
        x = r() * 64 - 7
        z = r() * 68 - 33
      }
      const y = baseHeight(x, z)
      if (
        onDeck(x, z) ||
        (Math.abs(z - 32) < 1.24 && x < coastPath(z) - 2) ||
        onTrail(x, z, 0.18) ||
        y < -0.44 ||
        isBuilding(x, z, 0.23) ||
        isPier(x, z)
      )
        continue
      const h = 0.19 + r() ** 1.48 * 0.61
      const lean = r() * tau
      for (let j = 0; j < 2; j++) {
        dummy.position.set(x, y - 0.057, z)
        dummy.rotation.set(r() * 0.29, lean + pi * 0.5 * j, 0)
        dummy.scale.set((1.3 + r()) * h, h, 1.3 * h)
        dummy.updateMatrix()
        this.tufts.push({
          x,
          z,
          mat: dummy.matrix.clone(),
          tone: new T.Color().setRGB(0.52 + r() * 0.56, 0.55 + r() * 0.37, 0.47 + r() * 0.38)
        })
      }
    }
    finish(blades)
  }
  private grass() {
    const r = this.rand
    const points: number[] = [],
      colors: number[] = [],
      index: number[] = []
    function sprig(
      x: number,
      y: number,
      z: number,
      h: number,
      w: number,
      theta: number,
      lean: number,
      col: T.Color
    ) {
      const start = points.length / 3,
        dx = Math.cos(theta) * w,
        dz = Math.sin(theta) * w
      const vx = (lean * dz) / w,
        vz = (-lean * dx) / w
      points.push(
        x - dx,
        y,
        z - dz,
        x + dx,
        y,
        z + dz,
        x + vx * 0.39 - dx * 0.66,
        y + 0.56 * h,
        z + vz * 0.39 - dz * 0.66,
        x + vx * 0.39 + dx * 0.66,
        y + 0.56 * h,
        z + vz * 0.39 + dz * 0.66,
        x + vx,
        y + h,
        z + vz
      )
      for (const i of [0.16, 0.21, 0.77, 0.87, 1.26]) colors.push(col.r * i, col.g * i, col.b * i)
      index.push(start, start + 1, start + 2, start + 2, start + 1, start + 3, start + 2, start + 3, start + 4)
    }
    for (let k = 0; k < 1620; k++) {
      const z = -34 + r() * 69
      const x = k < 760 ? coastPath(z) + (r() < 0.5 ? -1 : 1) * (2.35 + r() * 1.97) : r() * 55
      if (
        onDeck(x, z) ||
        (Math.abs(z - 32) < 1.24 && x < coastPath(z) - 2) ||
        baseHeight(x, z) < -0.47 ||
        onTrail(x, z, 0.02) ||
        isBuilding(x, z, 0.7)
      )
        continue
      const tall = 0.08 + r() * 0.194
      const col = new T.Color([0x738644, 0x768037, 0x535f26, 0x82933d, 0xb5a052, 0x566429][Math.floor(r() * 6)])
      for (let j = 0; j < 9; j++) {
        const a = x + (r() - 0.5) * 0.65,
          b = z + (r() - 0.5) * 0.69
        const height = tall * (0.35 + r() * 0.9)
        sprig(a, baseHeight(a, b) - 0.01, b, height, 0.004 + 0.007 * r(), r() * tau, (r() - 0.25) * height, col)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setIndex(index)
    const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    geo.computeVertexNormals()
    mat.onBeforeCompile = s => {
      s.uniforms.uTime = this.ctx.stage.uniforms.uTime
      s.vertexShader =
        'uniform float uTime;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        transformed.x+=.049*color.g*(sin(position.z*.9+uTime*2.)+sin(position.x*3.+uTime));
      `
        )
    }
    const o = new T.Mesh(geo, mat)
    this.reeds = o
    o.receiveShadow = true
    o.name = 'Wind in the sedges'
    this.ctx.stage.scene.add(o)
  }
  private litter() {
    const r = this.rand
    const points = [],
      colors = [],
      faces = []
    for (let i = 0; i < 900; i++) {
      const z = -30 + r() * 62
      const x = coastPath(z) + (r() > 0.5 ? -1 : 1) * (2.1 - 1.92 * Math.pow(r(), 3))
      if (Math.abs(z - 12) > 5 && Math.abs(z - 21) > 5 && r() < 0.65) continue
      const y = baseHeight(x, z) + 0.055,
        t = r() * tau,
        sz = 0.024 + r() * 0.038
      const c = new T.Color([0x995731, 0x814122, 0xb17a3a, 0xd49b46, 0x745327][Math.floor(r() * 5)])
      const n = points.length / 3
      for (const [u, v, h] of [
        [-1, 0, 0.07],
        [0, -0.55, 0.03],
        [1.45, 0, 0.17],
        [0, 0.46, 0.04],
        [0, 0, 0]
      ]) {
        points.push(
          x + sz * (Math.cos(t) * u - Math.sin(t) * v),
          y + h * sz,
          z + sz * (Math.sin(t) * u + Math.cos(t) * v)
        )
        colors.push(c.r, c.g, c.b)
      }
      faces.push(n, n + 1, n + 4, n + 1, n + 2, n + 4, n + 2, n + 3, n + 4, n + 3, n, n + 4)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setIndex(faces)
    g.computeVertexNormals()
    const o = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
    o.receiveShadow = true
    this.ctx.stage.scene.add(o)
  }
}
type Point2 = [number, number]
