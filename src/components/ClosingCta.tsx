import { contact } from '../content/site'
import { Link } from '../router'
import { CopyButton } from './CopyButton'
import styles from './ClosingCta.module.css'

type Props = { title?: string; text?: string }

export function ClosingCta({
  title = 'Have a project in mind?',
  text = 'Tell me what you’re working on. Every project gets a custom quote based on what it needs, and asking costs nothing.',
}: Props) {
  return (
    <section className={styles.cta} aria-labelledby="cta-heading">
      <div className="wrap grid">
        <h2 id="cta-heading" className={`${styles.title} reveal`}>
          {title}
        </h2>
        <div className={styles.body}>
          <p className="lede reveal">{text}</p>
          <div className={`${styles.actions} reveal`}>
            <Link href="/contact" className="button">
              Start an inquiry
            </Link>
            <span className={styles.or}>or email</span>
            <a className="text-link" href={`mailto:${contact.email}`}>
              {contact.email}
            </a>
            <CopyButton className={styles.copy} text={contact.email} label="Copy address" />
          </div>
        </div>
      </div>
    </section>
  )
}
