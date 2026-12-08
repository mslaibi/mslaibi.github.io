import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { App } from './App'
import { renderHead } from './head'
import { RouterProvider } from './router'
import { matchRoute, metaFor, staticPaths } from './routes'

export { staticPaths }

export function render(url: string) {
  const pathname = new URL(url, 'https://local.invalid').pathname
  const match = matchRoute(pathname)
  const html = renderToString(
    <StrictMode>
      <RouterProvider url={url}>
        <App />
      </RouterProvider>
    </StrictMode>,
  )
  return { html, head: renderHead(metaFor(match, pathname)), status: match.page === 'not-found' ? 404 : 200 }
}
