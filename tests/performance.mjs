import { strict as assert } from 'node:assert'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { run, testPage, out } from './browser.mjs'

// This test uses the live game loop and a real WebGL drawing buffer. Recording
// frame callbacks separately avoids imposing a synthetic framerate in CI.
await run(async (browser, url) => {
  const { page, errors, warnings, screenshot, action } = await testPage(browser, url, {
    viewport: { width: 1280, height: 800 }
  })
  const report = { browser: browser.version(), quality: process.env.QUALITY || 'Auto', viewport: [1280, 800] }
  try {
    await page.addInitScript(() => {
      const raf = requestAnimationFrame.bind(window)
      window.ticks = []
      window.requestAnimationFrame = fn =>
        raf(now => {
          if (window.game?.frame !== fn) return fn(now)
          const t = performance.now()
          fn(now)
          if (game.streamed && game.mode === 'play') {
            const { stage, physics } = game
            const el = stage.renderer.domElement
            ticks.push([
              t,
              performance.now() - t,
              stage.frame,
              el.width,
              el.height,
              stage.renderer.info.render.calls,
              stage.renderer.info.render.triangles,
              physics.motion.speed,
              physics.pos.z
            ])
          }
        })
    })
    await page.goto('./?qa&skip&quality=' + report.quality, { waitUntil: 'domcontentloaded', timeout: 120000 })
    await page.waitForFunction(
      () => (window.game?.streamed && ticks.length > 4) || document.body.dataset.scene === 'error',
      undefined,
      { timeout: 260000 }
    )
    assert.equal(await page.getAttribute('body', 'data-scene'), 'play')
    Object.assign(
      report,
      await page.evaluate(() => {
        const gl = game.stage.renderer.getContext()
        const ext = gl.getExtension('WEBGL_debug_renderer_info')
        return {
          renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
          software: game.stage.perf.software,
          level: game.stage.perf.spec.name,
          threads: navigator.hardwareConcurrency,
          marks: performance
            .getEntriesByType('mark')
            .filter(e => e.name.startsWith('lake:'))
            .map(e => [e.name, Math.round(e.startTime)]),
          resourceBytes: performance
            .getEntriesByType('resource')
            .map(v => v.encodedBodySize)
            .reduce((a, b) => a + b, 0)
        }
      })
    )
    console.log('Live RAF', JSON.stringify(report))
    const sample = async (label, ms, walking = false) => {
      if (walking) await page.keyboard.down('w')
      await page.evaluate(() => {
        ticks.length = 0
      })
      await page.waitForFunction(ms => ticks.length >= 10 && ticks.at(-1)[0] - ticks[0][0] >= ms, ms, {
        timeout: 130000
      })
      if (walking) await page.keyboard.up('w')
      const series = await page.evaluate(() => ticks.slice())
      if (process.env.TRACE)
        console.log(
          'per frame: delta, main JS ms, px, draws, tris, speed',
          JSON.stringify(
            series
              .slice(1)
              .map((f, i) => [f[0] - series[i][0], f[1], f[3], f[5], f[6], f[7] * 10].map(Math.round))
          )
        )
      const start = series[0],
        end = series.at(-1)
      const frames = end[2] - start[2],
        elapsed = end[0] - start[0]
      const summary = {
        frames,
        elapsedMs: Math.round(elapsed),
        fps: +((frames * 1000) / elapsed).toFixed(2),
        buffer: [end[3], end[4]],
        calls: end[5],
        triangles: end[6],
        medianFrameMs: +series
          .slice(1)
          .map((v, i) => v[0] - series[i][0])
          .sort((a, b) => a - b)
          [Math.floor((series.length - 1) / 2)].toFixed(1),
        distanceZ: +(start[8] - end[8]).toFixed(2)
      }
      report[label] = summary
      console.log(label, summary)
      if (walking) assert.ok(summary.distanceZ > 0.5, 'Keyboard movement failed')
    }
    await sample('standing', 6400)
    await sample('walking', 7800, true)
    await page.waitForFunction(() => game.physics.motion.speed === 0)
    await screenshot('live-raf')
    // The displayed rate covers the most recent complete sampling window,
    // which is shorter than the full standing and walking runs above.
    await page.waitForFunction(() => game.stage.perf.fps > 0)
    await action('settings')
    const recent = await page.evaluate(() => game.stage.perf.fps.toFixed(1))
    assert.equal((await page.innerText('#recent-rate')).trim(), '· ' + recent + ' FPS')
    report.settingsRecentFps = +recent
    await screenshot('live-settings')
    await action('quality:Low')
    assert.equal(await page.innerText('#recent-rate'), '')
    assert.equal(await page.evaluate(() => game.stage.perf.fps), 0)
    console.log('PASS settings report the last completed sample and clear it on a preset change')
    assert.deepEqual(errors, [])
    console.log('PASS live RAF, WebGL rendering, key input and console')
  } finally {
    Object.assign(report, { errors, warnings })
    writeFileSync(resolve(out, 'performance.json'), JSON.stringify(report, null, 2))
    await page.close()
  }
})
