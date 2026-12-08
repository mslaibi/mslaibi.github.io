import { useEffect, useRef, useState } from 'react'
import { ClosingCta } from '../components/ClosingCta'
import { PageIntro } from '../components/PageIntro'
import { disciplines, faqs, packages, processSteps } from '../content/services'
import { Link } from '../router'
import styles from './Services.module.css'

const pad = (value: number) => String(value).padStart(2, '0')

function Process() {
  const [current, setCurrent] = useState(0)
  const listRef = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const items = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[data-step]') ?? [])
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCurrent(Number((entry.target as HTMLElement).dataset.step))
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    items.forEach((item) => observer.observe(item))
    return () => observer.disconnect()
  }, [])

  return (
    <section className={`section ${styles.process}`} aria-labelledby="process-heading">
      <div className="wrap grid">
        <div className={styles.processAside}>
          <h2 id="process-heading" className="h-section">
            How a project runs
          </h2>
          <p className="lede">Six stages, from the first conversation to handing over the finished work.</p>
          <div className={styles.counter} aria-hidden="true">
            <span className={styles.counterNumber} key={current}>
              {pad(current + 1)}
            </span>
            <span className={styles.counterTotal}>/ {pad(processSteps.length)}</span>
          </div>
          <div className={styles.progress} aria-hidden="true">
            {processSteps.map((step, index) => (
              <span key={step.name} data-done={index <= current || undefined} />
            ))}
          </div>
        </div>
        <ol ref={listRef} role="list" className={styles.steps}>
          {processSteps.map((step, index) => (
            <li key={step.name} data-step={index} className={styles.step} data-current={index === current || undefined}>
              <span className={styles.stepNumber}>{pad(index + 1)}</span>
              <h3 className={styles.stepName}>{step.name}</h3>
              <p className={styles.stepText}>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function Services() {
  return (
    <>
      <PageIntro
        title="Services"
        aside={
          <nav aria-label="Service areas">
            <ul role="list" className={styles.jump}>
              {disciplines.map((discipline) => (
                <li key={discipline.id}>
                  <a className="text-link" href={`#${discipline.id}`}>
                    {discipline.name}
                  </a>
                </li>
              ))}
              <li>
                <a className="text-link" href="#packages">
                  Packages
                </a>
              </li>
              <li>
                <a className="text-link" href="#faq">
                  Questions
                </a>
              </li>
            </ul>
          </nav>
        }
      >
        <p className="lead">
          The kinds of work I take on, grouped by discipline. Each is something I can discuss and undertake depending on what your project needs. If
          yours doesn’t fit a heading, ask anyway.
        </p>
      </PageIntro>

      <div className="wrap">
        {disciplines.map((discipline) => (
          <section key={discipline.id} id={discipline.id} className={`grid ${styles.discipline}`} aria-labelledby={`${discipline.id}-heading`}>
            <div className={styles.disciplineHead}>
              <h2 id={`${discipline.id}-heading`} className={styles.disciplineName}>
                {discipline.name}
              </h2>
              <p className={styles.disciplineLede}>{discipline.lede}</p>
            </div>
            <ul role="list" className={styles.offerings}>
              {discipline.offerings.map((offering) => (
                <li key={offering.name} className={styles.offering}>
                  <span className={styles.offeringName}>{offering.name}</span>
                  <span className={styles.offeringDetail}>{offering.detail}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section id="packages" className={`section ${styles.packages}`} aria-labelledby="packages-heading">
        <div className="wrap">
          <div className={`grid ${styles.packagesHead}`}>
            <h2 id="packages-heading" className="h-section reveal">
              Ways to work together
            </h2>
            <p className={`lede reveal ${styles.packagesNote}`}>
              Three starting points, sized by complexity. There are no fixed prices: every project is quoted individually once I understand what it
              needs.
            </p>
          </div>
          <ul role="list" className={styles.packageList}>
            {packages.map((pkg) => (
              <li key={pkg.id} className={`${styles.package} reveal`}>
                <h3 className={styles.packageName}>{pkg.name}</h3>
                <p className={styles.packageFor}>{pkg.forWhat}</p>
                <ul className={styles.packageIncludes}>
                  {pkg.includes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <div className={styles.packageAction}>
                  <span className="meta">Custom quote</span>
                  <Link href={`/contact?package=${pkg.id}`} className="button button--small">
                    Enquire about {pkg.name}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Process />

      <section id="faq" className="section" aria-labelledby="faq-heading">
        <div className="wrap grid">
          <h2 id="faq-heading" className={`h-section ${styles.faqTitle}`}>
            Questions
          </h2>
          <div className={styles.faqList}>
            {faqs.map((faq) => (
              <details key={faq.q} className={styles.faq}>
                <summary className={styles.faqQ}>
                  <span>{faq.q}</span>
                  <span className={styles.faqIcon} aria-hidden="true" />
                </summary>
                <div className={styles.faqA}>
                  <p>{faq.a}</p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      <ClosingCta />
    </>
  )
}
