import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { nav, person } from '../content/site'
import { Link, useRouter } from '../router'
import styles from './Header.module.css'

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

const sectionOf = (pathname: string) => nav.find((item) => pathname === item.href || pathname.startsWith(item.href + '/'))?.href ?? null

export function Header() {
  const { location } = useRouter()
  const active = sectionOf(location.pathname)
  const [open, setOpen] = useState(false)
  const [hovered, setHovered] = useState<string | null>(null)
  const [indicator, setIndicator] = useState<{ x: number; w: number } | null>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const target = hovered ?? active

  useIsoLayoutEffect(() => {
    const list = listRef.current
    if (!list || !target) {
      setIndicator(null)
      return
    }
    const link = list.querySelector<HTMLAnchorElement>(`a[href="${target}"]`)
    if (link) setIndicator({ x: link.offsetLeft, w: link.offsetWidth })
  }, [target])

  useEffect(() => {
    const onResize = () => {
      const list = listRef.current
      const link = active && list?.querySelector<HTMLAnchorElement>(`a[href="${active}"]`)
      if (link) setIndicator({ x: link.offsetLeft, w: link.offsetWidth })
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [active])

  useEffect(() => setOpen(false), [location.pathname])

  useEffect(() => {
    if (!open) return
    document.documentElement.classList.add('menu-open')
    const sheet = sheetRef.current
    sheet?.querySelector<HTMLElement>('a')?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        menuButtonRef.current?.focus()
      }
      if (event.key === 'Tab' && sheet) {
        const focusable = [menuButtonRef.current, ...Array.from(sheet.querySelectorAll<HTMLElement>('a'))].filter(Boolean) as HTMLElement[]
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.documentElement.classList.remove('menu-open')
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <header className={styles.header} data-open={open || undefined}>
      <div className={`wrap ${styles.bar}`}>
        <Link href="/" className={styles.name} aria-label={`${person.name}, home`}>
          <span className={styles.first}>{person.firstName}</span> <span className={styles.last}>{person.lastName}</span>
        </Link>
        <p className={`${styles.status} meta`}>{person.availability}</p>
        <nav aria-label="Primary" className={styles.nav}>
          <ul role="list" ref={listRef} className={styles.list} onMouseLeave={() => setHovered(null)}>
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={styles.link}
                  aria-current={active === item.href ? 'page' : undefined}
                  onMouseEnter={() => setHovered(item.href)}
                  onFocus={() => setHovered(item.href)}
                  onBlur={() => setHovered(null)}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <span
              aria-hidden="true"
              className={styles.indicator}
              style={indicator ? { transform: `translateX(${indicator.x}px) scaleX(${indicator.w})`, opacity: 1 } : { opacity: 0 }}
            />
          </ul>
        </nav>
        <button
          ref={menuButtonRef}
          type="button"
          className={styles.menuButton}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((value) => !value)}
        >
          <span className={styles.menuLabel}>{open ? 'Close' : 'Menu'}</span>
          <span className={styles.burger} aria-hidden="true" />
        </button>
      </div>
      <div id="mobile-menu" ref={sheetRef} className={styles.sheet} hidden={!open}>
        <nav aria-label="Mobile">
          <ul role="list" className={styles.sheetList}>
            {[{ label: 'Home', href: '/' }, ...nav].map((item, index) => (
              <li key={item.href} style={{ '--i': index } as React.CSSProperties}>
                <Link href={item.href} className={styles.sheetLink} aria-current={location.pathname === item.href ? 'page' : undefined}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className={`meta ${styles.sheetMeta}`}>
          {person.availability}. {person.shortLocation}.
        </p>
      </div>
    </header>
  )
}
