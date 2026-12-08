import { mkdir, rm } from 'node:fs/promises'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { loadPlaywright, startPreview } from './lib/browser.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public', 'images', 'work')
const tmpDir = join(root, '.qa', 'raw')

const demos = [
  { slug: 'ai-command-center', wait: 2600 },
  { slug: 'ai-agent-studio' },
  { slug: 'automation-studio', prepare: async (page) => page.getByRole('button', { name: 'Run workflow' }).click() },
  { slug: 'business-website' },
  { slug: 'roblox-ui-showcase', prepare: async (page) => page.locator('[data-slot="1"]').click() },
  { slug: 'analytics-dashboard', prepare: async (page) => {
      const chart = page.locator('[data-demo-stage] svg[role="img"]')
      const box = await chart.boundingBox()
      if (box) await page.mouse.move(box.x + box.width * 0.72, box.y + box.height / 2)
    } },
  { slug: 'developer-toolkit' },
  { slug: 'design-gallery' },
]

async function encode(input, name) {
  for (const width of [800, 1600]) {
    const image = sharp(input).resize({ width, height: width * 0.625, fit: 'cover', position: 'left top' })
    await image.clone().avif({ quality: 52, effort: 6 }).toFile(join(outDir, `${name}-${width}.avif`))
    await image.clone().webp({ quality: 80 }).toFile(join(outDir, `${name}-${width}.webp`))
    if (width === 1600) await image.clone().jpeg({ quality: 80, mozjpeg: true }).toFile(join(outDir, `${name}-${width}.jpg`))
  }
}

const { chromium } = loadPlaywright()
await mkdir(outDir, { recursive: true })
await mkdir(tmpDir, { recursive: true })
const server = await startPreview()
const browser = await chromium.launch()

try {
  for (const demo of demos) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 2, reducedMotion: 'no-preference' })
    const page = await context.newPage()
    await page.goto(`${server.url}/work/${demo.slug}`, { waitUntil: 'networkidle' })
    const stage = page.locator(`[data-demo-stage="${demo.slug}"][data-ready]`)
    await stage.waitFor({ timeout: 15000 })
    for (const width of [1440, 1320, 1200, 1100, 1024]) {
      await page.setViewportSize({ width, height: 1100 })
      await page.waitForTimeout(150)
      const measured = await stage.boundingBox()
      if (measured.height / measured.width >= 0.625) break
    }
    await stage.scrollIntoViewIfNeeded()
    await page.waitForTimeout(900)
    if (demo.prepare) await demo.prepare(page)
    await page.waitForTimeout(demo.wait ?? 700)
    const box = await stage.boundingBox()
    const file = join(tmpDir, `${demo.slug}.png`)
    const innerWidth = box.width - 2
    const height = Math.min(box.height - 2, innerWidth * 0.625)
    const width = Math.min(innerWidth, height / 0.625)
    await page.screenshot({ path: file, clip: { x: box.x + 1, y: box.y + 1, width, height } })
    await encode(file, demo.slug)
    console.log(`captured ${demo.slug}`)
    await context.close()
  }

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.25 })
  const page = await context.newPage()
  await page.goto(`${server.url}/`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1800)
  const file = join(tmpDir, 'this-portfolio.png')
  await page.screenshot({ path: file })
  await encode(file, 'this-portfolio')
  console.log('captured this-portfolio')
  await context.close()
} finally {
  await browser.close()
  await server.close()
  await rm(tmpDir, { recursive: true, force: true })
}
