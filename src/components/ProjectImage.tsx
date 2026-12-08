import type { Project } from '../content/projects'

type Props = {
  project: Project
  sizes: string
  eager?: boolean
  className?: string
}

export function ProjectImage({ project, sizes, eager = false, className }: Props) {
  if (!project.image) return null
  const base = `/images/work/${project.image}`
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={`${base}-800.avif 800w, ${base}-1600.avif 1600w`} sizes={sizes} />
      <source type="image/webp" srcSet={`${base}-800.webp 800w, ${base}-1600.webp 1600w`} sizes={sizes} />
      <img
        src={`${base}-1600.jpg`}
        alt={project.imageAlt}
        width={1600}
        height={1000}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={eager ? 'high' : 'auto'}
      />
    </picture>
  )
}
