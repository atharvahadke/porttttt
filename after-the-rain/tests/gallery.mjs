import { strict as assert } from 'node:assert'
import { run, testPage, manual, loaded, step } from './browser.mjs'
import { interiors, secrets, installWalk } from './walkthrough.mjs'

// Capture the built game itself. The only time manipulation is deterministic
// stepping of the simulation clock between actual WebGL renders.
await run(async (browser, url) => {
  const { page, press, action, errors, warnings, screenshot } = await testPage(browser, url, {
    viewport: { width: 1440, height: 900 }
  })
  async function capture(name, frames = 1) {
    await step(page, frames, 1 / 60, true)
    await screenshot(name, true)
    console.log('Saved', name)
  }
  async function arrive(name, at, yaw, tilt = 0.105, length = 4.7) {
    await page.evaluate(
      ({ at, yaw, tilt, length }) => {
        game.spawn(at, yaw)
        const cam = game.camera
        cam.tilt = cam.desiredTilt = tilt
        cam.length = cam.wishLength = cam.boom = length
        cam.update(0)
      },
      { at, yaw, tilt, length }
    )
    await capture(name, 12)
  }
  async function examine(id, name) {
    const report = await page.evaluate(
      ([id, path, fromStart]) => hike(id, path, fromStart),
      [id, interiors[id] ?? secrets[id], !!secrets[id]]
    )
    assert.equal(report.found, id)
    await press('e')
    await page.waitForSelector('dialog[open]')
    await capture(name, 51)
    await press('Escape')
    await page.waitForFunction(() => game.mode === 'play' && !document.body.classList.contains('travel'))
    await step(page, 44)
  }
  try {
    await manual(page)
    await page.goto('./?qa&intro&quality=' + (process.env.QUALITY || 'High'), { waitUntil: 'domcontentloaded' })
    await loaded(page)
    await page.evaluate(installWalk)
    assert.deepEqual(await page.evaluate(() => [...game.lib.failures]), [])
    await capture('opening', 107)
    await action('skip')
    await capture('lakeside', 24)
    await page.keyboard.down('w')
    await capture('walking', 43)
    await page.keyboard.down('Shift')
    await capture('sprinting', 58)
    await press('Space')
    await capture('jumping', 16)
    if (process.argv.includes('--short')) {
      assert.deepEqual(errors, [])
      return
    }
    await page.keyboard.up('w')
    await page.keyboard.up('Shift')
    await step(page, 56)
    await press('m')
    await action('select:observatory')
    await screenshot('map', true)
    await action('close')
    await arrive('bridge', [-16, 0.21, -32], -Math.PI / 2, -0.085, 4.55)
    await arrive('stairs', [36.44, 3, 4], Math.PI / 2, -0.065, 4.2)
    await arrive('terrace', [42.55, 7.35, 2.31], -1.51, 0.17, 2.22)
    await arrive('house', [2.1, 0, 10.97], 1.28, 0.061, 3.22)
    await arrive('workshop', [9.5, 0, -6.02], 0, 0.048, 4.27)
    await arrive('laboratory', [20.51, 0, -6.61], Math.PI / 2, 0.07, 3.75)
    await arrive('archive', [19.18, 0, 17.51], 1.55, 0.018, 3.87)
    await examine('home-1', 'notebook')
    await examine('home-2', 'photographs')
    await examine('workshop-1', 'lifeos')
    await examine('workshop-101', 'flywheel')
    await examine('lab-2', 'glassware')
    await examine('lab-3', 'microscope')
    await examine('archive-2', 'collection')
    await examine('observatory-1', 'telescope')
    await examine('observatory-102', 'summit')
    await examine('lighthouse-1', 'radio')
    await examine('lighthouse-104', 'whale')
    await page.setViewportSize({ width: 780, height: 1688 })
    // The world RAF is paused for repeatable captures. Wait for the real
    // resize handler before drawing the single portrait frame.
    await page.waitForFunction(() => game.camera.lens.aspect === 780 / 1688)
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
    await page.evaluate(() => game.travel('start'))
    await capture('vertical', 12)
    if (warnings.length) console.warn('Browser warnings', warnings)
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
})
