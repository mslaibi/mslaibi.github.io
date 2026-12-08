import { readFile, writeFile } from 'node:fs/promises'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { loadPlaywright } from './lib/browser.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = join(root, 'public')
const fontData = (await readFile(join(publicDir, 'fonts', 'mona-sans.woff2'))).toString('base64')

const colors = { paper: '#ecede8', ink: '#17202a', ink3: '#59626d', rule: '#9aa09a', accent: '#2d44c2' }

const baseCss = `
  @font-face { font-family: 'Mona Sans'; src: url(data:font/woff2;base64,${fontData}) format('woff2'); font-weight: 200 900; font-stretch: 75% 125%; }
  * { margin: 0; box-sizing: border-box; }
  html, body { width: 100%; height: 100%; }
  body { font-family: 'Mona Sans', sans-serif; color: ${colors.ink}; background: ${colors.paper}; -webkit-font-smoothing: antialiased; }
`

const iconHtml = `<!doctype html><html><head><style>${baseCss}
  body { display: grid; place-items: center; }
  .mark { font-size: 50vw; font-weight: 560; font-stretch: 125%; letter-spacing: -0.06em; line-height: 1; transform: translateY(-0.02em); }
</style></head><body><div class="mark">MS</div></body></html>`

const ogHtml = `<!doctype html><html><head><style>${baseCss}
  body { padding: 64px 72px 56px; display: grid; grid-template-rows: 1fr auto; }
  h1 { font-size: 168px; font-weight: 270; font-stretch: 125%; line-height: 0.86; letter-spacing: -0.05em; margin-left: -6px; }
  h1 span { display: block; }
  h1 span + span { font-weight: 520; }
  footer { display: grid; grid-template-columns: 1.3fr 1.1fr 0.8fr; gap: 32px; padding-top: 22px; border-top: 2px solid ${colors.ink}; font-size: 26px; line-height: 1.3; }
  footer small { display: block; font-size: 17px; letter-spacing: 0.08em; text-transform: uppercase; color: ${colors.ink3}; margin-bottom: 4px; }
  .accent { color: ${colors.accent}; }
</style></head><body>
  <h1><span>Mohammad</span><span>Slaibi</span></h1>
  <footer>
    <div><small>Practice</small>AI Engineer &amp; Web Developer</div>
    <div><small>Based in</small>Windsor, Ontario, Canada</div>
    <div><small>Portfolio</small><span class="accent">mslaibi.github.io</span></div>
  </footer>
</body></html>`

function icoFromPngs(pngs) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(pngs.length, 4)
  const entries = []
  let offset = 6 + pngs.length * 16
  for (const { size, data } of pngs) {
    const entry = Buffer.alloc(16)
    entry.writeUInt8(size >= 256 ? 0 : size, 0)
    entry.writeUInt8(size >= 256 ? 0 : size, 1)
    entry.writeUInt8(0, 2)
    entry.writeUInt8(0, 3)
    entry.writeUInt16LE(1, 4)
    entry.writeUInt16LE(32, 6)
    entry.writeUInt32LE(data.length, 8)
    entry.writeUInt32LE(offset, 12)
    offset += data.length
    entries.push(entry)
  }
  return Buffer.concat([header, ...entries, ...pngs.map((png) => png.data)])
}

const { chromium } = loadPlaywright()
const browser = await chromium.launch()

try {
  const iconPage = await browser.newPage({ viewport: { width: 512, height: 512 } })
  await iconPage.setContent(iconHtml)
  await iconPage.evaluate(() => document.fonts.ready)
  const master = await iconPage.screenshot({ type: 'png' })
  await iconPage.close()

  const render = (size) => sharp(master).resize(size, size, { kernel: 'lanczos3' }).png({ compressionLevel: 9 }).toBuffer()
  const sizes = { 'favicon-32.png': 32, 'apple-touch-icon.png': 180, 'icon-192.png': 192, 'icon-512.png': 512 }
  for (const [name, size] of Object.entries(sizes)) await writeFile(join(publicDir, name), await render(size))
  await writeFile(join(publicDir, 'favicon.ico'), icoFromPngs([{ size: 16, data: await render(16) }, { size: 32, data: await render(32) }, { size: 48, data: await render(48) }]))

  const manifest = {
    name: 'Mohammad Slaibi',
    short_name: 'Slaibi',
    start_url: '/',
    display: 'browser',
    background_color: colors.paper,
    theme_color: colors.paper,
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
  await writeFile(join(publicDir, 'site.webmanifest'), `${JSON.stringify(manifest, null, 2)}\n`)

  const ogPage = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await ogPage.setContent(ogHtml)
  await ogPage.evaluate(() => document.fonts.ready)
  const og = await ogPage.screenshot({ type: 'png' })
  await ogPage.close()
  await sharp(og).jpeg({ quality: 86, mozjpeg: true }).toFile(join(publicDir, 'og.jpg'))
  console.log('brand assets written')
} finally {
  await browser.close()
}
