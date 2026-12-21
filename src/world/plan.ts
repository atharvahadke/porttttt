import { along, clamp, lerp, local, smooth, type Point, type Triple, pi } from '../engine/math'
import { profile } from '../content/profile'

export type PlaceId = 'home' | 'workshop' | 'lab' | 'archive' | 'observatory' | 'lighthouse'
export interface Place {
  id: PlaceId
  name: string
  label: string
  number: string
  x: number
  z: number
  y: number
  yaw: number
  width: number
  depth: number
  note: string
  /** Entrance, in the site's own east / south frame. */
  doorway: Point
}

export const LAKE = -0.83
export const RISE = 7.2
export const SPAWN: Triple = [0, 0.035, 22]
export const places: Place[] = [
  {
    id: 'home',
    number: '01',
    name: 'Lakeside House',
    label: 'About me',
    x: 10.65,
    z: 9.2,
    y: 0.19,
    yaw: -pi / 2,
    width: 13.2,
    depth: 8.6,
    doorway: [0.4, 4.3],
    note: 'Find the notebook on the oak desk, just past the glass doors.'
  },
  {
    id: 'workshop',
    number: '02',
    name: 'The Workshop',
    label: 'Projects',
    x: 10,
    z: -15,
    y: 0.18,
    yaw: 0,
    width: 14,
    depth: 10,
    doorway: [-0.5, 5],
    note:
      'Step through the old freight doors for a closer look at ' +
      (profile.projects[0]?.title || 'the flywheel') +
      '.'
  },
  {
    id: 'lab',
    number: '03',
    name: 'The Laboratory',
    label: 'Skills',
    x: 28,
    z: -8,
    y: 0.16,
    yaw: -pi / 2,
    width: 12,
    depth: 9,
    doorway: [1.4, 4.5],
    note: 'Explore the glassware and workstations at the foot of the hill.'
  },
  {
    id: 'archive',
    number: '04',
    name: 'The Archive',
    label: 'Education & achievements',
    x: 27.5,
    z: 18.5,
    y: 0.17,
    yaw: -pi / 2,
    width: 12,
    depth: 10,
    doorway: [-1, 5],
    note: 'Browse the shelves and framed records in the reading room.'
  },
  {
    id: 'observatory',
    number: '05',
    name: 'The Observatory',
    label: 'Aspirations',
    x: 47,
    z: 4,
    y: RISE + 0.17,
    yaw: -pi / 2,
    width: 9,
    depth: 8,
    doorway: [0, 4],
    note: 'Climb the hillside steps and look back across the water from the telescope.'
  },
  {
    id: 'lighthouse',
    number: '06',
    name: 'The Lighthouse',
    label: 'Contact',
    x: -27,
    z: -32,
    y: 0.18,
    yaw: pi / 2,
    width: 6.8,
    depth: 6.8,
    doorway: [0, 3.4],
    note: 'Cross the timber bridge to the radio room at the base of the light.'
  }
]
export const byId = (id: PlaceId) => places.find(p => p.id === id)!
export const pointAt = (p: Place, u: number, v: number) => local(p.x, p.z, p.yaw, u, v)
export function enterAt(p: Place): Triple {
  const [x, z] = pointAt(p, p.doorway[0], p.doorway[1] + (p.id === 'observatory' ? 0.65 : 1.23))
  return [x, p.y + 0.065, z]
}
export const coastPath = (z: number) => {
  const t = 22 - z
  return (
    0.96 * Math.sin(t * 0.25) +
    1.05 * Math.sin(t * 0.112) +
    0.034 * t -
    6.4 * smooth(1, -30, z) +
    5.3 * smooth(27, 42, z)
  )
}
export const bank = (z: number) =>
  coastPath(z) -
  3.55 -
  0.25 * Math.sin(z * 0.83) -
  0.57 * Math.sin((z - 2) * 0.35) -
  0.75 * smooth(12, 6, Math.abs(z - 29)) -
  2.6 * smooth(0, -20, z) +
  4 * smooth(36, 44, z)
export const isPier = (x: number, z: number) => x >= -22.6 && x <= -7.4 && Math.abs(z + 32) < 1.7
export const stairArea = (x: number, z: number) => x >= 33 && x <= 42 && Math.abs(z - 4) <= 1.96
export function hill(x: number, z: number) {
  // The long south switchback and the 40 risers arrive at the same contour.
  const a = 1 - smooth(6.3, 26, Math.abs(z - 4))
  return RISE * smooth(31.8, 42, x) * a
}
export function baseHeight(x: number, z: number) {
  const incline = hill(x, z)
  const east = smooth(53, 72, x) * (4.2 + Math.sin(z * 0.34) * 0.72)
  const north = smooth(-31, -45, z) * smooth(-3, 12, x) * (4 + 2.8 * Math.sin(x * 0.43) + 0.76 * Math.cos(z))
  const south = smooth(32, 44, z) * smooth(0, 17, x) * (3.4 + 1.2 * Math.cos(x * 0.34))
  const shoal = Math.max(smooth(bank(z) - 0.2, bank(z) - 3.4, x), smooth(37, 42, z), smooth(-35, -40, z))
  const mainland = incline + east + north + south - shoal * 2.2
  const island =
    -2.2 *
    smooth(5.6, 9.2, Math.hypot((x + 27) * 0.91, z + 32) + 0.48 * Math.sin(z * 0.78) * Math.cos(x * 0.52))
  const shore = Math.max(mainland, island)
  const trail = 1 - smooth(1.9, 3.4, Math.abs(z - 4))
  const stairBase = clamp((x - 33) / 9) * RISE - 0.145
  return x > 32.7 && x < 42 ? lerp(shore, stairBase, trail) : shore
}
export function onDeck(x: number, z: number) {
  return x >= 41.7 && x <= 52.4 && Math.abs(z - 4) < 6.78
}
export function isBuilding(x: number, z: number, pad = 0) {
  return places.find(p => {
    const [u, v] = local(0, 0, -p.yaw, x - p.x, z - p.z)
    return Math.abs(u) < p.width / 2 + pad && Math.abs(v) < p.depth / 2 + pad
  })
}
export type Trail = { width: number; pts: Point[]; finish: 'stone' | 'road' | 'track' }
export const trails: Trail[] = [
  {
    width: 4.28,
    pts: Array.from({ length: 134 }, (_, i) => {
      const z = 34 - i * 0.5
      return [coastPath(z), z]
    }),
    finish: 'road'
  },
  {
    width: 3,
    pts: [
      [coastPath(9.6), 9.6],
      [8, 9.6]
    ],
    finish: 'stone'
  },
  {
    width: 3.7,
    pts: [
      [coastPath(-4), -4],
      [8.8, -4.2],
      [15, -5.1],
      [19.5, -6.6],
      [24, -6.6]
    ],
    finish: 'stone'
  },
  {
    width: 3.7,
    pts: [
      [9.5, -4],
      [9.5, -12]
    ],
    finish: 'stone'
  },
  {
    width: 3.1,
    pts: [
      [coastPath(27.2), 27.2],
      [6.3, 25.5],
      [12, 21.3],
      [17, 18.8],
      [21, 17.5],
      [25, 17.5]
    ],
    finish: 'stone'
  },
  {
    width: 3.3,
    pts: [
      [19.5, -23],
      [19.5, -6.6],
      [19, 1],
      [18, 10],
      [17, 18.8],
      [20, 25],
      [26, 28.2],
      [36, 28],
      [44, 27],
      [50, 23],
      [52, 15],
      [52, 4],
      [51, -5],
      [47, -12],
      [39, -17],
      [34, -21],
      [28, -23.4],
      [19.5, -23],
      [12, -24],
      [-4, -28]
    ],
    finish: 'track'
  },
  {
    width: 3.4,
    pts: [
      [18.6, 4],
      [25, 4],
      [33, 4]
    ],
    finish: 'stone'
  },
  {
    width: 2.8,
    pts: [
      [coastPath(-32), -32],
      [-12, -32]
    ],
    finish: 'stone'
  },
  {
    width: 2,
    pts: [
      [4, 32],
      [12, 30.5],
      [20, 25]
    ],
    finish: 'track'
  }
]
export function onTrail(x: number, z: number, pad = 0) {
  if (Math.abs(x - coastPath(z)) < 2.14 + pad && z >= -33 && z <= 35) return true
  if (stairArea(x, z) || isPier(x, z)) return true
  for (let i = 1; i < trails.length; i++) {
    const r = trails[i]
    for (let j = 1; j < r.pts.length; j++)
      if (along(r.pts[j - 1], r.pts[j], x, z) < r.width * 0.5 + pad) return true
  }
  return false
}

// The collision surface under a path is continuous. Give the sole and
// contact shadow the thickness of the visual paving without adding a wall
// at every change of material. Feet fit individual treads, hips fit the ramp.
export function walkingHeight(x: number, y: number, z: number, sole = false) {
  if (stairArea(x, z)) {
    const t = clamp((x - 33) / 9)
    return (sole ? Math.ceil(t * 40) / 40 : t) * RISE + (sole ? 0.005 : 0.078)
  }
  if (Math.abs(y - baseHeight(x, z)) > 0.069 || isPier(x, z)) return y
  if (z >= -32.5 && z <= 34 && Math.abs(x - coastPath(z)) < 2.3) return y + 0.043
  return y + (onTrail(x, z) ? 0.032 : 0)
}
