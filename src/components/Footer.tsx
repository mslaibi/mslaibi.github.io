import { contact, nav, person, publishedSocials } from '../content/site'
import { Link } from '../router'
import { CopyButton } from './CopyButton'
import styles from './Footer.module.css'

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`wrap grid ${styles.grid}`}>
        <div className={styles.contact}>
          <p className="meta">Email</p>
          <p className={styles.emailRow}>
            <a className={`text-link ${styles.email}`} href={`mailto:${contact.email}`}>
              {contact.email}
            </a>
            <CopyButton className={styles.copy} text={contact.email} label="Copy" copiedLabel="Copied" />
          </p>
        </div>
        <nav aria-label="Footer" className={styles.col}>
          <p className="meta">Pages</p>
          <ul role="list">
            {[{ label: 'Home', href: '/' }, ...nav].map((item) => (
              <li key={item.href}>
                <Link className="text-link" href={item.href}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.col}>
          <p className="meta">Elsewhere</p>
          <ul role="list">
            {publishedSocials.map((social) => (
              <li key={social.id}>
                {social.url ? (
                  <a className="text-link" href={social.url} rel="me noopener" target="_blank">
                    {social.label}
                    <span className="visually-hidden"> (opens in a new tab)</span>
                  </a>
                ) : (
                  <span>
                    {social.label}: {social.handle}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.base}>
          <p className="meta">
            © {new Date().getFullYear()} {person.name}. {person.location}.
          </p>
          <p className="meta">Designed and built by hand. Set in Mona Sans.</p>
        </div>
      </div>
    </footer>
  )
}
