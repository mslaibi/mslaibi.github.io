import { loadPlaywright, startPreview } from './lib/browser.mjs'

const { chromium } = loadPlaywright()
const server = await startPreview(4330)
const browser = await chromium.launch()
const results = []

async function check(name, viewport, run) {
  const context = await browser.newContext({ viewport, permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  try {
    await run(page)
    if (errors.length) throw new Error(`console errors: ${errors.join(' | ')}`)
    results.push({ name, ok: true })
    console.log(`pass  ${name}`)
  } catch (error) {
    results.push({ name, ok: false, error: error.message })
    console.log(`FAIL  ${name}\n      ${error.message.split('\n')[0]}`)
  } finally {
    await context.close()
  }
}

function expect(condition, message) {
  if (!condition) throw new Error(message)
}

const desktop = { width: 1440, height: 900 }
const phone = { width: 390, height: 844 }
const open = (page, path) => page.goto(`${server.url}${path}`, { waitUntil: 'networkidle' })
const openDemo = async (page, slug) => {
  await open(page, `/work/${slug}`)
  const stage = page.locator(`[data-demo-stage="${slug}"][data-ready]`)
  await stage.waitFor({ timeout: 15000 })
  await stage.scrollIntoViewIfNeeded()
  return stage
}

try {
  await check('skip link moves focus to main content', desktop, async (page) => {
    await open(page, '/')
    await page.keyboard.press('Tab')
    expect((await page.evaluate(() => document.activeElement?.textContent)) === 'Skip to content', 'first Tab stop is not the skip link')
    await page.keyboard.press('Enter')
    expect((await page.evaluate(() => document.activeElement?.id)) === 'main', 'focus did not move to main')
  })

  await check('client navigation updates URL, title, heading and focus; back restores scroll', desktop, async (page) => {
    await open(page, '/')
    await page.evaluate(() => window.scrollTo(0, 1200))
    await page.waitForTimeout(200)
    const link = await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Services' }).boundingBox()
    await page.mouse.click(link.x + link.width / 2, link.y + link.height / 2)
    await page.waitForURL('**/services')
    await page.waitForTimeout(500)
    expect((await page.title()) === 'Services | Mohammad Slaibi', `unexpected title ${await page.title()}`)
    expect((await page.locator('h1').first().textContent())?.includes('Services'), 'services heading missing')
    expect((await page.evaluate(() => document.activeElement?.id)) === 'main', 'focus not on main after navigation')
    expect((await page.locator('nav[aria-label="Primary"] a[aria-current="page"]').textContent()) === 'Services', 'nav current state wrong')
    await page.goBack()
    await page.waitForURL(`${server.url}/`)
    await page.waitForTimeout(600)
    const scrollY = await page.evaluate(() => window.scrollY)
    expect(Math.abs(scrollY - 1200) < 60, `scroll not restored, got ${scrollY}`)
  })

  await check('work filters narrow the list and sync the URL', desktop, async (page) => {
    await open(page, '/work')
    const items = page.locator('main ol li, main ul[role="list"] li').filter({ has: page.locator('a[href^="/work/"]') })
    const total = await items.count()
    expect(total === 9, `expected 9 projects, saw ${total}`)
    await page.getByRole('button', { name: /^Games/ }).click()
    await page.waitForTimeout(700)
    expect(page.url().endsWith('?filter=Games'), `filter not in URL: ${page.url()}`)
    const filtered = await items.count()
    expect(filtered === 1, `expected 1 games project, saw ${filtered}`)
    await page.getByRole('button', { name: /^All/ }).click()
    await page.waitForTimeout(700)
    expect((await items.count()) === 9, 'All did not restore the list')
  })

  await check('mobile menu opens, traps focus and closes on Escape', phone, async (page) => {
    await open(page, '/')
    const toggle = page.locator('button[aria-controls="mobile-menu"]')
    await toggle.click()
    expect((await toggle.getAttribute('aria-expanded')) === 'true', 'menu did not open')
    const mobileNav = page.getByRole('navigation', { name: 'Mobile' })
    expect(await mobileNav.getByRole('link', { name: 'Contact' }).isVisible(), 'menu links not visible')
    for (let index = 0; index < 12; index += 1) await page.keyboard.press('Tab')
    const inside = await page.evaluate(() => Boolean(document.activeElement?.closest('#mobile-menu, header')))
    expect(inside, 'focus escaped the open menu')
    await page.keyboard.press('Escape')
    expect((await toggle.getAttribute('aria-expanded')) === 'false', 'Escape did not close the menu')
    expect(await toggle.evaluate((element) => element === document.activeElement), 'focus not returned to the toggle')
  })

  await check('contact form validates, then prepares a mailto with the answers', desktop, async (page) => {
    await open(page, '/contact')
    await page.getByRole('button', { name: 'Prepare email' }).click()
    expect((await page.evaluate(() => document.activeElement?.id)) === 'field-name', 'focus did not move to the first invalid field')
    expect((await page.locator('[aria-invalid="true"]').count()) >= 3, 'errors not marked on fields')
    await page.fill('#field-name', 'Test Person')
    await page.fill('#field-email', 'person@example.com')
    await page.selectOption('#field-projectType', 'Automation')
    await page.fill('#field-description', 'I need a weekly report assembled from two spreadsheets and emailed to my team.')
    await page.getByRole('button', { name: 'Prepare email' }).click()
    const status = page.getByRole('status').filter({ hasText: 'Your email is ready to send.' })
    await status.waitFor()
    const href = await page.getByRole('link', { name: 'Open email app again' }).getAttribute('href')
    expect(href?.startsWith('mailto:x50@meta.ai?subject='), `unexpected mailto: ${href}`)
    const body = decodeURIComponent(href.split('body=')[1])
    expect(body.includes('Test Person') && body.includes('person@example.com') && body.includes('weekly report'), 'mailto body missing answers')
    await page.getByRole('button', { name: 'Copy the message' }).click()
    const copied = await page.evaluate(() => navigator.clipboard.readText())
    expect(copied.startsWith('To: x50@meta.ai') && copied.includes('weekly report'), 'copied message incorrect')
    await page.getByRole('button', { name: 'Edit answers' }).click()
    expect((await page.inputValue('#field-name')) === 'Test Person', 'answers lost after editing')
  })

  await check('package enquiry preselects the package', desktop, async (page) => {
    await open(page, '/services')
    await page.getByRole('link', { name: 'Enquire about Standard' }).click()
    await page.waitForURL('**/contact?package=standard')
    await page.waitForTimeout(300)
    expect((await page.inputValue('#field-packageId')) === 'standard', 'package not preselected')
  })

  await check('demo: command center runs a workflow', desktop, async (page) => {
    const stage = await openDemo(page, 'ai-command-center')
    const before = await stage.getByRole('progressbar').count()
    await stage.getByRole('button', { name: 'Run Invoice extraction' }).click()
    await page.waitForTimeout(400)
    expect((await stage.getByRole('progressbar').count()) === before + 1, 'run was not queued')
  })

  await check('demo: agent studio reacts to configuration', desktop, async (page) => {
    const stage = await openDemo(page, 'ai-agent-studio')
    await stage.getByRole('tab', { name: 'Configuration' }).click()
    const json = await stage.getByLabel('Configuration JSON').textContent()
    expect(json?.includes('"name"'), 'configuration JSON missing')
    await stage.getByLabel('Name').fill('Renamed Agent')
    expect((await stage.getByLabel('Configuration JSON').textContent())?.includes('Renamed Agent'), 'JSON did not update')
  })

  await check('demo: automation studio runs the graph', desktop, async (page) => {
    const stage = await openDemo(page, 'automation-studio')
    await stage.getByRole('button', { name: 'Run workflow' }).click()
    expect((await stage.getByRole('status').textContent())?.includes('Workflow ran successfully'), 'run status missing')
  })

  await check('demo: business site validates booking', desktop, async (page) => {
    const stage = await openDemo(page, 'business-website')
    const submit = stage.getByRole('button', { name: 'Send request' })
    await submit.click()
    expect((await stage.locator('[aria-invalid="true"]').count()) > 0, 'booking form did not validate')
  })

  await check('demo: game UI updates health', desktop, async (page) => {
    const stage = await openDemo(page, 'roblox-ui-showcase')
    const health = stage.getByRole('meter', { name: 'Health' })
    const before = Number(await health.getAttribute('aria-valuenow'))
    await stage.getByRole('button', { name: 'Take a hit' }).click()
    await page.waitForTimeout(300)
    expect(Number(await health.getAttribute('aria-valuenow')) < before, 'health did not drop')
  })

  await check('demo: analytics period filter', desktop, async (page) => {
    const stage = await openDemo(page, 'analytics-dashboard')
    const button = stage.getByRole('button', { name: 'Last 3 months' })
    await button.click()
    expect((await button.getAttribute('aria-pressed')) === 'true', 'period not selected')
    expect((await stage.locator('tbody tr').count()) === 3, 'table did not narrow to 3 months')
  })

  await check('demo: developer toolkit reports JSON errors', desktop, async (page) => {
    const stage = await openDemo(page, 'developer-toolkit')
    await stage.getByLabel('Input').fill('{"a": 1,}')
    expect((await stage.textContent())?.includes('Invalid JSON at line 1'), 'error position not reported')
  })

  await check('demo: design gallery new composition', desktop, async (page) => {
    const stage = await openDemo(page, 'design-gallery')
    await stage.getByRole('tab', { name: 'Generative poster' }).click()
    const poster = stage.getByRole('img', { name: /Generative poster/ })
    const before = await poster.getAttribute('aria-label')
    await stage.getByRole('button', { name: 'New composition' }).click()
    expect((await poster.getAttribute('aria-label')) !== before, 'seed did not change')
  })
} finally {
  await browser.close()
  await server.close()
}

const failed = results.filter((result) => !result.ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
process.exit(failed.length ? 1 : 0)
