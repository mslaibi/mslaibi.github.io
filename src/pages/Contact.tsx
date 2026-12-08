import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { CopyButton, copyText } from '../components/CopyButton'
import { PageIntro } from '../components/PageIntro'
import { budgets, packages, projectTypes, timelines } from '../content/services'
import { contact, person, publishedSocials } from '../content/site'
import { MAX_DESCRIPTION, composeBody, composeMailto, composeSubject, emptyInquiry, validateInquiry, type Inquiry, type InquiryErrors } from '../lib/inquiry'
import { useRouter } from '../router'
import styles from './Contact.module.css'

const DRAFT_KEY = 'inquiry-draft'

type FieldProps = {
  label: string
  name: keyof Inquiry
  error?: string
  hint?: string
  optional?: boolean
  children: (props: { id: string; 'aria-invalid': boolean | undefined; 'aria-describedby': string | undefined }) => ReactNode
}

function Field({ label, name, error, hint, optional, children }: FieldProps) {
  const id = `field-${name}`
  const hintId = useId()
  const errorId = useId()
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined
  return (
    <div className={styles.field} data-invalid={error ? true : undefined}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {optional && <span className={styles.optional}> (optional)</span>}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}

export function Contact() {
  const { location } = useRouter()
  const [inquiry, setInquiry] = useState<Inquiry>(emptyInquiry)
  const [errors, setErrors] = useState<InquiryErrors>({})
  const [submitted, setSubmitted] = useState(false)
  const [copied, setCopied] = useState<'idle' | 'ok' | 'failed'>('idle')
  const statusRef = useRef<HTMLDivElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    let draft: Partial<Inquiry> = {}
    try {
      draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? '{}')
    } catch {
      draft = {}
    }
    const requested = new URLSearchParams(location.search).get('package') ?? ''
    const packageId = packages.some((pkg) => pkg.id === requested) ? requested : (draft.packageId ?? '')
    setInquiry((current) => ({ ...current, ...draft, packageId }))
  }, [location.search])

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(inquiry))
    } catch {
      return
    }
  }, [inquiry])

  const update = (field: keyof Inquiry) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const value = event.target.value
    setInquiry((current) => ({ ...current, [field]: value }))
    if (errors[field]) setErrors((current) => ({ ...current, [field]: validateInquiry({ ...inquiry, [field]: value })[field] }))
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    const found = validateInquiry(inquiry)
    setErrors(found)
    const firstInvalid = Object.keys(found)[0]
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`#field-${firstInvalid}`)?.focus()
      return
    }
    setSubmitted(true)
    setCopied('idle')
    window.location.href = composeMailto(contact.email, inquiry)
    requestAnimationFrame(() => statusRef.current?.focus())
  }

  const copyMessage = async () => {
    const ok = await copyText(`To: ${contact.email}\nSubject: ${composeSubject(inquiry)}\n\n${composeBody(inquiry)}`)
    setCopied(ok ? 'ok' : 'failed')
  }

  const startOver = () => {
    setInquiry(emptyInquiry)
    setSubmitted(false)
    try {
      sessionStorage.removeItem(DRAFT_KEY)
    } catch {
      return
    }
  }

  const descriptionLength = inquiry.description.trim().length

  return (
    <>
      <PageIntro title="Contact">
        <p className="lead">
          Tell me about your project and I’ll reply with questions, an approach and a custom quote. {person.availability}.
        </p>
      </PageIntro>

      <section className={`wrap grid ${styles.layout}`} aria-label="Project inquiry">
        <aside className={styles.side}>
          <div className={styles.how}>
            <h2 className={styles.sideTitle}>How this form works</h2>
            <ol className={styles.howList}>
              <li>Fill in the details below. Nothing is sent while you type, and your answers stay in this browser tab.</li>
              <li>Choosing “Prepare email” opens your email app with a message to me already written from your answers.</li>
              <li>Check the message and press send in your email app. That is the moment it is actually sent.</li>
            </ol>
            <p className={styles.sideNote}>No email app on this device? After preparing, you can copy the full message and send it from any email account.</p>
          </div>

          <div className={styles.direct}>
            <h2 className={styles.sideTitle}>Or reach me directly</h2>
            <dl className={styles.directList}>
              <div>
                <dt className="meta">Email</dt>
                <dd>
                  <a className="text-link" href={`mailto:${contact.email}`}>
                    {contact.email}
                  </a>
                  <CopyButton className={styles.inlineCopy} text={contact.email} label="Copy" />
                </dd>
              </div>
              {publishedSocials.map((social) => (
                <div key={social.id}>
                  <dt className="meta">{social.label}</dt>
                  <dd>
                    {social.url ? (
                      <a className="text-link" href={social.url} target="_blank" rel="me noopener">
                        {social.handle}
                        <span className="visually-hidden"> (opens in a new tab)</span>
                      </a>
                    ) : (
                      social.handle
                    )}
                    <CopyButton className={styles.inlineCopy} text={social.url || social.handle} label="Copy" />
                  </dd>
                </div>
              ))}
              <div>
                <dt className="meta">Location</dt>
                <dd>{person.location}</dd>
              </div>
            </dl>
          </div>
        </aside>

        <div className={styles.formCol}>
          {submitted ? (
            <div ref={statusRef} tabIndex={-1} className={styles.status} role="status">
              <h2 className={styles.statusTitle}>Your email is ready to send.</h2>
              <p>
                Your email app should have opened a new message to {contact.email} with your answers filled in. <strong>It has not been sent yet.</strong>{' '}
                Review it and press send in your email app.
              </p>
              <p>If nothing opened, copy the message and paste it into any email account.</p>
              <div className={styles.statusActions}>
                <button type="button" className="button" onClick={copyMessage}>
                  {copied === 'ok' ? 'Message copied' : 'Copy the message'}
                </button>
                <a className="button button--ghost" href={composeMailto(contact.email, inquiry)}>
                  Open email app again
                </a>
                <button type="button" className={styles.textButton} onClick={() => setSubmitted(false)}>
                  Edit answers
                </button>
                <button type="button" className={styles.textButton} onClick={startOver}>
                  Start a new inquiry
                </button>
              </div>
              <p className={styles.hint} aria-live="polite">
                {copied === 'ok' ? 'Copied, including the address and subject line.' : copied === 'failed' ? 'Copying failed. Select the text below and copy it manually.' : ''}
              </p>
              {copied === 'failed' && <pre className={styles.preview}>{`To: ${contact.email}\nSubject: ${composeSubject(inquiry)}\n\n${composeBody(inquiry)}`}</pre>}
            </div>
          ) : (
            <form ref={formRef} className={styles.form} noValidate onSubmit={onSubmit}>
              <div className={styles.row}>
                <Field label="Your name" name="name" error={errors.name}>
                  {(props) => <input {...props} type="text" name="name" autoComplete="name" value={inquiry.name} onChange={update('name')} className={styles.input} />}
                </Field>
                <Field label="Email" name="email" error={errors.email}>
                  {(props) => (
                    <input
                      {...props}
                      type="email"
                      name="email"
                      autoComplete="email"
                      inputMode="email"
                      spellCheck={false}
                      value={inquiry.email}
                      onChange={update('email')}
                      className={styles.input}
                    />
                  )}
                </Field>
              </div>

              <div className={styles.row}>
                <Field label="Project type" name="projectType" error={errors.projectType}>
                  {(props) => (
                    <select {...props} name="projectType" value={inquiry.projectType} onChange={update('projectType')} className={styles.input}>
                      <option value="">Choose one</option>
                      {projectTypes.map((type) => (
                        <option key={type}>{type}</option>
                      ))}
                    </select>
                  )}
                </Field>
                <Field label="Package" name="packageId" optional hint="Not sure? Leave it and I’ll suggest one.">
                  {(props) => (
                    <select {...props} name="packageId" value={inquiry.packageId} onChange={update('packageId')} className={styles.input}>
                      <option value="">No preference</option>
                      {packages.map((pkg) => (
                        <option key={pkg.id} value={pkg.id}>
                          {pkg.name}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
              </div>

              <Field
                label="Project description"
                name="description"
                error={errors.description}
                hint={`What are you trying to achieve, and is anything already in place? ${descriptionLength} of ${MAX_DESCRIPTION} characters.`}
              >
                {(props) => <textarea {...props} name="description" rows={7} value={inquiry.description} onChange={update('description')} className={styles.input} />}
              </Field>

              <div className={styles.row}>
                <Field label="Estimated budget" name="budget" optional>
                  {(props) => (
                    <select {...props} name="budget" value={inquiry.budget} onChange={update('budget')} className={styles.input}>
                      <option value="">Prefer not to say</option>
                      {budgets.map((budget) => (
                        <option key={budget}>{budget}</option>
                      ))}
                    </select>
                  )}
                </Field>
                <Field label="Desired timeline" name="timeline" optional>
                  {(props) => (
                    <select {...props} name="timeline" value={inquiry.timeline} onChange={update('timeline')} className={styles.input}>
                      <option value="">No preference</option>
                      {timelines.map((timeline) => (
                        <option key={timeline}>{timeline}</option>
                      ))}
                    </select>
                  )}
                </Field>
              </div>

              <div className={styles.submitRow}>
                <button type="submit" className="button">
                  Prepare email
                </button>
                <p className={styles.hint}>Opens your email app. Nothing is sent until you press send there.</p>
              </div>
            </form>
          )}
        </div>
      </section>
    </>
  )
}
