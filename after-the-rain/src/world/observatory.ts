import { notes } from './paper'
import * as T from 'three'
import { Assembly, interior, lightFloor } from './craft'
import { desk, exhibit, framed, plaque, site, type SiteContext } from './architecture'
import { RISE, byId } from './plan'
import { pi, tau, type Triple } from '../engine/math'
import { chart } from './graphics'

export function steps(ctx: SiteContext) {
  const a = new Assembly(ctx, 'Observatory steps'),
    { mat, physics } = ctx
  const step = 9 / 40,
    dh = RISE / 40
  // A smooth collision ramp carries the capsule and camera. The shoe IK
  // resolves the tread under each foot rather than snapping the torso.
  physics.ground(
    new Float32Array([
      33,
      0,
      2.1,
      39,
      4.8,
      2.1,
      33,
      0,
      5.9,
      39,
      4.8,
      5.9,
      42,
      RISE + 0.14,
      2.1,
      42,
      RISE + 0.14,
      5.9
    ]),
    new Uint32Array([0, 2, 1, 2, 3, 1, 1, 3, 4, 3, 5, 4])
  )
  for (let i = 0; i < 40; i++) {
    const x = 33 + (i + 0.5) * step,
      y = (i + 1) * dh
    a.part(i % 4 ? mat.concrete : mat.stone, x, y - 0.164, 4, step + 0.009, 0.327, 3.887)
    a.part(mat.get('granite', 0xbab6a7), x - 0.017, y - 0.023, 4, step + 0.04, 0.048, 3.915)
    a.part(mat.brass, x - 0.118, y + 0.001, 4, 0.015, 0.003, 3.583)
    for (const j of [-1, 1]) {
      const z = 4 + 1.86 * j
      if (i % 4 === 0 || i === 39) {
        a.part(mat.iron, x, y + 0.427, z, 0.076, 0.924, 0.081)
        a.part(mat.zinc, x, y + 0.013, z, 0.172, 0.039, 0.163)
      }
      if (i % 8 === 3) {
        a.part(mat.iron, x, y + 0.032, z - 0.144 * j, 0.208, 0.085, 0.178)
        a.part(mat.light(0xffd494), x - 0.106, y + 0.032, z - 0.144 * j, 0.011, 0.052, 0.139)
        a.halo(x - 0.114, y + 0.044, z - 0.144 * j, 0.781, 0.34)
      }
      a.block(x, y + 0.159, z, 0.246, 1.349, 0.161)
    }
  }
  for (const side of [-1, 1]) {
    const z = 4 + side * 1.86
    a.beam(mat.stone, [32.861, -0.142, z], [42.128, 7.268, z], 0.213, 0.2)
    a.pipe(mat.oak, [32.868, 0.847, z], [42.106, 8.247, z], 0.063)
    for (const y of [0.314, 0.547, 0.752])
      a.pipe(mat.zinc, [33.11, y, z], [41.892, y + 7.021, z], 0.016, 0.016, 7)
  }
  a.finish()
}
function telescope(ctx: SiteContext, room: Assembly) {
  const { mat } = ctx
  const x = 0.54,
    z = 0.1
  const enamel = mat.get('solid', 0xd9cfaf, 1, 0.34, 0.32)
  const body = mat.get('alloy', 0x365052, 2, 0.43, 0.64)
  const lens = mat.get('alloy', 0x5c97a0, 1, 0.102, 0.78)
  const q = 0.289,
    s = 0.279
  const at = (t: number, offset = 0, dy = 0): Triple => [
    x + Math.sin(q) * Math.cos(s) * t + Math.cos(q) * offset,
    1.986 + Math.sin(s) * t + dy,
    z + Math.cos(s) * Math.cos(q) * t - Math.sin(q) * offset
  ]
  // Concentric brass and enamel sleeves, draw tube, lens cell and finder.
  for (const [lo, hi, radius, end, m] of [
    [-1.98, -1.787, 0.066, 0.074, mat.black],
    [-1.789, -1.565, 0.092, 0.102, mat.brass],
    [-1.568, -1.238, 0.156, 0.156, body],
    [-1.251, -0.935, 0.184, 0.265, mat.iron],
    [-0.951, 0.945, 0.264, 0.297, enamel],
    [0.941, 1.23, 0.307, 0.331, mat.brass],
    [1.22, 1.79, 0.341, 0.387, body],
    [1.781, 1.846, 0.392, 0.392, mat.brass],
    [1.85, 1.858, 0.356, 0.356, lens]
  ] as const)
    room.pipe(m, at(lo), at(hi), radius, end, 44)
  for (const t of [-0.883, -0.41, 0.028, 0.388, 0.864, 1.273, 1.716]) {
    const radius = t > 1.2 ? 0.373 : t > 0 ? 0.307 : 0.289
    room.pipe(mat.iron, at(t), at(t + 0.051), radius, radius, 38)
  }
  room.pipe(body, at(-1.22, 0.18, 0.37), at(0.15, 0.18, 0.37), 0.071, 0.096, 18)
  room.pipe(mat.brass, at(-0.16, 0.18, 0.37), at(0.168, 0.18, 0.37), 0.105, 0.111, 24)
  for (const t of [-0.82, -0.226]) room.beam(mat.brass, at(t, 0.18, 0.15), at(t, 0.18, 0.37), 0.068)
  room.pipe(mat.zinc, at(0, -0.697), at(0, 0.697), 0.133, 0.133, 24)
  room.pipe(mat.concrete, [x, 0.011, z], [x, 0.203, z], 1.08, 1.078, 48)
  room.pipe(mat.iron, [x, 0.185, z], [x, 0.318, z], 0.809, 0.805, 48)
  room.pipe(body, [x, 0.303, z], [x, 1.279, z], 0.526, 0.376, 42)
  room.pipe(mat.brass, [x, 1.177, z], [x, 1.278, z], 0.492, 0.492, 42)
  room.pipe(mat.iron, [x, 1.286, z], [x, 1.395, z], 0.665, 0.658, 36)
  for (let i = 0; i < 32; i++) {
    const theta = (tau * i) / 32
    const u = x + Math.cos(theta) * 0.732,
      v = z + Math.sin(theta) * 0.732
    room.pipe(mat.zinc, [u, 0.319, v], [u, 0.351, v], 0.037, 0.037, 6)
  }
  for (const side of [-1, 1]) {
    room.beam(mat.iron, at(0, side * 0.48, -0.761), at(0, side * 0.51), 0.219, 0.321)
    room.pipe(mat.iron, at(0, side * 0.412), at(0, side * 0.637), 0.251, 0.251, 26)
    room.pipe(mat.brass, at(0, side * 0.637), at(0, side * 0.715), 0.217, 0.216, 28)
    room.pipe(mat.iron, at(0, side * 0.701), at(0, side * 0.761), 0.108, 0.101, 18)
  }
  room.cord(mat.black, at(-1.122, 0.114, -0.073), [x + 0.471, 0.68, z - 0.236], 0.997, 0.025)
  room.block(x, 0.932, z, 1.951, 1.86, 1.956)
  room.block(x, 2.002, z, 1.025, 0.556, 3.766, q)
  exhibit(ctx, room, 'observatory', 1, 'Look through telescope', x + 0.137, 1.713, z + 0.39, 2.927)
}

export function observatory(ctx: SiteContext) {
  const p = byId('observatory'),
    a = site(ctx, p),
    { mat } = ctx
  const copper = mat.get('metal', 0x87a795, 3.79, 0.61, 0.49)
  const rib = mat.get('alloy', 0x4b5a56, 1, 0.39, 0.55)
  const steel = mat.get('metal', 0x656f72, 2.72, 0.63, 0.36)
  const light = mat.light(0xf5cf9c, 1.32)
  // Cantilevered, stone-backed west deck.
  a.part(mat.stone, 0, -0.691, -0.066, 12.671, 1.096, 9.964)
  a.part(mat.concrete, 0, -0.119, -0.074, 12.923, 0.156, 10.126)
  a.part(mat.oak, 0, -0.039, -0.059, 12.893, 0.078, 10.118)
  a.block(0, -0.258, -0.066, 12.891, 0.516, 10.132, 0, 'timber')
  for (const side of [-1, 1]) {
    const x = side * 6.302
    for (let i = -3; i <= 3; i++) a.part(mat.iron, x, 0.507, i * 1.569, 0.085, 1.015, 0.082)
    for (const y of [0.285, 0.646, 1.016]) {
      a.part(y === 1.016 ? mat.oak : mat.iron, x, y, 0.012, 0.094, y === 1.016 ? 0.084 : 0.04, 9.589)
      a.part(y === 1.016 ? mat.oak : mat.iron, side * 4.123, y, 4.74, 4.492, y === 1.016 ? 0.084 : 0.04, 0.094)
    }
    for (const u of [1.931, 3.376, 4.842]) a.part(mat.iron, side * u, 0.507, 4.74, 0.083, 1.015, 0.079)
    a.block(side * 4.138, 0.535, 4.74, 4.494, 1.07, 0.094)
    a.block(x, 0.517, 0.067, 0.093, 1.05, 9.536)
  }
  const wallRadius = 4.015
  for (let i = 0; i < 32; i++) {
    const q = (i * tau) / 32,
      s = Math.sin(q),
      c = Math.cos(q)
    const x = s * wallRadius,
      z = c * wallRadius
    const window = i < 8 || i > 24
    if (i > 1 && i < 31) {
      a.block(x, 1.802, z, 0.841, 3.59, 0.226, q)
      if (window) {
        a.part(mat.concrete, x, 0.326, z, 0.819, 0.652, 0.245, q)
        a.part(mat.glass, x, 1.978, z, 0.823, 2.663, 0.033, q)
        a.part(mat.zinc, x, 1.279, z, 0.815, 0.051, 0.14, q)
        a.part(mat.zinc, x, 2.774, z, 0.815, 0.037, 0.125, q)
        a.part(mat.iron, x, 0.691, z, 0.856, 0.113, 0.239, q)
        a.part(mat.iron, x + 0.395 * c, 1.997, z - 0.395 * s, 0.05, 2.612, 0.115, q)
      } else {
        a.part(mat.concrete, x, 1.638, z, 0.835, 3.276, 0.249, q)
        if (i % 2 === 0) a.part(rib, x + s * 0.139, 1.63, z + c * 0.139, 0.049, 3.261, 0.064, q)
      }
    } else {
      a.part(mat.iron, x, 3.025, z, 0.86, 0.56, 0.177, q)
      a.block(x, 3.025, z, 0.86, 0.56, 0.178, q)
    }
    a.part(steel, x, 3.445, z, 0.842, 0.306, 0.401, q)
    a.part(light, x * 1.024, 3.269, z * 1.024, 0.844, 0.038, 0.101, q)
  }
  for (const side of [-1, 1]) {
    const u = side * 1.182
    a.part(mat.iron, u, 1.586, 3.855, 0.22, 3.145, 0.331)
    a.part(light, u, 1.684, 4.04, 0.045, 1.804, 0.044)
    a.halo(u, 2.113, 4.106, 1.571, 0.324)
  }
  a.display(plaque('The Observatory', '05', 'Aspirations'), 0, 3.042, 4.136, 2.236, 0.764)
  a.torus(rib, 0, 3.591, 0, 4.078, 0.128)
  a.torus(steel, 0, 3.733, 0, 4.087, 0.118)
  // Weathered meridian dome, two sliding shutters and standing seams.
  const dome = new T.SphereGeometry(4.095, 52, 21, 0, tau, 0, pi / 2)
  dome.scale(1, 0.917, 1)
  a.add(copper, dome, 0, 3.746, 0, undefined, 0xffffff, false)
  const inner = new T.SphereGeometry(4.066, 42, 17, 0, tau, 0, pi / 2)
  inner.scale(-1, 0.914, 1)
  a.add(mat.slate, inner, 0, 3.739, 0, undefined, 0xffffff, false)
  for (let i = 0; i < 24; i++) {
    const q = (tau * i) / 24
    const nodes = []
    for (let j = 0; j <= 13; j++) {
      const t = (j * pi) / 26
      nodes.push(
        new T.Vector3(
          Math.sin(q) * Math.cos(t) * 4.101,
          3.741 + 3.761 * Math.sin(t),
          Math.cos(q) * Math.cos(t) * 4.101
        )
      )
    }
    a.add(rib, new T.TubeGeometry(new T.CatmullRomCurve3(nodes), 14, 0.044, 5, false), 0, 0, 0)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 26; i++) {
      const q = (i * pi) / 26,
        t = q + pi / 26
      const at = (v: number, u: number): Triple => [side * u, 3.739 + Math.sin(v) * 3.935, Math.cos(v) * 4.233]
      a.beam(steel, at(q, 0.537), at(t, 0.537), 1.023, 0.134)
      a.beam(mat.zinc, at(q, 1.041), at(t, 1.041), 0.107, 0.202)
    }
  }
  a.pipe(mat.zinc, [0, 7.515, 0], [0, 8.59, 0], 0.045, 0.032)
  a.pipe(mat.light(0xff7540), [0, 8.59, 0], [0, 8.731, 0], 0.066, 0.047)
  // Guard the orbit arm inside the drum under the shutter rails.
  a.block(0, 3.93, 0, 8.028, 0.288, 8.154)
  a.finish()
  const room = interior(ctx, a)
  telescope(ctx, room)
  desk(room, -0.011, -3.097, 3.344, 0.782)
  notes(room, 0.212, 0.817, -2.962, 0.095, 5)
  room.prop('lamp', 1.157, 0.817, -3.233, 0.772, -1.049)
  room.prop('optics', -0.961, 0.818, -3.059, 0.468, 0.298)
  room.prop('stool', -1.143, 0.008, -1.981, 1.021, -0.467)
  room.block(-1.143, 0.46, -1.981, 0.508, 0.936, 0.556)
  room.halo(1.127, 1.243, -3.026, 1.363, 0.289)
  framed(
    room,
    0.014,
    1.926,
    -3.591,
    2.765,
    1.734,
    chart('The western sky', '05    /    OBSERVATION LOG', 'sky')
  )
  exhibit(ctx, room, 'observatory', 2, 'Read observation log', 0.26, 1.25, -3.011, 2.18)
  for (const i of [-1, 1]) {
    const x = i * 3.52
    room.part(mat.iron, x, 1.669, -0.7, 0.184, 3.362, 0.15, 0.13)
    room.pipe(light, [x, 1.14, -0.659], [x, 2.57, -0.659], 0.066)
    room.halo(x, 1.91, -0.659, 2.361, 0.352)
  }
  room.prop('crate', 2.822, 0, -1.476, 1.273, -pi * 0.277)
  room.block(2.822, 0.326, -1.476, 1.273, 0.652, 0.74, -pi * 0.277)
  lightFloor(
    room,
    7.831,
    7.831,
    [[1, -3, 2.807, 3.385]],
    [
      [0.55, 0.108, 4.315, 4.243, 0.77],
      [0, -2.987, 4.39, 2.153],
      [-1.125, -1.982, 1.218, 1.286]
    ],
    0,
    0,
    true
  )
  room.finish(false)
  exhibit(ctx, a, 'observatory', 102, 'Take in the view', -4.379, 1.237, 4.559, 2.3)
}
