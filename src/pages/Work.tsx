import { ClosingCta } from '../components/ClosingCta'
import { PageIntro } from '../components/PageIntro'
import { ProjectIndex } from '../components/ProjectIndex'
import { projects } from '../content/projects'

export function Work() {
  return (
    <>
      <PageIntro
        title="Work"
        aside={<p className="meta">All projects on this page are personal demonstrations, not client commissions. Where data appears, it is simulated or generated in your browser, and each project says which.</p>}
      >
        <p className="lead">
          Working demonstrations of the things I build for clients: AI tools, automation, dashboards, websites, game interfaces and design. Every project
          opens a live version you can use.
        </p>
      </PageIntro>
      <section className="wrap" aria-label="Project index" style={{ paddingBottom: 'var(--section)' }}>
        <ProjectIndex projects={projects} filterable headingLevel="h2" />
      </section>
      <ClosingCta title="Need something like this?" text="Each of these started as a question about how something could work. If you have one, describe it and I’ll tell you how I would approach it." />
    </>
  )
}
