import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { strict as assert } from 'node:assert'

export const out = resolve(process.env.ARTIFACTS || 'test-results')
export const shots = process.argv.includes('--shots')
export const placeIds = ['home', 'workshop', 'lab', 'archive', 'observatory', 'lighthouse']
export const params = new URLSearchParams({ qa: '', skip: '', quality: 'Low' }).toString()
export async function run(check) {
  if (!existsSync('dist/index.html')) throw Error('Build the site first with npm run build')
  mkdirSync(out, { recursive: true })
  const server = await preview({
    preview: { port: 4196, host: '127.0.0.1', strictPort: false, open: false },
    logLevel: 'error'
  })
  const url = server.resolvedUrls.local[0]
  const software = process.env.SOFTWARE_GL === '1'
  let browser
  try {
    browser = await chromium.launch({
      executablePath:
        process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
      env: { ...process.env, ...(software ? { LIBGL_ALWAYS_SOFTWARE: '1', EGL_PLATFORM: 'surfaceless' } : {}) },
      args: [
        '--disable-dev-shm-usage',
        '--enable-webgl',
        '--enable-unsafe-swiftshader',
        ...(software ? ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] : [])
      ]
    })
    console.log('Testing Chromium', browser.version(), url)
    await check(browser, url)
  } finally {
    await browser?.close()
    await server.close()
  }
}
export async function testPage(browser, url, opts = {}) {
  const page = await browser.newPage({ baseURL: url, viewport: { width: 1152, height: 750 }, ...opts })
  const errors = [],
    warnings = [],
    resources = []
  page.on('pageerror', err => errors.push(err.message))
  page.on('response', r => {
    resources.push({ path: new URL(r.url()).pathname, status: r.status() })
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  page.on('console', msg => {
    if (msg.type() === 'warning') warnings.push(msg.text())
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 2200))
  })
  page.setDefaultTimeout(25000)
  const action = label =>
    page
      .locator('button[data-action="' + label + '"]:visible')
      .first()
      .click()
  const press = key => page.keyboard.press(key)
  async function screenshot(name, force = false) {
    if (!shots && !force) return
    await page.waitForTimeout(510)
    const jpg = await page.screenshot({ path: resolve(out, name + '.jpg'), quality: 93, timeout: 90000 })
    // Check the composited output as well as the DOM. After a viewport change
    // WebGL can briefly expose the cleared back buffer beneath a visible HUD.
    const luminance = await page.evaluate(async data => {
      const img = new Image()
      img.src = 'data:image/jpeg;base64,' + data
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 20
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, 20, 20)
      const pixels = ctx.getImageData(5, 5, 10, 10).data
      let total = 0
      for (let i = 0; i < pixels.length; i += 4)
        total += pixels[i] * 0.2126 + pixels[i + 1] * 0.7152 + pixels[i + 2] * 0.0722
      return total / 100
    }, jpg.toString('base64'))
    assert.ok(luminance > 8, name + ' has an unexpectedly dark center (' + luminance.toFixed(1) + ')')
  }
  return { page, resources, errors, warnings, action, press, screenshot }
}

/** Pause only the world RAF. UI events and network run in real browser time.
  Rapid logic tests call the real simulation at a known dt. Render assertions
  use the original stage on demand. Tests of live RAF use a separate page. */
export async function manual(page) {
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = fn => {
      if (window.game?.frame === fn) return -1
      return raf(fn)
    }
    window.progressSamples = []
    const observer = new MutationObserver(records => {
      if (records.some(r => r.target.id === 'load-progress')) {
        const bar = document.querySelector('progress')
        window.progressSamples.push([bar.value, bar.max])
      }
    })
    observer.observe(document, { attributes: true, attributeFilter: ['value'], subtree: true })
  })
}
export async function loaded(page) {
  await page.waitForFunction(() => document.body.dataset.scene !== 'loading', undefined, { timeout: 200000 })
  const scene = await page.getAttribute('body', 'data-scene')
  assert.notEqual(scene, 'error', await page.locator('body').innerText())
  await page.waitForFunction(() => window.game?.streamed, undefined, { timeout: 120000 })
  await page.evaluate(() => {
    const render = game.stage.render
    window.advance = (n = 1, dt = 1 / 60, draw = false) => {
      try {
        game.stage.render = () => {}
        for (let i = 0; i < n; i++) game.update(dt)
      } finally {
        game.stage.render = render
      }
      if (draw) {
        game.stage.invalidate()
        game.update(0)
      }
      game.events.render()
      return {
        pos: game.physics.pos.toArray(),
        camera: game.camera.lens.position.toArray(),
        yaw: game.camera.yaw,
        near: game.nearby?.id,
        motion: { ...game.physics.motion },
        weights: { ...game.player.weights },
        mode: game.mode
      }
    }
  })
}
export async function audit(page, context) {
  if (!(await page.evaluate(() => !!window.axe)))
    await page.addScriptTag({ path: resolve('node_modules/axe-core/axe.min.js') })
  const issues = await page.evaluate(async () => {
    const { violations } = await axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] }
    })
    return violations.map(v => [
      v.id,
      v.help,
      v.nodes.slice(0, 4).map(n => [n.target, n.failureSummary?.slice(-210)])
    ])
  })
  if (issues.length) console.log('Accessibility', context, JSON.stringify(issues))
  return issues
}
export async function step(page, n = 1, dt = 1 / 60, draw = false) {
  return page.evaluate(([frames, delta, render]) => advance(frames, delta, render), [n, dt, draw])
}
