import { useEffect } from 'react'
import { site } from '../content/site'
import type { PageMeta } from '../routes'

const setMeta = (selector: string, attribute: string, value: string) => {
  const element = document.head.querySelector(selector)
  if (element) element.setAttribute(attribute, value)
}

export function useDocumentMeta(meta: PageMeta) {
  useEffect(() => {
    document.title = meta.title
    const url = site.url + meta.path
    setMeta('meta[name="description"]', 'content', meta.description)
    setMeta('link[rel="canonical"]', 'href', url)
    setMeta('meta[property="og:title"]', 'content', meta.title)
    setMeta('meta[property="og:description"]', 'content', meta.description)
    setMeta('meta[property="og:url"]', 'content', url)
  }, [meta.title, meta.description, meta.path])
}
