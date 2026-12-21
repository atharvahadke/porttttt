import * as T from 'three'
import type { Library } from './assets'
import { Performance, type Settings } from './settings'
import { random, tau } from './math'
import { Compatibility } from './compatibility'
import { LAKE } from '../world/plan'

function noiseMap() {
  const rand = random(914)
  const size = 256
  const data = new Uint8Array(size * size * 4)
  const seeds = new Float32Array(size * size).map(() => rand())
  function sample(x: number, y: number, n: number) {
    x *= n
    y *= n
    const a = Math.floor(x),
      b = Math.floor(y)
    let u = x - a,
      v = y - b
    u = u * u * (3 - 2 * u)
    v = v * v * (3 - 2 * v)
    const get = (j: number, k: number) => seeds[(j % n) + size * (k % n)]
    return (
      (1 - v) * (get(a, b) * (1 - u) + get(a + 1, b) * u) +
      v * (get(a, b + 1) * (1 - u) + get(a + 1, b + 1) * u)
    )
  }
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const k = (i + j * size) * 4,
        x = i / size,
        y = j / size
      data[k] =
        (sample(x, y, 6) * 0.53 + sample(x, y, 13) * 0.27 + sample(x, y, 26) * 0.13 + sample(x, y, 57) * 0.07) *
        255
      data[k + 1] = (sample(x, y, 24) * 0.47 + sample(x, y, 51) * 0.3 + sample(x, y, 109) * 0.23) * 255
      data[k + 2] = rand() * 255
      data[k + 3] = 255
    }
  const t = new T.DataTexture(data, size, size)
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}
export const sunDir = new T.Vector3(-0.342, 0.232, -0.91).normalize()
const skyCode = `
  uniform sampler2D uWest;
  uniform sampler2D uEast;
  uniform vec3 uSun;
  uniform float uTime;
  vec3 skyColor(vec3 d) {
    float az=atan(d.x,-d.z);
    float up=asin(clamp(d.y,-1.,1.));
    float h=up+.001;
    float w=az*.446/(1.+.24*abs(az*az));
    float e=mod(az+6.283185,6.283185)-3.14159;
    float crossfade=smoothstep(1.25,1.61,abs(az));
    float u=clamp(.503+w,.001,.999);
    float v=clamp(.12+h*1.5,.125,.997);
    float drift=.003*cos(uTime*.011)*smoothstep(.23,.48,h);
    vec3 west=texture2D(uWest,vec2(u+drift,v)).rgb;
    vec3 east=texture2D(uEast,vec2(clamp(.5+.253*e+drift,.001,.999),v)).rgb;
    vec3 c=mix(west,east,crossfade);
    c=mix(c,vec3(.092,.247,.442),smoothstep(.485,.76,h));
    float a=max(0.,dot(d,uSun));
    c+=vec3(1.,.68,.38)*(.066*pow(a,16.)+.108*pow(a,116.));
    return mix(vec3(.27,.34,.382),c,smoothstep(-.006,.011,d.y));
  }
`
const surfaceUniforms = `
  uniform sampler2D uNoise;
  uniform sampler2D uReflect;
  uniform mat4 uMirror;
  uniform float uTime;
  uniform vec3 uSun;
  uniform vec2 uPixel;
  float drip(vec2 p,float t){
    vec2 cell=floor(p);
    float q=fract(sin(dot(cell,vec2(12.32,124.7)))*4423.918);
    float age=fract(t+q);
    float d=length(fract(p)-.5+(q-.5)*.36);
    return sin(77.*(d-age*.38))*(1.-smoothstep(0.,.11,abs(d-.32*age)))*(1.-age)*step(.78,q);
  }
`
export class Stage {
  readonly scene = new T.Scene()
  readonly renderer: T.WebGLRenderer
  readonly perf: Performance
  readonly uniforms
  readonly sun = new T.DirectionalLight(0xffd19a, 3.24)
  private compact?: Compatibility
  private lake!: T.Mesh
  private mirror: T.WebGLRenderTarget
  private virtual = new T.PerspectiveCamera()
  private sky!: T.Mesh
  private noise = noiseMap()
  private frame = 0
  private shadowFocus = new T.Vector3(-999, 0, 0)
  private previous = new T.Vector3(900, 0, 0)
  private lastDirection = new T.Vector3()
  private previousView = new T.Vector3()
  private interactive = false
  private quietFrames = 3
  private direction = new T.Vector3()
  private dirty = true
  private glow!: T.Sprite
  private readonly base = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
  constructor(canvas: HTMLCanvasElement, settings: Settings) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false
    })
    const r = this.renderer
    r.toneMapping = T.ACESFilmicToneMapping
    r.toneMappingExposure = 1.05
    r.shadowMap.enabled = true
    r.shadowMap.type = T.PCFSoftShadowMap
    r.shadowMap.autoUpdate = false
    r.info.autoReset = false
    this.perf = new Performance(r.getContext() as WebGL2RenderingContext, () => this.resize())
    this.perf.use(settings.quality)
    this.mirror = new T.WebGLRenderTarget(512, 256, {
      type: r.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
      depthBuffer: true
    })
    this.uniforms = {
      uTime: { value: 0 },
      uPassage: { value: 0 },
      uNoise: { value: this.noise },
      uWest: { value: null as null | T.Texture },
      uEast: { value: null as null | T.Texture },
      uSun: { value: sunDir },
      uReflect: { value: this.mirror.texture },
      uMirror: { value: new T.Matrix4() },
      uPixel: { value: new T.Vector2(1 / 512, 1 / 256) }
    }
    this.scene.fog = new T.FogExp2(0xb5c8d0, 0.0108)
    this.scene.background = new T.Color(0x90b9ce)
    if (this.perf.software) this.compact = new Compatibility(this.sun, sunDir, this.uniforms)
    this.lights()
    this.resize()
  }
  private lights() {
    const sky = new T.HemisphereLight(0xcbdcff, 0xd2c1a4, 0.86)
    sky.layers.enableAll()
    const s = this.sun
    s.layers.enableAll()
    s.castShadow = true
    const far = 30
    Object.assign(s.shadow.camera, {
      left: -far,
      right: far,
      top: far * 0.62,
      bottom: -far * 0.62,
      near: 0.1,
      far: 148
    })
    s.shadow.camera.updateProjectionMatrix()
    s.shadow.normalBias = 0.024
    s.shadow.bias = -0.00026
    s.shadow.radius = 2
    this.scene.add(s, s.target, sky)
    const bounce = new T.DirectionalLight(0xd5e6ff, 0.24)
    bounce.position.set(2, 2.7, 1)
    bounce.layers.enableAll()
    this.scene.add(bounce)
  }
  init(assets: Library) {
    const { scene } = this
    this.uniforms.uWest.value = assets.tex.get('west')!
    this.uniforms.uEast.value = assets.tex.get('east')!
    const env = assets.tex.get('shore')
    if (env) {
      scene.environment = env
      scene.environmentIntensity = 0.56
    } else {
      const fill = new T.HemisphereLight(0xdfeeff, 0x76695b, 1.35)
      fill.layers.enableAll()
      scene.add(fill)
    }
    const skyGeo = new T.SphereGeometry(300, 42, 28)
    this.sky = new T.Mesh(
      skyGeo,
      new T.ShaderMaterial({
        uniforms: this.uniforms,
        side: T.BackSide,
        depthWrite: false,
        toneMapped: false,
        vertexShader: `
        varying vec3 dir;
        void main(){
          dir=position;
          vec4 xy=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
          gl_Position=xy.xyww;
        }`,
        fragmentShader: `
        varying vec3 dir;
        ${skyCode}
        void main(){
          vec3 d=normalize(dir);
          vec3 c=skyColor(d);
          c=mix(vec3(.207,.28,.346),c,smoothstep(-.019,.018,d.y));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`
      })
    )
    this.sky.frustumCulled = false
    this.sky.renderOrder = 1100
    this.sky.layers.enable(1)
    scene.add(this.sky)
    this.lake = new T.Mesh(
      new T.PlaneGeometry(850, 850),
      new T.ShaderMaterial({
        uniforms: this.uniforms,
        side: T.DoubleSide,
        vertexShader: `
        varying vec3 vPoint;
        void main(){
          vPoint=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(vPoint,1.);
        }`,
        fragmentShader: `
        varying vec3 vPoint;
        ${surfaceUniforms}
        vec2 waves(vec2 p,float t){
          vec2 n1=texture2D(uNoise,p*vec2(.036,.091)+t*.009).rg;
          vec2 n2=texture2D(uNoise,p.yx*vec2(.086,.019)+vec2(t*-.006,t*.002)).rg;
          return (n1+n2-1.);
        }
        void main(){
          vec3 view=normalize(cameraPosition-vPoint);
          float dist=distance(cameraPosition,vPoint);
          vec2 p=vPoint.xz;
          vec2 n=waves(p,uTime);
          n+=.34*waves(p*3.51,-uTime*.44);
          float rings=drip(p*.73,uTime*.62)*(1.-smoothstep(4.,28.,dist));
          vec3 N=normalize(vec3(n.x*.085,1.,n.y*.126+rings*.07));
          vec4 projected=uMirror*vec4(vPoint.x,-vPoint.y,vPoint.z,1.);
          vec2 uv=projected.xy/projected.w;
          uv+=n*vec2(.017,.044)+rings*.023;
          vec3 reflected=texture2D(uReflect,clamp(uv,.002,.998)).rgb;
          float fresnel=.174+.735*pow(1.-max(dot(view,N),0.),3.4);
          vec3 deep=mix(vec3(.009,.041,.052),vec3(.04,.14,.155),clamp(.48+n.y,0.,1.));
          vec3 result=mix(deep,reflected,clamp(fresnel+.042,0.,.97));
          float sun=max(dot(reflect(-view,N),uSun),.0);
          result+=vec3(1.,.58,.25)*(pow(sun,460.)*2.3+pow(sun,32.)*.175);
          result=mix(result,vec3(.156,.207,.264),smoothstep(47.,320.,dist)*.97);
          gl_FragColor=vec4(result,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
      })
    )
    this.lake.rotation.x = -Math.PI * 0.5
    this.lake.position.y = LAKE
    this.lake.renderOrder = 900
    scene.add(this.lake)
    this.glow = new T.Sprite(
      new T.SpriteMaterial({
        map: softDisc('255,193,111'),
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        fog: false,
        toneMapped: false,
        opacity: 0.158
      })
    )
    this.glow.scale.set(93, 93, 1)
    this.glow.renderOrder = 35
    scene.add(this.glow)
  }
  wet(m: T.MeshStandardMaterial, factor = 1) {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.uniforms)
      s.vertexShader =
        'varying vec3 vShore;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        vShore=(modelMatrix*vec4(position,1.)).xyz;
      `
        )
      s.fragmentShader = 'varying vec3 vShore;\n' + surfaceUniforms + s.fragmentShader
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        vec2 cell=vShore.xz;
        vec3 rain=texture2D(uNoise,cell*vec2(.077,.089)).rgb;
        vec3 fine=texture2D(uNoise,cell*.33).rgb;
        float pools=smoothstep(.532,.586,rain.r*.65+rain.g*.2+fine.r*.13+fine.g*.02);
        roughnessFactor=mix(clamp(roughnessFactor*.59,.28,.62),.135,pools);
      `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        vec3 originalNormal=normal;
        #include <normal_fragment_maps>
        vec2 warp=(normal-originalNormal).xz;
        normal=normalize(mix(normal,originalNormal,pools*.95));
      `
        )
        .replace(
          '#include <opaque_fragment>',
          `
        vec3 look=normalize(cameraPosition-vShore);
        float wetAngle=1.-max(0.,look.y);
        float rings=drip(cell*1.22,uTime*.56);
        vec4 q=uMirror*vec4(vShore,1.);
        vec2 uv=q.xy/q.w;
        uv+=(warp*.144+.048*(fine.xy-.5))*(1.-.95*pools)+rings*pools*.012;
        uv=clamp(uv,vec2(.003),vec2(.997));
        vec3 mir=texture2D(uReflect,uv).rgb;
        vec3 skyBlur=texture2D(uReflect,clamp(uv+vec2(.0,.017),.003,.997)).rgb;
        mir=mix(mir,skyBlur,.47-.40*pools);
        float glint=clamp(dot(reflect(-look,normalize(vec3((rain.g-.5)*.08,1.,(fine.g-.5)*.1))),uSun),0.,1.);
        float sheen=(.045+.39*pow(wetAngle,3.5))+pools*(.31+.14*wetAngle);
        sheen*=${factor.toFixed(3)}*(1.-smoothstep(.3,1.1,vShore.y));
        outgoingLight=mix(outgoingLight*(1.-.32*pools),mir,clamp(sheen,0.,.8));
        outgoingLight+=vec3(1.,.52,.155)*pow(glint,96.)*(.105+pools*.47);
        #include <opaque_fragment>
      `
        )
    }
    m.userData.reflection = factor
    m.customProgramCacheKey = () => 'wet' + factor
    return m
  }
  private drawReflection(camera: T.PerspectiveCamera) {
    const r = this.renderer,
      v = this.virtual
    v.position.copy(camera.position)
    v.position.y = -camera.position.y
    camera.getWorldDirection(this.direction)
    this.direction.y *= -1
    v.lookAt(this.direction.add(v.position))
    v.fov = camera.fov
    v.aspect = camera.aspect
    v.far = camera.far
    v.near = 0.065
    v.layers.set(1)
    v.updateProjectionMatrix()
    v.projectionMatrix.elements[8] = camera.projectionMatrix.elements[8]
    v.projectionMatrix.elements[9] = -camera.projectionMatrix.elements[9]
    v.updateMatrixWorld()
    this.uniforms.uMirror.value.copy(this.base).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse)
    r.setRenderTarget(this.mirror)
    r.render(this.scene, v)
    r.setRenderTarget(null)
    this.previous.copy(camera.position)
    camera.getWorldDirection(this.lastDirection)
    this.dirty = false
  }
  get needsRedraw() {
    return this.dirty
  }
  invalidate() {
    this.dirty = true
  }
  resize() {
    const r = this.renderer,
      q = this.perf.spec
    r.setPixelRatio(this.perf.ratio(this.interactive))
    r.setSize(innerWidth, innerHeight, false)
    const w = Math.round(q.reflection * Math.min(1, innerWidth / innerHeight)),
      h = Math.round((w * innerHeight) / innerWidth)
    this.mirror.setSize(w, h)
    this.uniforms.uPixel.value.set(1 / w, 1 / h)
    const shadow = this.sun.shadow
    if (q.shadow !== shadow.mapSize.x) {
      shadow.mapSize.set(q.shadow, q.shadow)
      shadow.map?.dispose()
      shadow.map = null
    }
    this.dirty = true
    r.shadowMap.needsUpdate = true
  }
  render(camera: T.PerspectiveCamera, position: T.Vector3, time: number, moving: boolean) {
    const r = this.renderer
    r.info.reset()
    this.uniforms.uTime.value = time
    this.glow.position.copy(camera.position).addScaledVector(sunDir, 105)
    camera.getWorldDirection(this.direction)
    const software = this.perf.software && this.perf.auto && this.perf.level === 0
    if (software) {
      if (moving || (this.frame > 0 && this.direction.dot(this.previousView) < 0.99997)) this.quietFrames = 0
      else this.quietFrames++
      const active = this.frame > 0 && this.quietFrames < 3
      if (active !== this.interactive) {
        this.interactive = active
        r.setPixelRatio(this.perf.ratio(active))
        if (!active) this.dirty = true
      }
    } else this.interactive = false
    this.previousView.copy(this.direction)
    if (this.dirty) this.compact?.refresh(this.scene, this.perf.level === 0)
    if (this.shadowFocus.distanceToSquared(position) > 5 || this.dirty) {
      this.shadowFocus.copy(position)
      this.sun.position.copy(position).addScaledVector(sunDir, 68)
      this.sun.target.position.copy(position)
      r.shadowMap.needsUpdate = true
    }
    const shadowStride = software ? 4 : Math.max(1, 2 - this.perf.level)
    if ((moving && this.frame % shadowStride === 0) || this.frame % 22 === 0) r.shadowMap.needsUpdate = true
    const shift = this.previous.distanceToSquared(camera.position)
    const diff = this.direction.dot(this.lastDirection)
    const stride = software ? 6 : this.perf.spec.stride
    const refresh = this.frame % stride === 0 && (shift > 0.0002 || diff < 0.99995 || moving)
    if (this.dirty || diff < 0.982 || shift > (software ? 3.24 : 1.35) || refresh || this.frame % 34 === 0)
      this.drawReflection(camera)
    r.render(this.scene, camera)
    this.frame++
  }
  dispose() {
    this.compact?.dispose()
    this.mirror.dispose()
    this.scene.environment?.dispose()
    this.noise.dispose()
    this.sun.shadow.dispose()
    this.scene.traverse(o => {
      if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Sprite) {
        o.geometry.dispose()
        for (const m of ([] as T.Material[]).concat(o.material)) {
          for (const v of Object.values(m)) if (v instanceof T.Texture) v.dispose()
          m.dispose()
        }
      }
    })
    this.renderer.dispose()
  }
}
export function softDisc(rgb = '0,0,0') {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!,
    grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [at, alpha] of [
    [0, 1],
    [0.15, 0.75],
    [0.36, 0.4],
    [0.64, 0.1],
    [1, 0]
  ])
    grad.addColorStop(at, 'rgba(' + rgb + ',' + alpha + ')')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}
export function contact(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  opacity: number
) {
  const o = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: softDisc(),
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1
    })
  )
  o.position.set(x, y, z)
  o.rotation.x = -tau / 4
  parent.add(o)
  return o
}
