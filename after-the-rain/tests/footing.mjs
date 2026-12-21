// Exercise steady-state strides in world space, including the real mixer,
// terrain probes and controller. This measures forward drift at the ball of
// the shoe during mid-stance only. It does not assume a flat foot at toe-off.
export function footing() {
  const { physics, player } = game
  const probes = ['Left', 'Right'].map(side => player.data.scene.getObjectByName(side + 'Foot'))
  const toes = ['Left', 'Right'].map(side => player.data.scene.getObjectByName(side + 'ToeBase'))
  const p = physics.pos.clone()
  const surface = 0.043
  const result = {}
  for (const [name, speed, end] of [
    ['Walk', 1.91, 0.42],
    ['Jog', 3.08, 0.265],
    ['Sprint', 5.35, 0.265]
  ]) {
    game.spawn([0, 0, 22], 0)
    const move = { forward: speed / (speed > 2 ? 5.35 : 1.91), right: 0, run: speed > 2 }
    const contacts = new Map()
    const dt = 1 / 90
    for (let i = 0; i < 310; i++) {
      physics.update(dt, move, 0)
      player.update(dt, dt * i)
      if (i < 115) continue
      player.root.updateMatrixWorld(true)
      for (const [j, foot] of probes.entries()) {
        const phase = player.progress - j * 0.5
        const t = phase - Math.floor(phase)
        if (t < 0.06 || t > end) continue
        const id = j + '-' + Math.floor(phase)
        if (!contacts.has(id)) contacts.set(id, { z: [], y: [], side: j })
        const c = contacts.get(id)
        p.set(0, -0.071, 0.082).applyMatrix4(foot.matrixWorld)
        c.z.push(p.z)
        const y = p.y
        p.set(0, -0.071, -0.05).applyMatrix4(foot.matrixWorld)
        const low = Math.min(y, p.y)
        p.set(0, -0.033, 0.068).applyMatrix4(toes[j].matrixWorld)
        c.y.push(Math.min(low, p.y) - surface)
      }
    }
    const rows = [...contacts.values()].filter(c => c.z.length >= 7)
    const gaps = rows.flatMap(r => r.y)
    const drift = rows.map(r => Math.max(...r.z) - Math.min(...r.z))
    result[name] = {
      left: rows.filter(r => !r.side).length,
      right: rows.filter(r => r.side).length,
      maxDriftMm: Math.round(Math.max(...drift) * 1000),
      minClearanceMm: Math.round(Math.min(...gaps) * 1000),
      maxClearanceMm: Math.round(Math.max(...gaps) * 1000)
    }
  }
  return result
}
