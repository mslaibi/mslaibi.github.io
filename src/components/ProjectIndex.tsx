import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { projectTags, type Project, type ProjectTag } from '../content/projects'
import { canHover, prefersReducedMotion } from '../lib/motion'
import { Link, useRouter } from '../router'
import { ProjectImage } from './ProjectImage'
import styles from './ProjectIndex.module.css'

type Props = {
  projects: Project[]
  filterable?: boolean
  headingLevel?: 'h2' | 'h3'
}

type Filter = 'All' | ProjectTag

const withViewTransition = (update: () => void) => {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown }
  if (doc.startViewTransition && !prefersReducedMotion()) doc.startViewTransition(() => flushSync(update))
  else update()
}

export function ProjectIndex({ projects, filterable = false, headingLevel: Heading = 'h3' }: Props) {
  const { location } = useRouter()
  const initial = useMemo<Filter>(() => {
    const requested = new URLSearchParams(location.search).get('filter')
    return (projectTags as string[]).includes(requested ?? '') ? (requested as ProjectTag) : 'All'
  }, [location.search])
  const [filter, setFilter] = useState<Filter>(initial)
  const visible = filter === 'All' ? projects : projects.filter((project) => project.tags.includes(filter))
  const counts = useMemo(() => {
    const map = new Map<Filter, number>([['All', projects.length]])
    for (const tag of projectTags) map.set(tag, projects.filter((project) => project.tags.includes(tag)).length)
    return map
  }, [projects])

  const choose = (next: Filter) => {
    if (next === filter) return
    withViewTransition(() => setFilter(next))
    const url = next === 'All' ? location.pathname : `${location.pathname}?filter=${encodeURIComponent(next)}`
    history.replaceState(history.state, '', url)
  }

  return (
    <div className={styles.index}>
      {filterable && (
        <div className={styles.filters} role="group" aria-label="Filter projects by category">
          {(['All', ...projectTags] as Filter[])
            .filter((tag) => (counts.get(tag) ?? 0) > 0)
            .map((tag) => (
              <button key={tag} type="button" className={styles.filter} aria-pressed={filter === tag} onClick={() => choose(tag)}>
                {tag}
                <span className={styles.count} aria-label={`, ${counts.get(tag)} projects`}>
                  {counts.get(tag)}
                </span>
              </button>
            ))}
        </div>
      )}
      {filterable && (
        <p className="visually-hidden" role="status" aria-live="polite">
          {filter === 'All' ? `Showing all ${visible.length} projects` : `Showing ${visible.length} ${filter} projects`}
        </p>
      )}
      <HoverPreview projects={visible}>
        {(onEnter) => (
          <ul role="list" className={styles.list}>
            {visible.map((project, index) => (
              <li key={project.slug} className={styles.item} style={{ viewTransitionName: `project-${project.slug}` } as CSSProperties}>
                <Link href={`/work/${project.slug}`} className={styles.row} onMouseEnter={() => onEnter(index)} onFocus={() => onEnter(-1)}>
                  {project.image && <ProjectImage project={project} sizes="(max-width: 720px) 40vw, 1px" className={styles.thumb} />}
                  <Heading className={styles.title}>{project.title}</Heading>
                  <span className={styles.kind}>{project.kind}</span>
                  <span className={styles.tags}>{project.tags.join(', ')}</span>
                  <span className={styles.year}>{project.year}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </HoverPreview>
    </div>
  )
}

function HoverPreview({ projects, children }: { projects: Project[]; children: (onEnter: (index: number) => void) => ReactNode }) {
  const [enabled, setEnabled] = useState(false)
  const [active, setActive] = useState(-1)
  const [visible, setVisible] = useState(false)
  const frame = useRef<HTMLDivElement>(null)
  const pointer = useRef({ x: 0, y: 0, cx: 0, cy: 0, raf: 0 })

  useEffect(() => setEnabled(canHover()), [])

  useEffect(() => {
    if (!enabled || !visible) return
    const state = pointer.current
    const smooth = !prefersReducedMotion()
    const tick = () => {
      state.cx += (state.x - state.cx) * (smooth ? 0.16 : 1)
      state.cy += (state.y - state.cy) * (smooth ? 0.16 : 1)
      if (frame.current) frame.current.style.transform = `translate3d(${state.cx}px, ${state.cy}px, 0)`
      state.raf = requestAnimationFrame(tick)
    }
    state.raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(state.raf)
  }, [enabled, visible])

  if (!enabled) return <>{children(() => undefined)}</>

  const onMove = (event: PointerEvent) => {
    const state = pointer.current
    state.x = event.clientX + 28
    state.y = event.clientY - 110
    if (!visible) {
      state.cx = state.x
      state.cy = state.y
      setVisible(true)
    }
  }

  const project = projects[active]
  const show = visible && active >= 0 && Boolean(project?.image)

  return (
    <div
      onPointerMove={onMove}
      onPointerLeave={() => {
        setVisible(false)
        setActive(-1)
      }}
    >
      {children((index) => setActive(index))}
      <div ref={frame} className={styles.preview} aria-hidden="true" data-show={show || undefined}>
        <div className={styles.previewInner}>
          {projects.map((item, index) =>
            item.image ? (
              <div key={item.slug} className={styles.previewLayer} data-active={index === active || undefined}>
                <ProjectImage project={item} sizes="360px" />
              </div>
            ) : null,
          )}
        </div>
      </div>
    </div>
  )
}
