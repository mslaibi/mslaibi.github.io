import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const ssrDir = join(root, '.ssr')

const template = await readFile(join(dist, 'index.html'), 'utf8')
if (!template.includes('<!--app-->') || !template.includes('<!--head-->')) {
  throw new Error('dist/index.html is missing the <!--app--> or <!--head--> placeholder')
}

const { render, staticPaths } = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href)

const pageFor = (url) => {
  const { html, head } = render(url)
  return template.replace('<!--head-->', head).replace('<!--app-->', html)
}

for (const path of staticPaths) {
  const html = pageFor(path)
  const files = path === '/' ? [join(dist, 'index.html')] : [join(dist, path.slice(1), 'index.html'), join(dist, `${path.slice(1)}.html`)]
  for (const file of files) {
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, html)
  }
  console.log(`prerendered ${path}`)
}

await writeFile(join(dist, '404.html'), pageFor('/404'))
console.log('prerendered 404.html')

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticPaths.map((path) => `  <url><loc>https://mslaibi.github.io${path === '/' ? '/' : path}</loc></url>`).join('\n')}
</urlset>
`
await writeFile(join(dist, 'sitemap.xml'), sitemap)
await rm(ssrDir, { recursive: true, force: true })
console.log(`sitemap.xml with ${staticPaths.length} urls`)
