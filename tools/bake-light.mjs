// One-time prefiltering for the 1K environment. Run from the package root.
// The browser uses the same Three.js as production, with no outside requests.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { gzipSync } from 'node:zlib'

const files = {
  '/three.module.js': 'node_modules/three/build/three.module.js',
  '/three.core.js': 'node_modules/three/build/three.core.js',
  '/HDRLoader.js': 'node_modules/three/examples/jsm/loaders/HDRLoader.js',
  '/shore.hdr': 'tools/lighting/shore.hdr'
}

async function bake() {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist']
  })
  try {
    const page = await browser.newPage()
    await page.route('**/*', async route => {
      const { pathname } = new URL(route.request().url())
      if (pathname === '/')
        return route.fulfill({
          contentType: 'text/html',
          body: '<script type="importmap">{"imports":{"three":"/three.module.js"}}</script>'
        })
      if (!files[pathname]) return route.abort()
      await route.fulfill({
        contentType: pathname.endsWith('.js') ? 'text/javascript' : 'application/octet-stream',
        body: readFileSync(files[pathname])
      })
    })
    await page.goto('http://localhost/')
    const base64 = await page.evaluate(async () => {
      const T = await import('three')
      const { HDRLoader } = await import('/HDRLoader.js')
      const image = await new HDRLoader().loadAsync('/shore.hdr')
      const renderer = new T.WebGLRenderer()
      const generator = new T.PMREMGenerator(renderer)
      const target = generator.fromEquirectangular(image)
      const { width: w, height: h } = target
      if (w !== 768 || h !== 1024) throw Error('Expected a 1024px wide equirectangular HDR source.')
      const pixels = new Uint16Array(w * h * 4)
      renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels)
      if (!pixels[3]) throw Error('This device could not read the half float target.')
      const bytes = new Uint8Array(pixels.buffer)
      let binary = ''
      for (let i = 0; i < bytes.length; i += 32768)
        binary += String.fromCharCode(...bytes.subarray(i, i + 32768))
      generator.dispose()
      return btoa(binary)
    })
    return Buffer.from(base64, 'base64')
  } finally {
    await browser.close()
  }
}

const source = await bake()
// Retain the sign, exponent and six mantissa bits of each linear half float.
// The smaller cube is a crop of LOD 1 and all following roughness levels.
for (const face of [256, 128]) {
  const w = face * 3,
    h = face * 4,
    n = w * h * 3
  const result = Buffer.alloc(n * 2)
  let i = 0
  for (let y = 1024 - h; y < 1024; y++) {
    const sums = [0, 0, 0]
    for (let x = 0; x < w; x++)
      for (let c = 0; c < 3; c++) {
        const offset = (y * 768 + x) * 8 + c * 2
        const value = (source.readUInt16LE(offset) + 8) >>> 4
        const diff = value - sums[c]
        result[i] = diff & 255
        result[i + n] = (diff >> 8) & 255
        sums[c] = value
        i++
      }
  }
  const name = face === 256 ? 'shore' : 'shore-small'
  const stream = gzipSync(result, { level: 6 })
  writeFileSync('public/hdris/' + name + '.ibl', stream)
  console.log(name, w, h, stream.length, 'bytes')
}
