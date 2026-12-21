import * as T from 'three'
import { Assembly, type WorldContext } from './craft'
import { bank, baseHeight, coastPath, trails, LAKE } from './plan'
import { clamp, lerp, pi, random, type Point } from '../engine/math'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

function meshGrid(nx: number, nz: number, fn: (i: number, j: number) => number[], flip = false) {
  const g = new T.BufferGeometry()
  const points = [],
    indices = [],
    uv = []
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const [x, y, z, u, v] = fn(i, j)
      points.push(x, y, z)
      uv.push(u, v)
      const a = j * (nx + 1) + i,
        b = a + nx + 1
      if (j < nz && i < nx)
        indices.push(...(flip ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1]))
    }
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(new T.Uint32BufferAttribute(indices, 1))
  g.computeVertexNormals()
  return g
}
// Keep the complete regular grid for Rapier. A level, planar patch only
// needs two triangles on screen, with the same metre-based texture UVs.
// Leave the fine triangles wherever the ground curves or meets the water.
function groundFaces(terrain: T.BufferGeometry, nx: number, nz: number) {
  const out: number[] = [],
    positions = terrain.attributes.position
  const patch = (x: number, z: number, w: number, d: number) => {
    let low = Infinity,
      high = -Infinity
    for (let j = z; j <= z + d; j++)
      for (let i = x; i <= x + w; i++) {
        const y = positions.getY(j * (nx + 1) + i)
        low = Math.min(low, y)
        high = Math.max(high, y)
      }
    if (high < LAKE - 0.08) return
    if (w * d === 1 || high - low < 0.0001) {
      const a = z * (nx + 1) + x,
        b = a + d * (nx + 1)
      out.push(a, b, a + w, a + w, b, b + w)
    } else if (w > d) {
      const mid = Math.floor(w / 2)
      patch(x, z, mid, d)
      patch(x + mid, z, w - mid, d)
    } else {
      const mid = Math.floor(d / 2)
      patch(x, z, w, mid)
      patch(x, z + mid, w, d - mid)
    }
  }
  for (let z = 0; z < nz; z += 6)
    for (let x = 0; x < nx; x += 6) patch(x, z, Math.min(6, nx - x), Math.min(6, nz - z))
  terrain.setIndex(out)
}
export function land(ctx: WorldContext) {
  const { lib, stage, physics } = ctx
  const terrain = meshGrid(132, 114, (i, j) => {
    const x = -39 + i * 0.86,
      z = -47 + j * 0.823
    return [x, baseHeight(x, z), z, x / 3.4, z / 3.4]
  })
  physics.ground(terrain.attributes.position.array as Float32Array, terrain.index!.array as Uint32Array)
  groundFaces(terrain, 132, 114)
  const turf = new T.MeshStandardMaterial({
    ...lib.maps('grass'),
    color: 0x788863,
    roughness: 0.98,
    normalScale: new T.Vector2(0.61, 0.61),
    aoMapIntensity: 0.77
  })
  turf.onBeforeCompile = s => {
    s.uniforms.uForest = { value: lib.tex.get('forest-color') ?? lib.tex.get('grass-color') }
    s.uniforms.uNoise = stage.uniforms.uNoise
    s.vertexShader =
      'varying vec3 site;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n site=position;')
    s.fragmentShader =
      'varying vec3 site;uniform sampler2D uForest;uniform sampler2D uNoise;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 p=site.xz;
      float n=texture2D(uNoise,p*.022).r*.74+.26*texture2D(uNoise,p*.116).r;
      float edge=1.-smoothstep(-.32,.15,site.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uForest,p*.29).rgb*.47,max(smoothstep(.35,.63,n),edge));
      diffuseColor.rgb*=mix(.61,1.12,n);
    `
      )
  }
  const ground = new T.Mesh(terrain, turf)
  ground.receiveShadow = true
  ground.name = 'Moraine'
  stage.scene.add(ground)
  const roadMat = stage.wet(
    new T.MeshStandardMaterial({
      ...lib.maps('path'),
      color: 0x96928c,
      roughness: 0.86,
      normalScale: new T.Vector2(0.55, 0.55)
    })
  )
  const setts = stage.wet(
    new T.MeshStandardMaterial({
      ...lib.maps('setts'),
      color: 0x92928d,
      roughness: 0.95,
      normalScale: new T.Vector2(0.72, 0.72)
    }),
    0.66
  )
  const kerb = stage.wet(
    new T.MeshStandardMaterial({
      ...lib.maps('concrete'),
      color: 0x9d9991,
      normalScale: new T.Vector2(0.49, 0.49)
    }),
    0.48
  )
  const borders = new Assembly(ctx, 'Rain gutters')
  const grouped = new Map<T.Material, T.BufferGeometry[]>()
  function add(mat: T.Material, geo: T.BufferGeometry) {
    if (!grouped.has(mat)) grouped.set(mat, [])
    grouped.get(mat)!.push(geo)
  }
  for (let index = 0; index < trails.length; index++) {
    const trail = trails[index]
    const isRoad = trail.finish === 'road',
      track = trail.finish === 'track'
    const path = new T.CatmullRomCurve3(trail.pts.map(([x, z]) => new T.Vector3(x, 0, z)))
    const length = path.getLength(),
      rows = Math.ceil(length / (track ? 0.56 : isRoad ? 0.42 : 0.58)),
      half = trail.width * 0.5
    const h = isRoad ? 0.043 : track ? 0.024 : 0.033
    function at(t: number, offset: number): Point {
      const f = path.getPointAt(clamp(t)),
        n = path.getTangentAt(clamp(t))
      return [f.x - n.z * offset, f.z + n.x * offset]
    }
    const strip = (x0: number, x1: number, extra: number, cols = 5, size = 3.8) =>
      meshGrid(
        cols,
        rows,
        (i, j) => {
          const t = j / rows,
            off = lerp(x0, x1, i / cols),
            [x, z] = at(t, off)
          const y = baseHeight(x, z) + h + extra
          return [x, y, z, isRoad ? off / size : x / size, isRoad ? (t * length) / size : z / size]
        },
        true
      )
    add(isRoad ? roadMat : setts, strip(-half, half, 0, track ? 7 : 3, track ? 4.4 : 4.16))
    if (isRoad) {
      for (const side of [-1, 1]) {
        const rim = side * half
        add(kerb, strip(rim - 0.108, rim + 0.108, 0.018, 1))
        add(setts, strip(rim - 0.315, rim + 0.315, -0.008, 2, 1.8))
        for (let t = 0; t < length; t += 1.34) {
          const [x, z] = at(t / length, rim)
          const [xx, zz] = at((t + 0.13) / length, rim)
          borders.part(
            ctx.mat.black,
            x,
            baseHeight(x, z) + 0.062,
            z,
            0.21,
            0.003,
            0.012,
            Math.atan2(xx - x, zz - z)
          )
        }
      }
    } else if (!track && index !== 7) {
      for (const side of [-1, 1]) add(kerb, strip(side * half - 0.064, side * half + 0.064, 0.005, 2))
    }
  }
  borders.finish(false, false)
  for (const [mat, geos] of grouped) {
    const o = new T.Mesh(mergeGeometries(geos, false), mat)
    o.receiveShadow = true
    o.name = 'Waterfront pavement'
    stage.scene.add(o)
    for (const g of geos) g.dispose()
  }
  function wall(ax: number, az: number, bx: number, bz: number, depth = 0.23) {
    physics.box(
      (ax + bx) * 0.5,
      2,
      (az + bz) * 0.5,
      depth,
      9,
      Math.hypot(ax - bx, az - bz) + 0.12,
      Math.atan2(bx - ax, bz - az),
      'stone',
      false
    )
  }
  for (let z = -36; z < 37; z++)
    if ((z < -34 || z >= -30) && z !== 31 && z !== 32) wall(bank(z) - 0.17, z, bank(z + 1) - 0.17, z + 1)
  const dock = coastPath(32) - 5.8
  wall(dock - 3.3, 31, bank(31), 31)
  wall(dock - 3.3, 33, bank(33), 33)
  wall(dock - 3.3, 31, dock - 3.3, 33)
  for (let i = 0; i < 32; i++) {
    const a = (i * pi) / 16,
      b = ((i + 1) * pi) / 16
    if (Math.abs(Math.sin((a + b) / 2)) < 0.32 && Math.cos(a) > 0) continue
    wall(-27 + 6.45 * Math.cos(a), -32 + 5.8 * Math.sin(a), -27 + 6.45 * Math.cos(b), -32 + 5.8 * Math.sin(b))
  }
  wall(-21, -33.8, -8, -33.8)
  wall(-21, -30.2, -8, -30.2)
  physics.box(58, 5, 0, 1, 35, 86, 0, 'stone', false)
  physics.box(27, 5, -36, 72, 35, 0.45, 0, 'stone', false)
  physics.box(26, 5, 36, 68, 35, 0.45, 0, 'stone', false)
}
export function waterfront(ctx: WorldContext) {
  const { mat } = ctx,
    rand = random(147)
  const fences = new Assembly(ctx, 'Promenade · weathered oak and wire')
  type Rail = [number, number, number]
  for (const [start, count] of [
    [26.62, 4],
    [14.8, 7],
    [-7, 8]
  ]) {
    let previous: Rail | null = null
    for (let i = 0; i < count; i++) {
      const z = start - i * 2.46,
        x = coastPath(z) - 2.52
      fences.part(mat.timber, x, 0.31, z, 0.152, 1.23, 0.16, rand() * 0.22, 0xffffff, 0.012)
      fences.part(mat.iron, x, 0.925, z, 0.164, 0.061, 0.172, 0, 0xffffff, 0.012)
      fences.part(mat.iron, x, 0.132, z, 0.16, 0.26, 0.17)
      for (const y of [0.45, 0.795]) {
        fences.pipe(mat.iron, [x, y, z], [x + 0.109, y, z], 0.028)
        if (previous)
          fences.cord(mat.zinc, [previous[0] + 0.083, y, previous[2]], [x + 0.083, y, z], 0.16, 0.012)
      }
      if (previous) {
        const dx = x - previous[0],
          dz = z - previous[2]
        fences.block(
          (x + previous[0]) / 2,
          0.48,
          (z + previous[2]) / 2,
          0.16,
          0.94,
          Math.hypot(dx, dz),
          Math.atan2(dx, dz)
        )
      }
      previous = [x, 0.45, z]
    }
  }
  fences.finish()
  const fittings = new Assembly(ctx, 'Shoreline fixtures')
  for (const z of [30.4, 18.4, 7.4, -0.5, -10.2, -25]) {
    const x = coastPath(z) - 2.49
    fittings.part(mat.iron, x, 0.375, z, 0.123, 0.78, 0.123, 0, 0xffffff, 0.009)
    fittings.part(mat.light(0xffdaa0), x, 0.738, z, 0.132, 0.166, 0.132)
    fittings.part(mat.iron, x, 0.852, z, 0.153, 0.063, 0.153, 0, 0xffffff, 0.011)
    fittings.part(mat.iron, x, 0.058, z, 0.205, 0.095, 0.205)
    fittings.halo(x, 0.755, z, 0.85, 0.47)
    ctx.physics.post(x, 0, z, 0.093, 0.8)
  }
  fittings.finish()
  // Small gaps at the edge open onto private seats facing the lake.
  for (const z of [29.3]) {
    const x = coastPath(z) - 3.0
    ctx.props.place('bench', ctx.stage.scene, [x, 0.05, z], 1.37, -pi / 2, 47)
    ctx.physics.box(x, 0.38, z, 0.59, 0.8, 1.85)
  }
  for (const [x, z, span, turn] of [
    [-9.46, 17.23, 1.42, 0.2],
    [-11.21, 14, 2.19, -1.43],
    [-15.47, -30.19, 1.174, 0.18],
    [-26, -25, 1.7, 2.375],
    [-7.96, 33.68, 2.063, -0.6],
    [-5.31, 34.08, 1.273, 2.38]
  ])
    ctx.props.place('boulder', ctx.stage.scene, [x, LAKE - 0.37, z], span, turn, 58)
  const board = new Assembly(ctx, 'Jetty')
  const z = -32
  for (let i = 0; i < 66; i++) {
    const x = -22.65 + i * 0.224
    board.part(mat.oak, x, 0.045, z, 0.216, 0.103, 3.42, 0, [0xeadad1, 0xf4eee7, 0xfff5eb][i % 3])
  }
  for (const side of [-1, 1]) {
    const off = z + side * 1.56
    board.part(mat.timber, -15.4, -0.118, off, 15.1, 0.25, 0.21)
    board.part(mat.timber, -15.4, 1.04, off, 15.15, 0.109, 0.13)
    board.part(mat.iron, -15.4, 0.61, off, 15.1, 0.06, 0.064)
    for (let x = -22.8; x <= -7.8; x += 1.48) {
      board.part(mat.timber, x, -0.412, off, 0.164, 3, 0.168)
      board.part(mat.iron, x, -0.39, off, 0.189, 0.156, 0.19)
    }
    board.block(-15.3, 0.51, off, 14.5, 1, 0.17)
  }
  board.block(-15.38, 0.01, z, 14.98, 0.176, 3.36, 0, 'timber')
  board.finish()
  const dock = new Assembly(ctx, 'Quiet water · dock', coastPath(32) - 5.8, 0, 32)
  for (let j = 0; j < 31; j++) dock.part(mat.oak, -3.3 + j * 0.225, 0.02, 0, 0.217, 0.105, 2)
  dock.block(0, -0.06, 0, 6.98, 0.26, 2, 0, 'timber')
  for (let j = 0; j <= 3; j++)
    for (const side of [-1, 1]) {
      const x = -3.34 + j * 2.22
      dock.pipe(mat.timber, [x, LAKE - 0.6, side * 0.91], [x, 0.34, side * 0.91], 0.105)
      dock.pipe(mat.iron, [x, 0.29, side * 0.91], [x, 0.36, side * 0.91], 0.11)
    }
  dock.finish()
}
