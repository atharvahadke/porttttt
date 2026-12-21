import {
  bank,
  baseHeight,
  byId,
  coastPath,
  enterAt,
  isBuilding,
  isPier,
  onTrail,
  places,
  pointAt,
  SPAWN,
  stairArea,
  trails,
  type Place,
  type PlaceId
} from '../world/plan'
import { arc, clamp, pi, random, tau, type Point } from '../engine/math'

type Position = { x: number; y: number; z: number }
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
const X0 = -43,
  Z0 = -42,
  W = 109,
  H = 84
export const percent = (x: number, z: number) => `left:${((x - X0) / W) * 100}%;top:${((z - Z0) / H) * 100}%`
export function vicinity(pos: Position) {
  const { x, z } = pos
  const place = isBuilding(x, z, 0.73)
  if (place) return place.name
  if (isPier(x, z)) return 'Lantern Bridge'
  if (x < -20) return 'Beacon Island'
  if (stairArea(x, z)) return 'Observatory Steps'
  if (x > 41 && Math.abs(z - 4) < 7.9) return 'West Terrace'
  if (x > 33 || (z > 29.8 && x > 5)) return 'Hill Trail'
  if (z > 30 && x < coastPath(z) - 2.34) return 'South Jetty'
  if (Math.abs(x - coastPath(z)) < 4.35) return 'Lakeside Path'
  if (x > 19 && z < -2 && z > -16) return 'Laboratory Court'
  if (z < -4) return 'Workshop Yard'
  if (x > 16 && z > 11.5) return 'Library Walk'
  return 'Cedar Grove'
}

type Vertex = { pos: Point; edges: Map<number, number> }
/** Route over the path centre lines and the two walkable shortcuts. The
 * network is built once and contains no gate based on the visitor's history. */
class TrailGraph {
  points: Vertex[] = []
  constructor() {
    const routes: Point[][] = [
      ...trails.map(t => t.pts),
      [
        [-10, -32],
        [-23.1, -32]
      ],
      [
        [32, 4],
        [42.35, 4]
      ],
      [
        [coastPath(32), 32],
        [4, 32]
      ],
      [
        [coastPath(32), 32],
        [coastPath(32) - 8.82, 32]
      ],
      [
        [coastPath(-28), -28],
        [-4, -28]
      ]
    ]
    for (const path of routes) {
      for (let k = 1; k < path.length; k++) {
        const a = path[k - 1],
          b = path[k],
          n = Math.ceil(distance(a, b) / 1.12)
        for (let i = 0; i < n; i++) {
          const pos: Point = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]
          this.points.push({ pos, edges: new Map() })
        }
      }
      this.points.push({ pos: path.at(-1)!, edges: new Map() })
    }
    for (let i = 0; i < this.points.length; i++) {
      const a = this.points[i]
      for (let j = 0; j < i; j++) {
        const b = this.points[j]
        if (Math.abs(a.pos[0] - b.pos[0]) > 1.71 || Math.abs(a.pos[1] - b.pos[1]) > 1.71) continue
        const d = distance(a.pos, b.pos)
        if (d > 1.71) continue
        a.edges.set(j, d)
        b.edges.set(i, d)
      }
    }
  }
  nearest(p: Point) {
    let best = Infinity,
      index = 0
    for (let i = 0; i < this.points.length; i++) {
      const d = distance(p, this.points[i].pos)
      if (d < best) {
        best = d
        index = i
      }
    }
    return index
  }
  route(from: Position, to: Place): Point[] {
    const [x, , z] = enterAt(to)
    const goal: Point = [x, z],
      start: Point = [from.x, from.z]
    const here = isBuilding(...start)
    if (here === to || distance(start, goal) < 4.25) return [start, goal]
    const prefix: Point[] = [start]
    if (here) {
      const [a, , b] = enterAt(here)
      prefix.push([a, b])
    }
    const first = this.nearest(prefix.at(-1)!),
      last = this.nearest(goal)
    const costs = this.points.map(() => Infinity),
      parent = this.points.map(() => -1)
    const open = new Set<number>([first])
    costs[first] = 0
    while (open.size) {
      let u = -1
      for (const k of open) if (u < 0 || costs[k] < costs[u]) u = k
      if (u === last) break
      open.delete(u)
      for (const [v, w] of this.points[u].edges) {
        const alt = costs[u] + w
        if (alt >= costs[v]) continue
        parent[v] = u
        costs[v] = alt
        open.add(v)
      }
    }
    const trail: Point[] = [goal]
    if (isFinite(costs[last])) for (let i = last; i >= 0; i = parent[i]) trail.push(this.points[i].pos)
    return prefix.concat(trail.reverse())
  }
}

export type Guide = { points: Point[]; metres: number; bearing: number }
export class Navigator {
  private graph?: TrailGraph
  private route: Point[] = []
  private last?: Place
  guide(pos: Position, id: PlaceId): Guide {
    const dest = byId(id)
    this.graph ??= new TrailGraph()
    if (!this.route.length || distance(this.route[0], [pos.x, pos.z]) > 0.52 || dest !== this.last) {
      this.last = dest
      this.route = this.graph.route(pos, dest)
    }
    const path = this.route.slice()
    path[0] = [pos.x, pos.z]
    let metres = 0
    for (let i = 1; i < path.length; i++) metres += distance(path[i - 1], path[i])
    const [x, z] = path.find(p => distance(path[0], p) > 3.3) ?? path.at(-1)!
    return { points: path, metres, bearing: Math.atan2(x - pos.x, pos.z - z) }
  }
}
type Pen = CanvasRenderingContext2D
function line(g: Pen, p: Point[], w: number, color: string, closed = false) {
  g.strokeStyle = color
  g.lineWidth = w
  g.beginPath()
  for (const [x, z] of p) g.lineTo(x, z)
  if (closed) g.closePath()
  g.stroke()
}
function disc(g: Pen, x: number, z: number, r: number, color: string) {
  g.fillStyle = color
  g.beginPath()
  g.arc(x, z, r, 0, tau)
  g.fill()
}
function cartography() {
  // Cartography is in world metres, including each rotated building footprint.
  const c = document.createElement('canvas'),
    scale = 13
  c.width = W * scale
  c.height = H * scale
  const g = c.getContext('2d')!,
    rand = random(43213)
  g.scale(scale, scale)
  g.translate(-X0, -Z0)
  g.lineJoin = 'round'
  g.lineCap = 'round'
  const water = g.createLinearGradient(-40, 0, 1, 31)
  water.addColorStop(0, '#1c343f')
  water.addColorStop(1, '#315361')
  g.fillStyle = water
  g.fillRect(X0, Z0, W, H)
  const shore: Point[] = [],
    island: Point[] = []
  for (let j = 0; j <= 420; j++) {
    const z = -42 + j * 0.2
    shore.push([bank(z) - 1.23, z])
  }
  for (let i = 0; i <= 120; i++) {
    const q = (tau * i) / 120,
      r = 6.43 + Math.cos(7 * q) * 0.21 + Math.sin(13 * q) * 0.154
    island.push([-27 + Math.cos(q) * r * 1.12, -32 + Math.sin(q) * r])
  }
  for (let j = 6; j >= 0; j--) {
    const w = j * 0.98
    line(
      g,
      shore.map(([x, y]) => [x - w, y]),
      j === 0 ? 1.21 : 0.097,
      j === 0 ? '#7891918c' : '#92c3ba35'
    )
    line(
      g,
      island.map(([x, z]) => [-27 + (x + 27) * (1 + w * 0.14), -32 + (z + 32) * (1 + w * 0.16)]),
      0.115,
      '#8baab051',
      true
    )
  }
  for (let i = 0; i < 550; i++) {
    const x = rand() * 45 - 44,
      y = rand() * H + Z0
    line(
      g,
      [
        [x, y],
        [x + 0.3 + rand() * 1.37, y]
      ],
      0.07,
      '#c1d6be2b'
    )
  }
  function land(points: Point[]) {
    line(g, points, 0.36, '#9f9b80', true)
    g.fillStyle = '#48594d'
    g.fill()
  }
  land([...shore, [70, 45], [70, -44]])
  land(island)
  g.save()
  g.beginPath()
  for (const p of [...shore, [70, 45] as Point, [70, -44] as Point]) g.lineTo(...p)
  g.closePath()
  g.clip()
  // Contour lines sampled from the same height field as the collision mesh.
  const n = 222,
    rows = 171,
    step = 0.495
  const grid = Array.from({ length: rows }, (_, j) =>
    Array.from({ length: n }, (_, i) => baseHeight(i * step + X0, j * step + Z0))
  )
  for (let height = 0.2; height < 12; height += 0.66) {
    g.beginPath()
    for (let j = 0; j < rows - 1; j++)
      for (let i = 0; i < n - 1; i++) {
        const a = grid[j][i],
          b = grid[j][i + 1],
          d = grid[j + 1][i],
          e = grid[j + 1][i + 1]
        if (height < Math.min(a, b, d, e) || height >= Math.max(a, b, d, e)) continue
        const x = i * step + X0,
          y = j * step + Z0
        const pts: Point[] = []
        if (a > height !== b > height) pts.push([x + ((height - a) / (b - a)) * step, y])
        if (a > height !== d > height) pts.push([x, y + ((height - a) / (d - a)) * step])
        if (d > height !== e > height) pts.push([x + ((height - d) / (e - d)) * step, y + step])
        if (b > height !== e > height) pts.push([x + step, y + ((height - b) / (e - b)) * step])
        if (pts.length > 1) {
          g.moveTo(...pts[0])
          g.lineTo(...pts[1])
        }
      }
    g.lineWidth = 0.092
    g.strokeStyle = '#c6c1a159'
    g.stroke()
  }
  for (let i = 0; i < 2580; i++) {
    const x = rand() * 79 - 11,
      y = rand() * H + Z0
    if (isBuilding(x, y, 0.76) || onTrail(x, y, 0.45)) continue
    const r = 0.36 + rand() * 1.28
    disc(g, x + 0.1, y + 0.18, r, '#1a322c30')
    disc(g, x - 0.147, y - 0.121, r, rand() > 0.5 ? '#18362952' : '#2e493b6a')
    if (i % 3 === 0)
      line(
        g,
        [
          [x - 0.33, y + 0.18],
          [x, y - 0.47],
          [x + 0.34, y + 0.18]
        ],
        0.093,
        '#839174a3'
      )
  }
  g.restore()
  for (const trail of trails) {
    const w = trail.finish === 'road' ? 2.22 : trail.finish === 'track' ? 0.82 : 1.284
    line(g, trail.pts, w + 0.419, '#25362fc4')
    line(g, trail.pts, w, trail.finish === 'track' ? '#968e74' : '#d1bd94')
  }
  const jetty: Point[] = [
    [coastPath(32) - 9.1, 32],
    [coastPath(32), 32]
  ]
  for (const path of [
    jetty,
    [
      [-23.6, -32],
      [-7.72, -32]
    ] as Point[],
    [
      [32.8, 4],
      [42.6, 4]
    ] as Point[]
  ]) {
    line(g, path, 2.1, '#24342c')
    line(g, path, 1.847, '#b19e7d')
    g.setLineDash([0.148, 0.477])
    line(g, path, 1.782, '#282f29aa')
    g.setLineDash([])
  }
  for (const p of places) {
    const w = p.width * 0.497,
      d = p.depth * 0.497
    const corners = [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d]
    ].map(([u, v]) => pointAt(p, u, v))
    if (p.id === 'observatory' || p.id === 'lighthouse') {
      disc(g, p.x, p.z, d + 0.371, '#c7b999')
      disc(g, p.x, p.z, d, '#766553')
    } else {
      line(g, corners, 0.461, '#c7b797', true)
      g.fillStyle = '#786755'
      g.fill()
      line(g, [pointAt(p, -w, 0), pointAt(p, w, 0)], 0.091, '#dbcbac')
    }
  }
  for (let i = 0; i < 36; i++) {
    const v = i * 6 - 48
    line(
      g,
      [
        [v, -43],
        [v, 44]
      ],
      0.039,
      '#ceddca21'
    )
    line(
      g,
      [
        [-44, v],
        [68, v]
      ],
      0.039,
      '#ceddca21'
    )
  }
  for (let i = 0; i < 37000; i++) {
    g.fillStyle = i % 2 ? '#cce6cc13' : '#040e041f'
    g.fillRect(X0 + W * rand(), Z0 + H * rand(), 0.082, 0.107)
  }
  return c
}
function arrow(g: Pen, x: number, z: number, yaw: number, w: number) {
  g.save()
  g.translate(x, z)
  g.rotate(yaw)
  g.scale(w, w)
  g.beginPath()
  g.moveTo(0, -1.16)
  g.lineTo(0.816, 0.88)
  g.lineTo(0, 0.543)
  g.lineTo(-0.816, 0.88)
  g.closePath()
  g.strokeStyle = '#1b2c28'
  g.lineWidth = 0.42
  g.stroke()
  g.fillStyle = '#ffda8b'
  g.fill()
  g.restore()
}
export class Atlas {
  private base?: HTMLCanvasElement
  private lastX = Infinity
  private lastZ = Infinity
  private lastYaw = Infinity
  private lastNav?: PlaceId
  constructor(
    private mini: HTMLCanvasElement,
    private wind: HTMLCanvasElement
  ) {}
  draw(canvas: HTMLCanvasElement, pos: Position, yaw: number, guide?: Guide) {
    this.base ??= cartography()
    const g = canvas.getContext('2d')!,
      local = canvas === this.mini
    const w = canvas.width,
      h = canvas.height,
      scale = w / (local ? 43 : W)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = '#253f44'
    g.fillRect(0, 0, w, h)
    g.scale(scale, scale)
    if (local) g.translate((w * 0.5) / scale - pos.x, (h * 0.5) / scale - pos.z)
    else g.translate(-X0, -Z0)
    g.drawImage(this.base, X0, Z0, W, H)
    if (!local) {
      g.font = 'italic 2.85px Newsreader,Georgia,serif'
      g.fillStyle = '#bbd4cbba'
      g.textAlign = 'center'
      g.fillText('Lake Vesper', -23, 2)
      g.font = '600 1.29px Manrope,sans-serif'
      g.fillStyle = '#f9e5bbbe'
      g.fillText('L A N T E R N   B R I D G E', -15, -34.8)
      g.fillText('H I L L   T R A I L', 41.6, 31.8)
      g.fillText('S O U T H   J E T T Y', -6.2, 36)
      g.fillStyle = '#fae9cf99'
      g.fillText('Start', SPAWN[0] - 4, SPAWN[2] + 0.3)
    } else {
      for (const p of places) {
        disc(g, p.x, p.z, 1.495, '#25332f')
        disc(g, p.x, p.z, 1.062, '#f6e9c9')
      }
    }
    if (guide) {
      g.setLineDash([0.53, 0.89])
      line(g, guide.points, local ? 0.79 : 0.49, '#ffe3a5')
      g.setLineDash([])
      const [x, z] = guide.points.at(-1)!
      disc(g, x, z, local ? 1.23 : 0.879, '#ffd378')
    }
    disc(g, pos.x, pos.z, local ? 3.43 : 2.176, '#ffdd8429')
    arrow(g, pos.x, pos.z, yaw, local ? 2.76 : 1.538)
  }
  private compass(yaw: number, guide?: Guide) {
    const g = this.wind.getContext('2d')!,
      w = this.wind.width
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, w, 100)
    g.textAlign = 'center'
    g.font = '650 25px Manrope, sans-serif'
    const center = (yaw * 180) / pi
    const bearing = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
    for (let d = Math.floor((center - 65) / 5) * 5; d < center + 65; d += 5) {
      const x = ((d - center) * w) / 121 + w / 2
      const major = d % 45 === 0,
        mid = d % 15 === 0
      if (major) {
        g.fillStyle = d % 360 === 0 ? '#ffdb93' : '#fff6e5'
        g.fillText(bearing[(((d / 45) % 8) + 8) % 8], x, 41)
      }
      line(
        g,
        [
          [x, 56],
          [x, major ? 74 : mid ? 70 : 64]
        ],
        major ? 2.5 : 1.54,
        mid ? '#fff8e4ea' : '#fffce6a9'
      )
    }
    g.fillStyle = '#ffdb98'
    g.beginPath()
    g.moveTo(w / 2 - 8, 89)
    g.lineTo(w / 2, 76)
    g.lineTo(w / 2 + 8, 89)
    g.fill()
    if (guide) {
      const x = clamp((arc(yaw, guide.bearing) * 180) / pi / 121 + 0.5, 0.11, 0.89) * w
      g.fillStyle = '#ffd38a'
      g.save()
      g.translate(x, 55)
      g.rotate(pi * 0.25)
      g.fillRect(-7, -7, 14, 14)
      g.restore()
    }
  }
  update(pos: Position, yaw: number, nav?: PlaceId, guide?: Guide) {
    if (
      Math.abs(pos.x - this.lastX) + Math.abs(pos.z - this.lastZ) < 0.07 &&
      Math.abs(this.lastYaw - yaw) < 0.003 &&
      nav === this.lastNav
    )
      return
    this.draw(this.mini, pos, yaw, guide)
    this.compass(yaw, guide)
    this.lastX = pos.x
    this.lastZ = pos.z
    this.lastYaw = yaw
    this.lastNav = nav
  }
}
export function currentPlace(pos: Position) {
  return isBuilding(pos.x, pos.z, 0.42)
}
export { isPier }
