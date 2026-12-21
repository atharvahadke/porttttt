// These are directions on foot from each entrance, in world metres.
// The test deliberately drives Rapier through the doorways and around furniture.
export const interiors = {
  'home-1': [[10.57, 9.76]],
  'home-2': [
    [8.28, 9.58],
    [8.19, 7.18]
  ],
  'home-3': [
    [9.36, 9.58],
    [9.75, 6.15],
    [12.79, 5.14]
  ],
  'home-4': [
    [8.5, 9.56],
    [9.94, 8.22],
    [10.37, 8.02]
  ],
  'lighthouse-1': [[-26.52, -32.16]],
  'lighthouse-2': [
    [-25.59, -32],
    [-26.44, -31.34]
  ],
  'lab-1': [
    [26.5, -6.61],
    [29.87, -5.12]
  ],
  'lab-2': [
    [28.4, -6.6],
    [28.91, -9.7],
    [29.72, -10.49]
  ],
  'lab-3': [
    [26.58, -6.6],
    [26.69, -7.67]
  ],
  'workshop-1': [[9.47, -16.68]],
  'workshop-101': [
    [9.58, -12.22],
    [14.47, -12.41]
  ],
  'archive-1': [
    [25.19, 17.48],
    [27.61, 16.38],
    [30.45, 16.38]
  ],
  'archive-2': [
    [25.19, 17.48],
    [27.51, 18.48],
    [30.51, 18.5]
  ],
  'archive-3': [
    [25.4, 17.5],
    [29.17, 17.5],
    [29.47, 20.77],
    [30.55, 20.62]
  ],
  'observatory-1': [[45.18, 4.39]],
  'observatory-2': [
    [44.34, 4],
    [45.8, 2.09],
    [48.4, 2.33],
    [48.38, 3.24]
  ],
  'observatory-102': [[42.68, 0.42]]
}
export const secrets = {
  'home-103': [
    [-0.7, 25.54],
    [-1.43, 28.43],
    [-3.53, 29.39]
  ],
  'lighthouse-104': [
    [-0.91, 25.61],
    [-1.51, 28.81],
    [-0.63, 32.03],
    [-7.46, 32.11]
  ]
}

// Installed in a manually stepped page. Restores the draw method after the probe.
export function installWalk() {
  const sim = window.game
  const ph = sim.physics
  function walkPath(points, run = false) {
    const p = ph.pos
    let count = 0,
      maxY = p.y,
      minY = p.y,
      prev,
      failed = false
    const furthest = []
    for (const [x, z] of points) {
      let best = Infinity,
        idle = 0
      const rad = run ? 0.46 : 0.23
      while (Math.hypot(p.x - x, p.z - z) > rad && count < 14000) {
        const distance = Math.hypot(p.x - x, p.z - z)
        const heading = Math.atan2(x - p.x, p.z - z)
        ph.update(1 / 90, { forward: Math.min(1, distance / (run ? 0.97 : 0.31)), right: 0, run }, heading)
        if (distance < best - 0.004) {
          best = distance
          idle = 0
        } else idle++
        count++
        maxY = Math.max(maxY, p.y)
        minY = Math.min(minY, p.y)
        if (idle > 60) {
          failed = true
          prev = [x, z]
          break
        }
      }
      if (failed) break
      furthest.push([x, z])
    }
    for (let i = 0; i < 35; i++) ph.update(1 / 90, { forward: 0, right: 0, run: false }, ph.motion.heading)
    return { count, maxY, minY, pos: [p.x, p.y, p.z], stuck: failed ? prev : null, travelled: furthest.length }
  }
  window.hike = (item, points, fromStart = false, run = false) => {
    const target = sim.ctx.exhibits.find(e => e.id === item)
    sim.travel(fromStart ? 'start' : target.place)
    const report = walkPath(points, run)
    const end = ph.pos
    const heading = Math.atan2(target.pos.x - end.x, end.z - target.pos.z)
    sim.camera.reset(heading)
    sim.player.snap()
    const draw = sim.stage.render
    try {
      sim.stage.render = () => {}
      sim.update(0)
    } finally {
      sim.stage.render = draw
    }
    return { ...report, found: sim.nearby?.id, dist: end.distanceTo(target.pos), length: sim.camera.boom }
  }
  window.drive = walkPath
}
