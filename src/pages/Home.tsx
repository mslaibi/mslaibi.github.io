import type { CSSProperties } from 'react'
import { ClosingCta } from '../components/ClosingCta'
import { Portrait, hasPortrait } from '../components/Portrait'
import { ProjectImage } from '../components/ProjectImage'
import { ProjectIndex } from '../components/ProjectIndex'
import { offScreen } from '../content/about'
import { featuredProjects, projects } from '../content/projects'
import { disciplines } from '../content/services'
import { person } from '../content/site'
import { Link } from '../router'
import styles from './Home.module.css'

const delay = (ms: number) => ({ '--reveal-delay': `${ms}ms` }) as CSSProperties

export function Home() {
  const others = projects.filter((project) => !project.featured)
  return (
    <>
      <section className={`wrap ${styles.hero}`} aria-labelledby="hero-name" data-portrait={hasPortrait || undefined}>
        <h1 id="hero-name" className={styles.name}>
          <span className={styles.line}>
            <span className={styles.lineInner}>{person.firstName}</span>
          </span>
          <span className={`${styles.line} ${styles.lineTwo}`}>
            <span className={styles.lineInner}>{person.lastName}</span>
          </span>
          <span className="visually-hidden">, {person.title}</span>
        </h1>

        <div className={styles.aside}>
          {hasPortrait && <Portrait className={styles.portrait} sizes="(max-width: 720px) 90vw, 28vw" eager />}
          <dl className={styles.facts}>
            <div>
              <dt className="meta">Practice</dt>
              <dd>{person.title}</dd>
            </div>
            <div>
              <dt className="meta">Based in</dt>
              <dd>{person.shortLocation}, Canada</dd>
            </div>
            <div>
              <dt className="meta">Status</dt>
              <dd>{person.availability}</dd>
            </div>
          </dl>
        </div>

        <div className={styles.intro}>
          <p className={styles.headline}>I build AI systems that do real work, and websites that are a pleasure to use.</p>
          <p className={styles.lede}>
            I’m a developer in Windsor, Ontario, working where artificial intelligence meets the web: custom agents, automations and interfaces
            that make complicated things feel simple.
          </p>
          <div className={styles.actions}>
            <Link href="/contact" className="button">
              Start a project
            </Link>
            <Link href="/work" className="button button--ghost">
              See the work
            </Link>
          </div>
        </div>
      </section>

      <section className={`wrap section ${styles.work}`} aria-labelledby="work-heading">
        <div className={styles.sectionHead}>
          <h2 id="work-heading" className="h-section reveal">
            Selected work
          </h2>
          <p className="meta reveal" style={delay(80)}>
            Personal demonstration projects, each with a working live demo.
          </p>
        </div>

        <ol role="list" className={styles.featured}>
          {featuredProjects.map((project, index) => (
            <li key={project.slug} className={styles.feature} data-side={index % 2 === 1 ? 'right' : 'left'}>
              <Link href={`/work/${project.slug}`} className={styles.featureLink}>
                <div className={`${styles.featureMedia} mask-reveal`}>
                  <div className={styles.parallax}>
                    <ProjectImage project={project} sizes="(max-width: 900px) 92vw, 62vw" />
                  </div>
                </div>
                <div className={styles.featureText}>
                  <p className="meta">{project.kind}</p>
                  <h3 className={styles.featureTitle}>{project.title}</h3>
                  <p className={styles.featureSummary}>{project.summary}</p>
                  <span className={styles.featureCta}>Open the live demo</span>
                </div>
              </Link>
            </li>
          ))}
        </ol>

        <div className={styles.more}>
          <h3 className={`${styles.moreTitle} reveal`}>More projects</h3>
          <ProjectIndex projects={others} />
          <p className={styles.moreLink}>
            <Link href="/work" className="text-link">
              Browse all {projects.length} projects by category
            </Link>
          </p>
        </div>
      </section>

      <section className={`section ${styles.services}`} aria-labelledby="services-heading">
        <div className="wrap grid">
          <div className={styles.servicesIntro}>
            <h2 id="services-heading" className="h-section reveal">
              What I can help with
            </h2>
            <p className="lede reveal" style={delay(80)}>
              Most projects sit somewhere between these six areas. Each one is scoped and quoted around what you actually need.
            </p>
            <p className="reveal" style={delay(140)}>
              <Link href="/services" className="text-link">
                All services, packages and process
              </Link>
            </p>
          </div>
          <ul role="list" className={styles.disciplines}>
            {disciplines.map((discipline) => (
              <li key={discipline.id} className="reveal">
                <Link href={`/services#${discipline.id}`} className={styles.discipline}>
                  <span className={styles.disciplineName}>{discipline.name}</span>
                  <span className={styles.disciplineLede}>{discipline.lede}</span>
                  <span className={styles.disciplineCount}>{discipline.offerings.length} services</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap section" aria-labelledby="about-heading">
        <div className="grid">
          <h2 id="about-heading" className={`meta ${styles.aboutLabel}`}>
            About
          </h2>
          <div className={styles.aboutBody}>
            <p className={`${styles.aboutStatement} reveal`}>
              I’m a high school student who builds AI tools, websites and games, and I care as much about how they feel to use as whether they work.
            </p>
            <p className="prose reveal" style={delay(80)}>
              {offScreen}
            </p>
            <p className="reveal" style={delay(120)}>
              <Link href="/about" className="text-link">
                More about me and the tools I use
              </Link>
            </p>
          </div>
        </div>
      </section>

      <ClosingCta />
    </>
  )
}
