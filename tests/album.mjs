import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import { run, testPage, out } from './browser.mjs'

await run(async (browser, url) => {
  const { page, errors, press, screenshot } = await testPage(browser, url, {
    viewport: { width: 1280, height: 840 }
  })
  const network = []
  page.on('request', req => {
    if (req.url().startsWith('http')) network.push(req.url())
  })
  try {
    await page.context().setOffline(true)
    await page.setContent(readFileSync(resolve(out, 'after-the-rain-gallery.html'), 'utf8'), { timeout: 90000 })
    await page.evaluate(() => document.fonts.ready)
    const current = () => page.locator('#large').evaluate(img => img.decode().then(() => img.naturalWidth))
    assert.equal(await current(), 1440)
    assert.equal(await page.locator('.strip .thumb').count(), 33)
    await screenshot('album')
    await press('ArrowRight')
    assert.equal(await page.locator('#count').innerText(), '02 / 33')
    await page.locator('#large').click()
    assert.equal(await page.locator('body').getAttribute('class'), 'zoom')
    await press('Escape')
    await page.locator('#browse').click()
    await screenshot('album-grid')
    await page.locator('.grid button').nth(24).click()
    assert.equal(await current(), 780)
    for (const [width, height] of [
      [390, 844],
      [320, 640],
      [667, 375]
    ]) {
      await page.setViewportSize({ width, height })
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await screenshot('album-' + width)
    }
    await page.locator('#credits').click()
    assert.ok(await page.locator('article').getByText('Motion capture', { exact: true }).isVisible())
    await press('Escape')
    await press('End')
    await press('ArrowRight')
    assert.equal(await page.locator('#count').innerText(), '01 / 33')
    const count = await page.evaluate(async () => {
      const images = Array.from(document.querySelectorAll('.strip img'))
      for (const item of images) {
        item.loading = 'eager'
        await item.decode()
      }
      return images.length
    })
    assert.equal(count, 33)
    assert.deepEqual(network, [])
    assert.deepEqual(errors, [])
    console.log('PASS offline album, 33 image decodes, keyboard, gallery, credits, large view and four sizes')
  } finally {
    await page.close()
  }
})
