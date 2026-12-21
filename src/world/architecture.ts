import { volume, notes, prints } from './paper'
import { detailView, type DetailView } from './framing'
import { profile } from '../content/profile'
import * as T from 'three'
import { chart, notebookScreen } from './graphics'
import { Assembly, interior, lightFloor, threshold, printTexture, type WorldContext } from './craft'
import { byId, pointAt, type Place, type PlaceId } from './plan'
import { pi, random, tau, type Triple } from '../engine/math'
export type Exhibit = {
  id: string
  place: PlaceId
  title: string
  pos: T.Vector3
  range: number
  part: number
  detail?: DetailView
}
export type SiteContext = WorldContext & {
  powerOn?: boolean
  exhibits: Exhibit[]
  animated: ((t: number) => void)[]
}
export function site(ctx: SiteContext, p: Place) {
  const a = new Assembly(ctx, p.name, p.x, p.y, p.z, p.yaw)
  const [u, v] = p.doorway
  const at = a.world(u, 1.38, v)
  ctx.exhibits.push({
    id: p.id,
    place: p.id,
    title: 'Explore ' + p.name.replace(/^The /, ''),
    pos: new T.Vector3(...at),
    range: 3.5,
    part: 0
  })
  return a
}
export function exhibit(
  ctx: SiteContext,
  a: Assembly,
  id: PlaceId,
  part: number,
  title: string,
  x: number,
  y: number,
  z: number,
  range = 2.18
) {
  ctx.exhibits.push({
    id: id + '-' + part,
    place: id,
    title,
    pos: new T.Vector3(...a.world(x, y, z)),
    range,
    part,
    detail: detailView(a, id, part, x, y, z)
  })
}
export function plaque(name: string, number: string, sub: string) {
  return printTexture(896, 300, g => {
    g.fillStyle = '#282a26'
    g.fillRect(0, 0, 896, 300)
    g.strokeStyle = '#a38d67'
    g.lineWidth = 2
    g.strokeRect(16, 16, 864, 268)
    g.fillStyle = '#d9bb88'
    g.font = '500 38px Manrope,sans-serif'
    g.fillText(number, 55, 90)
    g.fillStyle = '#ead8b7'
    g.font = '500 79px Newsreader,Georgia,serif'
    g.fillText(name, 52, 201, 800)
    g.font = '600 24px Manrope,sans-serif'
    g.letterSpacing = '6px'
    g.fillText(sub.toUpperCase(), 55, 249, 785)
  })
}
export function sconce(a: Assembly, u: number, y: number, v: number, angle = 0) {
  const { mat } = a.ctx
  a.part(mat.black, u, y, v, 0.16, 0.52, 0.105, angle)
  const x = u + 0.087 * Math.sin(angle),
    z = v + 0.087 * Math.cos(angle)
  a.part(mat.light(0xffce80, 1.55), x, y, z, 0.073, 0.41, 0.088, angle, 0xffffff, 0.014)
  a.halo(x + 0.07 * Math.sin(angle), y, z + 0.07 * Math.cos(angle), 1.62, 0.51)
}
export function windows(
  a: Assembly,
  start: number,
  end: number,
  plane: number,
  y0: number,
  y1: number,
  count: number,
  side = false,
  solid = true
) {
  const { mat } = a.ctx
  const h = y1 - y0,
    c = (start + end) * 0.5,
    w = end - start
  const panel = (m: T.Material, x: number, y: number, b: number, t: number, thick: number) => {
    if (side) a.part(m, plane, y, x, thick, t, b)
    else a.part(m, x, y, plane, b, t, thick)
  }
  panel(mat.glass, c, y0 + h * 0.5, w, h, 0.017)
  panel(mat.iron, c, y1 - 0.058, w, 0.116, 0.17)
  panel(mat.iron, c, y0 + 0.064, w, 0.128, 0.17)
  for (let i = 0; i <= count; i++) panel(mat.iron, start + (w * i) / count, (y0 + y1) / 2, 0.069, h, 0.124)
  if (solid) {
    if (side) a.block(plane, y0 + h * 0.5, c, 0.145, h, w)
    else a.block(c, y0 + h * 0.5, plane, w, h, 0.145)
  }
}
export function bookshelf(a: Assembly, u: number, v: number, width = 2.5, rows = 5, seed = 25) {
  const { mat } = a.ctx,
    r = random(seed)
  a.part(mat.timber, u, rows * 0.21, v, width, rows * 0.42, 0.08)
  for (const side of [-1, 1])
    a.part(mat.oak, u + side * width * 0.5, rows * 0.21, v + 0.17, 0.06, rows * 0.42, 0.39)
  for (let j = 0; j <= rows; j++) {
    const y = j * 0.42 + 0.038
    a.part(mat.oak, u, y, v + 0.17, width, 0.049, 0.39)
    if (j === rows) break
    let x = -width * 0.5 + 0.045
    while (x < width * 0.5 - 0.12) {
      if (r() < 0.04) {
        x += 0.23
        continue
      }
      const w = 0.038 + r() * 0.067,
        h = 0.235 + r() * 0.114,
        d = 0.18 + r() * 0.093
      const tone = [0x715346, 0xa98765, 0x594136, 0x2e4247, 0x393c38, 0x917748, 0x684137, 0xab9978][
        Math.floor(r() * 8)
      ]
      const label = (Math.floor((x + width * 0.5) * 73) + j * 11 + seed) % 32
      volume(a, u + x + w * 0.5, y + 0.025 + h * 0.5, v + 0.084 + d * 0.5, w, h, d, label, tone)
      x += w + 0.006
    }
  }
  a.block(u, rows * 0.21, v + 0.17, width, rows * 0.42, 0.4)
}
export function desk(a: Assembly, u: number, v: number, w: number, depth = 0.88, metal = false) {
  const { mat } = a.ctx
  a.part(metal ? mat.zinc : mat.cedar, u, 0.775, v, w, 0.077, depth, 0, metal ? 0xffffff : 0xc6d1ca, 0.024)
  a.part(mat.iron, u, 0.702, v, w - 0.08, 0.081, depth - 0.12)
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      a.part(mat.iron, u + i * (w / 2 - 0.107), 0.364, v + j * (depth / 2 - 0.098), 0.065, 0.728, 0.065)
  a.block(u, 0.4, v, w, 0.81, depth)
}
const shades = [0xffd7a5, 0xfcd7a0, 0xfbe5b7]
export function shade(a: Assembly, x: number, y: number, z: number, r = 0.39, drop = 0.77) {
  const { mat } = a.ctx
  a.pipe(mat.iron, [x, y, z], [x, y - drop, z], 0.012, 0.012, 7)
  a.pipe(mat.iron, [x, y - drop - 0.12, z], [x, y - drop + 0.1, z], r, r * 0.2, 24)
  a.pipe(mat.light(0xffc36e), [x, y - drop - 0.148, z], [x, y - drop - 0.114, z], r * 0.95, r, 24)
  a.halo(x, y - drop - 0.165, z, r * 4, 0.3)
}
export function framed(
  a: Assembly,
  u: number,
  y: number,
  v: number,
  w: number,
  h: number,
  photo: T.Texture,
  angle = 0
) {
  const { mat } = a.ctx
  a.part(mat.timber, u, y, v, w + 0.13, h + 0.13, 0.064, angle)
  a.part(
    mat.get('solid', 0xd8ccb1),
    u + Math.sin(angle) * 0.041,
    y,
    v + Math.cos(angle) * 0.041,
    w + 0.045,
    h + 0.045,
    0.032,
    angle
  )
  const panel = a.display(photo, u + Math.sin(angle) * 0.061, y, v + Math.cos(angle) * 0.061, w, h, angle, true)
  return panel
}
export function house(ctx: SiteContext) {
  const p = byId('home'),
    { mat } = ctx
  let a = site(ctx, p)
  const r = random(350)
  const concrete = mat.concrete,
    cedar = mat.cedar,
    black = mat.black,
    stone = mat.stone
  a.part(stone, 0, -0.38, 0.22, 13.48, 0.655, 9.25)
  a.part(mat.oak, 0, -0.075, 0.53, 13.8, 0.15, 10.64)
  a.block(0, -0.115, 0.53, 13.8, 0.23, 10.64, 0, 'timber')
  threshold(a, 0.4, 6.1, 3.27)
  for (let j = 0; j < 8; j++) {
    a.part(mat.timber, 0, -0.002, 4.41 + j * 0.197, 13.75, 0.011, 0.012)
  }
  // Lake-facing doorway and glass corner.
  windows(a, -6.49, -0.7, 4.26, 0, 3.14, 4)
  windows(a, 1.5, 6.56, 4.26, 0, 3.14, 3)
  windows(a, 0.31, 4.26, 6.56, 0, 3.14, 3, true)
  windows(a, -4.25, 4.26, -6.53, 0, 3.14, 5, true)
  a.part(stone, 6.51, 1.66, -1.97, 0.28, 3.42, 4.58)
  a.block(6.51, 1.66, -1.97, 0.28, 3.42, 4.58)
  a.part(cedar, 0, 1.65, -4.22, 13.26, 3.37, 0.17)
  a.block(0, 1.65, -4.22, 13.26, 3.37, 0.17)
  a.part(black, 0.4, 2.93, 4.26, 2.2, 0.44, 0.169)
  a.block(0.4, 2.93, 4.26, 2.2, 0.44, 0.169)
  for (const u of [-0.68, 1.48]) {
    a.part(cedar, u, 1.43, 4.29, 0.142, 2.86, 0.18)
    a.part(mat.brass, u, 1.17, 4.43, 0.036, 0.76, 0.045)
  }
  // Low overhang with rafter tails, recessed lighting and folded metal fascia.
  a.part(cedar, 0.12, 3.231, 0.42, 14.69, 0.21, 10.79)
  a.part(black, 0.12, 3.36, 0.42, 14.88, 0.23, 10.88, 0, 0xffffff, 0.025)
  a.part(mat.zinc, 0.12, 3.484, 0.42, 14.89, 0.033, 10.9)
  a.block(0.12, 3.3, 0.42, 14.78, 0.36, 10.86)
  a.part(mat.light(0xffc570, 1.32), 0.12, 3.115, 5.38, 13.95, 0.028, 0.053)
  a.part(mat.light(0xffc478, 1.2), 7.04, 3.118, 0.41, 0.043, 0.033, 10.24)
  for (let j = 0; j < 40; j++) a.part(mat.timber, -6.94 + j * 0.364, 3.085, 4.97, 0.066, 0.075, 1.53)
  for (const u of [-6.46, 6.52]) {
    a.part(mat.timber, u, 1.535, 5.04, 0.182, 3.1, 0.18)
    a.block(u, 1.535, 5.04, 0.19, 3.1, 0.19)
  }
  a.part(mat.slate, -0.83, 3.55, -0.24, 11.93, 0.2, 7.95)
  windows(a, -6.74, 5.1, 3.53, 3.6, 5.02, 9, false, false)
  windows(a, -3.94, 3.53, 5.12, 3.6, 5.02, 5, true, false)
  a.part(cedar, -0.83, 4.3, -3.92, 11.95, 1.5, 0.18)
  a.part(cedar, -6.7, 4.3, -0.23, 0.18, 1.5, 7.5)
  a.part(cedar, -0.85, 5.046, -0.16, 12.86, 0.17, 8.89)
  a.part(black, -0.85, 5.18, -0.16, 13.14, 0.156, 9.04)
  for (let j = 0; j < 21; j++) {
    const u = -6.53 + j * 0.46
    a.part(cedar, u, 4.32, 3.78, 0.078, 1.455, 0.34, 0.35, 0xfad4ae)
  }
  a.part(mat.stone, 4.88, 2.92, -1.3, 1.68, 5.84, 1.31)
  a.part(black, 4.88, 5.867, -1.3, 1.87, 0.14, 1.54)
  a.block(4.88, 1.55, -1.3, 1.68, 3.1, 1.31)
  // Depth behind the glazing and light bounced off the oak.
  const wallLight = mat.get('cedar', 0xffead7, 2.9)
  wallLight.emissive.setHex(0x783606)
  wallLight.emissiveMap = wallLight.map
  wallLight.emissiveIntensity = 1.02
  a.part(wallLight, -0.25, 1.55, -4.117, 9.1, 3.09, 0.19)
  a.part(wallLight, 0, 4.31, -1.39, 10.85, 1.29, 0.15)
  for (let i = 0; i < 5; i++) a.part(mat.light(shades[i % 3], 0.9), -5 + i * 2.3, 4.78, 1.93, 1.53, 0.053, 0.09)
  for (const z of [-2.65, 0.01, 2.79])
    for (const u of [-4, 1, 4.2]) shade(a, u, 3.18, z, 0.25 + r() * 0.15, 0.48 + r() * 0.4)
  for (let j = 0; j < 11; j++) {
    const u = 2.62 + j * 0.146
    a.part(cedar, u, 1.47, 4.5, 0.067, 2.92, 0.168, 0.27, 0xffeed4)
  }
  a.display(plaque('Lakeside House', '01', 'About me'), 3.34, 1.66, 4.647, 1.48, 0.496)
  for (const u of [-0.94, 1.68]) sconce(a, u, 1.85, 4.45)
  sconce(a, 6.72, 1.98, -1.07, pi / 2)
  a.finish()
  a = interior(ctx, a)
  // Reading nook and studio.
  lightFloor(
    a,
    13.14,
    8.53,
    [
      [1, -0.7, 5.6, 5.7],
      [-4, 2.55, 3, 3],
      [4, 2, 4, 4]
    ],
    [
      [0, -1.32, 5.55, 2.12, 0.5],
      [-0.47, -0.14, 1.97, 2],
      [-3.45, 2.36, 2.49, 1.74, 0.53],
      [-4.47, 1.41, 2.28, 2.23, 0.7],
      [-4.62, -3.67, 4.68, 1.68],
      [4.88, -1.3, 3.89, 3.82, 0.72],
      [5.6, 3.2, 1.62, 1.59],
      [-6.1, 3.5, 1.56, 1.39]
    ]
  )
  for (const u of [-1.61, 1.88])
    for (const v of [-0.85, -1.7]) a.part(mat.black, u, 0.012, v, 0.089, 0.024, 0.093)
  bookshelf(a, -4.62, -3.94, 2.92, 6)
  desk(a, 0.14, -1.28, 3.74, 1.06)
  const laptop = ctx.lib.model('laptop').then(model => {
    model.scene.traverse(o => {
      if (o instanceof T.Mesh && o.material.name === 'classic_laptop_screen') {
        const screen = notebookScreen(profile.name)
        // The original unlit display has no UVs. Project its local XY plane
        // onto the canvas so that the model can render a live field note.
        const g = o.geometry as T.BufferGeometry,
          pos = g.getAttribute('position')
        const box = new T.Box3().setFromBufferAttribute(pos as T.BufferAttribute)
        const uv = new T.Float32BufferAttribute(new Float32Array(pos.count * 2), 2)
        for (let i = 0; i < pos.count; i++)
          uv.setXY(
            i,
            (pos.getX(i) - box.min.x) / (box.max.x - box.min.x),
            (pos.getY(i) - box.min.y) / (box.max.y - box.min.y)
          )
        g.setAttribute('uv', uv)
        o.material = new T.MeshBasicMaterial({ map: screen, toneMapped: false })
      }
    })
    ctx.props.flush('laptop')
  })
  void laptop.catch(() => {})
  a.prop('laptop', -0.83, 0.822, -1.44, 0.75, 0)
  notes(a, 0.64, 0.816, -1.06, -0.14, 1)
  a.prop('lamp', 1.47, 0.819, -1.46, 0.75, -0.9)
  a.prop('books', 1.79, 0.82, -1.61, 0.36, pi * 0.5)
  a.halo(1.32, 1.336, -1.42, 0.94, 0.38)
  a.prop('plant', -2.6, 0.006, -3.28, 1.92)
  a.block(-0.47, 0.41, -0.254, 0.84, 0.82, 0.82, pi)
  // Sideboard and full-length hearth.
  a.part(mat.stone, 4.73, 0.133, -0.37, 2.28, 0.26, 0.91)
  a.part(mat.iron, 4.87, 0.57, -0.602, 1.45, 0.69, 0.12)
  a.part(mat.glass, 4.87, 0.57, -0.503, 1.36, 0.61, 0.05)
  a.part(mat.light(0xfcb06d, 0.8), 4.87, 0.29, -0.494, 1.3, 0.02, 0.02)
  a.part(mat.oak, 4.81, 1.17, -0.5, 2.1, 0.098, 0.56)
  a.prop('books', 5.26, 1.219, -0.545, 0.71, 0.03)
  a.block(4.73, 0.625, -0.37, 2.28, 1.25, 0.75)
  a.prop('box', -5.43, 0.005, 0.35, 0.44, 0.36)
  a.prop('chair', -0.47, 0.008, -0.254, 1.14, pi)
  a.prop('chair', -4.44, 0.006, 1.4, 1.37, pi * 0.63)
  a.prop('table', -3.42, 0.006, 2.36, 1.43)
  a.prop('camera', -3.387, 0.471, 2.424, 0.32, 0.8)
  prints(a)
  a.prop('plant', 5.64, 0.014, 3.24, 1.86)
  a.prop('plant', -6.08, 0.014, 3.5, 1.48)
  a.block(-3.42, 0.23, 2.36, 0.72, 0.47, 1.44)
  a.block(-4.46, 0.36, 1.4, 1.05, 0.77, 0.89)
  framed(a, 0.48, 1.85, -3.94, 3.43, 1.144, ctx.lib.tex.get('west')!)
  framed(a, -6.21, 1.74, -0.24, 1.65, 0.56, ctx.lib.tex.get('east')!, pi / 2)
  exhibit(ctx, a, 'home', 1, 'Open notebook', 0.55, 0.84, -1.12, 2.48)
  exhibit(ctx, a, 'home', 2, 'View photographs', -3.28, 0.78, 2.44)
  exhibit(ctx, a, 'home', 3, 'Browse bookshelf', -4.67, 1.3, -3.5, 2.58)
  exhibit(ctx, a, 'home', 4, 'Use computer', -0.86, 1.05, -1.46, 2.16)
  a.finish(false)
}
export function lighthouse(ctx: SiteContext) {
  const p = byId('lighthouse'),
    a = site(ctx, p),
    { mat } = ctx
  const red = mat.get('concrete', 0xc34429, 3, 0.76)
  const white = mat.ivory
  // Splayed stone plinth, open lantern keeper's room and tapered painted drum.
  a.pipe(mat.stone, [0, -0.66, 0], [0, -0.028, 0], 4.02, 3.88, 48)
  a.pipe(mat.oak, [0, -0.048, 0], [0, 0, 0], 3.91, 3.91, 48)
  ctx.physics.post(p.x, p.y - 0.68, p.z, 3.91, 0.68, 'timber')
  // Keep the walking surface planar even when a sweep grazes the large
  // circular foundation. The outer post still follows the stone perimeter.
  for (const angle of [0, pi / 2]) ctx.physics.box(p.x, p.y - 0.28, p.z, 4.78, 0.56, 6.12, angle, 'timber')
  for (let j = 1; j < 16; j++) {
    const q = (j * tau) / 16,
      x = Math.sin(q) * 3.22,
      z = Math.cos(q) * 3.22
    a.block(x, 1.65, z, 1.34, 3.3, 0.24, q)
    if (j % 4 === 0 && j !== 8) {
      a.part(white, x, 0.36, z, 1.36, 0.72, 0.29, q)
      a.part(white, x, 2.94, z, 1.36, 0.82, 0.29, q)
      for (const sign of [-1, 1])
        a.part(white, x + 0.626 * Math.cos(q) * sign, 1.6, z - 0.626 * Math.sin(q) * sign, 0.17, 2, 0.29, q)
      a.part(mat.glass, x, 1.57, z, 1.18, 1.83, 0.043, q)
      a.part(mat.iron, x, 1.6, z, 0.067, 1.83, 0.12, q)
      a.part(mat.iron, x, 1.6, z, 1.24, 0.07, 0.13, q)
    } else a.part(white, x, 1.65, z, 1.35, 3.3, 0.285, q)
  }
  for (const u of [-0.626, 0.626]) {
    a.part(red, u, 1.29, 3.25, 0.16, 2.58, 0.39)
    sconce(a, u * 1.6, 1.88, 3.39)
  }
  a.part(red, 0, 2.83, 3.24, 1.48, 0.66, 0.45)
  a.block(0, 2.83, 3.24, 1.6, 0.66, 0.45)
  a.pipe(mat.iron, [0, 3.08, 0], [0, 3.42, 0], 3.55, 3.43, 64)
  ctx.physics.post(p.x, 3.24, p.z, 3.5, 0.34)
  let last = 3.21
  const radius = (y: number) => 3.18 - 0.11 * (y - 3.21)
  for (const [y, m] of [
    [6.94, white],
    [9.14, red],
    [13.86, white],
    [14.5, red]
  ] as const) {
    a.pipe(m, [0, last, 0], [0, y, 0], radius(last), radius(y), 64)
    a.torus(m, 0, y, 0, radius(y), 0.044)
    last = y
  }
  for (const y of [5.04, 8.36, 11.81])
    for (let i = 0; i < 4; i++) {
      const q = i * pi * 0.5,
        rad = radius(y),
        x = Math.sin(q) * rad,
        z = Math.cos(q) * rad
      a.part(mat.black, x, y, z, 0.58, 1.13, 0.183, q)
      const sx = Math.sin(q),
        cz = Math.cos(q)
      a.part(mat.light(0xffd188, 0.83), sx * (rad + 0.098), y, cz * (rad + 0.098), 0.338, 0.85, 0.036, q)
      a.part(mat.iron, sx * (rad + 0.12), y, cz * (rad + 0.12), 0.356, 0.049, 0.044, q)
      a.part(mat.iron, sx * (rad + 0.12), y, cz * (rad + 0.12), 0.035, 0.839, 0.046, q)
      a.part(mat.zinc, sx * (rad + 0.114), y - 0.564, cz * (rad + 0.114), 0.756, 0.074, 0.28, q)
      a.part(mat.iron, sx * (rad + 0.08), y + 0.555, cz * (rad + 0.08), 0.654, 0.083, 0.218, q)
    }
  a.pipe(mat.iron, [0, 14.49, 0], [0, 14.87, 0], 2.06, 2.38, 52)
  for (const y of [15.03, 15.42, 15.84]) a.torus(mat.iron, 0, y, 0, 2.27, 0.04)
  for (let i = 0; i < 26; i++) {
    const q = (i * tau) / 26
    a.pipe(
      mat.iron,
      [2.27 * Math.sin(q), 14.84, 2.27 * Math.cos(q)],
      [2.27 * Math.sin(q), 15.85, 2.27 * Math.cos(q)],
      0.036,
      0.036,
      7
    )
  }
  a.pipe(red, [0, 14.87, 0], [0, 15.48, 0], 1.54, 1.52, 48)
  a.pipe(mat.glass, [0, 15.47, 0], [0, 17.22, 0], 1.48, 1.48, 16)
  for (let i = 0; i < 12; i++) {
    const q = (i * tau) / 12
    a.part(mat.iron, 1.48 * Math.sin(q), 16.34, 1.48 * Math.cos(q), 0.097, 1.84, 0.107, q)
  }
  a.pipe(mat.light(0xffcf69, 3), [0, 15.61, 0], [0, 17.02, 0], 0.82, 0.74, 24)
  a.pipe(mat.iron, [0, 17.19, 0], [0, 17.36, 0], 1.83, 1.81, 32)
  a.pipe(red, [0, 17.36, 0], [0, 18.58, 0], 1.8, 0.26, 32)
  a.pipe(mat.iron, [0, 18.45, 0], [0, 19.76, 0], 0.097, 0.047)
  const shine = a.halo(0, 16.35, 0.41, 8, 0.78)
  ctx.animated.push(t => {
    shine.material.opacity = 0.31 + 0.64 * Math.pow(Math.max(0, Math.sin(t * 1.66)), 8)
  })
  a.part(mat.brass, 0, 2.815, 3.473, 1.43, 0.475, 0.046)
  a.display(plaque('The Lighthouse', '06', 'Contact'), 0, 2.815, 3.501, 1.39, 0.457)
  threshold(a, 0, 4.14, 2.1)
  lightFloor(
    a,
    6.31,
    6.31,
    [[0, 0, 5, 5]],
    [
      [0.1, -1, 4.65, 2.35, 0.76],
      [-2.22, -0.35, 1.81, 3.23],
      [-1.74, 0, 1.24, 1.28],
      [2.07, 1.4, 2.1, 2.21]
    ],
    0,
    0,
    true
  )
  desk(a, 0, -0.97, 2.92, 1.04)
  a.prop('radio', 0.39, 0.825, -0.95, 0.93)
  notes(a, -0.721, 0.816, -0.887, 0.26, 6)
  a.prop('ring', 1.935, 0.92, 1.948, 0.975, -pi * 0.735)
  a.prop('crate', 2.318, 0.009, 0.8, 1.03, -0.84)
  a.prop('optics', 2.28, 0.502, 0.9, 0.34, -0.67)
  a.block(2.286, 0.31, 0.89, 0.83, 0.62, 0.9, -0.6)
  for (let j = 0; j < 4; j++) {
    const h = 0.103 + j * 0.436
    a.prop(
      j === 0 ? 'crate' : j === 2 ? 'books' : 'box',
      -2.29,
      h,
      -0.934,
      j === 0 ? 0.65 : j === 2 ? 0.68 : 0.32,
      pi * 0.4
    )
  }
  a.block(-2.3, 0.81, -0.93, 0.93, 1.71, 0.41, pi * 0.4)
  a.block(-1.74, 0.36, -0.16, 0.6, 0.77, 0.6)
  a.prop('stool', -1.74, 0, -0.16, 1.02)
  a.prop('shelf', -2.3, 0.006, -0.93, 1.81, pi * 0.4)
  shade(a, 0, 3.11, 0, 0.44, 0.54)
  framed(
    a,
    0,
    1.825,
    -2.896,
    2.11,
    1.364,
    chart('Soundings', '06   /   LAKE VESPER    ·    RADIO ROOM', 'lake')
  )
  exhibit(ctx, a, 'lighthouse', 1, 'Tune the radio', 0.39, 1.08, -0.95)
  exhibit(ctx, a, 'lighthouse', 2, 'Open address book', -0.82, 0.94, -0.9)
  a.finish()
}
