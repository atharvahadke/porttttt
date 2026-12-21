import * as T from 'three'
import { pi, random } from '../engine/math'
import { type Assembly, printTexture } from './craft'
import { profile } from '../content/profile'

type Pen = CanvasRenderingContext2D

function fibre(g: Pen, seed: number, contrast: number) {
  const rand = random(seed)
  const { width: w, height: h } = g.canvas
  const image = g.getImageData(0, 0, w, h)
  for (let n = 0; n < image.data.length; n += 4) {
    const d = (rand() - 0.5) * contrast
    image.data[n] += d
    image.data[n + 1] += d
    image.data[n + 2] += d
  }
  g.putImageData(image, 0, 0)
}

const titles = [
  'BOTANY',
  'Design Studies',
  'FORM & FIELD',
  'Anatomy of a Lake',
  'SOUNDINGS',
  'Cloud Atlas',
  'FUNDAMENTALS',
  'Archive',
  'INSTRUMENTS',
  'A survey of light',
  'ARCHITECTURE',
  'The Western Shore',
  'SPECTRA',
  'Expeditions',
  'MOUNTAINS',
  'Notes on gardens',
  'STARS',
  'Field Guide',
  'COLOR',
  'Collected Letters',
  'WATERWAYS',
  'The Young Forest',
  'THEORY',
  'Collected Essays',
  'TYPE',
  'Lake Vesper'
]
let bindings: T.MeshStandardMaterial
function bookcloth() {
  if (bindings) return bindings
  const atlas = printTexture(1536, 1024, g => {
    const rand = random(143)
    for (let i = 0; i < 32; i++) {
      g.save()
      g.translate((i % 16) * 96, Math.floor(i / 16) * 512)
      const base = [
        '#9b7354',
        '#606158',
        '#863a28',
        '#33505b',
        '#54483a',
        '#334036',
        '#6a3430',
        '#b2936a',
        '#806042',
        '#48342d',
        '#204a4c',
        '#cdb998',
        '#233545'
      ][Math.floor(rand() * 13)]
      g.fillStyle = base
      g.fillRect(0, 0, 96, 512)
      const ink = base === '#cdb998' || base === '#b2936a' ? '#322917' : '#f1d4a2'
      g.fillStyle = g.strokeStyle = ink
      for (const y of [22, 482]) {
        g.fillRect(0, y, 96, 2)
        if (rand() > 0.13) g.fillRect(0, y + 7, 96, 5)
      }
      if (i % 3 === 0) {
        g.fillStyle = '#2019186f'
        g.fillRect(0, 75, 96, 285)
        g.fillStyle = ink
        for (const y of [71, 362]) g.fillRect(0, y, 96, 2)
      }
      g.save()
      g.translate(48, 225)
      g.rotate(i % 5 === 0 ? -pi / 2 : pi / 2)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.font = i % 2 ? '540 32px Newsreader,Georgia,serif' : '650 24px Manrope,sans-serif'
      g.fillText(titles[i % titles.length], 0, 0, 246)
      g.restore()
      g.textAlign = 'center'
      g.font = '480 17px Manrope,sans-serif'
      g.fillText(['vol. II', 'IV', 'I', 'III', 'V', 'VII'][i % 6], 48, 420)
      g.beginPath()
      g.lineWidth = 2
      g.arc(48, 453, 7 + (i % 5), 0, 2 * pi)
      g.stroke()
      const edge = g.createLinearGradient(0, 0, 96, 0)
      for (const [stop, color] of [
        [0, '#100906b8'],
        [0.13, '#1009053f'],
        [0.21, '#f9d8a614'],
        [0.61, '#a0838100'],
        [0.93, '#1c140d56'],
        [1, '#0b0906d1']
      ] as const)
        edge.addColorStop(stop, color)
      g.fillStyle = edge
      g.fillRect(0, 0, 96, 512)
      for (let n = 0; n < 250; n++) {
        g.fillStyle = n % 2 ? '#e6cc8b16' : '#1209050e'
        g.fillRect(rand() * 96, rand() * 512, rand() * 3, rand() * 14)
      }
      g.restore()
    }
    fibre(g, 305, 23)
  })
  bindings = new T.MeshStandardMaterial({ map: atlas, roughness: 0.78, metalness: 0.053, vertexColors: true })
  bindings.name = 'Bindings'
  return bindings
}
export function volume(
  a: Assembly,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  index: number,
  shade: number
) {
  const { mat } = a.ctx
  const page = mat.get('solid', 0xb29876)
  const cover = mat.get('solid', 0x5a4231)
  a.part(page, x, y, z, w * 0.86, h - 0.015, d - 0.012, 0, 0xdad2bc)
  a.part(cover, x, y, z, w, h, d - 0.03, 0, shade)
  const binding = new T.PlaneGeometry(w, h, 5, 1)
  const uv = binding.getAttribute('uv'),
    pos = binding.getAttribute('position')
  for (let k = 0; k < pos.count; k++) {
    const u = uv.getX(k),
      v = uv.getY(k)
    pos.setZ(k, w * 0.16 * Math.sin(pi * u))
    uv.setXY(k, ((index % 16) + 0.024 + u * 0.952) / 16, (1 - Math.floor(index / 16) + 0.01 + v * 0.98) / 2)
  }
  binding.computeVertexNormals()
  a.add(bookcloth(), binding, x, y, z + d * 0.5, undefined, 0xffffff, false)
}

function pageArt(index: number, title: string, subtitle: string) {
  return printTexture(416, 632, g => {
    const tone = g.createLinearGradient(0, 0, 410, 0)
    tone.addColorStop(0, '#cabc9d')
    tone.addColorStop(0.07, '#e6dcbf')
    tone.addColorStop(0.92, '#f6ecd3')
    tone.addColorStop(1, '#d5c6aa')
    g.fillStyle = tone
    g.fillRect(0, 0, 416, 632)
    g.fillStyle = '#aa8a56'
    g.font = '600 14px Manrope, sans-serif'
    g.fillText('LAKE   VESPER     /     0' + index, 38, 56)
    g.fillStyle = '#37372f'
    g.font = '510 45px Newsreader, Georgia, serif'
    g.fillText(title, 37, 120, 344)
    g.font = '540 20px Manrope, sans-serif'
    g.fillText(subtitle, 38, 159, 335)
    g.strokeStyle = '#63554647'
    for (let i = 0; i < 6; i++) {
      g.beginPath()
      g.moveTo(40, 193 + i * 30)
      g.lineTo(376, 193 + i * 30)
      g.stroke()
    }
    const rand = random(116 + index)
    g.strokeStyle = '#26383b94'
    g.lineWidth = 1.55
    for (let i = 0; i < 4; i++) {
      g.beginPath()
      for (let x = 37; x < 379; x += 3) {
        const n = i * 48 + x
        g.lineTo(
          x,
          408 + 29 * i - 34 * Math.sin(n * 0.032) * Math.cos(n * 0.009) + 11 * Math.cos(n * 0.09) + rand() * 10
        )
      }
      g.stroke()
    }
    for (let i = 0; i < 43; i++) {
      const x = rand() * 271 + 40
      g.fillStyle = '#33493866'
      g.fillRect(x, 531 + rand() * 52, rand() * 61, 1.2)
    }
    fibre(g, 910, 14)
  })
}
export function notes(a: Assembly, x: number, y: number, z: number, angle: number, index: number) {
  const sheet = pageArt(
    index,
    index === 1 ? profile.name : index === 5 ? 'Observation log' : 'Address book',
    index === 1 ? profile.title : index === 5 ? 'The western sky' : 'Radio room'
  )
  const span = 0.456,
    offset = 0.064
  a.prop('book', x, y, z, span, angle)
  const card = a.display(
    sheet,
    x + Math.cos(angle) * offset,
    y + 0.0216,
    z - Math.sin(angle) * offset,
    0.153,
    0.229,
    angle,
    true
  )
  card.rotation.order = 'YXZ'
  card.rotation.x = -pi * 0.5
}
export function prints(a: Assembly) {
  for (let i = 0; i < 2; i++) {
    const tex = a.ctx.lib.tex.get(i ? 'west' : 'east')!
    const picture = printTexture(512, 548, g => {
      const img = tex.image as HTMLImageElement
      g.fillStyle = '#e4ddcb'
      g.fillRect(0, 0, 512, 548)
      g.drawImage(
        img,
        img.width * (i ? 0.172 : 0.27),
        img.height * 0.18,
        img.height * 0.691,
        img.height * 0.691,
        24,
        24,
        464,
        442
      )
      g.font = '600 23px Manrope, sans-serif'
      g.fillStyle = '#4a4738'
      g.fillText(i ? profile.title : 'The high ridge', 30, 515)
      fibre(g, 8, 10)
    })
    const card = a.display(
      picture,
      i ? -3.384 : -3.46,
      0.474,
      i ? 2.814 : 2.017,
      0.298,
      0.319,
      pi * 0.5 + (i ? -0.27 : 0.19),
      true
    )
    card.rotation.order = 'YXZ'
    card.rotation.x = -pi * 0.5
  }
}
