import { strict as assert } from 'node:assert'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { run, testPage, manual, loaded, step, out, params, shots, audit } from './browser.mjs'

await run(async (browser, url) => {
  const { page, errors, warnings, screenshot } = await testPage(browser, url, {
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce'
  })
  const client = await page.context().newCDPSession(page)
  const tap = selector => page.locator(selector).first().tap()
  const touch = (type, points) =>
    client.send('Input.dispatchTouchEvent', {
      type: 'touch' + type,
      touchPoints: points.map(([x, y], id) => ({ x: Math.round(x), y: Math.round(y), id }))
    })
  const report = { viewports: [] }
  const issues = []
  async function checkSize() {
    const outcome = await page.evaluate(() => {
      const broken = [],
        overlaps = []
      const boxes = [
        '.brand',
        '.audio',
        '.prefs',
        '.quick',
        '#map-button',
        '#stick',
        '#sprint',
        '#jump',
        '#interact',
        '#compass',
        '#destination'
      ]
        .map(sel => {
          const { x, y, width: w, height: h } = document.querySelector(sel).getBoundingClientRect()
          if (x < -0.5 || y < -0.5 || x + w > innerWidth + 0.5 || y + h > innerHeight + 0.5) broken.push(sel)
          return { sel, x, y, w, h }
        })
        .filter(b => b.w * b.h > 0)
      for (let i = 0; i < boxes.length; i++) {
        const a = boxes[i]
        for (const b of boxes.slice(i + 1)) {
          const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
          const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
          if (w > 6 && h > 6) overlaps.push(a.sel + '/' + b.sel)
        }
      }
      return { width: innerWidth, height: innerHeight, broken, overlaps }
    })
    report.viewports.push(outcome)
    assert.deepEqual(outcome.broken, [], JSON.stringify(outcome))
    assert.deepEqual(outcome.overlaps, [], JSON.stringify(outcome))
    assert.equal(await page.isVisible('#stick'), true)
  }
  const fits = async () =>
    assert.ok(
      await page.evaluate(
        () => document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth + 1
      ),
      'dialog overflow'
    )
  let failed = 0
  try {
    await manual(page)
    await page.route('**/buildings/clock.glb', async route => {
      failed++
      await route.abort()
    })
    await page.goto('./?' + params, { waitUntil: 'domcontentloaded' })
    await screenshot('mobile-loading')
    await loaded(page)
    assert.equal(failed, 2)
    assert.equal(await page.evaluate(() => game.lib.models.size), 43)
    assert.ok(
      await page.evaluate(() => document.body.classList.contains('reduce') && game.lib.failures.has('clock'))
    )
    await step(page, 2, 1 / 60, true)
    await page.waitForFunction(() => !document.querySelector('#notice').classList.contains('show'))
    await checkSize()
    await screenshot('mobile-portrait')
    issues.push(...(await audit(page, 'touch HUD')))
    const stick = await page.locator('#stick').boundingBox()
    const cx = stick.x + stick.width * 0.5,
      cy = stick.y + stick.height * 0.5
    const start = await step(page, 1)
    await touch('Start', [[cx, cy]])
    await touch('Move', [[cx, cy - stick.width * 0.4]])
    const walk = await step(page, 46)
    assert.ok(walk.motion.speed > 1.85 && start.pos[2] - walk.pos[2] > 1)
    await touch('End', [])
    const stop = await step(page, 41)
    assert.ok(stop.motion.speed < 0.01)
    await tap('#sprint')
    assert.equal(await page.getAttribute('#sprint', 'aria-pressed'), 'true')
    await touch('Start', [[cx, cy]])
    await touch('Move', [[cx, cy - 49]])
    const run = await step(page, 46)
    assert.ok(run.motion.speed > 5 && run.weights.Sprint > 0.8)
    await touch('End', [])
    await tap('#sprint')
    await step(page, 40)
    await tap('#jump')
    const jump = await step(page, 16)
    assert.ok(!jump.motion.grounded && jump.pos[1] > 0.53)
    const land = await step(page, 52)
    assert.equal(land.motion.grounded, true)
    await touch('Start', [[102, 255]])
    await touch('Move', [[225, 272]])
    await touch('End', [])
    const turn = await step(page, 30)
    assert.ok(Math.abs(land.yaw - turn.yaw) > 0.55)
    const length = () => page.evaluate(() => game.camera.length)
    const old = await length()
    await touch('Start', [
      [145, 295],
      [235, 295]
    ])
    await touch('Move', [
      [85, 295],
      [310, 295]
    ])
    await touch('End', [])
    await step(page, 42)
    assert.ok((await length()) < old - 0.92)
    report.motion = {
      walk: walk.motion.speed,
      sprint: run.motion.speed,
      jump: jump.pos[1],
      orbit: turn.yaw - land.yaw,
      zoom: old - (await length())
    }
    console.log('PASS touch move, stop, sprint, jump, orbit, pinch, reduced motion and missing optional asset')
    // A compatibility click can disappear when another touch follows the
    // joystick without a pause. Cover rapid taps and actual second fingers.
    const center = async selector => {
      const box = await page.locator(selector).boundingBox()
      return [box.x + box.width / 2, box.y + box.height / 2]
    }
    const runner = await center('#sprint'),
      jumpButton = await center('#jump')
    report.sprintTrials = []
    for (let i = 0; i < 24; i++) {
      await page.evaluate(() => game.travel('start'))
      if (i < 12) {
        await touch('Start', [[cx, cy]])
        await touch('Move', [[cx, cy - 46]])
        await step(page, 46)
        await touch('End', [])
        await step(page, 41)
        await tap('#sprint')
        await touch('Start', [[cx, cy]])
        await touch('Move', [[cx, cy - 49]])
      } else {
        await touch('Start', [[cx, cy]])
        await touch('Move', [[cx, cy - 49]])
        await touch('Start', [[cx, cy - 49], runner])
      }
      const state = await step(page, 46)
      const sample = {
        method: i < 12 ? 'rapid tap' : 'second finger',
        speed: state.motion.speed,
        weight: state.weights.Sprint
      }
      report.sprintTrials.push(sample)
      assert.ok(sample.speed > 5 && sample.weight > 0.8, JSON.stringify(sample))
      if (i === 23) {
        const further = await step(page, 124)
        assert.ok(further.pos[2] < 8 && further.motion.speed > 5, JSON.stringify(further))
        assert.ok(Math.abs(further.yaw - state.yaw) < 0.001)
        report.fixedCameraTravel = start.pos[2] - further.pos[2]
      }
      await touch('End', [])
      assert.equal(await page.getAttribute('#sprint', 'aria-pressed'), 'true')
      await tap('#sprint')
      assert.equal(await page.getAttribute('#sprint', 'aria-pressed'), 'false')
      assert.deepEqual(await page.evaluate(() => game.input.movement()), { forward: 0, right: 0, run: false })
    }
    await page.evaluate(() => game.travel('start'))
    await touch('Start', [[cx, cy - 45], jumpButton])
    const leap = await step(page, 16)
    assert.ok(!leap.motion.grounded && leap.pos[1] > 0.53 && leap.pos[2] < start.pos[2])
    await touch('End', [])
    await step(page, 58)
    await page.locator('#sprint').press('Space')
    assert.equal(await page.getAttribute('#sprint', 'aria-pressed'), 'true')
    await page.locator('#sprint').press('Space')
    assert.equal(await page.getAttribute('#sprint', 'aria-pressed'), 'false')
    console.log('PASS 12 rapid sprint taps, 12 two-thumb sprints, jump while steering and keyboard activation')
    await tap('#map-button')
    await tap('.pin[data-action="select:lab"]')
    await fits()
    await screenshot('mobile-map')
    await tap('button[data-action="travel:lab"]')
    await page.waitForFunction(() => game.mode === 'play' && !document.body.classList.contains('travel'))
    const entering = await step(page, 30, 1 / 60, shots)
    assert.equal(entering.near, 'lab')
    await checkSize()
    await screenshot('mobile-entrance')
    await tap('#interact')
    await step(page, 40, 1 / 60, shots)
    await tap('[data-action="page:1"]')
    await fits()
    await screenshot('mobile-interaction')
    await tap('dialog [data-action=close]')
    await step(page, 60)
    await tap('.quick')
    await tap('dialog [data-action="read:workshop"]')
    await fits()
    await screenshot('mobile-projects')
    await tap('dialog [data-action=close]')
    for (const [width, height] of [
      [320, 640],
      [375, 812],
      [430, 932],
      [568, 320],
      [667, 375],
      [844, 390]
    ]) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(70)
      await step(page, 1, 0, shots && width === 844)
      await checkSize()
      await tap('#map-button')
      await fits()
      if (width === 844 || width === 320) await screenshot('mobile-map-' + width)
      await tap('dialog [data-action=close]')
      if (width === 844) await screenshot('mobile-landscape')
    }
    console.log(
      'PASS map, travel, interact, Quick Portfolio and',
      report.viewports.length,
      'portrait/landscape layouts'
    )
    assert.deepEqual(issues, [])
    assert.deepEqual(
      errors.filter(s => !s.includes('ERR_FAILED')),
      []
    )
  } catch (error) {
    await screenshot('error-mobile', true).catch(() => {})
    throw error
  } finally {
    Object.assign(report, { errors, warnings, issues })
    writeFileSync(resolve(out, 'mobile.json'), JSON.stringify(report, null, 2))
    await page.close()
  }
})
