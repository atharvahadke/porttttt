import R from '@dimforge/rapier3d'
import { Vector3 } from 'three'
import { arc, clamp, damp, exp, type Triple } from './math'

export type Surface = 'asphalt' | 'stone' | 'timber' | 'grass' | 'metal'
const identity = { x: 0, y: 0, z: 0, w: 1 },
  down = { x: 0, y: -1, z: 0 }
const height = 0.88,
  radius = 0.295,
  offset = 0.018
const stepTime = 1 / 90
export type Motion = {
  speed: number
  heading: number
  turnRate: number
  yVelocity: number
  grounded: boolean
  onLand: number
  airTime: number
  sprint: boolean
  grade: number
  surface: Surface
}
export interface Move {
  forward: number
  right: number
  run: boolean
}
export class Physics {
  readonly world = new R.World({ x: 0, y: -16.8, z: 0 })
  readonly pos = new Vector3()
  readonly velocity = new Vector3()
  readonly motion: Motion = {
    speed: 0,
    heading: 0,
    turnRate: 0,
    yVelocity: 0,
    grounded: true,
    onLand: 0,
    airTime: 0,
    sprint: false,
    grade: 0,
    surface: 'asphalt'
  }
  private time = 0
  private buffer = 0
  private grace = 0
  private capsule: R.Collider
  private body: R.RigidBody
  private motor: R.KinematicCharacterController
  private orbitProbe = new R.Ball(0.19)
  private invisible = new Set<number>()
  private material = new Map<number, Surface>()
  private wanted = new Vector3()
  private origin = new Vector3()
  private aim = new Vector3()
  private ray = new R.Ray({ x: 0, y: 0, z: 0 }, down)
  private desired = new Vector3()
  private viewFilter = (c: R.Collider) => !this.invisible.has(c.handle)
  constructor() {
    this.world.timestep = stepTime
    this.body = this.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 1, 22))
    this.capsule = this.world.createCollider(R.ColliderDesc.capsule(height - radius, radius), this.body)
    this.motor = this.world.createCharacterController(offset)
    this.motor.setSlideEnabled(true)
    this.motor.enableAutostep(0.265, 0.07, false)
    this.motor.enableSnapToGround(0.24)
    this.motor.setMaxSlopeClimbAngle(0.76)
    this.motor.setMinSlopeSlideAngle(0.8)
    this.motor.setNormalNudgeFactor(0.00025)
  }
  private solid(desc: R.ColliderDesc, surface: Surface, view = true) {
    const c = this.world.createCollider(desc)
    this.material.set(c.handle, surface)
    if (!view) this.invisible.add(c.handle)
    return c
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    surface: Surface = 'stone',
    view = true
  ) {
    const desc = R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z)
    if (yaw) desc.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) })
    return this.solid(desc, surface, view)
  }
  post(x: number, base: number, z: number, r: number, h: number, surface: Surface = 'timber') {
    return this.solid(R.ColliderDesc.cylinder(h * 0.5, r).setTranslation(x, base + h * 0.5, z), surface)
  }
  ground(v: Float32Array, i: Uint32Array) {
    this.solid(R.ColliderDesc.trimesh(v, i, R.TriMeshFlags.FIX_INTERNAL_EDGES), 'grass')
  }
  cameraDistance(origin: Vector3, target: Vector3) {
    const v = this.aim.subVectors(target, origin)
    const length = v.length()
    if (length < 0.02) return length
    v.divideScalar(length)
    const hit = this.world.castShape(
      origin,
      identity,
      v,
      this.orbitProbe,
      0.01,
      length,
      true,
      undefined,
      undefined,
      this.capsule,
      undefined,
      this.viewFilter
    )
    return hit ? Math.max(0.06, hit.time_of_impact - 0.04) : length
  }
  raycast(x: number, y: number, z: number, distance: number) {
    this.ray.origin = this.origin.set(x, y, z)
    return this.world.castRay(
      this.ray,
      distance,
      true,
      undefined,
      undefined,
      this.capsule,
      undefined,
      this.viewFilter
    )
  }
  floor(x: number, y: number, z: number, distance = 0.84): number | undefined {
    const hit = this.raycast(x, y, z, distance)
    return hit ? y - hit.timeOfImpact : undefined
  }
  warp([x, y, z]: Triple, heading: number) {
    this.world.step()
    const hit = this.floor(x, y + 0.45, z, 1.5) ?? this.floor(x, 15, z, 17)
    this.pos.set(x, hit ?? y, z)
    this.body.setTranslation({ x, y: this.pos.y + height + offset, z }, true)
    this.body.setNextKinematicTranslation({ x, y: this.pos.y + height + offset, z })
    this.world.step()
    this.stop()
    Object.assign(this.motion, { heading, yVelocity: 0, grounded: true, airTime: 0, onLand: 0, grade: 0 })
    this.time = 0
  }
  stop() {
    this.velocity.set(0, 0, 0)
    this.motion.speed = 0
    this.motion.turnRate = 0
    this.motion.sprint = false
    this.buffer = 0
  }
  jump() {
    this.buffer = 0.145
  }
  update(dt: number, move: Move, yaw: number) {
    this.time += clamp(dt, 0, 0.23)
    const f = move.forward,
      r = move.right
    this.wanted.set(f * Math.sin(yaw) + r * Math.cos(yaw), 0, -f * Math.cos(yaw) + r * Math.sin(yaw))
    this.wanted.clampLength(0, 1)
    this.motion.sprint = move.run && this.wanted.lengthSq() > 0.01
    this.wanted.multiplyScalar(move.run ? 5.35 : 1.91)
    // Preserve an exact 90 Hz step at the floating-point boundary. Three
    // steps at 30 fps and nine steps at 90 fps must cover the same distance.
    while (this.time + 1e-10 >= stepTime) {
      this.integrate(stepTime)
      this.time -= stepTime
    }
  }
  private integrate(dt: number) {
    const m = this.motion,
      vel = this.velocity,
      w = this.wanted
    m.onLand = Math.max(0, m.onLand - dt)
    if (m.grounded) this.grace = 0.1
    else this.grace -= dt
    const takeoff = this.buffer > 0 && this.grace > 0
    if (takeoff) {
      this.buffer = this.grace = 0
      m.yVelocity = 5.05
      m.grounded = false
    }
    this.buffer -= dt
    if (w.lengthSq() > 0.002) {
      const turn = arc(m.heading, Math.atan2(w.x, -w.z))
      const spin = clamp(turn * 14, -12, 12)
      m.heading += spin * dt
      m.turnRate = damp(m.turnRate, spin, 14, dt)
    } else m.turnRate = damp(m.turnRate, 0, 13, dt)
    const acc = m.grounded ? (w.lengthSq() < 0.001 ? 16 : m.sprint && m.speed > 1.75 ? 6.65 : 11) : 3.25
    vel.lerp(w, exp(acc, dt))
    if (vel.lengthSq() < 0.001) vel.set(0, 0, 0)
    // A standing kinematic body has no dynamic contacts to resolve here.
    // Integrating a downward vector on the spot can creep along sloped faces.
    if (m.grounded && vel.lengthSq() === 0) {
      m.speed = damp(m.speed, 0, 22, dt)
      if (m.speed < 0.02) m.speed = 0
      m.grade = damp(m.grade, 0, 8, dt)
      return
    }
    m.yVelocity = Math.max(-26, m.yVelocity - 16.8 * dt)
    this.desired.set(vel.x * dt, m.grounded ? -0.001 : m.yVelocity * dt, vel.z * dt)
    this.motor.computeColliderMovement(this.capsule, this.desired)
    const d = this.motor.computedMovement()
    const next = this.body.translation()
    next.x += d.x
    next.y += d.y
    next.z += d.z
    this.body.setNextKinematicTranslation(next)
    this.world.step()
    this.pos.set(next.x, next.y - height - offset, next.z)
    const grounded = this.motor.computedGrounded() && m.yVelocity <= 0
    if (grounded) {
      if (!m.grounded && m.airTime > 0.12) m.onLand = 0.21
      m.airTime = 0
      m.yVelocity = 0
    } else {
      if (m.yVelocity > 0 && d.y < 0.4 * m.yVelocity * dt) m.yVelocity = 0
      m.airTime += dt
    }
    m.grounded = grounded
    const speed = Math.hypot(d.x, d.z) / dt
    m.speed = damp(m.speed, speed, 22, dt)
    if (m.speed < 0.02) m.speed = 0
    m.grade = damp(m.grade, grounded && speed > 0.2 ? clamp(d.y / (speed * dt), -1, 1) : 0, 7, dt)
  }
  groundMaterial(): Surface {
    const p = this.pos
    const c = this.raycast(p.x, p.y + 0.2, p.z, 0.5)
    return c ? (this.material.get(c.collider.handle) ?? 'grass') : 'grass'
  }
  dispose() {
    this.world.free()
  }
}
