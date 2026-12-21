// Render a reproducible sample of the built game at fixed simulation times.
// These images demonstrate motion, never a live performance measurement.
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { run, testPage, manual, loaded, out } from './browser.mjs'

const fps = 24
const length = 18
const dir = resolve(out, 'walk-film')
mkdirSync(dir, { recursive: true })
await run(async (browser, url) => {
  const { page, errors, warnings } = await testPage(browser, url, { viewport: { width: 1280, height: 800 } })
  try {
    await manual(page)
    await page.goto('./?qa&intro&quality=High', { waitUntil: 'domcontentloaded' })
    await loaded(page)
    await page.evaluate(() => {
      window.steps = []
      game.player.onStep = (left, force) =>
        steps.push({ time: game.time, left, force, surface: game.physics.motion.surface })
      window.perform = (frame, fps, draw) => {
        const sim = game,
          ph = sim.physics
        const key = (code, down) =>
          window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, cancelable: true }))
        if (frame === 173) key('KeyW', true)
        if (frame === 218) key('ShiftLeft', true)
        if (frame === 243) key('Space', true)
        if (frame === 244) key('Space', false)
        if (frame === 257) key('ShiftLeft', false)
        if (frame === 262) key('KeyW', false)
        if (frame >= 270 && frame < 301) {
          if (frame === 270) window.panAngle = Math.atan2(5.2 - ph.pos.x, ph.pos.z - 9.6) - sim.camera.yaw
          const u = (frame - 270) / 31,
            ease = x => x * x * (3 - 2 * x)
          sim.camera.orbit((panAngle * (ease(u + 1 / 31) - ease(u))) / 0.0041, 0, false)
        }
        if (frame === 302) key('KeyW', true)
        if (frame > 302 && ph.pos.x >= 5.07) key('KeyW', false)
        if (frame === 360) key('KeyW', false)
        if (frame === 366) key('KeyE', true)
        if (frame === 367) key('KeyE', false)
        const render = sim.stage.render
        if (!draw) sim.stage.render = () => {}
        try {
          sim.update(1 / fps)
        } finally {
          sim.stage.render = render
        }
        sim.events.render()
        return [
          sim.mode,
          ph.pos.x,
          ph.pos.z,
          sim.camera.yaw,
          sim.camera.boom,
          sim.nearby?.id,
          ph.motion.speed,
          sim.player.root.visible
        ]
      }
    })
    // Check every camera position and the eventual destination before a long render.
    const rehearsal = await page.evaluate(fps => {
      const log = []
      for (let i = 0; i < fps * 18; i++) {
        const state = perform(i, fps, false)
        if (i % 12 === 0) log.push([i, ...state])
      }
      return log
    }, fps)
    console.log(
      'Rehearsal',
      JSON.stringify(rehearsal.map(line => line.map(k => (typeof k === 'number' ? +k.toFixed(2) : k))))
    )
    assert.equal(rehearsal.at(-1)[1], 'inspect')
    assert.equal(rehearsal.at(-1)[6], 'home')
    if (process.argv.includes('--rehearse')) return
    await page.keyboard.press('Escape')
    await page.evaluate(() => {
      game.time = 0
      game.replay()
      steps.length = 0
    })
    const start = Date.now()
    for (let frame = 0; frame < length * fps; frame++) {
      const file = resolve(dir, String(frame).padStart(4, '0') + '.jpg')
      const draw = !existsSync(file)
      const state = await page.evaluate(([i, f, draw]) => perform(i, f, draw), [frame, fps, draw])
      if (draw) await page.screenshot({ path: file, type: 'jpeg', quality: 95, timeout: 120000 })
      if (frame % 12 === 0 || frame === length * fps - 1)
        console.log(
          'Frame',
          frame,
          'elapsed',
          Math.round((Date.now() - start) / 1000),
          state[0],
          state[5] || ''
        )
    }
    const steps = await page.evaluate(() => window.steps)
    writeFileSync(resolve(dir, 'steps.json'), JSON.stringify({ fps, length, steps }, null, 2))
    if (warnings.length) console.warn(warnings)
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
})
