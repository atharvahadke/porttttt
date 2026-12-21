import { Assembly, lightFloor, interior, threshold, printTexture } from './craft'
import { desk, exhibit, framed, plaque, site, windows, type SiteContext } from './architecture'
import { byId } from './plan'
import { chart, projectsScreen } from './graphics'
import { pi, tau, type Triple } from '../engine/math'
import { profile } from '../content/profile'

function warehouseMark() {
  return printTexture(1240, 192, g => {
    g.strokeStyle = '#e1c79f'
    g.lineWidth = 3
    g.fillStyle = '#eee0c2'
    g.fillRect(0, 22, 1240, 3)
    g.font = '800 99px Manrope,sans-serif'
    g.letterSpacing = '11px'
    g.fillText('THE WORKSHOP', 12, 139, 1040)
    g.fillStyle = '#dba553'
    g.fillText('02', 1070, 139, 157)
    g.fillRect(0, 173, 1240, 2)
  })
}

function projectStand(ctx: SiteContext, parent: Assembly, number: number, u: number, v: number, angle: number) {
  const { mat } = ctx
  const project = profile.projects[number]
  const at = parent.world(u, 0, v)
  const a = new Assembly(ctx, 'Project station ' + (number + 1), ...at, parent.yaw + angle)
  ctx.props.track(a.root, 30)
  const width = number === 0 ? 4.78 : 3.23
  const h = (width * 9) / 16
  for (const dx of [-0.35, 0.35]) {
    a.part(mat.iron, width * dx, 1.87, -0.238, 0.12, 3.75, 0.168)
    a.part(mat.zinc, width * dx, 0.054, -0.24, 0.47, 0.108, 0.69)
  }
  a.part(mat.black, 0, 2.34, -0.064, width + 0.17, h + 0.17, 0.136, 0, 0xffffff, 0.032)
  a.part(mat.zinc, 0, 2.34, 0.002, width + 0.051, h + 0.051, 0.029)
  a.display(projectsScreen(project.title, number), 0, 2.34, 0.023, width, h, 0, true)
  a.part(mat.light(0x9bdfac), width * 0.469, 2.309 - h * 0.5, 0.037, 0.032, 0.01, 0.01)
  a.block(0, 1.2, -0.058, width + 0.15, 2.4, 0.39)
  desk(a, 0.06, 0.677, Math.min(width, 3.6), 0.884)
  a.prop('lamp', 1.297, 0.816, 0.434, 0.69, -0.58)
  a.prop('book', 0.541, 0.817, 0.726, 0.596, -0.19)
  a.prop('stool', -0.627, 0, 1.648, 0.921, pi + 0.23)
  a.block(-0.627, 0.445, 1.648, 0.51, 0.89, 0.48)
  a.part(mat.black, -0.497, 0.845, 0.764, 0.827, 0.053, 0.306, 0, 0xffffff, 0.017)
  for (let n = 0; n < 5; n++)
    for (let j = 0; j < (n === 4 ? 4 : 16); j++) {
      const wide = n === 4 ? 0.151 : 0.042
      a.part(mat.iron, -0.876 + (wide + 0.006) * j, 0.881, 0.66 + n * 0.05, wide, 0.023, 0.04)
    }
  for (const side of [-1, 1]) {
    a.cord(mat.black, [side * 0.77, 1.19, -0.194], [side * 1.1, 0.036, 0.163], 0.56, 0.018)
    a.part(mat.brass, side * width * 0.485, 2.33 + h / 2, 0.039, 0.05, 0.052, 0.03)
  }
  a.halo(1.23, 1.288, 0.64, 1.1, 0.36)
  exhibit(ctx, a, 'workshop', 1 + number, 'View ' + project.title, 0, 1.36, 0.717, 2.67)
  a.finish(false)
}

/** A belt-driven museum exhibit. The spokes and crank are one rotating assembly. */
function flywheel(ctx: SiteContext, room: Assembly) {
  const { mat } = ctx
  const x = 4.3,
    z = 0.68
  const green = mat.get('metal', 0x4c7469, 1.6, 0.48, 0.23),
    red = mat.get('metal', 0xb94928, 2.48, 0.68, 0.28)
  room.part(mat.concrete, x, 0.136, z, 3.06, 0.272, 1.27, 0, 0xffffff, 0.04)
  room.part(mat.iron, x, 0.29, z, 2.89, 0.076, 1.17)
  room.block(x, 1.05, z, 2.85, 2.09, 1.28)
  for (const side of [-1, 1]) {
    room.beam(green, [x + side * 0.95, 0.317, z - 0.24], [x, 1.65, z - 0.24], 0.165, 0.19)
    room.part(mat.iron, x + side * 0.97, 0.36, z - 0.24, 0.33, 0.076, 0.46)
    for (const k of [-1, 1])
      room.pipe(
        mat.zinc,
        [x + side * 0.97, 0.385, z - 0.24 + 0.152 * k],
        [x + side * 0.97, 0.444, z - 0.24 + 0.152 * k],
        0.056,
        0.056,
        6
      )
  }
  room.pipe(mat.zinc, [x, 1.576, z - 0.52], [x, 1.576, z + 0.48], 0.17, 0.17, 26)
  const pivot = room.world(x, 1.576, z + 0.075)
  const w = new Assembly(ctx, 'Rotor · Vesper works', ...pivot, room.yaw)
  ctx.props.track(w.root, 30)
  w.torus(red, 0, 0, 0, 1.076, 0.091, false)
  w.torus(mat.zinc, 0, 0, 0, 1.149, 0.028, false)
  w.torus(green, 0, 0, 0.012, 0.335, 0.051, false)
  for (let i = 0; i < 16; i++) {
    const q = (tau * i) / 16,
      X = Math.sin(q),
      Y = Math.cos(q)
    w.beam(red, [X * 0.158, Y * 0.158, 0.016], [X * 1.075, Y * 1.075, 0.016], 0.047, 0.059)
    w.pipe(mat.brass, [X * 0.988, Y * 0.988, 0.042], [X * 0.988, Y * 0.988, 0.086], 0.025, 0.025, 7)
  }
  w.pipe(mat.iron, [0, 0, -0.14], [0, 0, 0.143], 0.231, 0.231, 26)
  w.pipe(mat.brass, [0.488, 0.443, 0.016], [0.488, 0.443, 0.404], 0.055)
  w.pipe(mat.iron, [0.488, 0.443, 0.394], [0.488, 0.443, 0.632], 0.074)
  const rotor = w.finish(false)
  let previous = 0,
    omega = 0
  ctx.animated.push(t => {
    const dt = Math.min(t - previous, 0.15)
    previous = t
    omega += ((ctx.powerOn ? 1.09 : 0) - omega) * (1 - Math.exp(-3.5 * dt))
    rotor.rotation.z += omega * dt
  })
  room.display(plaque('Flywheel', '02  /  B', 'Mechanical study'), x, 0.188, z + 0.644, 0.945, 0.313, 0, true)
  exhibit(ctx, room, 'workshop', 101, 'Operate flywheel', x, 1.4, z + 0.55, 2.24)
}

export function workshop(ctx: SiteContext) {
  const p = byId('workshop'),
    a = site(ctx, p),
    { mat } = ctx
  const brick = mat.get('brick', 0xc6a796, 3.65, 0.79)
  const oxide = mat.get('metal', 0x985234, 2.75, 0.79, 0.16)
  const gate = mat.get('metal', 0x426460, 2.76, 0.63, 0.32)
  const sill = mat.concrete,
    iron = mat.iron
  a.part(mat.stone, 0, -0.423, 0, 14.38, 0.69, 10.38)
  a.part(mat.get('pavers', 0x888686), 0, -0.056, 0.57, 14.34, 0.112, 11.34)
  a.block(0, -0.138, 0.57, 14.34, 0.276, 11.34)
  threshold(a, -0.5, 6.48, 4.7)
  // Paired sliding freight doors, fanlight and metal track.
  for (const [min, max, units] of [
    [-7, -2.35, 5],
    [1.35, 7, 6]
  ]) {
    const w = max - min,
      u = (min + max) / 2
    for (const [y, h] of [
      [0.66, 1.32],
      [4.12, 1.2]
    ]) {
      a.part(brick, u, y, 5, w, h, 0.368)
      a.block(u, y, 5, w, h, 0.368)
    }
    windows(a, min + 0.22, max - 0.22, 5, 1.32, 3.52, units)
    a.part(sill, u, 1.284, 5.09, w, 0.123, 0.45)
    a.part(iron, u, 2.589, 5.076, w, 0.059, 0.12)
    for (const i of [min, max]) a.part(brick, i, 2.47, 5.07, 0.446, 4.94, 0.55)
  }
  a.part(brick, -0.5, 4.116, 5, 3.76, 1.208, 0.368)
  a.block(-0.5, 4.116, 5, 3.76, 1.208, 0.368)
  const sign = a.display(warehouseMark(), -0.5, 4.13, 5.377, 5.77, 0.892, 0, true)
  sign.material.transparent = true
  sign.material.depthWrite = false
  a.part(iron, -0.5, 3.588, 5.414, 8.84, 0.194, 0.203)
  for (const side of [-1, 1]) {
    const u = -0.5 + side * 2.8
    a.part(gate, u, 1.79, 5.377, 1.97, 3.476, 0.115)
    a.block(u, 1.79, 5.361, 1.97, 3.476, 0.172)
    for (let j = -4; j <= 4; j++) a.part(gate, u + j * 0.213, 1.762, 5.446, 0.085, 3.39, 0.048)
    for (const j of [-1, 1]) {
      a.part(iron, u + 0.917 * j, 1.79, 5.48, 0.107, 3.455, 0.093)
      a.part(iron, u, 1.79 + 1.638 * j, 5.481, 1.97, 0.103, 0.091)
      a.pipe(iron, [u + 0.683 * j, 3.58, 5.475], [u + 0.683 * j, 3.58, 5.574], 0.158, 0.158, 12)
    }
    a.beam(iron, [u - 0.9, 0.16, 5.533], [u + 0.9, 3.426, 5.533], 0.086, 0.074)
    a.part(mat.brass, u - side * 0.711, 1.27, 5.591, 0.067, 0.58, 0.073)
    a.prop('pendant', u, 2.878, 5.789, 0.653, -0.14, 23)
    a.halo(u, 2.952, 5.785, 1.35, 0.56)
  }
  a.display(
    plaque('Project studio', '02', profile.projects[0]?.title || 'Vesper Works'),
    2.395,
    1.735,
    5.649,
    1.577,
    0.529
  )
  for (const side of [-1, 1]) {
    const u = side * 7
    a.part(brick, u, 1.01, 0, 0.375, 2.02, 10)
    a.block(u, 1.01, 0, 0.375, 2.02, 10)
    windows(a, -4.95, 4.95, u, 2, 4.43, 10, true)
    a.part(iron, u, 3.584, 0, 0.19, 0.054, 10)
    a.part(iron, u, 4.606, 0, 0.435, 0.354, 10.53)
    a.part(sill, u, 2.015, 0, 0.54, 0.11, 10.23)
    for (const z of [-4.937, -1.674, 1.67, 4.938]) {
      a.part(brick, u, 2.451, z, 0.583, 4.9, 0.517)
      a.block(u, 2.451, z, 0.583, 4.9, 0.517)
      a.pipe(oxide, [u + side * 0.35, 0.064, z], [u + side * 0.35, 4.65, z], 0.091)
    }
  }
  a.part(brick, 0, 2.36, -5, 14.32, 4.73, 0.38)
  a.block(0, 2.36, -5, 14.32, 4.73, 0.38)
  // Loft roof with a continuous glazed monitor and riveted steel trusses.
  for (const side of [-1, 1]) {
    const x = side * 4.693
    const span = Math.hypot(5.666, 1.691)
    a.beam(oxide, [x - side * 2.833, 6.437, 0], [x + side * 2.833, 4.746, 0], 0.166, 11.428)
    for (let i = 0; i < 13; i++) {
      const z = -5.46 + i * 0.915
      a.beam(iron, [side * 1.93, 6.482, z], [side * 7.581, 4.815, z], 0.092, 0.083)
    }
    windows(a, -5.05, 5.05, side * 1.962, 6.37, 7.35, 8, true, false)
    for (const z of [-5, 5]) {
      const half = side === 1 ? 1 : -1
      for (let j = 0; j < 18; j++) {
        const h = 1.702 - j * 0.094
        a.part(brick, (2.06 + j * 0.281) * half, 4.69 + h / 2, z, 0.287, h, 0.237)
      }
      a.beam(mat.black, [side * 1.935, 6.47, z * 1.043], [side * 7.55, 4.764, z * 1.043], 0.307, 0.449)
    }
    a.part(iron, side * 6.826, 4.19, 0, 0.284, 0.216, 10.424)
    a.part(oxide, side * 6.62, 3.98, 0, 0.248, 0.15, 10.412)
    a.pipe(oxide, [side * 7.37, 4.69, -5.68], [side * 7.37, 4.69, 5.68], 0.123)
    a.block(side * 4.72, 5.1, 0, 5.46, 0.408, 10.48)
  }
  for (const z of [-5.036, 5.036]) {
    windows(a, -1.998, 1.998, z, 4.713, 7.37, 5, false, false)
    a.part(iron, 0, 6.19, z, 4.24, 0.128, 0.169)
  }
  a.part(iron, 0, 7.396, 0, 4.566, 0.18, 11.29)
  a.block(0, 7.396, 0, 4.566, 0.18, 11.29)
  for (let i = 0; i < 5; i++) {
    const z = -4.916 + i * 2.458
    a.part(iron, 0, 4.599, z, 13.97, 0.132, 0.133)
    for (const side of [-1, 1]) {
      a.beam(iron, [side * 6.96, 4.58, z], [side * 1.968, 6.243, z], 0.12, 0.119)
      a.beam(iron, [0, 4.58, z], [side * 1.968, 6.243, z], 0.092, 0.105)
      a.beam(iron, [side * 4.468, 4.58, z], [side * 1.968, 6.243, z], 0.092, 0.105)
      a.beam(iron, [side * 4.468, 4.58, z], [side * 4.468, 5.412, z], 0.092, 0.105)
    }
  }
  a.pipe(brick, [5.72, 0.07, -4.09], [5.72, 9.47, -4.09], 0.712, 0.48, 26)
  for (const y of [7.57, 9.42]) a.pipe(iron, [5.72, y, -4.09], [5.72, y + 0.162, -4.09], 0.579, 0.579, 24)
  a.block(5.72, 2.13, -4.09, 1.48, 4.26, 1.46)
  a.finish()
  const room = interior(ctx, a)
  // Travelling crane and warm lamps over the three work bays.
  const yellow = mat.get('metal', 0xdb9b46, 2.87, 0.61, 0.13)
  room.part(yellow, 0, 4.073, 1.984, 13.36, 0.443, 0.365)
  for (const y of [3.854, 4.303]) room.part(iron, 0, y, 1.984, 13.36, 0.047, 0.521)
  room.part(iron, 4.27, 3.776, 1.984, 1.12, 0.29, 0.626)
  for (const u of [4.09, 4.44]) room.pipe(iron, [u, 3.78, 1.984], [u, 3.03, 1.984], 0.018, 0.018, 7)
  room.pipe(yellow, [4.271, 3.02, 1.847], [4.271, 3.02, 2.123], 0.224, 0.224, 24)
  room.torus(mat.brass, 4.27, 2.723, 1.984, 0.132, 0.035, false)
  for (const u of [-4.81, 0, 4.83])
    for (const v of [-2.42, 2.47]) {
      room.prop('pendant', u, 3.347, v, 1.216, 0)
      room.pipe(mat.light(0xffd08a), [u, 3.337, v], [u, 3.374, v], 0.192, 0.197)
      room.halo(u, 3.338, v, 1.96, 0.45)
    }
  const first = profile.projects[0]
  if (first) projectStand(ctx, room, 0, -0.46, -3.952, 0)
  const stations: Triple[] = [
    [-5.937, -2.497, pi / 2],
    [-5.937, 1.982, pi / 2],
    [5.943, -1.967, -pi / 2],
    [4.076, 4.54, pi]
  ]
  for (let i = 0; i < stations.length; i++) {
    const [x, z, yaw] = stations[i]
    if (profile.projects[i + 1]) {
      projectStand(ctx, room, i + 1, x, z, yaw)
    } else if (i === 0) {
      framed(
        room,
        -6.769,
        2.386,
        -2.21,
        3.12,
        1.94,
        chart('Transmission', '02    /    VESPER WORKS    ·    DRAWING OFFICE', 'press'),
        pi / 2
      )
      const [u, v] = [-5.92, -2.256]
      room.part(mat.oak, u, 0.793, v, 0.949, 0.108, 3.151)
      for (const j of [-1, 1]) room.part(gate, u, 0.38, v + j * 1.119, 0.736, 0.742, 0.768)
      room.block(u, 0.416, v, 0.949, 0.844, 3.157)
      room.prop('tools', u, 0.856, v - 0.56, 0.882, pi * 0.438)
      room.prop('lamp', u - 0.281, 0.86, v + 0.972, 0.834, pi * 0.612)
      room.prop('book', u + 0.106, 0.857, v + 0.278, 0.644, 0.87)
    } else if (i === 1) {
      room.prop('shelf', -6.331, 0, 1.527, 2.317, pi * 0.5)
      room.block(-6.278, 1.157, 1.547, 0.6, 2.31, 1.19)
      for (let j = 0; j < 3; j++) room.prop('crate', -6.331, 0.079 + j * 0.532, 1.46, 0.849, pi * 0.513)
      room.prop('box', -5.556, 0.008, 2.41, 0.718, 0.182)
      room.prop('tools', -5.591, 0.614, 2.423, 0.697, 0.39)
      room.prop('sconce', -6.64, 1.006, 3.547, 0.996, pi * 0.5)
    } else if (i === 2) {
      room.prop('shelf', 6.266, 0.019, -1.903, 2.478, -pi * 0.5)
      room.block(6.266, 1.231, -1.903, 0.672, 2.478, 1.258)
      for (let j = 0; j < 3; j++) room.prop('box', 6.256, 0.11 + j * 0.564, -1.831, 0.524, -pi * 0.5)
    } else {
      room.prop('crate', 3.72, 0, 3.95, 1.223, 0.16)
      room.prop('crate', 3.95, 0.639, 3.98, 0.86, -0.245)
      room.prop('plant', 5.935, 0, 3.787, 2.18)
      room.block(3.72, 0.534, 3.95, 1.32, 1.068, 0.85, 0.16)
    }
  }
  flywheel(ctx, room)
  lightFloor(
    room,
    13.713,
    9.814,
    [
      [-1, -1.81, 5.73, 4.16],
      [4, 1.22, 5.83, 5.21],
      [-4.1, 2.43, 4.93, 4.29]
    ],
    [
      [-0.4, -3.3, 5.57, 2.63],
      [-1, -2.24, 1.53, 1.4],
      [4.32, 0.67, 4.52, 2.41, 0.83],
      [-6, -2, 3.24, 4.69],
      [-5.9, 1.995, 2.43, 4.37],
      [6.12, -2.18, 2.75, 3.29],
      [3.84, 3.74, 2.36, 2.23]
    ]
  )
  room.finish(false)
}
