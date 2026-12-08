import { Component, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { ClosingCta } from '../components/ClosingCta'
import { ProjectImage } from '../components/ProjectImage'
import { findProject, projects, type Project } from '../content/projects'
import { demoLoaders } from '../demos/registry'
import { Link } from '../router'
import styles from './Project.module.css'

const dataLabels: Record<Project['data'], string> = {
  simulated: 'Simulated data',
  local: 'Runs locally',
  none: 'No live data',
}

class DemoBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.error('Demo crashed', error)
  }
  render() {
    if (this.state.failed)
      return (
        <div className={styles.demoMessage} role="alert">
          <p>The demo stopped because of an unexpected error.</p>
          <button type="button" className="button button--small" onClick={() => this.setState({ failed: false })}>
            Restart the demo
          </button>
        </div>
      )
    return this.props.children
  }
}

function DemoStage({ project }: { project: Project }) {
  const [Demo, setDemo] = useState<ComponentType | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const load = demoLoaders[project.slug]
    if (!load) return
    let cancelled = false
    setError(false)
    load()
      .then((module) => {
        if (!cancelled) setDemo(() => module.default)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [project.slug, attempt])

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === stageRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await stageRef.current?.requestFullscreen()
    } catch {
      setFullscreen(false)
    }
  }

  return (
    <section className={styles.demo} aria-labelledby="demo-heading">
      <div className={`wrap ${styles.demoBar}`}>
        <h2 id="demo-heading" className={styles.demoTitle}>
          Live demo
        </h2>
        <p className={styles.demoNote}>{project.dataNote}</p>
        <button type="button" className={styles.fullscreen} onClick={toggleFullscreen} disabled={!Demo}>
          {fullscreen ? 'Exit full screen' : 'Full screen'}
        </button>
      </div>
      <div className="wrap">
        <div ref={stageRef} className={styles.stage} data-demo-stage={project.slug} data-ready={Demo ? true : undefined}>
          {Demo ? (
            <DemoBoundary>
              <Demo />
            </DemoBoundary>
          ) : error ? (
            <div className={styles.demoMessage} role="alert">
              <p>The demo could not be loaded. Check your connection and try again.</p>
              <button type="button" className="button button--small" onClick={() => setAttempt((value) => value + 1)}>
                Try again
              </button>
            </div>
          ) : (
            <div className={styles.demoMessage}>
              <p className="meta">Loading the demo</p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export function ProjectPage({ slug }: { slug: string }) {
  const project = findProject(slug)!
  const index = projects.indexOf(project)
  const next = projects[(index + 1) % projects.length]

  return (
    <article>
      <header className={`wrap ${styles.head}`}>
        <p className={styles.back}>
          <Link href="/work" className="text-link">
            All work
          </Link>
        </p>
        <h1 className={styles.title}>
          <span>{project.title}</span>
        </h1>
        <p className={styles.summary}>{project.summary}</p>
        <dl className={styles.facts}>
          <div>
            <dt className="meta">Type</dt>
            <dd>{project.kind}</dd>
          </div>
          <div>
            <dt className="meta">Context</dt>
            <dd>Personal demonstration project</dd>
          </div>
          <div>
            <dt className="meta">Data</dt>
            <dd>{dataLabels[project.data]}</dd>
          </div>
          <div>
            <dt className="meta">Year</dt>
            <dd>{project.year}</dd>
          </div>
        </dl>
      </header>

      {project.hasDemo ? (
        <DemoStage project={project} />
      ) : (
        <div className="wrap">
          <div className={styles.staticMedia}>
            <ProjectImage project={project} sizes="(max-width: 900px) 92vw, 80vw" eager />
          </div>
          <p className={styles.liveNote}>
            The live version is the site you are on now.{' '}
            <Link href="/" className="text-link">
              Return to the homepage
            </Link>
          </p>
        </div>
      )}

      <div className={`wrap grid ${styles.body}`}>
        <section className={styles.overview} aria-labelledby="overview-heading">
          <h2 id="overview-heading" className={styles.sectionLabel}>
            Overview
          </h2>
          <div className={styles.overviewText}>
            {project.overview.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </div>
        </section>

        <section className={styles.block} aria-labelledby="features-heading">
          <h2 id="features-heading" className={styles.sectionLabel}>
            What it does
          </h2>
          <ul className={styles.features}>
            {project.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </section>

        <section className={styles.block} aria-labelledby="how-heading">
          <h2 id="how-heading" className={styles.sectionLabel}>
            How it works
          </h2>
          <div className={styles.how}>
            {project.howItWorks.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </div>
          <h3 className={styles.techLabel}>Built with</h3>
          <ul role="list" className={styles.tech}>
            {project.technologies.map((tech) => (
              <li key={tech}>{tech}</li>
            ))}
          </ul>
        </section>
      </div>

      <nav className={styles.next} aria-label="Next project">
        <Link href={`/work/${next.slug}`} className={`wrap ${styles.nextLink}`}>
          <span className="meta">Next project</span>
          <span className={styles.nextTitle}>{next.title}</span>
        </Link>
      </nav>

      <ClosingCta title="Want something like this?" text="This is a demonstration, but the same approach works for real projects. Tell me what you need and I’ll explain how I would build it." />
    </article>
  )
}
