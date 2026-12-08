export const person = {
  name: 'Mohammad Slaibi',
  firstName: 'Mohammad',
  lastName: 'Slaibi',
  title: 'AI Engineer & Web Developer',
  location: 'Windsor, Ontario, Canada',
  shortLocation: 'Windsor, Ontario',
  availability: 'Open to freelance projects',
}

export const site = {
  url: 'https://mslaibi.github.io',
  defaultDescription:
    'Mohammad Slaibi is an AI engineer and web developer in Windsor, Ontario, building custom AI agents, automations and carefully designed websites. Open to freelance projects.',
  ogImage: '/og.jpg',
}

export const contact = {
  email: 'x50@meta.ai',
  github: { label: 'GitHub', handle: 'mslaibi', url: 'https://github.com/mslaibi' },
}

export type SocialLink = {
  id: string
  label: string
  handle: string
  url: string
  published: boolean
}

export const socials: SocialLink[] = [
  { id: 'github', label: 'GitHub', handle: contact.github.handle, url: contact.github.url, published: true },
  { id: 'discord', label: 'Discord', handle: '', url: '', published: false },
  { id: 'instagram', label: 'Instagram', handle: '', url: '', published: false },
  { id: 'tiktok', label: 'TikTok', handle: '', url: '', published: false },
]

export const publishedSocials = socials.filter((link) => link.published && link.handle)

export const nav = [
  { label: 'Work', href: '/work' },
  { label: 'Services', href: '/services' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
]
