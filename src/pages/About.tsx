import { ClosingCta } from '../components/ClosingCta'
import { PageIntro } from '../components/PageIntro'
import { Portrait, hasPortrait } from '../components/Portrait'
import { bio, offScreen, skillGroups } from '../content/about'
import { person } from '../content/site'
import styles from './About.module.css'

export function About() {
  return (
    <>
      <PageIntro title="About">
        <p className="lead">
          A developer in {person.shortLocation} working across artificial intelligence, the web, game development and creative technology.
        </p>
      </PageIntro>

      <section className={`wrap grid ${styles.story}`} aria-label="Biography" data-portrait={hasPortrait || undefined}>
        {hasPortrait && (
          <div className={styles.portraitCol}>
            <Portrait className={`${styles.portrait} mask-reveal`} sizes="(max-width: 900px) 92vw, 34vw" />
          </div>
        )}
        <div className={styles.bio}>
          <p className={styles.bioLead}>{bio[0]}</p>
          {bio.slice(1).map((paragraph) => (
            <p key={paragraph.slice(0, 24)}>{paragraph}</p>
          ))}
        </div>
      </section>

      <section className={`section ${styles.skills}`} aria-labelledby="skills-heading">
        <div className="wrap">
          <div className={`grid ${styles.skillsHead}`}>
            <h2 id="skills-heading" className="h-section reveal">
              Skills and tools
            </h2>
            <p className={`lede reveal ${styles.skillsNote}`}>
              What I work with, grouped by area. Many of these appear in the demonstration projects, where you can see them in use.
            </p>
          </div>
          <div className={styles.skillGrid}>
            {skillGroups.map((group) => (
              <div key={group.name} className={`${styles.group} reveal`}>
                <h3 className={styles.groupName}>{group.name}</h3>
                <ul role="list" className={styles.groupItems}>
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={`wrap section grid ${styles.offScreen}`} aria-labelledby="offscreen-heading">
        <h2 id="offscreen-heading" className={`meta ${styles.offLabel}`}>
          Off screen
        </h2>
        <p className={`${styles.offText} reveal`}>{offScreen}</p>
      </section>

      <ClosingCta title="Let’s work on something." />
    </>
  )
}
