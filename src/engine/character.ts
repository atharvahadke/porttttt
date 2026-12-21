import * as T from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import type { Physics } from './physics'
import { walkingHeight } from '../world/plan'
import { clamp, damp, exp, lerp, pi, smooth } from './math'

type Leg = { hip: T.Object3D; knee: T.Object3D; ankle: T.Object3D; correction: number }
const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3(),
  d = new T.Vector3(),
  e = new T.Vector3()
const original = new T.Quaternion(),
  tmp = new T.Quaternion(),
  target = new T.Quaternion()
function rotateSegment(bone: T.Object3D, from: T.Vector3, to: T.Vector3) {
  bone.getWorldQuaternion(original)
  tmp.setFromUnitVectors(from.normalize(), to.normalize())
  bone.parent!.getWorldQuaternion(target)
  bone.quaternion.copy(target.invert().multiply(tmp).multiply(original))
  bone.updateWorldMatrix(false, true)
}
export class Character {
  readonly root = new T.Group()
  private mixer: T.AnimationMixer
  private actions: Record<string, T.AnimationAction> = {}
  private legs: Leg[] = []
  private spine: T.Object3D
  private head: T.Object3D
  private progress = 0
  private weights: Record<string, number> = {
    Idle: 1,
    Walk: 0,
    Jog: 0,
    Sprint: 0,
    Jump: 0,
    Turn: 0,
    Inspect: 0
  }
  private footIndex = 0
  private land = 0
  private height = 0
  private inspectTime = 0
  private lastAir = false
  onStep: (left: boolean, force: number) => void = () => {}
  constructor(
    readonly data: GLTF,
    private physics: Physics,
    scene: T.Scene
  ) {
    this.root.add(data.scene)
    this.root.name = 'Visitor'
    scene.add(this.root)
    data.scene.traverse(o => {
      if (!(o instanceof T.Mesh)) return
      o.frustumCulled = false
      o.castShadow = o.receiveShadow = true
      o.layers.enable(1)
      const m = o.material as T.MeshStandardMaterial
      m.envMapIntensity = 0.64
      if (m.name === 'Shell') {
        m.color.setRGB(2.38, 0.85, 0.082)
        m.roughness = 0.75
      }
      if (m.name === 'Complexion' || m.name === 'Hands' || m.name === 'Neckline') m.color.multiplyScalar(0.79)
      if (m.name.startsWith('Rucksack')) {
        m.roughness = 0.59
        m.color.setRGB(0.74, 0.81, 0.85)
      }
      if (m.name === 'Hair') m.side = T.DoubleSide
    })
    const joint = (key: string) => data.scene.getObjectByName(key)!
    this.spine = joint('Spine1')
    this.head = joint('Head')
    this.legs = ['Left', 'Right'].map(side => ({
      hip: joint(side + 'UpLeg'),
      knee: joint(side + 'Leg'),
      ankle: joint(side + 'Foot'),
      correction: 0
    }))
    this.mixer = new T.AnimationMixer(data.scene)
    for (const clip of data.animations) {
      const action = this.mixer.clipAction(clip)
      action.enabled = true
      action.paused = true
      action.setEffectiveWeight(clip.name === 'Idle' ? 1 : 0).play()
      this.actions[clip.name] = action
    }
    this.snap()
  }
  snap() {
    this.root.position.copy(this.physics.pos)
    this.root.rotation.y = pi - this.physics.motion.heading
    this.height = walkingHeight(this.root.position.x, this.root.position.y, this.root.position.z)
    this.progress = this.footIndex = this.inspectTime = this.land = 0
    this.lastAir = false
    for (const leg of this.legs) leg.correction = 0
    for (const key in this.weights) this.weights[key] = key === 'Idle' ? 1 : 0
    this.update(0, 0)
  }
  inspect() {
    this.inspectTime = 1.42
  }
  update(dt: number, time: number) {
    const { motion: m, pos } = this.physics
    const speed = m.speed
    const air = !m.grounded && m.airTime > 0.018
    if (this.lastAir && !air && m.onLand > 0) {
      this.onStep(false, 1.25)
      this.land = 0.22
    }
    this.lastAir = air
    this.inspectTime = Math.max(0, this.inspectTime - dt)
    this.land = Math.max(0, this.land - dt)
    const moving = smooth(0.025, 0.85, speed)
    const jog = smooth(1.94, 3.0, speed)
    const sprint = smooth(3.3, 4.72, speed)
    const turning = (1 - moving) * smooth(2, 8, Math.abs(m.turnRate))
    // Metres per two contacts, calibrated to the rearward motion of each
    // planted shoe on the retargeted rig. Interpolate as the gait changes.
    const stride = lerp(lerp(1.7, 2.255, jog), 2.89, sprint)
    this.progress += dt * (speed / stride + turning * 1.2)
    if (this.progress > 100) this.progress -= 100
    const foot = Math.floor((this.progress - 0.04 * sprint) * 2)
    if (foot !== this.footIndex && m.grounded && speed > 0.48)
      this.onStep(foot % 2 === 0, clamp(0.53 + speed * 0.1))
    this.footIndex = foot
    const action = air ? 1 : this.land > 0 ? smooth(0, 0.22, this.land) : 0
    const reach = Number(this.inspectTime > 0 && m.grounded)
    const walkWeight = moving * (1 - jog)
    const desired: Record<string, number> = {
      Idle: Math.max(0, 1 - moving - turning),
      Walk: walkWeight,
      Jog: moving * jog * (1 - sprint),
      Sprint: moving * sprint,
      Turn: turning,
      Jump: action,
      Inspect: reach
    }
    let sum = 0
    for (const k of Object.keys(this.weights)) {
      const v = k === 'Jump' || k === 'Inspect' ? desired[k] : desired[k] * (1 - action) * (1 - reach)
      this.weights[k] = damp(this.weights[k], v, k === 'Jump' ? 24 : 16, dt)
      sum += this.weights[k]
    }
    for (const [key, o] of Object.entries(this.actions)) {
      const duration = o.getClip().duration
      o.setEffectiveWeight(this.weights[key] / Math.max(sum, 0.001))
      switch (key) {
        case 'Idle':
          o.time = time % duration
          break
        case 'Inspect':
          o.time = clamp(1 - this.inspectTime / 1.42) * duration
          break
        case 'Jump':
          o.time =
            duration *
            (air
              ? lerp(0.165, 0.706, clamp((5.05 - m.yVelocity) / 10.1))
              : lerp(0.72, 0.998, 1 - this.land / 0.22))
          break
        default:
          o.time = (this.progress % 1) * duration
      }
    }
    this.mixer.update(0)
    this.height = m.grounded ? damp(this.height, walkingHeight(pos.x, pos.y, pos.z), 28, dt) : pos.y
    // A running foot comes forward before it touches down. Let the pelvis
    // rise through that short airborne portion of each half-stride.
    const phase = ((this.progress + 0.25) % 0.5) - 0.25
    const flight = smooth(-0.155, -0.063, phase) * smooth(0.056, -0.014, phase)
    this.root.position.set(
      pos.x,
      this.height + flight * (0.051 * this.weights.Sprint + 0.018 * this.weights.Jog),
      pos.z
    )
    this.root.rotation.y = pi - m.heading
    this.spine.rotation.z += clamp(-m.turnRate * 0.018, -0.25, 0.25) * smooth(0.65, 3, speed)
    this.spine.rotation.x += 0.15 * m.grade + 0.006 * Math.sin(time * 1.81)
    this.head.rotation.y -= clamp(m.turnRate * 0.028, -0.24, 0.24)
    this.root.updateMatrixWorld(true)
    if (!air) for (const leg of this.legs) this.ground(leg, dt)
  }
  private ground(leg: Leg, dt: number) {
    const { hip, knee, ankle } = leg
    const foot = ankle.getWorldPosition(c)
    const y = this.physics.floor(foot.x, this.physics.pos.y + 0.425, foot.z, 1.05)
    const delta = y === undefined ? 0 : walkingHeight(foot.x, y, foot.z, true) - this.height
    const correction = clamp(delta, -0.15, 0.24) * (1 - smooth(0.15, 0.34, foot.y - this.height))
    leg.correction = lerp(leg.correction, correction, exp(23, dt))
    if (Math.abs(leg.correction) < 0.004) return
    // Two-segment IK. Preserve the captured ankle rotation and knee bend plane.
    hip.getWorldPosition(a)
    knee.getWorldPosition(b)
    const ankleWorld = ankle.getWorldQuaternion(new T.Quaternion())
    const l1 = a.distanceTo(b),
      l2 = b.distanceTo(c)
    const goal = c.clone()
    goal.y += leg.correction
    const L = clamp(goal.distanceTo(a), 0.16, l1 + l2 - 0.0001)
    const axis = d.subVectors(goal, a).normalize()
    const pole = e.subVectors(b, a)
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    const h = (l1 * l1 + L * L - l2 * l2) / (2 * L)
    const wanted = axis
      .clone()
      .multiplyScalar(h)
      .addScaledVector(pole, Math.sqrt(Math.max(0, l1 * l1 - h * h)))
    rotateSegment(hip, b.sub(a), wanted)
    knee.getWorldPosition(b)
    ankle.getWorldPosition(c)
    rotateSegment(knee, c.sub(b), goal.sub(b))
    ankle.quaternion.copy(knee.getWorldQuaternion(tmp).invert().multiply(ankleWorld))
  }
  dispose() {
    this.mixer.stopAllAction()
    this.mixer.uncacheRoot(this.data.scene)
  }
}
