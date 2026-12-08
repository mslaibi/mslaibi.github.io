import { PageIntro } from '../components/PageIntro'
import { nav } from '../content/site'
import { Link } from '../router'

export function NotFound() {
  return (
    <PageIntro title="Not found">
      <p className="lead">There is no page at this address. It may have moved, or the link may have a typo.</p>
      <ul role="list" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1.5rem', margin: '1rem 0 4rem' }}>
        {[{ label: 'Home', href: '/' }, ...nav].map((item) => (
          <li key={item.href}>
            <Link className="text-link" href={item.href}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </PageIntro>
  )
}
