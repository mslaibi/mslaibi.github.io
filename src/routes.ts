import { findProject, projects } from './content/projects'
import { person, site } from './content/site'

export type RouteMatch =
  | { page: 'home' }
  | { page: 'work' }
  | { page: 'project'; slug: string }
  | { page: 'services' }
  | { page: 'about' }
  | { page: 'contact' }
  | { page: 'not-found' }

export type PageMeta = { title: string; description: string; path: string; image?: string; noindex?: boolean }

export function matchRoute(pathname: string): RouteMatch {
  switch (pathname) {
    case '/':
      return { page: 'home' }
    case '/work':
      return { page: 'work' }
    case '/services':
      return { page: 'services' }
    case '/about':
      return { page: 'about' }
    case '/contact':
      return { page: 'contact' }
  }
  const project = /^\/work\/([a-z0-9-]+)$/.exec(pathname)
  if (project && findProject(project[1])) return { page: 'project', slug: project[1] }
  return { page: 'not-found' }
}

const titled = (title: string) => `${title} | ${person.name}`

export function metaFor(match: RouteMatch, pathname: string): PageMeta {
  switch (match.page) {
    case 'home':
      return { title: `${person.name}, ${person.title}`, description: site.defaultDescription, path: '/' }
    case 'work':
      return {
        title: titled('Work'),
        description: 'Personal demonstration projects by Mohammad Slaibi: AI workflow tools, an automation builder, dashboards, game interfaces and more, each with a live demo.',
        path: '/work',
      }
    case 'project': {
      const project = findProject(match.slug)!
      return {
        title: titled(project.title),
        description: project.summary,
        path: `/work/${project.slug}`,
        image: project.image ? `/images/work/${project.image}-1600.jpg` : undefined,
      }
    }
    case 'services':
      return {
        title: titled('Services'),
        description: 'AI engineering, automation, web development, Roblox development, creative and technical services. Every project is quoted to fit its requirements.',
        path: '/services',
      }
    case 'about':
      return {
        title: titled('About'),
        description: 'Mohammad Slaibi is a developer in Windsor, Ontario, working across artificial intelligence, the web, game development and creative technology.',
        path: '/about',
      }
    case 'contact':
      return {
        title: titled('Contact'),
        description: 'Start a freelance project with Mohammad Slaibi. Describe what you need and get a custom quote.',
        path: '/contact',
      }
    case 'not-found':
      return { title: titled('Page not found'), description: 'This page does not exist.', path: pathname, noindex: true }
  }
}

export const staticPaths = ['/', '/work', '/services', '/about', '/contact', ...projects.map((p) => `/work/${p.slug}`)]
