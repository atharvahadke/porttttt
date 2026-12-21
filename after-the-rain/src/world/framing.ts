import { Vector3 } from 'three'
import type { Assembly } from './craft'
import type { PlaceId } from './plan'
import type { Triple } from '../engine/math'

export type DetailView = { eye: Vector3; subject: Vector3; fov: number }
type Setup = [eye: Triple, subject: Triple, fov: number]

// Positions are relative to each exhibit in its own room coordinates.
// The cameras stay with the furniture when a whole room or stand is moved.
function setup(id: PlaceId, n: number): Setup | undefined {
  if (n === 0 || n === 102) return
  if (n === 103) return [[1.98, 0.54, 1.28], [0, -0.24, 0], 46]
  if (n === 104) return [[1.39, 0.55, -0.51], [0, -0.03, 0], 40]
  switch (id) {
    case 'home':
      if (n === 1) return [[-0.185, 0.635, 0.423], [0.13, 0.019, 0.046], 37]
      if (n === 2) return [[0.872, 0.776, 0.034], [-0.093, -0.193, -0.045], 52]
      if (n === 3) return [[0.43, 0.135, 1.877], [0.094, -0.064, -0.15], 51]
      return [[0.21, 0.466, 1.084], [0.045, 0.055, 0.025], 42]
    case 'lighthouse':
      if (n === 1) return [[0.29, 0.44, 1.328], [0.006, -0.06, 0], 39]
      return [[-0.153, 0.612, 0.61], [0.168, -0.096, 0.005], 37]
    case 'lab':
      if (n === 1) return [[-0.42, 0.14, 3.12], [-0.196, 0.014, 0], 51]
      if (n === 2) return [[0.082, 0.046, 1.575], [-0.459, -0.093, -0.26], 48]
      return [[0.637, 0.36, -1.235], [1.335, 0.038, 0.122], 42]
    case 'archive':
      return [[-0.101, 0.21, 2.602], [0, 0.207, -0.043], 48]
    case 'workshop':
      if (n === 101) return [[-0.78, 0.456, 3.074], [0, 0.147, -0.45], 49]
      return n === 1
        ? [[0.15, 0.794, 4.91], [0, 0.879, -0.61], 57]
        : [[0.19, 0.65, 3.6], [0, 0.874, -0.601], 56]
    case 'observatory':
      if (n === 1) return [[-3.367, 0.084, 0.982], [-0.074, -0.079, -0.126], 63]
      return [[-0.201, 0.235, 0.494], [0.008, -0.39, 0.046], 38]
  }
}
export function detailView(
  room: Assembly,
  id: PlaceId,
  n: number,
  x: number,
  y: number,
  z: number
): DetailView | undefined {
  const angles = setup(id, n)
  if (!angles) return
  const at = (p: Triple) => new Vector3(...room.world(x + p[0], y + p[1], z + p[2]))
  return { eye: at(angles[0]), subject: at(angles[1]), fov: angles[2] }
}
