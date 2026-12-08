import { createContext, useCallback, useContext, useEffect, useMemo, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { prefersReducedMotion } from './lib/motion'

type Location = { pathname: string; search: string; hash: string }

type RouterValue = {
  location: Location
  navigate: (to: string, options?: { replace?: boolean }) => void
}

const RouterContext = createContext<RouterValue | null>(null)

const normalisePath = (pathname: string) => (pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname) || '/'

const parse = (url: string): Location => {
  const parsed = new URL(url, 'https://local.invalid')
  return { pathname: normalisePath(parsed.pathname), search: parsed.search, hash: parsed.hash }
}

const currentLocation = (): Location => parse(window.location.pathname + window.location.search + window.location.hash)

const scrollToTarget = (hash: string) => {
  if (hash) {
    const target = document.getElementById(decodeURIComponent(hash.slice(1)))
    if (target) {
      target.scrollIntoView()
      return
    }
  }
  window.scrollTo(0, 0)
}

const focusMain = () => {
  const main = document.getElementById('main')
  main?.focus({ preventScroll: true })
}

export function RouterProvider({ url, children }: { url?: string; children: ReactNode }) {
  const [location, setLocation] = useState<Location>(() => (typeof window === 'undefined' ? parse(url ?? '/') : currentLocation()))

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    const onPop = (event: PopStateEvent) => {
      const next = currentLocation()
      const saved = typeof event.state?.scroll === 'number' ? event.state.scroll : 0
      runTransition(() => {
        flushSync(() => setLocation(next))
        window.scrollTo(0, saved)
      })
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    const next = parse(to)
    const current = currentLocation()
    const href = next.pathname + next.search + next.hash
    if (next.pathname === current.pathname && next.search === current.search) {
      if (next.hash !== current.hash) history.pushState(null, '', href)
      scrollToTarget(next.hash)
      return
    }
    history.replaceState({ scroll: window.scrollY }, '')
    document.documentElement.classList.add('navigated')
    if (options?.replace) history.replaceState(null, '', href)
    else history.pushState(null, '', href)
    runTransition(() => {
      flushSync(() => setLocation(next))
      scrollToTarget(next.hash)
    }).then(focusMain)
  }, [])

  const value = useMemo(() => ({ location, navigate }), [location, navigate])
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>
}

function runTransition(update: () => void): Promise<void> {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { updateCallbackDone: Promise<void> } }
  if (!doc.startViewTransition || prefersReducedMotion()) {
    update()
    return Promise.resolve()
  }
  return doc.startViewTransition(update).updateCallbackDone.catch(() => undefined)
}

export function useRouter() {
  const value = useContext(RouterContext)
  if (!value) throw new Error('useRouter must be used inside RouterProvider')
  return value
}

export const isInternalHref = (href: string) => href.startsWith('/') && !href.startsWith('//')

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }

export function Link({ href, onClick, target, ...rest }: LinkProps) {
  const { navigate } = useRouter()
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      (target && target !== '_self') ||
      !isInternalHref(href)
    )
      return
    event.preventDefault()
    navigate(href)
  }
  return <a href={href} target={target} onClick={handleClick} {...rest} />
}
