import { strict as assert } from 'node:assert'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { run, testPage, manual, loaded, out, step } from './browser.mjs'

// Exercise the actual render targets after switching in both directions.
// A menu-only check cannot catch driver errors or stale material overrides.
await run(async (browser, url) => {
  const { page, errors, warnings, screenshot, action } = await testPage(browser, url, {
    viewport: { width: 1080, height: 675 }
  })
  page.setDefaultTimeout(100000)
  const results = []
  const sizes = { Low: [1024, 384], Medium: [1536, 640], High: [2048, 920], Ultra: [4096, 1480] }
  try {
    await manual(page)
    await page.goto('./?qa&skip&quality=High', { waitUntil: 'domcontentloaded' })
    await loaded(page)
    for (const quality of ['Low', 'Medium', 'High', 'Ultra', 'Auto']) {
      await action('settings')
      await action('quality:' + quality)
      await action('close')
      await step(page, 12, 1 / 60, true)
      const measurement = await page.evaluate(() => {
        const stage = game.stage,
          gl = stage.renderer.getContext()
        const { width, height } = stage.renderer.domElement
        return {
          selection: game.settings.quality,
          active: stage.perf.spec.name,
          buffer: [width, height],
          shadow: stage.sun.shadow.map?.width,
          reflection: stage.mirror.width,
          draws: stage.renderer.info.render.calls,
          triangles: stage.renderer.info.render.triangles,
          contextLost: gl.isContextLost(),
          error: gl.getError()
        }
      })
      results.push(measurement)
      assert.equal(measurement.selection, quality)
      if (quality !== 'Auto') assert.equal(measurement.active, quality)
      assert.deepEqual([measurement.shadow, measurement.reflection], sizes[measurement.active])
      assert.ok(measurement.draws > 0 && measurement.triangles > 0)
      assert.equal(measurement.contextLost, false)
      assert.equal(measurement.error, 0)
      await screenshot('preset-' + quality.toLowerCase())
      console.log('PASS', JSON.stringify(measurement))
    }
    assert.deepEqual(errors, [])
  } finally {
    writeFileSync(resolve(out, 'quality.json'), JSON.stringify({ results, errors, warnings }, null, 2))
    await page.close()
  }
})
