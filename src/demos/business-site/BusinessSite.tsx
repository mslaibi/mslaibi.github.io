import { useEffect, useRef, useState, type FormEvent } from 'react'
import { dayNames, formatHour, openStatus, weeklyHours } from './hours'
import styles from './BusinessSite.module.css'

type Category = 'Repairs' | 'Servicing' | 'Wheels' | 'Fitting'

const services: { name: string; category: Category; detail: string; time: string; price: number }[] = [
  { name: 'Puncture repair', category: 'Repairs', detail: 'Tube or tubeless, tyre checked for cuts.', time: 'While you wait', price: 18 },
  { name: 'Brake adjustment', category: 'Repairs', detail: 'Pads, cables or hydraulic bleed as needed.', time: 'Same day', price: 35 },
  { name: 'Gear tune', category: 'Repairs', detail: 'Indexing, limit screws and hanger alignment.', time: 'Same day', price: 30 },
  { name: 'Essential service', category: 'Servicing', detail: 'Clean, lube, adjust and safety check.', time: '1 day', price: 75 },
  { name: 'Full service', category: 'Servicing', detail: 'Strip, degrease, bearings and a full rebuild.', time: '2 to 3 days', price: 180 },
  { name: 'Wheel true', category: 'Wheels', detail: 'Lateral and radial true with tension check.', time: 'Same day', price: 28 },
  { name: 'Custom wheel build', category: 'Wheels', detail: 'Hand-built to your riding and budget.', time: '1 week', price: 140 },
  { name: 'Bike fit', category: 'Fitting', detail: 'Saddle, bars and cleats set for your body.', time: '90 minutes', price: 120 },
]

const categories: ('All' | Category)[] = ['All', 'Repairs', 'Servicing', 'Wheels', 'Fitting']

type Booking = { name: string; email: string; service: string; date: string; bike: string; notes: string }
const emptyBooking: Booking = { name: '', email: '', service: '', date: '', bike: 'City', notes: '' }

const isoDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

function validate(booking: Booking, today: string) {
  const errors: Partial<Record<keyof Booking, string>> = {}
  if (!booking.name.trim()) errors.name = 'Enter your name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(booking.email.trim())) errors.email = 'Enter a valid email address.'
  if (!booking.service) errors.service = 'Choose a service.'
  if (!booking.date) errors.date = 'Choose a date.'
  else if (booking.date < today) errors.date = 'Choose today or a later date.'
  else if (!weeklyHours[new Date(`${booking.date}T12:00:00`).getDay()]) errors.date = 'The workshop is closed on Sundays.'
  return errors
}

function Bicycle() {
  return (
    <svg viewBox="0 0 320 190" className={styles.bike} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="70" cy="128" r="54" />
        <circle cx="250" cy="128" r="54" />
        <circle cx="70" cy="128" r="6" />
        <circle cx="250" cy="128" r="6" />
        <path d="M70 128 L132 128 L196 58 L118 58 Z" />
        <path d="M132 128 L104 46" />
        <path d="M92 44 L122 44" />
        <path d="M196 58 L250 128" />
        <path d="M190 40 L196 58" />
        <path d="M178 38 L206 34" />
        <circle cx="132" cy="128" r="12" />
      </g>
    </svg>
  )
}

export default function BusinessSite() {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [category, setCategory] = useState<'All' | Category>('All')
  const [status, setStatus] = useState<{ open: boolean; label: string } | null>(null)
  const [today, setToday] = useState('')
  const [booking, setBooking] = useState<Booking>(emptyBooking)
  const [errors, setErrors] = useState<Partial<Record<keyof Booking, string>>>({})
  const [confirmed, setConfirmed] = useState<{ booking: Booking; reference: string } | null>(null)

  useEffect(() => {
    const update = () => {
      setStatus(openStatus(new Date()))
      setToday(isoDate(new Date()))
    }
    update()
    const id = window.setInterval(update, 60000)
    return () => window.clearInterval(id)
  }, [])

  const jump = (id: string) => {
    const container = scrollRef.current
    const target = container?.querySelector<HTMLElement>(`#hr-${id}`)
    if (!container || !target) return
    container.scrollTo({ top: target.offsetTop - 64, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    target.focus({ preventScroll: true })
  }

  const set = (field: keyof Booking) => (event: { target: { value: string } }) => setBooking((current) => ({ ...current, [field]: event.target.value }))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const found = validate(booking, today)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      scrollRef.current?.querySelector<HTMLElement>(`#hr-field-${first}`)?.focus()
      return
    }
    const reference = `HR-${String(Math.abs([...booking.name, ...booking.date].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) | 0, 7)) % 10000).padStart(4, '0')}`
    setConfirmed({ booking, reference })
  }

  const visible = category === 'All' ? services : services.filter((service) => service.category === category)
  const todayIndex = today ? new Date(`${today}T12:00:00`).getDay() : -1

  const error = (field: keyof Booking) =>
    errors[field] ? (
      <span id={`hr-error-${field}`} className={styles.error}>
        {errors[field]}
      </span>
    ) : null

  return (
    <div className={styles.frame}>
      <div className={styles.chrome}>
        <span className={styles.url}>haldenrowe.example</span>
        <span className={styles.fiction}>Fictional business created for this demonstration</span>
      </div>
      <div ref={scrollRef} className={styles.site}>
        <header className={styles.header}>
          <span className={styles.wordmark}>Halden &amp; Rowe</span>
          <nav aria-label="Halden and Rowe">
            <ul role="list" className={styles.nav}>
              {['services', 'visit', 'book'].map((id) => (
                <li key={id}>
                  <button type="button" onClick={() => jump(id)}>
                    {id === 'services' ? 'Services' : id === 'visit' ? 'Visit' : 'Book'}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </header>

        <section className={styles.hero}>
          <div className={styles.heroText}>
            {status && (
              <p className={styles.status} data-open={status.open || undefined}>
                <span aria-hidden="true" /> {status.label}
              </p>
            )}
            <h3 className={styles.headline}>Bikes fixed properly, the first time.</h3>
            <p className={styles.sub}>Repairs, servicing and hand-built wheels for road, city and mountain bikes. Book ahead or bring it in.</p>
            <button type="button" className={styles.cta} onClick={() => jump('book')}>
              Book a repair
            </button>
          </div>
          <Bicycle />
        </section>

        <section id="hr-services" tabIndex={-1} className={styles.section} aria-labelledby="hr-services-title">
          <div className={styles.sectionHead}>
            <h3 id="hr-services-title" className={styles.sectionTitle}>
              Services and prices
            </h3>
            <div className={styles.cats} role="group" aria-label="Service category">
              {categories.map((item) => (
                <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)}>
                  {item}
                </button>
              ))}
            </div>
          </div>
          <ul role="list" className={styles.services}>
            {visible.map((service) => (
              <li key={service.name}>
                <span className={styles.serviceName}>{service.name}</span>
                <span className={styles.serviceDetail}>{service.detail}</span>
                <span className={styles.serviceTime}>{service.time}</span>
                <span className={styles.servicePrice}>${service.price}</span>
              </li>
            ))}
          </ul>
          <p className={styles.small}>Prices are examples for this fictional business.</p>
        </section>

        <section id="hr-visit" tabIndex={-1} className={`${styles.section} ${styles.visit}`} aria-labelledby="hr-visit-title">
          <h3 id="hr-visit-title" className={styles.sectionTitle}>
            Visit the workshop
          </h3>
          <div className={styles.visitGrid}>
            <table className={styles.hours}>
              <caption className="visually-hidden">Opening hours</caption>
              <tbody>
                {[1, 2, 3, 4, 5, 6, 0].map((day) => {
                  const slot = weeklyHours[day]
                  return (
                    <tr key={day} data-today={day === todayIndex || undefined}>
                      <th scope="row">
                        {dayNames[day]}
                        {day === todayIndex && <span className="visually-hidden"> (today)</span>}
                      </th>
                      <td>{slot ? `${formatHour(slot.open)} to ${formatHour(slot.close)}` : 'Closed'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <div className={styles.address}>
              <p>12 Example Lane</p>
              <p>Riverside district</p>
              <p className={styles.small}>Bike parking out front. Workshop entrance at the side.</p>
            </div>
          </div>
        </section>

        <section id="hr-book" tabIndex={-1} className={`${styles.section} ${styles.book}`} aria-labelledby="hr-book-title">
          <h3 id="hr-book-title" className={styles.sectionTitle}>
            Request a booking
          </h3>
          {confirmed ? (
            <div className={styles.confirm} role="status">
              <p className={styles.confirmTitle}>Request {confirmed.reference} recorded</p>
              <p>
                {confirmed.booking.service} for a {confirmed.booking.bike.toLowerCase()} bike on{' '}
                {new Date(`${confirmed.booking.date}T12:00:00`).toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' })}. We would email{' '}
                {confirmed.booking.email} to confirm a time.
              </p>
              <p className={styles.small}>This is a demonstration, so nothing was sent and no booking exists.</p>
              <button
                type="button"
                className={styles.ghost}
                onClick={() => {
                  setConfirmed(null)
                  setBooking(emptyBooking)
                }}
              >
                Make another request
              </button>
            </div>
          ) : (
            <form className={styles.form} noValidate onSubmit={submit}>
              <label>
                <span>Name</span>
                <input id="hr-field-name" value={booking.name} onChange={set('name')} autoComplete="off" aria-invalid={errors.name ? true : undefined} aria-describedby={errors.name ? 'hr-error-name' : undefined} />
                {error('name')}
              </label>
              <label>
                <span>Email</span>
                <input id="hr-field-email" type="email" value={booking.email} onChange={set('email')} autoComplete="off" aria-invalid={errors.email ? true : undefined} aria-describedby={errors.email ? 'hr-error-email' : undefined} />
                {error('email')}
              </label>
              <label>
                <span>Service</span>
                <select id="hr-field-service" value={booking.service} onChange={set('service')} aria-invalid={errors.service ? true : undefined} aria-describedby={errors.service ? 'hr-error-service' : undefined}>
                  <option value="">Choose a service</option>
                  {services.map((service) => (
                    <option key={service.name}>{service.name}</option>
                  ))}
                </select>
                {error('service')}
              </label>
              <label>
                <span>Preferred date</span>
                <input id="hr-field-date" type="date" min={today} value={booking.date} onChange={set('date')} aria-invalid={errors.date ? true : undefined} aria-describedby={errors.date ? 'hr-error-date' : undefined} />
                {error('date')}
              </label>
              <fieldset className={styles.radios}>
                <legend>Type of bike</legend>
                {['City', 'Road', 'Mountain', 'Electric'].map((bike) => (
                  <label key={bike}>
                    <input type="radio" name="hr-bike" value={bike} checked={booking.bike === bike} onChange={set('bike')} />
                    {bike}
                  </label>
                ))}
              </fieldset>
              <label className={styles.wide}>
                <span>What needs doing? (optional)</span>
                <textarea rows={3} value={booking.notes} onChange={set('notes')} />
              </label>
              <div className={styles.wide}>
                <button type="submit" className={styles.cta}>
                  Send request
                </button>
                <p className={styles.small}>Demonstration form. Requests are not sent anywhere.</p>
              </div>
            </form>
          )}
        </section>

        <footer className={styles.footer}>
          <span className={styles.wordmark}>Halden &amp; Rowe</span>
          <span>Independent bicycle workshop. A fictional business.</span>
        </footer>
      </div>
    </div>
  )
}
