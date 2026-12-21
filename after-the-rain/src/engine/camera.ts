import { CatmullRomCurve3, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import type { Physics } from './physics'
import type { Exhibit } from '../world/architecture'
import type { DetailView } from '../world/framing'
import type { Settings } from './settings'
import { arc, clamp, damp, exp, lerp, pi, smooth } from './math'
import { coastPath, SPAWN } from '../world/plan'

export class FollowCamera {
  readonly lens = new PerspectiveCamera(51, 1, 0.045, 650)
  yaw = 0
  private desiredYaw = 0
  private tilt = 0.105
  private desiredTilt = 0.105
  private length = 4.5
  private wishLength = 4.5
  private boom = 4.5
  private inside = false
  private pauseRecenter = 0
  private departing = false
  private focus = new Vector3()
  private eye = new Vector3()
  private center = new Vector3()
  private right = new Vector3()
  private point = new Vector3()
  private detail?: DetailView
  private startAngle = new Quaternion()
  private progress = 0
  private blend = 0
  get closeup() {
    return !!this.detail && this.blend > 0.38
  }
  get firstPerson() {
    return this.inside
  }
  private framed = false
  private fixed = false
  private sprint = 0
  private heightVelocity = 0
  private reveal = new CatmullRomCurve3(
    [
      [-12, 1.95, 4.9],
      [-9.85, 2.485, 8.64],
      [-7.8, 3.36, 12.6],
      [-4.63, 3.14, 17.9],
      [-1.51, 2.38, 22.97],
      [-0.62, 2.14, 25.7],
      [0.73, 1.9876, 26.621]
    ].map(p => new Vector3(...p))
  )
  private gaze = new CatmullRomCurve3(
    [
      [-21.1, 5.26, -30],
      [-6, 3.2, -22],
      [5.06, 2.14, -9],
      [6.2, 1.9, 5.96],
      [3.3, 1.7, 13.7],
      [1.4, 1.6, 19],
      [0.189, 1.495, 21.978]
    ].map(p => new Vector3(...p))
  )
  constructor(
    private physics: Physics,
    private settings: Settings
  ) {
    this.resize()
  }
  resize() {
    this.lens.aspect = innerWidth / innerHeight
    this.lens.updateProjectionMatrix()
  }
  orbit(x: number, y: number, touch: boolean) {
    this.departing = false
    const scale = (touch ? 0.0057 : 0.0041) * this.settings.sensitivity
    this.desiredYaw += scale * x
    this.desiredTilt = clamp(this.desiredTilt + scale * y, -0.17, 1.22)
    this.pauseRecenter = 2.35
  }
  zoom(by: number) {
    this.wishLength = clamp(this.wishLength + by, 1.85, 7.6)
  }
  frame(target?: Exhibit) {
    this.framed = !!target
    if (target) {
      this.detail = target.detail
      this.point.copy(target.pos)
    }
  }
  reset(heading = 0) {
    this.yaw = this.desiredYaw = heading
    const at = this.physics.pos
    this.departing =
      Math.hypot(at.x - SPAWN[0], at.z - SPAWN[2]) < 0.04 && Math.abs(heading - this.arrivalYaw) < 0.01
    this.tilt = this.desiredTilt = 0.105
    this.boom = this.length = this.wishLength = 4.7
    this.framed = false
    this.detail = undefined
    this.inside = false
    this.progress = this.blend = this.heightVelocity = this.sprint = 0
    this.pauseRecenter = 1
    this.fixed = true
    this.update(0)
  }
  /** Ease out of the opening composition onto the path, up to the first
   * junction. Only a forward input with untouched camera uses this assist. */
  depart(forward: number, right: number, dt: number) {
    if (!this.departing) return
    const { x, z } = this.physics.pos
    if (forward < 0 || Math.abs(right) > 0.08 || z < 6 || !this.settings.motion) {
      this.departing = false
      return
    }
    if (forward < 0.1) return
    const ahead = 5.5
    const direction = Math.atan2(coastPath(z - ahead) - x, ahead)
    this.desiredYaw = damp(this.desiredYaw, clamp(direction, -0.24, 0.32), 1.72, dt)
  }
  opening(t: number) {
    // Ease out slowly at the arrival so the frame joins the normal boom.
    const u = 1 - Math.pow(1 - clamp(t), 1.54)
    this.lens.position.copy(this.reveal.getPoint(u))
    const look = this.gaze.getPoint(u)
    const settle = smooth(0.54, 1, u)
    const angle = this.arrivalYaw
    const offset = lerp(0.09, 0.19, smooth(0.4, 1.5, this.lens.aspect))
    const x = offset * Math.cos(angle),
      z = offset * Math.sin(angle)
    this.lens.position.x += settle * (x - 4.6741 * Math.sin(angle) - 0.73)
    this.lens.position.z += settle * (z + 4.6741 * Math.cos(angle) - 4.621)
    look.x += settle * (x - 0.189)
    look.z += settle * (z + 0.022)
    this.lens.lookAt(look)
    this.lens.fov = this.baseFov + 8 * (1 - u)
    this.lens.updateProjectionMatrix()
    this.lens.updateMatrixWorld()
  }
  get arrivalYaw() {
    // Reduced motion disables camera steering. Face the open stretch of road
    // from the outset so a straight input clears the posts around the bend.
    if (!this.settings.motion) return 0.045
    return lerp(-0.116, -0.295, smooth(1.12, 0.45, this.lens.aspect))
  }
  private get baseFov() {
    return lerp(51, 62, smooth(1.15, 0.46, this.lens.aspect))
  }
  lookout(view: 'lake' | 'summit', time: number) {
    const drift = this.settings.motion ? Math.sin(time * 0.13) : 0
    const cam = this.lens
    if (view === 'lake') {
      cam.position.set(-9, 1.17, 8)
      cam.lookAt(-24 + 1.9 * drift, 4.7, -30)
    } else {
      cam.position.set(41.98, 10.32, 4.2)
      cam.lookAt(-1, 12.62, -2.3 + 4.4 * drift)
    }
    cam.fov = view === 'lake' ? this.baseFov + 6 : this.baseFov - 3
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  update(dt: number) {
    const { motion: m, pos } = this.physics
    const strong = this.settings.motion
    this.pauseRecenter -= dt
    if (!this.departing && this.pauseRecenter <= 0 && m.speed > 1.45 && strong && !this.framed) {
      const d = arc(this.desiredYaw, m.heading)
      if (Math.abs(d) < 1.48) this.desiredYaw += d * exp(0.68, dt)
      this.desiredTilt = damp(this.desiredTilt, 0.15, 0.62, dt)
    }
    this.yaw = damp(this.yaw, this.desiredYaw, 28, dt)
    this.tilt = damp(this.tilt, this.desiredTilt, 24, dt)
    this.sprint = damp(this.sprint, m.sprint && strong ? smooth(2.4, 5, m.speed) : 0, 5, dt)
    this.length = damp(this.length, this.wishLength + this.sprint * 0.22, 12, dt)
    this.progress = strong ? clamp(this.progress + dt * (this.framed ? 1.43 : -1.89)) : Number(this.framed)
    this.blend = smooth(0, 1, this.progress)
    if (!this.framed && this.blend === 0) this.detail = undefined
    const sn = Math.sin(this.yaw),
      cs = Math.cos(this.yaw)
    const arm = this.length * (1 - 0.26 * this.blend)
    this.right.set(cs, 0, sn)
    if (this.fixed) {
      this.focus.copy(pos)
      this.focus.y += 1.495
    } else {
      const k = strong ? 21 : 48
      this.focus.x = damp(this.focus.x, pos.x, k, dt)
      this.focus.z = damp(this.focus.z, pos.z, k, dt)
      const target = pos.y + 1.495
      const rate = strong ? (m.grounded ? 21 : 11) : 32
      const delta = this.focus.y - target,
        v = this.heightVelocity
      const decay = Math.exp(-rate * dt)
      this.focus.y = target + (delta + (v + rate * delta) * dt) * decay
      this.heightVelocity = (v - rate * (v + rate * delta) * dt) * decay
    }
    this.center.copy(this.focus)
    const offset = lerp(0.09, 0.19, smooth(0.4, 1.5, this.lens.aspect))
    this.eye
      .set(-sn * Math.cos(this.tilt), Math.sin(this.tilt), cs * Math.cos(this.tilt))
      .multiplyScalar(arm)
      .addScaledVector(this.right, offset)
      .add(this.focus)
    const allow = this.physics.cameraDistance(this.focus, this.eye)
    const dist = this.eye.distanceTo(this.focus)
    if (allow < this.boom || this.fixed) this.boom = allow
    else this.boom = damp(this.boom, allow, 8, dt)
    this.lens.position.lerpVectors(this.focus, this.eye, clamp(this.boom / dist))
    // Use distance from the shoulder pivot. Measuring from the feet would
    // leave the backpack visible even when the lens touched the head.
    // Separate thresholds prevent flicker while grazing a wall or a tree.
    this.inside = this.boom < (this.inside ? 1.55 : 1.24)
    this.center.addScaledVector(this.right, offset * clamp(this.boom / arm))
    if (this.blend > 0.001 && !this.detail) {
      // Keep the inspected object on the visible side of the reading panel.
      this.center.lerp(this.point, this.blend * 0.76)
      if (this.lens.aspect > 1.1) this.center.addScaledVector(this.right, 0.56 * this.blend)
    }
    this.lens.lookAt(this.center)
    const cam = this.lens
    cam.fov = this.baseFov + 3.6 * this.sprint - 4 * this.blend
    if (this.detail && this.blend > 0) {
      const { eye, subject, fov } = this.detail
      const t = this.blend
      // Follow the clear boom into the character's eye line before leaning in.
      // This keeps the initial part of the move on the near side of any wall.
      const liveDistance = this.focus.distanceTo(eye)
      const reach = this.physics.cameraDistance(this.focus, eye)
      cam.position.lerp(this.focus, smooth(0, 0.56, t))
      cam.position.lerp(eye, smooth(0.56, 1, t) * clamp(reach / Math.max(0.001, liveDistance)))
      this.startAngle.copy(cam.quaternion)
      cam.lookAt(subject)
      cam.quaternion.slerp(this.startAngle, 1 - smooth(0.09, 0.82, t))
      const target = (360 / pi) * Math.atan(Math.tan((fov * pi) / 360) * Math.max(1, 1.16 / cam.aspect))
      cam.fov = lerp(cam.fov, Math.min(104, target), smooth(0.32, 1, t))
    }
    cam.updateProjectionMatrix()
    if (this.detail && this.blend > 0) {
      // Off-axis projection leaves the object fully visible beside the sheet.
      const phone = innerWidth <= 620
      const width = Math.min(424, innerWidth * (innerWidth <= 890 ? 0.53 : 0.39))
      cam.projectionMatrix.elements[8] =
        (phone ? 0 : Math.min(0.46, (width + innerWidth * 0.038) / innerWidth)) * this.blend
      cam.projectionMatrix.elements[9] = (phone ? -0.415 : 0) * this.blend
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    }
    cam.updateMatrixWorld()
    this.fixed = false
  }
}
