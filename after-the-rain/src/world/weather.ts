import * as T from 'three'
import { random, tau } from '../engine/math'
import { softDisc } from '../engine/stage'
import type { SiteContext } from './architecture'
import { printTexture } from './craft'

// Silhouettes are wing profiles with a hinged wrist and flight feathers.
// Each bird has a phase delay so the group catches the updraft in sequence.
function gulls(ctx: SiteContext) {
  const geo = new T.BufferGeometry()
  const v: number[] = [],
    faces: number[] = []
  const profile = [
    [0, 0.026, 0.15],
    [0.137, 0.072, 0.14],
    [0.246, 0.065, 0.074],
    [0.378, 0.033, 0.027],
    [0.515, -0.041, -0.056],
    [0.625, -0.115, -0.166]
  ]
  for (const side of [1, -1]) {
    for (let i = 0; i < profile.length; i++) {
      const [x, y, z] = profile[i]
      const j = v.length / 3
      v.push(x * side, y, z, x * side, y - 0.013, z - (i === 5 ? 0.009 : 0.171 - 0.018 * i))
      if (i) faces.push(j - 2, j - 1, j, j, j - 1, j + 1)
    }
  }
  const base = v.length / 3
  v.push(
    0,
    0.04,
    0.252,
    -0.061,
    0.008,
    0.011,
    0.061,
    0.008,
    0.011,
    -0.097,
    0,
    -0.232,
    0.097,
    0,
    -0.232,
    0,
    -0.043,
    0.035
  )
  for (const n of [0, 1, 2, 1, 2, 5, 1, 3, 2, 2, 3, 4, 0, 5, 1, 0, 5, 2]) faces.push(base + n)
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  geo.setIndex(faces)
  const r = random(55),
    seeds = []
  for (let i = 0; i < 14; i++) seeds.push(r() * tau, i < 8 ? i : i - 8, i < 8 ? 0 : 1, r())
  geo.setAttribute('variation', new T.InstancedBufferAttribute(new Float32Array(seeds), 4))
  const birds = new T.InstancedMesh(
    geo,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { clock: ctx.stage.uniforms.uTime },
      vertexShader: `
      uniform float clock;
      attribute vec4 variation;
      varying float depth;
      void main(){
        float seed=variation.x,idx=variation.y,g=variation.z;
        float wave=clock*13.1+seed;
        float sail=smoothstep(-.12,.31,sin(clock*.81+seed));
        vec3 p=position;
        float wrist=abs(p.x);
        p.y+=wrist*(.085+(1.-sail)*(.34*sin(wave-wrist*.94)));
        p.z+=.033*wrist*sin(wave)*sail;
        float heading=clock*(.116-g*.047)+.092*idx+g*2.27;
        float lift=sin(heading*3.2+seed*.31);
        p.y+=.083*sin(wave-.98)*(1.-sail)+.035*lift;
        vec3 forward=normalize(vec3(-sin(heading)*1.17,.11*lift,cos(heading)));
        vec3 right=normalize(cross(vec3(0.,1.,0.),forward));
        vec3 local=forward*p.z+right*p.x+vec3(0.,p.y-.185*p.x,0.);
        float radius=26.+variation.w*5.1+g*11.;
        vec3 center=vec3(-45.,9.5+g*8.,-35.)+vec3(radius*cos(heading),lift*1.8+seed*.34,radius*sin(heading));
        gl_Position=projectionMatrix*viewMatrix*vec4(local*(1.18+variation.w*.31)+center,1.);
        depth=gl_Position.w;
      }`,
      fragmentShader: `
      varying float depth;
      void main(){
        gl_FragColor=vec4(mix(vec3(.014,.016,.017),vec3(.197,.229,.24),smoothstep(19.,137.,depth)),1.);
        #include <colorspace_fragment>
      }`
    }),
    14
  )
  birds.name = 'A break in the cloud'
  birds.frustumCulled = false
  birds.layers.enable(1)
  ctx.stage.scene.add(birds)
}

function leaves(ctx: SiteContext) {
  const r = random(227)
  const leaf = printTexture(64, 96, g => {
    g.fillStyle = '#edaf57'
    g.beginPath()
    g.moveTo(31, 3)
    g.bezierCurveTo(48, 38, 74, 44, 34, 84)
    g.bezierCurveTo(1, 75, 9, 47, 31, 3)
    g.fill()
    g.strokeStyle = '#7e471a'
    g.lineWidth = 1.5
    g.beginPath()
    g.moveTo(31, 9)
    g.lineTo(34, 94)
    g.stroke()
    for (let j = 0; j < 6; j++) {
      g.beginPath()
      g.moveTo(33, 32 + j * 8)
      g.lineTo(17 + j * 0.3, 21 + j * 8)
      g.stroke()
    }
  })
  const o = new T.InstancedMesh(
    new T.PlaneGeometry(0.069, 0.128),
    new T.MeshBasicMaterial({ map: leaf, side: T.DoubleSide, alphaTest: 0.5 }),
    32
  )
  o.name = 'Sycamore leaf fall'
  o.frustumCulled = false
  const dummy = new T.Object3D()
  const locations = [
    [4.18, 19.68],
    [-3.14, 23.511],
    [4.763, 1.1],
    [-3.637, -3.42],
    [16.73, 23.335],
    [21.63, 8.23],
    [12.27, -23.856],
    [32.44, 1.07]
  ]
  const list = Array.from({ length: 32 }, (_, i) => {
    const [x, z] = locations[i % locations.length]
    o.setColorAt(i, new T.Color([0xe5c99b, 0xad733d, 0xebe79d, 0xdb994c][i % 4]))
    return { x: x + r() * 4 - 2, z: z + r() * 4 - 2, s: r() * tau, phase: r(), speed: 0.058 + r() * 0.044 }
  })
  ctx.stage.scene.add(o)
  ctx.animated.push(t => {
    for (let i = 0; i < list.length; i++) {
      const { x, z, s, phase, speed } = list[i]
      const d = (phase + t * speed) % 1
      const fall = s + t * 1.84
      dummy.position.set(
        x + Math.cos(fall) * 0.411 + d * 0.7,
        6.73 - 7.11 * d + 0.139 * Math.cos(fall * 2),
        z + 0.35 * Math.sin(fall * 0.82) + 0.72 * d
      )
      dummy.rotation.set(0.87 + Math.sin(fall * 2) * 0.536, s + t * 2.32, Math.cos(fall * 1.34) * 0.84)
      dummy.scale.setScalar(Math.min(1, (1 - d) * 10))
      dummy.updateMatrix()
      o.setMatrixAt(i, dummy.matrix)
    }
    o.instanceMatrix.needsUpdate = true
  })
}

export function weather(ctx: SiteContext) {
  gulls(ctx)
  leaves(ctx)
  const mist = softDisc('255,255,255')
  const r = random(414)
  for (let i = 0; i < 8; i++) {
    const layer = new T.Sprite(
      new T.SpriteMaterial({
        map: mist,
        color: 0xc1cdc8,
        transparent: true,
        fog: false,
        opacity: 0.11,
        depthWrite: false
      })
    )
    const x = -73 + 14 * i,
      z = -64 - r() * 32
    layer.scale.set(64 + r() * 34, 3 + r() * 2.2, 1)
    layer.position.set(x, 0.05 + r() * 1.84, z)
    ctx.stage.scene.add(layer)
    ctx.animated.push(t => {
      layer.position.x = x + 5.1 * Math.sin(t * 0.045 + i * 0.9)
    })
  }
}
