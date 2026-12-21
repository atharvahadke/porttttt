import type { Vector3 } from 'three'

export const pi = Math.PI
export const tau = 2 * pi
export const rad = pi / 180
export const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(max, x))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const exp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)
export const damp = (a: number, b: number, rate: number, dt: number) => lerp(a, b, exp(rate, dt))
export const arc = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
export function smooth(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export function random(seed = 75) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export type Point = [number, number]
export type Triple = [number, number, number]
export function local(x: number, z: number, yaw: number, u: number, v: number): Point {
  return [x + Math.cos(yaw) * u + Math.sin(yaw) * v, z - Math.sin(yaw) * u + Math.cos(yaw) * v]
}
export function along(a: Point, b: Point, x: number, z: number) {
  const u = b[0] - a[0],
    v = b[1] - a[1]
  const t = clamp(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))
  return Math.hypot(x - a[0] - u * t, z - a[1] - v * t)
}
export function setFacing(v: Vector3, yaw: number) {
  return v.set(Math.sin(yaw), 0, -Math.cos(yaw))
}
