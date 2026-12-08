import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadPlaywright, startPreview } from './lib/browser.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, '.qa')
const screenshotDir = join(outDir, 'screens')

const viewports = [
  [1920, 1080],
  [1440, 900],
  [1280, 800],
  [768, 1024],
  [430, 932],
  [390, 844],
  [375, 667],
  [320, 568],
]

const args = process.argv.slice(2)
const onlyRoutes = args.filter((arg) => arg.startsWith('/'))
const takeScreenshots = !args.includes('--no-screens')
const onlyViewport = args.find((arg) => /^\d+x\d+$/.test(arg))

const sitemap = await readFile(join(root, 'dist', 'sitemap.xml'), 'utf8')
const sitemapRoutes = [...sitemap.matchAll(/<loc>https:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((match) => match[1])
const notFoundHtml = await readFile(join(root, 'dist', '404.html'), 'utf8')
const routes = onlyRoutes.length ? onlyRoutes : [...sitemapRoutes, '/this-page-does-not-exist']
const activeViewports = onlyViewport ? [onlyViewport.split('x').map(Number)] : viewports

function routeName(route) {
  return route === '/' ? 'home' : route.slice(1).replaceAll('/', '__')
}

async function inspectLayout(page) {
  return page.evaluate(() => {
    const viewportWidth = document.documentElement.clientWidth
    const issues = []
    const describe = (element) => {
      const id = element.id ? `#${element.id}` : ''
      const className = typeof element.className === 'string' && element.className ? `.${element.className.trim().split(/\s+/).slice(0, 2).join('.')}` : ''
      const text = (element.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)
      return `${element.tagName.toLowerCase()}${id}${className}${text ? ` "${text}"` : ''}`
    }
    const isVisible = (element) => {
      const style = getComputedStyle(element)
      if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0) return false
      if (element.closest('[aria-hidden="true"], [hidden], [inert]')) return false
      const rect = element.getBoundingClientRect()
      return rect.width > 1 && rect.height > 1
    }
    if (document.documentElement.scrollWidth > viewportWidth + 1) {
      issues.push(`page scrolls horizontally: scrollWidth ${document.documentElement.scrollWidth} > ${viewportWidth}`)
    }
    for (const element of document.body.querySelectorAll('*')) {
      if (!isVisible(element)) continue
      if (element.children.length > 0 && !['BUTTON', 'A', 'LABEL', 'INPUT', 'SELECT', 'TEXTAREA'].includes(element.tagName) && element.textContent.trim() === '' ) continue
      const rect = element.getBoundingClientRect()
      let ancestor = element.parentElement
      while (ancestor && ancestor !== document.body) {
        const style = getComputedStyle(ancestor)
        const clips = style.overflowX !== 'visible' || style.overflow === 'hidden' || style.overflow === 'clip'
        if (clips) {
          const scrolls = style.overflowX === 'auto' || style.overflowX === 'scroll'
          const box = ancestor.getBoundingClientRect()
          const cutRight = rect.right - box.right
          const cutLeft = box.left - rect.left
          if (!scrolls && (cutRight > 2 || cutLeft > 2) && rect.width < box.width * 4 && element.children.length === 0 && !['IMG', 'PICTURE', 'VIDEO', 'svg'].includes(element.tagName)) {
            issues.push(`clipped by ${describe(ancestor).slice(0, 50)}: ${describe(element)} (${Math.round(Math.max(cutRight, cutLeft))}px)`)
          }
          break
        }
        ancestor = ancestor.parentElement
      }
    }
    for (const element of document.body.querySelectorAll('*')) {
      if (!isVisible(element) || !element.textContent.trim()) continue
      const style = getComputedStyle(element)
      if (!['hidden', 'clip'].includes(style.overflowX) || style.textOverflow === 'ellipsis') continue
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName)) continue
      const overflow = element.scrollWidth - element.clientWidth
      if (overflow > 2) issues.push(`text wider than its clipping box: ${describe(element)} (${overflow}px)`)
    }
    for (const element of document.querySelectorAll('a, button, input, select, textarea, [tabindex="0"]')) {
      if (!isVisible(element)) continue
      const rect = element.getBoundingClientRect()
      let scrollParent = element.parentElement
      while (scrollParent && scrollParent !== document.body && !['auto', 'scroll'].includes(getComputedStyle(scrollParent).overflowX)) scrollParent = scrollParent.parentElement
      const reachableByScroll = scrollParent && scrollParent !== document.body && scrollParent.getBoundingClientRect().right <= viewportWidth + 1
      if (!reachableByScroll && (rect.right > viewportWidth + 1 || rect.left < -1)) issues.push(`control off-screen: ${describe(element)}`)
    }
    return [...new Set(issues)]
  })
}

const { chromium } = loadPlaywright()
await mkdir(screenshotDir, { recursive: true })
const server = await startPreview(4322)
const browser = await chromium.launch()
const report = { generatedAt: new Date().toISOString(), results: [], links: {} }
const internalLinks = new Set()
const externalLinks = new Set()

try {
  for (const [width, height] of activeViewports) {
    const context = await browser.newContext({ viewport: { width, height } })
    for (const route of routes) {
      const page = await context.newPage()
      const consoleErrors = []
      const expectNotFound = !sitemapRoutes.includes(route)
      page.on('console', (message) => {
        if (expectNotFound && message.location().url === `${server.url}${route}` && message.text().includes('status of 404')) return
        if (message.type() === 'error' || message.type() === 'warning') consoleErrors.push(`${message.type()}: ${message.text()}`)
      })
      page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`))
      if (expectNotFound) {
        await page.route(`${server.url}${route}`, async (request) => request.fulfill({ status: 404, contentType: 'text/html', body: notFoundHtml }))
      }
      const response = await page.goto(`${server.url}${route}`, { waitUntil: 'networkidle' })
      const stage = page.locator('[data-demo-stage]')
      if (await stage.count()) await page.locator('[data-demo-stage][data-ready]').waitFor({ timeout: 15000 })
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight * 0.8) {
          window.scrollTo(0, y)
          await new Promise((done) => setTimeout(done, 60))
        }
        window.scrollTo(0, 0)
      })
      await page.waitForTimeout(700)
      const issues = await inspectLayout(page)
      const hrefs = await page.$$eval('a[href]', (anchors) => anchors.map((anchor) => anchor.getAttribute('href')))
      for (const href of hrefs) {
        if (href.startsWith('/') && !href.startsWith('//')) internalLinks.add(href.split('#')[0].split('?')[0] || '/')
        else if (/^https?:/.test(href)) externalLinks.add(href)
      }
      if (takeScreenshots) {
        const dir = join(screenshotDir, `${width}x${height}`)
        await mkdir(dir, { recursive: true })
        await page.screenshot({ path: join(dir, `${routeName(route)}.png`), fullPage: true })
      }
      report.results.push({ viewport: `${width}x${height}`, route, status: response?.status(), consoleErrors, issues })
      const flag = consoleErrors.length || issues.length ? 'FAIL' : 'ok  '
      console.log(`${flag} ${width}x${height} ${route}${consoleErrors.length ? `\n  console: ${consoleErrors.join('\n  console: ')}` : ''}${issues.length ? `\n  ${issues.join('\n  ')}` : ''}`)
      await page.close()
    }
    await context.close()
  }

  const exists = (path) => access(path).then(() => true, () => false)
  for (const link of internalLinks) {
    const base = join(root, 'dist', decodeURIComponent(link))
    const found = (await exists(join(base, 'index.html'))) || (link !== '/' && (await exists(`${base}.html`))) || (link.includes('.') && (await exists(base)))
    report.links[link] = found ? 'ok' : 'broken (no built file)'
  }
  report.externalLinks = [...externalLinks].sort()
  const broken = Object.entries(report.links).filter(([, state]) => state !== 'ok')
  console.log(`\ninternal links checked: ${internalLinks.size}, broken: ${broken.length}`)
  for (const [link, state] of broken) console.log(`  ${link}: ${state}`)
  console.log(`external links: ${report.externalLinks.join(', ')}`)
  await writeFile(join(outDir, 'report.json'), JSON.stringify(report, null, 2))
} finally {
  await browser.close()
  await server.close()
}
