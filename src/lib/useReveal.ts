import { useEffect } from 'react'

export function useReveal(dependency: unknown) {
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>('.reveal:not(.is-in), .mask-reveal:not(.is-in)'))
    if (!('IntersectionObserver' in window)) {
      elements.forEach((el) => el.classList.add('is-in'))
      return
    }
    const targets = new Map<Element, HTMLElement[]>()
    for (const element of elements) {
      const observed = element.classList.contains('mask-reveal') && element.parentElement ? element.parentElement : element
      targets.set(observed, [...(targets.get(observed) ?? []), element])
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          targets.get(entry.target)?.forEach((el) => el.classList.add('is-in'))
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.01 },
    )
    targets.forEach((_, target) => observer.observe(target))
    return () => observer.disconnect()
  }, [dependency])
}
