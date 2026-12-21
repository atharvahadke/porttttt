import { strict as assert } from 'node:assert'
import { run, testPage, placeIds, audit } from './browser.mjs'

await run(async (browser, url) => {
  let violations = []
  {
    const { page, errors } = await testPage(browser, url, { javaScriptEnabled: false })
    await page.goto('./')
    const link = page.locator('noscript a')
    await link.click()
    assert.equal(await page.locator('.reader-entry').count(), 6)
    assert.equal(await page.locator('h1').innerText(), 'Atharva Hadke')
    assert.match(await page.innerText('#workshop'), /LifeOS/)
    assert.equal(await page.locator('[href^="mailto:"]').count(), 0)
    await page.locator('a[href="#lighthouse"]').click()
    assert.equal(new URL(page.url()).hash, '#lighthouse')
    await page.locator('a[href="./credits.html"]').click()
    assert.match(await page.innerText('body'), /EIA-0196217/)
    for (const license of await page
      .locator('a[href^="./licenses/"]')
      .evaluateAll(links => links.map(a => a.href))) {
      const response = await page.request.get(license)
      assert.ok(response.ok() && !(await response.text()).includes('<!doctype html>'), license)
    }
    assert.deepEqual(errors, [])
    await page.close()
    console.log('PASS no-JavaScript reader, all six anchors, credits and licence files')
  }
  {
    const { page, screenshot, errors } = await testPage(browser, url)
    for (const route of ['portfolio.html', 'credits.html']) {
      await page.goto('./' + route)
      await page.evaluate(() => document.fonts.ready)
      violations.push(...(await audit(page, route)))
      for (const [width, height] of [
        [1280, 800],
        [375, 810],
        [320, 650]
      ]) {
        await page.setViewportSize({ width, height })
        assert.ok(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          route + ' overflow at ' + width
        )
        if (width > 340) await screenshot(route.split('.')[0] + '-' + width)
      }
    }
    assert.deepEqual(errors, [])
    await page.close()
    console.log('PASS HTML reader and credit pages at three widths')
  }
  {
    const { page, resources, errors, screenshot, action, press } = await testPage(browser, url)
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (k, ...args) {
        return k === 'webgl2' ? null : get.call(this, k, ...args)
      }
    })
    await page.goto('./')
    await page.waitForSelector('#problem h2')
    await screenshot('unsupported')
    assert.equal(await page.getAttribute('body', 'data-scene'), 'error')
    assert.match(await page.innerText('#problem'), /WebGL 2/)
    assert.ok(!resources.find(r => r.path.endsWith('.glb')))
    violations.push(...(await audit(page, 'unsupported')))
    await action('quick')
    for (const id of placeIds) {
      await action('read:' + id)
      assert.ok(await page.locator('#panel-title').isVisible())
      assert.equal(await page.locator('dialog [data-action^="travel:"]').count(), 0)
      if (id === 'workshop') violations.push(...(await audit(page, 'quick reader')))
      await page.locator('dialog [data-action="quick"]').click()
    }
    await press('Escape')
    assert.equal(await page.locator('dialog').isVisible(), false)
    assert.deepEqual(errors, [])
    await page.close()
    console.log('PASS unsupported WebGL, keyboard and Quick Portfolio')
  }
  {
    const { page, errors, screenshot } = await testPage(browser, url)
    const files = []
    await page.route('**/characters/trekker*.glb', async route => {
      files.push(route.request().url())
      await route.abort()
    })
    await page.goto('./?quality=Low')
    await page.waitForSelector('#problem h2', { timeout: 100000 })
    assert.equal(new Set(files).size, 2)
    assert.equal(files.length, 4)
    assert.match(await page.innerText('#problem'), /could not load/)
    await page.locator('#problem [data-action=quick]').click()
    await page.locator('dialog [data-action="read:workshop"]').click()
    assert.match(await page.innerText('dialog'), /LifeOS/)
    await screenshot('missing-character')
    assert.deepEqual(
      errors.filter(s => !s.includes('ERR_FAILED')),
      []
    )
    await page.close()
    console.log('PASS required GLB retry, full model fallback and reading access')
  }
  assert.deepEqual(violations, [])
  console.log('PASS no violations in the tested axe WCAG A and AA rules')
})
