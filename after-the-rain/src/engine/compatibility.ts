import * as T from 'three'
import { canopyVisibility } from './sightline'
import type { Stage } from './stage'

/**
 * Software rasterizers spend seconds compiling permutations of the physical
 * shader. Share one inexpensive sun/ambient shader for opaque props, with
 * skinning, wind, texture cutouts and the same directional shadow map.
 * Keep the bespoke sky, reflective pavement, water and glass shaders.
 */
export class Compatibility {
  private saved = new Map<T.Mesh, T.Material>()
  private cache = new Map<T.Material, T.ShaderMaterial>()
  private white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  private depth: { value: T.Texture | null } = { value: null }
  constructor(
    private light: T.DirectionalLight,
    private sun: T.Vector3,
    private world: Stage['uniforms']
  ) {
    this.white.needsUpdate = true
  }
  refresh(scene: T.Scene, enabled: boolean) {
    if (!enabled) {
      for (const [o, m] of this.saved) o.material = m
      this.saved.clear()
      return
    }
    scene.traverse(o => {
      if (!(o instanceof T.Mesh)) return
      const m = this.saved.get(o) ?? o.material
      if (m.userData.reflection || m.name === 'glass') {
        if (!this.saved.has(o)) this.saved.set(o, m)
        let shade = this.cache.get(m)
        if (!shade) {
          shade = m.name === 'glass' ? this.glazing() : this.pavement(m as T.MeshStandardMaterial)
          this.cache.set(m, shade)
        }
        o.material = shade
        return
      }
      if (
        m.transparent ||
        !(
          m instanceof T.MeshStandardMaterial ||
          m instanceof T.MeshLambertMaterial ||
          (m instanceof T.MeshBasicMaterial && m.alphaTest > 0)
        )
      )
        return
      if (!this.saved.has(o)) this.saved.set(o, m)
      const map = m.map || this.white
      map.updateMatrix()
      const prev = this.cache.get(m)
      if (prev) {
        prev.uniforms.tMap.value = map
        prev.uniforms.uTransform.value = map.matrix
        o.material = prev
        return
      }
      const glassLeaf = m.alphaTest > 0.01
      const standard = m instanceof T.MeshStandardMaterial
      const gain =
        o instanceof T.SkinnedMesh ? 2.45 : standard ? (o instanceof T.InstancedMesh ? 1.45 : 1.63) : 1
      const shade = new T.ShaderMaterial({
        vertexColors: m.vertexColors,
        side: m.side,
        uniforms: {
          tMap: { value: map },
          uTransform: { value: map.matrix },
          base: { value: m.color.clone().multiplyScalar(gain) },
          uSun: { value: this.sun },
          leaf: { value: glassLeaf ? 1 : 0 },
          unlit: { value: m instanceof T.MeshBasicMaterial ? 1 : 0 },
          time: this.world.uTime,
          uPassage: this.world.uPassage,
          canopy: { value: o.userData.canopy ? 1 : 0 },
          wind: { value: glassLeaf && o instanceof T.InstancedMesh && !o.name.startsWith('Distant') ? 1 : 0 },
          uShadowMatrix: { value: this.light.shadow.matrix },
          sunDepth: this.depth,
          alphaCut: { value: m.alphaTest },
          surface: { value: new T.Vector2(standard ? m.metalness : 0, standard ? m.roughness : 0.91) },
          glow: {
            value:
              m instanceof T.MeshBasicMaterial
                ? new T.Color(0)
                : m.emissive.clone().multiplyScalar(m.emissiveIntensity)
          }
        },
        vertexShader: `
          #include <common>
          #include <skinning_pars_vertex>
          varying vec2 coords;
          varying vec3 hue;
          varying vec3 illumination;
          varying vec3 collapse;
          varying vec3 projected;
          varying float haze;
          varying vec3 groveView;
          uniform mat3 uTransform;
          uniform mat4 uShadowMatrix;
          uniform vec3 uSun;
          uniform vec3 base;
          uniform vec2 surface;
          uniform float wind;
          uniform float time;
          uniform float leaf;
          void main(){
            coords=(uTransform*vec3(uv,1.)).xy;
            hue=base;
            #ifdef USE_COLOR
              hue*=color.rgb;
            #endif
            #ifdef USE_INSTANCING_COLOR
              hue*=instanceColor;
            #endif
            #include <skinbase_vertex>
            #include <begin_vertex>
            #include <beginnormal_vertex>
            #include <skinnormal_vertex>
            #include <skinning_vertex>
            vec4 v=vec4(transformed,1.);
            #ifdef USE_INSTANCING
              v=instanceMatrix*v;
              objectNormal=mat3(instanceMatrix)*objectNormal;
              float gust=sin(v.x*.72+v.z*.39+time*1.35)+.48*sin(v.x*2.14+time*2.4);
              v.xz+=wind*gust*min(.095,.011*abs(v.y-instanceMatrix[3].y))*vec2(1.,.43);
            #endif
            v=modelMatrix*v;
            vec3 n=normalize(mat3(modelMatrix)*objectNormal);
            vec3 V=normalize(cameraPosition-v.xyz);
            vec3 h=normalize(V+uSun);
            float front=dot(n,uSun);
            float ndl=max(max(front,0.),leaf*(.21+abs(front)*.364));
            float highlight=pow(max(dot(h,n),.001),mix(60.,6.,surface.y));
            vec3 sky=vec3(.356,.398,.448)*(.912+.285*n.y);
            vec3 rim=vec3(.042,.053,.071)*max(0.,dot(n,vec3(.34,.45,.49)));
            illumination=sky+rim+vec3(.07,.038,.018)*leaf;
            collapse=vec3(1.,.72,.439)*(1.12*ndl+highlight*(.056+surface.x*.644));
            projected=(uShadowMatrix*vec4(v.xyz+.027*n,1.)).xyz;
            vec4 cameraSpace=viewMatrix*v;
            groveView=cameraSpace.xyz;
            gl_Position=projectionMatrix*cameraSpace;
            float d=gl_Position.w*.0111;
            haze=1.-exp(-d*d*.265);
          }`,
        fragmentShader: `
          varying vec2 coords;
          varying vec3 hue;
          varying vec3 illumination;
          varying vec3 collapse;
          varying vec3 projected;
          varying float haze;
          varying vec3 groveView;
          uniform sampler2D tMap;
          uniform sampler2D sunDepth;
          uniform float alphaCut;
          uniform float unlit;
          uniform float canopy;
          uniform float uPassage;
          uniform vec3 glow;
          void main(){
            vec4 paint=texture2D(tMap,coords);
            if(alphaCut>0. && paint.a*smoothstep(.35,1.45,1./gl_FragCoord.w)<alphaCut)discard;
            if(canopy>.5){ ${canopyVisibility} }
            float light=1.;
            if(all(greaterThan(projected,vec3(0.)))&&all(lessThan(projected,vec3(1.)))){
              vec4 texel=texture2D(sunDepth,projected.xy);
              float depth=dot(texel,vec4(.99609375,.00389099,.000015199,.0000000596));
              light=.068+.932*step(projected.z-.00028,depth);
            }
            vec3 c=paint.rgb*(hue*mix(illumination+collapse*light,vec3(1.),unlit)+glow);
            gl_FragColor=vec4(mix(c,vec3(.442,.573,.63),haze),1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`
      })
      shade.name = 'Lightweight · ' + m.name
      shade.shadowSide = m.shadowSide
      if (glassLeaf) Object.assign(shade, { map, alphaTest: m.alphaTest })
      shade.onBeforeRender = () => {
        this.depth.value = this.light.shadow.map?.texture ?? null
      }
      this.cache.set(m, shade)
      o.material = shade
    })
  }
  private pavement(m: T.MeshStandardMaterial) {
    const shade = new T.ShaderMaterial({
      uniforms: {
        ...this.world,
        base: { value: m.color },
        tBase: { value: m.map || this.white },
        tNormal: { value: m.normalMap || this.white },
        relief: { value: m.normalMap ? 0.24 : 0 },
        strength: { value: m.userData.reflection },
        uShadowMatrix: { value: this.light.shadow.matrix },
        sunDepth: this.depth
      },
      vertexShader: `
        uniform mat4 uMirror;
        uniform mat4 uShadowMatrix;
        varying vec4 puddle;
        varying vec3 projected;
        varying vec3 site;
        varying vec2 st;
        void main(){
          st=uv;site=position;
          puddle=uMirror*vec4(site,1.);
          projected=(uShadowMatrix*vec4(site+.028*normal,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
        }`,
      fragmentShader: `
        uniform sampler2D uNoise;
        uniform sampler2D uReflect;
        uniform sampler2D tBase;
        uniform sampler2D tNormal;
        uniform sampler2D sunDepth;
        uniform vec3 uSun;
        uniform vec3 base;
        uniform float relief;
        uniform float uTime;
        uniform float strength;
        varying vec4 puddle;
        varying vec3 projected;
        varying vec3 site;
        varying vec2 st;
        float sampleDepth(vec2 v){
          float depth=dot(texture2D(sunDepth,v),vec4(.99609375,.00389099,.000015199,.0000000596));
          return step(projected.z-.00026,depth);
        }
        void main(){
          float light=1.;
          if(all(greaterThan(projected,vec3(0.)))&&all(lessThan(projected,vec3(1.)))){
            vec2 res=vec2(textureSize(sunDepth,0));
            vec2 coord=projected.xy*res-.5,weight=fract(coord);
            vec2 orig=(floor(coord)+.5)/res,d=1./res;
            light=.12+.88*mix(
              mix(sampleDepth(orig),sampleDepth(orig+vec2(d.x,0.)),weight.x),
              mix(sampleDepth(orig+vec2(0.,d.y)),sampleDepth(orig+d),weight.x),weight.y);
          }
          vec3 V=normalize(cameraPosition-site);
          vec2 p=site.xz;
          vec2 rain=texture2D(uNoise,p*vec2(.077,.089)).rg;
          vec2 fine=texture2D(uNoise,p*.33).rg;
          float pool=smoothstep(.532,.586,dot(rain,vec2(.65,.2))+dot(fine,vec2(.13,.02)));
          vec2 warp=(texture2D(tNormal,st).rg-.5)*relief;
          vec2 shift=(warp*.39+.037*(fine-.5))*(1.-.94*pool);
          vec2 cell=p*1.22;
          float hash=texture2D(uNoise,(floor(cell)+.5)/256.).b;
          float age=fract(uTime*.56+hash);
          float ring=length(fract(cell)-.5)-.32*age;
          float drip=step(.78,hash)*(1.-age)*(1.-smoothstep(0.,.09,abs(ring)))*sin(75.*ring);
          vec2 uv=puddle.xy/puddle.w+shift+vec2(pool*.012*drip);
          vec3 echo=texture2D(uReflect,clamp(uv,.004,.996)).rgb;
          vec3 N=normalize(vec3(warp.x,1.,warp.y));
          vec3 albedo=texture2D(tBase,st).rgb*base;
          vec3 dry=albedo*(vec3(1.38,1.64,1.94)+vec3(1.42,1.07,.71)*max(dot(N,uSun),0.)*light);
          vec3 quiet=normalize(vec3(shift.x*1.782+.012*(rain.y-.5),1.,shift.y*1.782+.027*(fine.y-.5)));
          float glint=max(dot(reflect(-V,quiet),uSun),0.);
          float spec=pow(glint,98.)*(1.18+pool*1.05)*(.49+.51*light);
          float fresnel=1.-max(V.y,0.);
          float coverage=(.045+.39*pow(fresnel,3.5)+pool*(.31+.14*fresnel))*strength;
          vec3 result=mix((dry+vec3(.027,.03,.041))*(1.-.32*pool),echo,clamp(coverage,0.,.78));
          result+=vec3(1.3,.86,.48)*spec;
          result*=mix(vec3(.50,.57,.65),vec3(1.),light);
          float f=distance(cameraPosition,site)*.008;
          gl_FragColor=vec4(mix(result,vec3(.442,.573,.63),1.-exp(-f*f)),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    shade.onBeforeRender = () => {
      this.depth.value = this.light.shadow.map?.texture ?? null
    }
    return shade
  }
  private glazing() {
    const g = new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      uniforms: { uSun: { value: this.sun } },
      vertexShader: `
        varying float edge;
        varying float glint;
        uniform vec3 uSun;
        void main(){
          vec4 p=modelMatrix*vec4(position,1.);
          vec3 v=normalize(cameraPosition-p.xyz);
          vec3 n=normalize(mat3(modelMatrix)*normal);
          edge=1.-abs(dot(n,v));
          glint=pow(max(dot(reflect(-v,n),uSun),0.),16.);
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader: `
        varying float edge;
        varying float glint;
        void main(){
          vec3 glass=mix(vec3(.162,.226,.264),vec3(.56,.68,.74),edge);
          gl_FragColor=vec4(glass+vec3(1.,.64,.28)*glint,.074+edge*.235+.18*glint);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    g.forceSinglePass = true
    return g
  }

  dispose() {
    this.white.dispose()
    for (const m of this.saved.values()) m.dispose()
    for (const m of this.cache.values()) m.dispose()
    this.saved.clear()
    this.cache.clear()
  }
}
