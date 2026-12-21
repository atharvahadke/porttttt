import { Assembly, printTexture } from './craft'
import { exhibit, type SiteContext } from './architecture'
import { baseHeight, coastPath } from './plan'
import { pi } from '../engine/math'

type Row = [label: string, bearing: number]
function signText(rows: Row[]) {
  return printTexture(650, 140 * rows.length + 90, g => {
    g.fillStyle = '#242d2b'
    g.fillRect(0, 0, 650, g.canvas.height)
    g.strokeStyle = '#b6a47b'
    g.lineWidth = 2
    g.strokeRect(11, 11, 628, g.canvas.height - 22)
    g.fillStyle = '#d9b477'
    g.font = '600 23px Manrope,sans-serif'
    g.letterSpacing = '6px'
    g.fillText('LAKE VESPER', 39, 53)
    g.letterSpacing = '0px'
    for (const [i, [title, bearing]] of rows.entries()) {
      const y = 70 + i * 140
      g.strokeStyle = '#918973'
      g.beginPath()
      g.moveTo(38, y)
      g.lineTo(607, y)
      g.stroke()
      g.fillStyle = '#f7ecd2'
      g.font = '500 59px Newsreader,Georgia,serif'
      g.fillText(title, 41, y + 89, 464)
      g.save()
      g.translate(559, y + 68)
      g.rotate((bearing * pi) / 180)
      g.strokeStyle = '#d7b478'
      g.lineWidth = 6
      g.lineCap = 'round'
      g.lineJoin = 'round'
      g.beginPath()
      g.moveTo(0, 28)
      g.lineTo(0, -27)
      g.moveTo(-26, -2)
      g.lineTo(0, -29)
      g.lineTo(26, -2)
      g.stroke()
      g.restore()
    }
  })
}
export function signs(ctx: SiteContext) {
  const { mat } = ctx
  function marker(x: number, z: number, ang: number, rows: Row[], scale = 1) {
    const y = baseHeight(x, z)
    const a = new Assembly(ctx, 'Path markers', x, y, z, (ang * pi) / 180)
    const w = 1.376 * scale,
      h = (w * (140 * rows.length + 90)) / 650
    a.part(mat.timber, 0, 0.92, 0, 0.149, 1.896, 0.177)
    a.part(mat.iron, 0, 0.076, 0, 0.242, 0.236, 0.248)
    a.part(mat.zinc, 0, 0.245, 0, 0.196, 0.178, 0.214)
    a.part(mat.oak, 0, 1.589, 0.138, w + 0.086, h + 0.071, 0.114, 0, 0xffffff, 0.019)
    a.display(signText(rows), 0, 1.589, 0.2, w, h)
    a.part(mat.iron, 0, 1.624 + h * 0.5, 0.162, w + 0.105, 0.054, 0.244)
    a.part(mat.light(0xffdfad, 0.97), 0, 1.589 + h * 0.5, 0.22, w * 0.96, 0.015, 0.041)
    a.block(0, 1.589, 0.138, w + 0.038, h + 0.049, 0.12)
    a.block(0, 0.729, 0, 0.164, 1.558, 0.179)
    a.finish()
  }
  marker(
    coastPath(12.46) + 2.66,
    12.46,
    -26,
    [
      ['Lakeside House', 67],
      ['Workshop', 0],
      ['Lighthouse', 0]
    ],
    0.894
  )
  marker(2.71, -1.675, -27, [
    ['Workshop', 76],
    ['Laboratory', 76],
    ['Lighthouse', 0]
  ])
  marker(16.181, 6.841, -142, [
    ['Observatory', -72],
    ['Archive', 0],
    ['Lakeside House', 87]
  ])
  marker(21.662, -3.718, -70, [
    ['Laboratory', -42],
    ['Workshop', -108],
    ['Observatory', 73]
  ])
  marker(14.603, 21.968, -54, [
    ['Archive', 11],
    ['Observatory', -31],
    ['Hill trail', 82]
  ])
  marker(
    2.681,
    28.768,
    -102,
    [
      ['Archive', 5],
      ['Hill trail', 34]
    ],
    0.88
  )
  marker(
    coastPath(-28) + 2.531,
    -29.38,
    -20,
    [
      ['Lighthouse', -59],
      ['Hill trail', 90]
    ],
    0.92
  )
  const fixtures = new Assembly(ctx, 'Quayside relics')
  for (const [x, z] of [
    [4.818, 23.339],
    [5.185, 2.05],
    [14.688, -7.577],
    [6.276, -21.695],
    [21.811, 12.61],
    [14.665, 18.619],
    [27, 1.481],
    [30.9, 6.481],
    [22, 28.586],
    [45.048, 24.026],
    [53.68, 13.728],
    [32.365, -18.992],
    [-3.485, -26.143]
  ]) {
    const y = baseHeight(x, z)
    fixtures.prop('lantern', x, y - 0.049, z, 3.586, 0.08, 33)
    fixtures.halo(x, y + 2.981, z, 1.415, 0.594)
    fixtures.pipe(mat.light(0xffd7a2), [x, y + 2.947, z], [x, y + 3.29, z], 0.086, 0.136)
    ctx.physics.post(x, y, z, 0.138, 3.43, 'metal')
  }
  const benchX = coastPath(29.3) - 3
  exhibit(ctx, fixtures, 'home', 103, 'Read the bench engraving', benchX, 0.92, 29.3, 2.084)
  const x = coastPath(32) - 8.098,
    z = 32.49
  fixtures.part(mat.stone, x, 0.37, z, 0.592, 0.629, 0.647)
  fixtures.part(mat.brass, x, 0.684, z, 0.615, 0.038, 0.648)
  fixtures.prop('whale', x, 0.714, z, 0.923, -0.216)
  fixtures.block(x, 0.54, z, 0.628, 1.173, 0.687)
  exhibit(ctx, fixtures, 'lighthouse', 104, 'Examine the bronze whale', x, 1.074, z, 1.695)
  fixtures.finish()
}
