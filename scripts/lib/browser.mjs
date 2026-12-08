import { createRequire } from 'node:module'
import { preview } from 'vite'

export function loadPlaywright() {
  const require = createRequire(import.meta.url)
  for (const candidate of ['playwright', '/opt/node-tools/node_modules/playwright']) {
    try {
      return require(candidate)
    } catch {
      continue
    }
  }
  throw new Error('Playwright is not installed. Run "npm i -D playwright && npx playwright install chromium", then try again.')
}

export async function startPreview(port = 4321) {
  const server = await preview({ preview: { port, strictPort: true, open: false }, logLevel: 'silent' })
  return { url: `http://localhost:${port}`, close: () => server.close() }
}
