import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public', 'images')
const configPath = join(root, 'src', 'content', 'portrait.json')

const [input, focus = 'centre'] = process.argv.slice(2)
const positions = new Set(['centre', 'top', 'bottom', 'left', 'right', 'attention'])

if (!input) {
  console.error('Usage: npm run portrait -- <path-to-photo> [centre|top|bottom|left|right|attention]')
  process.exit(1)
}
if (!positions.has(focus)) {
  console.error(`Unknown crop focus "${focus}". Use one of: ${[...positions].join(', ')}`)
  process.exit(1)
}

const source = sharp(await readFile(resolve(input))).rotate()
const { width: sourceWidth, height: sourceHeight } = await source.metadata()
if (!sourceWidth || !sourceHeight || Math.min(sourceWidth, sourceHeight) < 600) {
  console.error('The photo must be at least 600 pixels on its shortest side.')
  process.exit(1)
}

await mkdir(outDir, { recursive: true })
const oriented = await source.toBuffer()
for (const width of [600, 1200]) {
  const height = Math.round(width * 1.25)
  const resized = sharp(oriented).resize({ width, height, fit: 'cover', position: focus, withoutEnlargement: false })
  await resized.clone().avif({ quality: 55, effort: 6 }).toFile(join(outDir, `portrait-${width}.avif`))
  await resized.clone().webp({ quality: 82 }).toFile(join(outDir, `portrait-${width}.webp`))
  if (width === 1200) await resized.clone().jpeg({ quality: 82, mozjpeg: true }).toFile(join(outDir, `portrait-${width}.jpg`))
}

for (const file of ['portrait-1200.jpg', 'portrait-1200.webp', 'portrait-600.avif']) {
  const metadata = await sharp(join(outDir, file)).metadata()
  if (metadata.exif || metadata.xmp || metadata.iptc || metadata.icc) {
    console.error(`Metadata was found in ${file}. Nothing was published; delete the portrait files and report this.`)
    process.exit(1)
  }
}

const config = JSON.parse(await readFile(configPath, 'utf8'))
await writeFile(configPath, `${JSON.stringify({ ...config, available: true, width: 1200, height: 1500 }, null, 2)}\n`)
console.log('Portrait written to public/images/portrait-*.{avif,webp,jpg} with metadata removed. Keep the original photo outside this repository.')
