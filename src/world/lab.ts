import { Assembly, interior, lightFloor, threshold, printTexture } from './craft'
import { exhibit, framed, plaque, site, windows, type SiteContext } from './architecture'
import { byId } from './plan'
import { pi } from '../engine/math'
import { chart } from './graphics'
import { profile } from '../content/profile'

function worktop(room: Assembly, x: number, z: number, length: number, angle = 0) {
  const { ctx } = room,
    { mat } = ctx
  const a = new Assembly(ctx, 'Enamel bench', ...room.world(x, 0, z), room.yaw + angle)
  ctx.props.track(a.root, 25)
  const sage = mat.get('solid', 0x52645f, 2, 0.48, 0.22)
  a.part(mat.iron, 0, 0.065, 0, length - 0.18, 0.13, 0.769)
  a.part(sage, 0, 0.494, 0, length - 0.067, 0.756, 0.86)
  a.part(mat.get('granite', 0xdfded0), 0, 0.913, 0, length, 0.082, 0.98, 0, 0xffffff, 0.018)
  const n = Math.ceil(length / 0.781)
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5 - n * 0.5) * (length - 0.12)) / n
    const width = (length - 0.12) / n - 0.015
    for (const j of [0, 1, 2]) {
      const y = 0.259 + j * 0.234
      a.part(sage, u, y, 0.44, width, 0.223, 0.067)
      a.part(mat.zinc, u, y + 0.06, 0.488, width * 0.46, 0.036, 0.047)
    }
  }
  a.block(0, 0.477, 0, length, 0.959, 0.98)
  a.finish(false)
  return a
}
function chipPlot() {
  return printTexture(800, 512, g => {
    g.fillStyle = '#153033'
    g.fillRect(0, 0, 800, 512)
    g.fillStyle = '#eff5ee'
    g.font = '500 38px Manrope,sans-serif'
    g.fillText('Signal analysis', 34, 68)
    g.fillStyle = '#c0cecb'
    g.font = '600 18px Manrope,sans-serif'
    g.fillText('03    /    COMPUTING', 571, 68)
    g.lineWidth = 1
    g.strokeStyle = '#96b8bb39'
    for (let i = 0; i <= 17; i++) g.strokeRect(33 + i * 40, 109, 40, 352)
    for (let i = 0; i <= 7; i++) g.strokeRect(33, 109 + i * 44, 720, 44)
    for (const [n, color] of ['#9bb2af', '#e2b574', '#c3dbea'].entries()) {
      g.strokeStyle = color
      g.lineWidth = 3
      g.beginPath()
      for (let i = 0; i < 720; i++)
        g.lineTo(
          33 + i,
          292 +
            (Math.sin(i * 0.016 + n * 0.78) + Math.sin(i * 0.008 - 0.2) * 0.62) * (65 + n * 8) +
            Math.sin(i * 0.25) * 3
        )
      g.stroke()
    }
  })
}
function meter(room: Assembly, u: number, y: number, v: number) {
  const { mat } = room.ctx
  room.pipe(mat.iron, [u, y, v], [u, y, v + 0.07], 0.116, 0.116, 22)
  room.pipe(mat.light(0xece4ce, 0.875), [u, y, v + 0.069], [u, y, v + 0.077], 0.097, 0.097, 22)
  for (let j = 0; j <= 10; j++) {
    const q = j * pi * 0.145 - 0.71 * pi,
      s = Math.sin(q),
      c = Math.cos(q)
    room.beam(
      mat.black,
      [u + s * 0.068, y + c * 0.068, v + 0.079],
      [u + s * 0.088, y + c * 0.088, v + 0.079],
      0.007
    )
  }
  room.beam(
    mat.get('solid', 0xb6411c),
    [u - 0.022, y - 0.01, v + 0.086],
    [u + 0.05, y + 0.055, v + 0.086],
    0.011
  )
}

export function laboratory(ctx: SiteContext) {
  const a = site(ctx, byId('lab')),
    { mat } = ctx
  const white = mat.get('concrete', 0xd3d5cb, 4.73, 0.86)
  const bronze = mat.get('alloy', 0x969588, 1, 0.37, 0.65)
  const dark = mat.get('metal', 0x43504b, 2.1, 0.62, 0.31)
  const ice = mat.light(0xf9f0d5, 1.27)
  // Set the front colonnade back under a chamfered concrete canopy.
  a.part(mat.concrete, 0, -0.376, 0.54, 12.55, 0.616, 10.59, 0, 0xffffff, 0.044)
  a.part(mat.get('granite', 0xe6e4dc, 4), 0, -0.056, 0.54, 12.45, 0.112, 10.46)
  a.block(0, -0.13, 0.54, 12.47, 0.26, 10.46)
  threshold(a, 1.4, 6.01, 3.6)
  a.part(white, 0, 2.232, -4.372, 12.2, 4.56, 0.283)
  a.block(0, 2.232, -4.372, 12.2, 4.56, 0.283)
  windows(a, -5.947, 0.119, 4.441, 0.175, 4.4, 5)
  windows(a, 2.646, 5.924, 4.441, 0.175, 4.4, 3)
  windows(a, 0.106, 2.655, 4.441, 2.91, 4.45, 2)
  for (const i of [-1, 1]) {
    const u = 5.954 * i
    windows(a, -4.36, 4.45, u, 1.105, 4.45, 7, true)
    a.part(white, u, 0.511, 0, 0.251, 1.19, 9.06)
    a.block(u, 0.511, 0, 0.251, 1.19, 9.06)
    a.part(mat.iron, u, 2.924, 0, 0.158, 0.075, 9.07)
    a.part(white, u, 4.576, 0.366, 0.49, 0.685, 10.84)
    a.part(bronze, u * 1.027, 4.326, 0.307, 0.092, 0.086, 10.744)
    for (const z of [-3.58, -1.29, 1, 3.29, 5.54]) {
      a.beam(white, [u, 0.03, z], [u * 0.938, 4.44, z - 0.45], 0.271, 0.322)
      a.block(u * 0.98, 2.19, z - 0.215, 0.349, 4.38, 0.52)
    }
    const door = 1.383 + i * 1.266
    a.part(bronze, door, 1.452, 4.5, 0.127, 2.904, 0.267)
    a.part(mat.iron, door + i * 0.24, 1.32, 4.54, 0.038, 1.34, 0.041)
    a.part(ice, door + i * 0.107, 1.96, 4.653, 0.031, 1.77, 0.057)
  }
  a.part(bronze, 0, 2.914, 4.474, 11.938, 0.115, 0.253)
  a.part(white, 0, 4.573, 0.329, 12.44, 0.348, 10.773, 0, 0xffffff, 0.084)
  a.part(mat.iron, 0, 4.846, 0.329, 12.66, 0.213, 10.865)
  a.part(mat.zinc, 0, 4.958, 0.329, 12.74, 0.043, 10.939)
  a.part(ice, 0, 4.37, 5.497, 11.89, 0.072, 0.047)
  a.block(0, 4.689, 0.329, 12.54, 0.517, 10.913)
  for (let j = 0; j < 19; j++) {
    const u = -5.45 + j * 0.242
    a.part(bronze, u, 2.19, 4.722, 0.05, 4.31, 0.515, 0.652)
    a.part(mat.iron, u, 0.154, 4.551, 0.152, 0.13, 0.318)
  }
  a.part(white, -2.684, 1.654, 5.151, 3.047, 1.124, 0.19)
  a.display(plaque('The Laboratory', '03', 'Skills'), -2.684, 1.654, 5.253, 2.919, 0.982)
  // Rooftop exchange units with cooling fins, service lines and vent cowls.
  for (const i of [-1, 1]) {
    const x = 3.312 * i
    a.part(dark, x, 5.078, -2.38, 3.76, 0.29, 2.21)
    a.part(white, x, 5.729, -2.38, 3.46, 1.25, 1.948)
    for (let j = 0; j < 8; j++) a.part(mat.zinc, x, 5.311 + j * 0.132, -1.38, 3.21, 0.067, 0.113)
    for (const dx of [-0.811, 0.811]) {
      a.pipe(mat.iron, [x + dx, 6.273, -2.38], [x + dx, 6.53, -2.38], 0.629, 0.629, 26)
      a.torus(bronze, x + dx, 6.518, -2.38, 0.613, 0.044)
    }
    for (const z of [-1.978, -2.471, -2.967]) a.pipe(bronze, [x, 5.508, z], [0, 5.508, z], 0.121)
  }
  a.finish()
  const room = interior(ctx, a)
  // Suspended services and pendant LEDs.
  for (const u of [-4.284, -0.54, 3.744]) {
    room.pipe(bronze, [u, 4.082, -4.34], [u, 4.082, 4.32], 0.222, 0.222, 22)
    for (let j = 0; j < 8; j++) {
      const z = -3.93 + j * 1.115
      room.pipe(mat.iron, [u, 4.082, z], [u, 4.082, z + 0.047], 0.24, 0.24, 20)
    }
    for (const v of [-2.01, 1.963]) {
      for (const j of [-1, 1]) room.pipe(mat.iron, [u, 3.277, v + j * 1.175], [u, 4.188, v + j * 1.175], 0.012)
      room.part(bronze, u, 3.267, v, 0.296, 0.121, 2.894)
      room.part(ice, u, 3.199, v, 0.258, 0.027, 2.85)
      room.halo(u, 3.194, v, 2.16, 0.18, 0xffefcc)
    }
  }
  // A computing bench with two angled screens.
  worktop(room, 2.583, -3.526, 4.58)
  const data = chipPlot()
  for (const j of [-1, 1]) {
    const u = 2.583 + j * 0.807
    const q = j * -0.158
    room.part(mat.black, u, 1.005, -3.614, 0.506, 0.062, 0.33)
    room.part(mat.zinc, u, 1.291, -3.627, 0.072, 0.587, 0.083)
    room.part(mat.black, u, 1.592, -3.544, 1.553, 1.041, 0.084, q)
    room.display(
      j === 1 ? data : chart('Transfer', '03     /     SYSTEMS', 'science'),
      u + Math.sin(q) * 0.055,
      1.592,
      -3.544 + Math.cos(q) * 0.055,
      1.51,
      0.98,
      q,
      true
    )
  }
  room.part(mat.black, 2.34, 0.999, -3.231, 1.01, 0.039, 0.238)
  room.prop('stool', 2.377, 0, -2.286, 1.04, pi)
  room.block(2.377, 0.46, -2.286, 0.53, 0.92, 0.584)
  room.prop('book', 4.35, 0.965, -3.472, 0.547, 0.221)
  exhibit(
    ctx,
    room,
    'lab',
    1,
    'Explore ' + (profile.skills[0]?.category.toLowerCase() || 'the computing bench'),
    2.783,
    1.54,
    -3.495,
    2.86
  )
  // Enclosed display, worktop and glassware. No experimental procedures.
  worktop(room, -2.812, -3.52, 4.877)
  const x = -2.892
  room.part(mat.iron, x, 2.849, -3.525, 4.798, 0.345, 1.127)
  room.part(ice, x, 2.669, -3.44, 4.43, 0.022, 0.19)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) room.part(bronze, x + 2.294 * i, 1.827, -3.519 + j * 0.466, 0.081, 1.732, 0.081)
  room.part(mat.glass, x, 2.072, -3.046, 4.52, 1.134, 0.028)
  room.part(mat.zinc, x, 1.494, -3.036, 4.566, 0.061, 0.076)
  room.prop('flasks', -2.608, 0.957, -3.523, 1.93)
  room.prop('flasks', -4.451, 0.957, -3.601, 1.043, pi)
  room.halo(-2.896, 2.582, -3.432, 2.27, 0.245, 0xe1f0db)
  room.pipe(mat.zinc, [x, 3, -3.713], [x, 4.42, -3.713], 0.293, 0.293, 20)
  for (const u of [-3.169, -2.854, -2.54]) meter(room, u, 2.856, -2.955)
  framed(room, x, 1.892, -4.141, 2.21, 1.383, chart('Flow', '03     /     CHEMICAL ENGINEERING', 'science'))
  exhibit(ctx, room, 'lab', 2, 'Study the glassware', -2.411, 1.328, -3.179, 2.493)
  worktop(room, -2.463, 1.488, 4.831, pi)
  for (const u of [-4.062, -0.864]) {
    room.prop('microscope', u, 0.96, 1.397, 0.814, u < -1 ? 2.782 : 3.45)
    room.prop('stool', u, 0, 0.273, 0.919, 0.2)
    room.block(u, 0.429, 0.273, 0.501, 0.896, 0.551)
  }
  room.prop('book', -2.407, 0.962, 1.315, 0.753, pi - 0.129)
  room.prop('lamp', -2.805, 0.955, 1.789, 0.773, pi - 0.61)
  room.halo(-2.706, 1.505, 1.485, 1.276, 0.319)
  exhibit(ctx, room, 'lab', 3, 'Use microscope', -2.236, 1.283, 1.26, 2.796)
  room.prop('plant', 5.237, 0, 3.515, 1.745)
  room.prop('plant', -5.276, 0, 3.569, 2.274)
  room.part(dark, 5.521, 0.63, -0.139, 0.554, 1.26, 3.168)
  room.block(5.521, 0.63, -0.139, 0.554, 1.26, 3.168)
  room.prop('books', 5.514, 1.267, -0.313, 0.967, -pi / 2)
  room.prop('tools', 5.511, 1.271, 0.794, 0.732, -pi / 2)
  lightFloor(
    room,
    11.813,
    8.623,
    [
      [-2.77, -2.38, 5.19, 4.29],
      [3, -2.02, 5, 5],
      [-3.79, 1.471, 5.3, 3.3]
    ],
    [
      [-2.82, -3.38, 8.36, 2.33, 0.69],
      [2.52, -3.33, 7.42, 2.319, 0.61],
      [-2.438, 1.465, 7.46, 2.261, 0.79],
      [2.37, -2.212, 1.852, 1.34],
      [-4.1, 0.21, 1.21, 1.32],
      [-0.87, 0.24, 1.42, 1.24],
      [5.32, -0.13, 1.71, 5.552]
    ]
  )
  room.finish(false)
}
