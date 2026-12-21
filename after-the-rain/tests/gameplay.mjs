import { strict as assert } from 'node:assert'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { run, testPage, manual, loaded, audit, step, out, placeIds, shots } from './browser.mjs'
import { interiors, secrets, installWalk } from './walkthrough.mjs'
import { footing } from './footing.mjs'

const probed = {}
const round = n => Math.round(n * 1000) / 1000
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))
await run(async (browser, url) => {
  const { page, errors, warnings, resources, action, press, screenshot } = await testPage(browser, url)
  const issues = []
  const auditHere = async label => issues.push(...(await audit(page, label)))
  const draw = () => step(page, 1, 0, true)
  const inspect = async (id, save = false) => {
    const before = await step(page, 1, 0)
    assert.equal(before.near, id)
    await press('e')
    const panorama = id.endsWith('102')
    if (panorama) await page.waitForSelector('dialog.panorama[open]')
    assert.ok(await page.isVisible('dialog h2,dialog.panorama p'))
    const state = await step(page, 52, 1 / 60, shots && save)
    assert.equal(state.mode, 'inspect')
    const title = await page.locator('#panel-title').innerText()
    if (save) await screenshot('object-' + id)
    if (id === 'home-1') await auditHere(id)
    if (id === 'home') {
      await action('page:1')
      assert.match(await page.locator('#panel-title').innerText(), /background/i)
      await action('page:2')
      assert.match(await page.locator('#panel-title').innerText(), /interests/i)
    }
    if (id.endsWith('101')) {
      const angle = () =>
        page.evaluate(() => game.stage.scene.getObjectByName('Rotor · Vesper works').rotation.z)
      const old = await angle()
      await action('power')
      await step(page, 90)
      const after = await angle()
      assert.ok(after - old > 1)
      await action('power')
      await step(page, 140)
      const rest = await angle()
      await step(page, 30)
      assert.ok((await angle()) - rest < 0.01)
    }
    if (id === 'observatory-1' || id === 'home-103') {
      await action('vista')
      await page.waitForSelector('dialog.panorama[open]')
      await step(page, 2, 1 / 60, shots)
      await screenshot(id === 'observatory-1' ? 'summit-view' : 'lake-view')
    }
    await press('Escape')
    await page.waitForFunction(() => game.mode === 'play' && !document.body.classList.contains('travel'))
    const after = await step(page, 48)
    assert.ok(distance(before.pos, after.pos) < 0.009, id + ' player moved during inspection')
    assert.ok(Math.abs(before.yaw - after.yaw) < 0.001, id + ' yaw shifted')
    assert.ok(distance(before.camera, after.camera) < 0.055, id + ' failed to restore camera')
    return title
  }
  try {
    await manual(page)
    await page.goto('./?qa&intro&quality=Low', { waitUntil: 'domcontentloaded' })
    if (shots) await screenshot('loading')
    await loaded(page)
    await page.evaluate(installWalk)
    probed.assets = await page.evaluate(() => ({
      mode: game.mode,
      models: game.lib.models.size,
      textures: game.lib.tex.size,
      failures: [...game.lib.failures],
      events: progressSamples.length,
      last: progressSamples.at(-1),
      monotone: progressSamples.every(([n, max], i) => n <= max && (!i || n >= progressSamples[i - 1][0])),
      animations: game.player.data.animations.map(a => a.name),
      marks: performance
        .getEntriesByType('mark')
        .filter(m => m.name.startsWith('lake:'))
        .map(m => [m.name, Math.round(m.startTime)]),
      renderer: game.stage.perf.software ? 'software' : 'device',
      graphics: game.stage.perf.spec.name
    }))
    assert.equal(probed.assets.mode, 'intro')
    assert.equal(probed.assets.failures.length, 0)
    assert.equal(probed.assets.models, 44)
    assert.equal(probed.assets.animations.length, 7)
    assert.ok(probed.assets.events >= 3 && probed.assets.monotone)
    assert.equal(probed.assets.last[0], probed.assets.last[1])
    assert.equal(resources.filter(r => r.path.includes('/audio/')).length, 0)
    await step(page, 98, 1 / 60, shots)
    await screenshot('title')
    await action('skip')
    assert.equal((await step(page)).mode, 'play')
    await step(page, 66)
    await draw()
    await screenshot('lakeside')
    await auditHere('HUD')
    console.log('PASS assets, progress, intro and skip', JSON.stringify(probed.assets))
    await page.keyboard.down('w')
    const a = await step(page, 2)
    const b = await step(page, 48)
    assert.ok(a.motion.speed > 0 && a.motion.speed < 1.6 && b.motion.speed > 1.8)
    assert.ok(b.weights.Walk > 0.95)
    await page.keyboard.down('Shift')
    const transition = await step(page, 6)
    const sprint = await step(page, 44)
    assert.ok(transition.weights.Jog > 0.1)
    assert.ok(sprint.motion.speed > 5 && sprint.weights.Sprint > 0.86, JSON.stringify(sprint))
    await page.keyboard.up('Shift')
    await page.keyboard.up('w')
    const coast = await step(page, 2),
      stopped = await step(page, 42)
    assert.ok(coast.motion.speed > stopped.motion.speed && stopped.motion.speed === 0)
    assert.ok(stopped.weights.Idle > 0.99)
    await press('Space')
    const apex = await step(page, 18)
    assert.ok(apex.motion.grounded === false && apex.pos[1] > 0.6 && apex.weights.Jump > 0.9)
    const fall = await step(page, 11)
    assert.ok(fall.motion.yVelocity < 0 && !fall.motion.grounded)
    const land = await step(page, 11)
    assert.ok(land.motion.grounded && land.motion.onLand > 0)
    const back = await step(page, 45)
    assert.ok(Math.abs(back.pos[1] - stopped.pos[1]) < 0.027 && back.weights.Idle > 0.98)
    await page.keyboard.down('ArrowDown')
    const reverse = await step(page, 8)
    await step(page, 25)
    await page.keyboard.up('ArrowDown')
    await step(page, 30)
    assert.ok(Math.abs(reverse.motion.turnRate) > 3)
    const orig = await step(page)
    await page.mouse.move(445, 285)
    await page.mouse.down()
    await page.mouse.move(624, 311, { steps: 7 })
    await page.mouse.up()
    const turned = await step(page, 32)
    assert.ok(Math.abs(turned.yaw - orig.yaw) > 0.56)
    const old = await page.evaluate(() => game.camera.length)
    await page.mouse.wheel(0, -440)
    await page.waitForTimeout(80)
    await step(page, 34)
    assert.ok((await page.evaluate(() => game.camera.length)) < old - 0.7)
    await press('r')
    await page.waitForFunction(() => !document.body.classList.contains('travel') && game.mode === 'play')
    const spawn = await step(page, 30)
    assert.ok(distance(spawn.pos, [0, 0, 22]) < 0.01)
    probed.motion = {
      walk: round(b.motion.speed),
      sprint: round(sprint.motion.speed),
      jumpHeight: round(apex.pos[1] - stopped.pos[1]),
      landed: land.motion.grounded
    }
    console.log('PASS walk, jog, sprint, stop, jump, fall, land, reverse, orbit, wheel and R', probed.motion)
    // A new visitor can simply hold W to pass the house. A deliberate drag
    // cancels the initial camera alignment, including after respawn.
    await page.keyboard.down('w')
    const bend = await step(page, 464)
    await page.keyboard.up('w')
    assert.ok(bend.pos[2] < 8.2 && bend.pos[0] > 0.3 && bend.pos[0] < 3.35, JSON.stringify(bend))
    await step(page, 32)
    assert.ok(await page.evaluate(() => game.camera.departing))
    await page.mouse.down()
    await page.mouse.move(582, 331, { steps: 3 })
    await page.mouse.up()
    assert.equal(await page.evaluate(() => game.camera.departing), false)
    probed.bend = bend.pos
    console.log('PASS initial bend and manual override', bend.pos)
    probed.collision = await page.evaluate(() => {
      const { physics: ph, camera: cam } = game
      const driveFor = (frames, dt, heading, run = false) => {
        for (let i = 0; i < frames; i++) ph.update(dt, { forward: 1, right: 0, run }, heading)
        return ph.pos.toArray()
      }
      const times = [30, 60, 90, 120].map(fps => {
        game.spawn([0, 0, 22], 0)
        return driveFor(fps * 2, 1 / fps, 0)
      })
      game.spawn([5.27, 0.19, 7.45], Math.PI * 0.5)
      const wall = driveFor(160, 1 / 60, Math.PI * 0.5, true)
      cam.reset(-Math.PI * 0.5)
      const obstruction = cam.boom
      const camX = cam.lens.position.x
      const inside = cam.firstPerson
      cam.reset(Math.PI * 0.5)
      const clear = !cam.firstPerson
      game.spawn([0, 0, 22], -Math.PI * 0.5)
      const shore = driveFor(150, 1 / 60, -Math.PI * 0.5, true)
      game.spawn([32, 0, 4], Math.PI * 0.5)
      const top = driveFor(540, 1 / 60, Math.PI * 0.5)
      const foot = driveFor(510, 1 / 60, -Math.PI * 0.5)
      return { times, wall, camX, obstruction, inside, clear, shore, top, foot }
    })
    const { times, wall, camX, obstruction, shore, top, foot } = probed.collision
    assert.ok(
      times.every(p => distance(times[0], p) < 0.035),
      JSON.stringify(times)
    )
    assert.ok(wall[0] < 6.2 && wall[0] > 5.35, JSON.stringify(wall))
    assert.ok(camX < 6.36 && obstruction < 1.1)
    assert.ok(probed.collision.inside && probed.collision.clear)
    assert.ok(shore[0] > -4.1 && shore[1] > -0.4, JSON.stringify(shore))
    assert.ok(top[1] > 7.23, JSON.stringify(top))
    assert.ok(foot[1] < 0.12 && foot[0] < 33, JSON.stringify(foot))
    console.log('PASS 30/60/90/120 Hz, wall and camera collision, shoreline, ascent and descent')

    probed.footing = await page.evaluate(footing)
    for (const gait of Object.values(probed.footing)) {
      assert.ok(gait.left > 0 && gait.right > 0)
      assert.ok(
        gait.maxDriftMm < 40 && gait.minClearanceMm >= -12 && gait.maxClearanceMm < 37,
        JSON.stringify(gait)
      )
    }
    console.log('PASS shoe clearance and mid-stance travel', JSON.stringify(probed.footing))
    probed.routes = await page.evaluate(
      ids =>
        ids.map(id => {
          const path = routes.guide({ x: 0, y: 0, z: 22 }, id)
          return { id, metres: path.metres, ...hike(id, path.points.slice(1), true, true) }
        }),
      placeIds
    )
    for (const route of probed.routes) {
      assert.equal(route.stuck, null, JSON.stringify(route))
      assert.equal(route.found, route.id, JSON.stringify(route))
    }
    console.log('PASS on foot from Lakeside Path to every entrance using the waypoint directions')
    probed.exhibits = {}
    for (const id of placeIds) {
      await page.evaluate(id => game.travel(id), id)
      probed.exhibits[id] = await inspect(id)
    }
    for (const [id, points] of Object.entries({ ...interiors, ...secrets })) {
      const report = await page.evaluate(
        ([id, path, fromStart]) => hike(id, path, fromStart),
        [id, points, !!secrets[id]]
      )
      assert.equal(report.stuck, null, id + ' ' + JSON.stringify(report))
      assert.equal(report.found, id, id + ' ' + JSON.stringify(report))
      if (id.startsWith('lighthouse-') && !secrets[id])
        assert.ok(Math.abs(report.pos[1] - 0.18) < 0.05, JSON.stringify(report))
      probed.exhibits[id] = await inspect(
        id,
        ['home-1', 'workshop-1', 'lab-3', 'archive-2', 'observatory-1', 'lighthouse-1'].includes(id)
      )
    }
    assert.equal(Object.keys(probed.exhibits).length, await page.evaluate(() => game.ctx.exhibits.length))
    console.log(
      'PASS',
      Object.keys(probed.exhibits).length,
      'interactions, both vistas, flywheel, camera and player restoration'
    )
    // Reproduce closing the panorama before the fade has ended.
    const view = await page.evaluate(points => hike('observatory-102', points), interiors['observatory-102'])
    assert.equal(view.found, 'observatory-102')
    await page.evaluate(() => {
      for (const code of ['KeyE', 'Escape'])
        window.dispatchEvent(new KeyboardEvent('keydown', { code, cancelable: true }))
    })
    await page.waitForFunction(() => game.mode === 'play' && !document.body.classList.contains('travel'))
    assert.ok(!(await page.isVisible('dialog')))
    console.log('PASS close during panorama transition')
    const waitForTravel = () =>
      page.waitForFunction(() => game.mode === 'play' && !document.body.classList.contains('travel'))
    await press('r')
    await waitForTravel()
    await step(page, 5, 1 / 60, shots)
    await press('m')
    await action('select:workshop')
    assert.equal(await page.locator('.pin').count(), 6)
    assert.match(await page.innerText('.seen-total'), /6 of 6/)
    await screenshot('world-map')
    await auditHere('World map')
    await action('read:workshop')
    assert.match(await page.innerText('dialog'), /LifeOS/)
    await action('map')
    await action('pin:workshop')
    await step(page, 2)
    assert.match(await page.innerText('#destination'), /Workshop.*\d+ m/is)
    await screenshot('waypoint')
    await press('m')
    await action('travel:workshop')
    await waitForTravel()
    assert.ok(!(await page.isVisible('#destination')))
    assert.equal((await step(page, 2)).near, 'workshop')
    await press('m')
    await action('select:observatory')
    await action('travel:observatory')
    await waitForTravel()
    assert.equal((await step(page, 2)).near, 'observatory')
    await press('m')
    await action('travel:home')
    await waitForTravel()
    assert.equal((await step(page, 2)).near, 'home')
    await press('p')
    await screenshot('quick')
    await auditHere('Quick Portfolio')
    for (const id of placeIds) {
      await action('read:' + id)
      assert.equal(await page.locator('dialog [data-action="travel:' + id + '"]').count(), 1)
      await action('quick')
    }
    await press('p')
    assert.equal((await step(page)).mode, 'play')
    console.log('PASS discoveries, waypoint, travel, home and all six Quick Portfolio sections')
    await action('audio')
    await page.waitForFunction(() => soundscape.ctx?.state === 'running' && soundscape.soles)
    await page.waitForLoadState('networkidle')
    const audio = resources.filter(r => r.path.includes('/audio/'))
    assert.equal(audio.length, 4)
    assert.ok(audio.every(r => r.status === 200))
    probed.audio = await page.evaluate(() => ({
      rate: soundscape.ctx.sampleRate,
      soles: soundscape.soles.duration
    }))
    await press('Escape')
    assert.equal((await step(page)).mode, 'pause')
    await screenshot('preferences')
    await auditHere('Settings')
    probed.quality = []
    for (const level of ['Medium', 'High', 'Ultra', 'Auto', 'Low']) {
      await action('quality:' + level)
      const selected = await page.innerText('#level')
      const current = await page.evaluate(() => ({
        name: game.stage.perf.spec.name,
        auto: game.stage.perf.auto,
        width: document.querySelector('#world').width,
        height: document.querySelector('#world').height,
        shadow: game.stage.perf.spec.shadow
      }))
      assert.ok(current.auto === (level === 'Auto'))
      assert.equal(selected.toLowerCase(), current.name.toLowerCase())
      if (level !== 'Auto') assert.equal(current.name, level)
      probed.quality.push(current)
    }
    await page.locator('[data-pref=music]').fill('42')
    await page.locator('[data-pref=effects]').fill('61')
    await page.locator('[data-pref=sensitivity]').fill('126')
    for (const key of ['motion', 'hints', 'compass', 'assist']) {
      await page.locator('label:has(input[data-pref=' + key + '])').click()
    }
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('rain:preferences:1')))
    assert.deepEqual(
      [
        saved.music,
        saved.effects,
        saved.sensitivity,
        saved.motion,
        saved.assist,
        saved.compass,
        saved.hints,
        saved.intro
      ],
      [0.42, 0.61, 1.26, false, false, false, false, false]
    )
    await action('help')
    await auditHere('Controls')
    await action('settings')
    await action('close')
    assert.ok(!(await page.isVisible('#compass')) && (await page.isVisible('.small-map')))
    await action('audio')
    await page.waitForFunction(() => soundscape.ctx.state === 'suspended')
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('rain:preferences:1')).muted), true)
    await action('settings')
    await page.locator('label:has([data-pref=motion])').click()
    await action('intro')
    await page.waitForFunction(() => game.mode === 'intro' && !document.body.classList.contains('travel'))
    await step(page, 397)
    assert.equal((await step(page)).mode, 'intro')
    assert.equal((await step(page, 5)).mode, 'play')
    console.log('PASS Web Audio, mute, volumes, camera settings, UI options, five graphics presets and replay')
    assert.deepEqual(errors, [])
    assert.deepEqual(issues, [])
    console.log('PASS browser errors and tested axe WCAG A and AA rules')
  } catch (error) {
    console.error(
      'Stopped at',
      await page
        .evaluate(() => ({
          scene: document.body.dataset.scene,
          mode: window.game?.mode,
          nearby: window.game?.nearby?.id,
          dialog: document.querySelector('dialog')?.innerText.slice(0, 150)
        }))
        .catch(() => undefined)
    )
    await screenshot('error-gameplay', true).catch(() => {})
    throw error
  } finally {
    probed.errors = errors
    probed.warnings = warnings
    probed.issues = issues
    if (errors.length) console.error('Browser errors', errors)
    writeFileSync(resolve(out, 'gameplay.json'), JSON.stringify(probed, null, 2))
    await page.close()
  }
})
