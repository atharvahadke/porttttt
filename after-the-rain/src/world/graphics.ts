import { profile, portfolioFile, type Picture } from '../content/profile'
import type { CanvasTexture } from 'three'
import { printTexture } from './craft'
import { pi, random, tau } from '../engine/math'

type Brush = CanvasRenderingContext2D
const ink = '#1b2c30',
  pale = '#ece2ca',
  gold = '#e0b46e'
function paper(g: Brush, color: string) {
  const { width: w, height: h } = g.canvas
  g.fillStyle = color
  g.fillRect(0, 0, w, h)
}
function copy(g: Brush, text: string, x: number, y: number, size: number, color = pale, serif = false) {
  g.fillStyle = color
  g.font = serif ? '500 ' + size + 'px Newsreader, Georgia, serif' : '600 ' + size + 'px Manrope, sans-serif'
  g.fillText(text, x, y, g.canvas.width - x - 16)
}
function circle(g: Brush, x: number, y: number, r: number, fill = false) {
  g.beginPath()
  g.arc(x, y, r, 0, tau)
  if (fill) g.fill()
  else g.stroke()
}
function line(g: Brush, ...points: number[]) {
  g.beginPath()
  g.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1])
  g.stroke()
}
function grid(g: Brush, step: number, color: string) {
  const { width: w, height: h } = g.canvas
  g.strokeStyle = color
  g.lineWidth = 1
  for (let x = 0; x < w; x += step) line(g, x, 0, x, h)
  for (let y = 0; y < h; y += step) line(g, 0, y, w, y)
}
export function notebookScreen(name: string) {
  return printTexture(512, 384, g => {
    paper(g, '#142125')
    grid(g, 24, '#283538')
    g.strokeStyle = '#a8c198'
    g.lineWidth = 2
    g.strokeRect(18, 19, 476, 346)
    copy(g, '01     /     LAKESIDE HOUSE', 41, 62, 17, '#b7cfaa')
    copy(g, name, 39, 168, 56, '#dfe5c8', true)
    copy(g, 'Field notes', 41, 226, 32, gold)
    for (let i = 0; i < 7; i++) {
      const x = 48 + i * 64
      line(g, x, 310, x + 13, 293, x + 27, 312, x + 40, 287, x + 55, 310)
    }
  })
}

export function projectsScreen(project: string, index: number, small = false) {
  const screen = printTexture(1152, 648, g => {
    paper(g, index === 0 ? '#172328' : '#282922')
    grid(g, 48, '#ffffff0b')
    copy(g, profile.name.toUpperCase() + '      /      STUDIO', 58, 76, 22, gold)
    copy(g, String(index + 1).padStart(2, '0'), 1032, 78, 29)
    g.strokeStyle = '#e7dcc734'
    g.lineWidth = 2
    line(g, 60, 110, 1092, 110)
    g.font = '500 ' + (project.length > 12 ? 80 : 132) + 'px Newsreader,Georgia,serif'
    g.fillStyle = index === 0 ? pale : gold
    g.fillText(project, 51, small ? 340 : 367, 495)
    copy(g, index === 0 ? 'Project file' : 'Project studies', 60, 413, 33, '#afc4bb')
    copy(g, '02    THE WORKSHOP', 60, 578, 26, pale)
    g.save()
    g.translate(857, 334)
    for (let k = 0; k < 25; k++) {
      g.rotate(0.084)
      g.beginPath()
      g.ellipse(0, 0, 175, 80, 0, 0, tau)
      g.strokeStyle = k < 18 ? '#9cbaad' : '#e9b271'
      g.lineWidth = 1.8
      g.stroke()
    }
    g.fillStyle = gold
    circle(g, 0, 0, 7, true)
    g.restore()
  })
  placePhoto(
    screen,
    profile.projects[index].screenshots[0],
    [577, 157, 516, 350],
    index === 0 ? '#172328' : '#282922'
  )
  return screen
}

/** Keep the printed artwork until a local portfolio photograph has decoded.
 * External media stays in the HTML panel and can never taint this canvas. */
export function placePhoto(
  tex: CanvasTexture,
  pic: Picture | undefined,
  box: [number, number, number, number],
  paper: string
) {
  const src = pic && portfolioFile(pic.src)
  if (!src) return
  const img = new Image()
  img.decoding = 'async'
  img.fetchPriority = 'low'
  img.onload = () => {
    const [x, y, w, h] = box
    const ctx = (tex.image as HTMLCanvasElement).getContext('2d')!
    const ratio = Math.min(w / img.naturalWidth, h / img.naturalHeight)
    const width = img.naturalWidth * ratio,
      height = img.naturalHeight * ratio
    ctx.save()
    ctx.fillStyle = paper
    ctx.fillRect(x - 6, y - 6, w + 12, h + 12)
    ctx.drawImage(img, x + (w - width) / 2, y + (h - height) / 2, width, height)
    ctx.restore()
    tex.needsUpdate = true
  }
  img.src = src
}
export function legend(title: string, sub: string, number: string, dark = false) {
  return printTexture(704, 360, g => {
    paper(g, dark ? '#253437' : '#ddd0ad')
    const pen = dark ? pale : ink
    g.strokeStyle = dark ? gold : '#8f6936'
    g.lineWidth = 3
    g.strokeRect(16, 16, 672, 328)
    copy(g, number, 54, 80, 31, dark ? gold : '#805426')
    copy(g, title, 52, 193, 72, pen, true)
    copy(g, sub, 54, 268, 26, pen)
  })
}
export function chart(title: string, sub: string, theme: 'lake' | 'science' | 'sky' | 'press') {
  const s = theme === 'sky',
    l = theme === 'lake',
    a = theme === 'science'
  return printTexture(1024, 640, g => {
    paper(g, s ? '#152532' : a ? '#183036' : l ? '#dfcfab' : '#20343f')
    const fg = l ? '#274041' : '#e6cf9c'
    grid(g, 40, l ? '#8568402b' : '#a3c9c814')
    g.save()
    g.beginPath()
    g.rect(0, 0, 1024, 492)
    g.clip()
    const r = random(578)
    if (s) {
      for (let i = 0; i < 1280; i++) {
        g.fillStyle = (i % 7 === 0 ? '#ecb668' : '#e2e7e1') + ['44', '7a', '89', 'e0'][i % 4]
        circle(g, 1024 * r(), 492 * r(), 0.5 + Math.pow(r(), 6) * 2.95, true)
      }
      g.strokeStyle = '#e0c99a78'
      for (const size of [55, 120, 182, 200, 225, 264, 372, 420]) circle(g, 492, 234, size)
      g.strokeStyle = '#f8d294ab'
      line(g, 79, 153, 205, 110, 257, 185, 348, 204, 419, 166, 551, 318, 620, 256, 713, 296)
      line(g, 713, 296, 819, 267, 921, 295)
      for (const [x, y] of [
        [79, 153],
        [205, 110],
        [257, 185],
        [348, 204],
        [419, 166],
        [551, 318],
        [620, 256],
        [713, 296],
        [819, 267],
        [921, 295]
      ]) {
        g.fillStyle = pale
        circle(g, x, y, 4, true)
        circle(g, x, y, 10)
      }
    } else if (l) {
      for (let i = 0; i < 28; i++) {
        g.strokeStyle = i % 4 === 0 ? '#5b6654' : '#8a917e'
        g.lineWidth = i % 4 === 0 ? 2.4 : 1.2
        g.beginPath()
        for (let y = 0; y < 505; y += 3)
          g.lineTo(488 + i * 31 + Math.sin(y * 0.026 + i * 0.11) * 75 + Math.cos(y * 0.046 - i * 0.09) * 48, y)
        g.stroke()
      }
      g.strokeStyle = ink
      g.lineWidth = 2
      for (const size of [80, 131, 158, 180, 187]) circle(g, 243, 251, size)
      for (let i = 0; i < 72; i++) {
        const q = (i * pi) / 36,
          len = i % 6 === 0 ? 41 : i % 3 === 0 ? 18 : 7
        line(
          g,
          243 + Math.sin(q) * 180,
          251 + Math.cos(q) * 180,
          243 + Math.sin(q) * (180 - len),
          251 + Math.cos(q) * (180 - len)
        )
      }
      line(g, 243, 47, 243, 447)
      line(g, 47, 251, 441, 251)
      copy(g, 'N', 233, 41, 26, ink)
      copy(g, 'Lake Vesper', 520, 441, 50, '#705336', true)
    } else if (a) {
      g.strokeStyle = '#91b4ae'
      g.lineWidth = 3
      for (let k = 0; k < 3; k++) {
        const x = 94 + k * 310,
          y = [169, 99, 161][k]
        g.beginPath()
        g.roundRect(x, y, 146, 204, 40)
        g.stroke()
        if (k < 2) line(g, x + 146, y + 80, x + 234, y + 80, x + 234, 201, x + 310, 201)
        line(g, x + 72, y, x + 72, 64, x + 131, 64)
        copy(g, ['I', 'II', 'III'][k], x + 57, y + 66, 35)
        for (let q = 0; q < 8; q++) {
          g.beginPath()
          for (let f = 0; f < 130; f++)
            g.lineTo(x + 8 + f, y + 107 + q * 9 + Math.sin(f * 0.085 + q * 0.43) * 7)
          g.stroke()
        }
        g.strokeStyle = gold
        circle(g, x + 140, 64, 11)
      }
      g.strokeStyle = '#82959d'
      line(g, 86, 434, 891, 434)
      for (let i = 0; i < 38; i++) line(g, 86 + i * 22, 436, 86 + i * 22, 436 + (i % 4 === 0 ? 22 : 9))
    } else {
      g.strokeStyle = '#d5d7c4'
      for (const [u, v, radius] of [
        [258, 248, 163],
        [534, 176, 117],
        [675, 357, 108],
        [863, 219, 85]
      ]) {
        circle(g, u, v, radius)
        circle(g, u, v, radius - 10)
        circle(g, u, v, radius * 0.23)
        for (let i = 0; i < 16; i++) {
          const q = (i * pi) / 8
          line(
            g,
            u + Math.sin(q) * radius * 0.24,
            v + Math.cos(q) * radius * 0.24,
            u + Math.sin(q) * (radius - 10),
            v + Math.cos(q) * (radius - 10)
          )
        }
      }
      g.strokeStyle = gold
      line(g, 83, 431, 954, 431)
      line(g, 83, 442, 954, 442)
    }
    g.restore()
    g.strokeStyle = fg
    g.lineWidth = 2
    line(g, 0, 492, 1024, 492)
    copy(g, title, 46, 563, 54, fg, true)
    copy(g, sub, 48, 607, 22, fg)
  })
}
