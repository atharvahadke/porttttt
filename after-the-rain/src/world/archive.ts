import { placePhoto } from './graphics'
import * as T from 'three'
import { Assembly, lightFloor, interior, printTexture, threshold } from './craft'
import { bookshelf, desk, exhibit, framed, plaque, site, windows, type SiteContext } from './architecture'
import { byId } from './plan'
import { pi, tau } from '../engine/math'
import { profile, type RecordEntry } from '../content/profile'

const sections = ['Education', 'Certificates', 'Achievements']
const sets = [profile.education, profile.certificates, profile.achievements]
function folder(k: number, entry?: RecordEntry) {
  // These are catalogue covers, never a simulated diploma or seal.
  const color = ['#e2d6bd', '#263c38', '#943f25'][k]
  const cover = printTexture(640, 864, g => {
    g.fillStyle = color
    g.fillRect(0, 0, 640, 864)
    const ink = k === 0 ? '#45453e' : '#eee1c5'
    g.lineWidth = 2
    g.strokeStyle = k === 0 ? '#896b3c' : '#d7b97d'
    g.strokeRect(32, 32, 576, 800)
    g.strokeRect(40, 40, 560, 784)
    g.fillStyle = ink
    g.font = '600 21px Manrope, sans-serif'
    g.textAlign = 'center'
    g.fillText('THE   ARCHIVE      /      0' + (k + 1), 320, 107)
    g.save()
    g.translate(320, 331)
    for (let j = 0; j < 40; j++) {
      g.rotate(tau / 40)
      g.beginPath()
      g.ellipse(0, 65, 23 + k * 9, 78, k * 0.15, 0, tau)
      g.stroke()
    }
    g.restore()
    g.font = '500 67px Newsreader, Georgia, serif'
    g.fillText(sections[k], 320, 586, 501)
    g.font = '500 24px Manrope,sans-serif'
    g.fillText(entry?.title || 'Collection index', 320, 676, 488)
    g.font = '600 18px Manrope,sans-serif'
    g.fillText(entry?.date || 'LAKE VESPER', 320, 785, 460)
  })
  placePhoto(cover, entry?.image, [79, 144, 482, 371], color)
  return cover
}

function archBand(rx: number, ry: number, t: number, depth: number) {
  const shape = new T.Shape()
  shape.moveTo(rx, 0)
  shape.absellipse(0, 0, rx, ry, 0, pi, false)
  shape.lineTo(-rx + t, 0)
  shape.absellipse(0, 0, rx - t, ry - t, pi, 0, true)
  shape.closePath()
  return new T.ExtrudeGeometry(shape, { steps: 1, depth, bevelEnabled: false, curveSegments: 32 })
}
function arcade(a: Assembly, x: number) {
  const { mat } = a.ctx
  const r = 1.242
  a.add(mat.ivory, archBand(r + 0.162, r + 0.162, 0.205, 0.427), x, 2.744, 4.94)
  for (const dx of [-1, 1]) {
    a.part(mat.ivory, x + dx * (r + 0.065), 1.374, 5.152, 0.203, 2.748, 0.434)
    a.part(mat.concrete, x + dx * (r + 0.065), 0.21, 5.149, 0.28, 0.425, 0.573)
    a.part(mat.ivory, x + dx * (r + 0.065), 2.704, 5.149, 0.322, 0.127, 0.56)
  }
  a.part(mat.zinc, x, 2.741, 5.027, 2.485, 0.068, 0.091)
  for (let j = 1; j < 8; j++) {
    const q = (j * pi) / 8
    a.beam(mat.brass, [x, 2.74, 5.06], [x + Math.cos(q) * 1.213, 2.74 + Math.sin(q) * 1.209, 5.06], 0.029)
  }
  a.add(mat.brass, archBand(0.566, 0.566, 0.042, 0.068), x, 2.74, 5.06)
}
export function archive(ctx: SiteContext) {
  const { mat } = ctx
  const a = site(ctx, byId('archive'))
  const lime = mat.get('stone', 0xded5bf, 4.1),
    bronze = mat.get('metal', 0xb4aa85, 2.24, 0.57, 0.41)
  a.part(lime, 0, -0.352, 0.377, 12.542, 0.57, 11.626)
  a.part(mat.slate, 0, -0.047, 0.49, 12.581, 0.094, 11.93)
  a.block(0, -0.128, 0.49, 12.58, 0.256, 11.93, 0, 'timber')
  threshold(a, -1, 6.701, 3.469)
  // The reading room has a barrel vault with a row of clerestory fanlights.
  a.add(bronze, archBand(6.392, 2.583, 0.17, 11.86), 0, 4.362, -5.576)
  a.add(mat.cedar, archBand(6.206, 2.409, 0.082, 11.821), 0, 4.362, -5.55)
  for (let i = 0; i < 9; i++) {
    const z = -5.34 + i * 1.434
    a.add(mat.timber, archBand(6.132, 2.367, 0.169, 0.14), 0, 4.36, z)
    for (const side of [-1, 1]) {
      a.part(mat.timber, 5.83 * side, 2.17, z, 0.192, 4.342, 0.127)
      a.part(mat.brass, 5.83 * side, 4.203, z, 0.22, 0.082, 0.181)
    }
  }
  for (const side of [-1, 1]) {
    const z = side * 4.982
    const fan = new T.Shape()
    fan.moveTo(6.2, 0)
    fan.absellipse(0, 0, 6.2, 2.408, 0, pi, false)
    fan.closePath()
    a.add(mat.glass, new T.ShapeGeometry(fan, 32), 0, 4.32, z)
    for (let i = -7; i <= 7; i++) {
      const x = i * 0.767,
        h = Math.sqrt(1 - (x / 6.24) ** 2) * 2.36
      a.part(mat.iron, x, 4.32 + h * 0.5, z, 0.066, h, 0.153)
    }
    a.part(mat.timber, 0, 4.315, z, 12.431, 0.238, 0.361)
    a.part(mat.brass, 0, 4.44, z + 0.18, 12.44, 0.055, 0.039)
    a.part(lime, side * 5.973, 1.615, 0, 0.309, 3.23, 10.359)
    a.block(side * 5.973, 2.187, 0, 0.31, 4.374, 10.381)
    windows(a, -4.9, 4.901, side * 5.973, 3.19, 4.269, 8, true, false)
    a.part(mat.timber, side * 5.957, 4.211, 0, 0.39, 0.215, 11.05)
    a.part(mat.concrete, side * 6.154, 0.344, 0, 0.174, 0.72, 10.32)
    a.pipe(bronze, [side * 6.303, 4.35, -5.447], [side * 6.303, 4.35, 6.33], 0.117)
    a.pipe(bronze, [side * 6.288, 0, -4.966], [side * 6.288, 4.387, -4.966], 0.078)
  }
  // One solid northern wall, two recessed glass bays, a portico and an open arch.
  a.part(mat.timber, 0, 2.173, -4.953, 12.272, 4.346, 0.273)
  a.block(0, 2.173, -4.953, 12.27, 4.35, 0.273)
  for (const [x, w] of [
    [-5.578, 0.972],
    [-2.64, 0.864],
    [0.875, 1.442],
    [5.098, 2.11]
  ]) {
    a.part(lime, x, 2.155, 4.945, w, 4.31, 0.303)
    a.block(x, 2.155, 4.945, w, 4.31, 0.303)
  }
  for (const x of [-3.974, -1, 2.815]) arcade(a, x)
  for (const x of [-3.974, 2.815]) {
    windows(a, x - 1.24, x + 1.24, 4.961, 0.264, 4.27, 3)
    a.part(mat.ivory, x, 0.138, 4.98, 2.5, 0.276, 0.394)
  }
  windows(a, -2.186, 0.186, 4.965, 2.746, 4.278, 3)
  a.display(plaque('The Archive', '04', 'Education & achievements'), 0.879, 1.678, 5.249, 1.56, 0.528)
  for (const u of [-2.533, 0.659]) {
    a.prop('walllamp', u, 1.919, 5.302, 0.764)
    a.halo(u, 2.211, 5.54, 1.57, 0.53)
  }
  for (const i of [-1, 1]) {
    a.prop('planter', i * 4.96, 0.012, 5.819, 1.89)
    a.block(i * 4.96, 0.368, 5.801, 1.82, 0.736, 0.573)
    for (const j of [-1, 0, 1]) a.prop('heath', i * 4.96 + j * 0.48, 0.598, 5.803, 0.757, j * 1.2, 26)
  }
  a.finish()
  const room = interior(ctx, a)
  // The three printed folders correspond directly to records in portfolio.json.
  for (let i = 0; i < 3; i++) {
    const u = (i - 1) * 2.116
    room.part(mat.cedar, u, 2.09, -4.738, 2.092, 4.124, 0.13)
    room.part(mat.light(0xf7ba65, 1.1), u, 3.389, -4.476, 1.463, 0.026, 0.053)
    framed(room, u, 1.986, -4.612, 1.372, 1.853, folder(i, sets[i][0]))
    room.part(mat.brass, u, 0.863, -4.549, 0.532, 0.122, 0.044)
    room.halo(u, 3.378, -4.268, 1.99, 0.196)
    exhibit(ctx, room, 'archive', i + 1, 'Examine ' + sections[i].toLowerCase(), u, 1.746, -4.483, 2.68)
  }
  for (const i of [-1, 1]) {
    bookshelf(room, 4.433 * i, -4.695, 2.44, 8, 391 + i)
    for (const j of [-1, 1]) {
      const at = room.world(5.65 * i, 0, j * 1.95)
      const stack = new Assembly(ctx, 'Archive · stacks', ...at, room.yaw - pi * 0.5 * i)
      ctx.props.track(stack.root, 21)
      bookshelf(stack, 0, 0, 3.721, 7, 469 + i * 37 + j * 12)
      stack.part(mat.timber, 0, 3.037, 0.161, 3.85, 0.122, 0.53)
      stack.part(mat.light(0xf7b368), 0, 2.94, 0.392, 3.71, 0.03, 0.024)
      stack.finish(false, false)
    }
  }
  desk(room, 1.182, 0.794, 3.407, 1.287)
  room.prop('books', 0.082, 0.822, 1.065, 0.814, 0.024)
  room.prop('lamp', 2.443, 0.816, 0.639, 0.815, -1)
  room.halo(2.41, 1.382, 0.755, 1.016, 0.46)
  room.prop('book', 1.097, 0.822, 0.923, 0.843, 0.165)
  room.prop('pendulum', 0.04, 0.824, 0.552, 0.45, 0.112)
  room.prop('chair', 1.197, 0.01, 1.946, 1.194, pi - 0.162)
  room.block(1.197, 0.48, 1.946, 0.883, 0.946, 0.94)
  room.prop('sofa', -3.881, 0.011, 0.078, 2.681, pi / 2)
  room.block(-3.881, 0.504, 0.078, 1.232, 1.005, 2.722)
  room.prop('clock', 4.402, 0.004, 3.913, 2.515, -pi * 0.751)
  room.block(4.402, 1.276, 3.913, 0.712, 2.545, 0.536, -pi * 0.751)
  room.prop('palms', -4.936, 0.01, 3.728, 1.118)
  room.prop('chandelier', 0, 3.351, 0, 2.487, 0.359, 24)
  room.pipe(mat.brass, [0, 5.485, 0], [0, 6.756, 0], 0.021)
  room.halo(0, 3.859, 0, 4.273, 0.311)
  for (const u of [-2.782, 2.782]) {
    room.beam(mat.brass, [u, 6.43, -2.29], [u, 3.794, -2.29], 0.022)
    room.pipe(mat.light(), [u, 3.499, -2.29], [u, 3.838, -2.29], 0.164, 0.173, 20)
    room.halo(u, 3.635, -2.29, 2.194, 0.386)
  }
  lightFloor(
    room,
    11.667,
    9.79,
    [
      [0, 0, 7.88, 7.88],
      [2.4, 0.92, 3.782, 3.251],
      [0, -4.276, 7.46, 2.757]
    ],
    [
      [1.07, 0.821, 5.76, 2.876, 0.635],
      [1.157, 1.917, 2.411, 2.166, 0.64],
      [-3.872, 0.06, 2.253, 4.729, 0.74],
      [4.44, 3.91, 1.711, 1.613],
      [-4.94, 3.75, 1.56, 1.562],
      [-5.432, 0.19, 1.057, 15],
      [5.432, 0.19, 1.057, 15]
    ]
  )
  room.finish(false)
}
