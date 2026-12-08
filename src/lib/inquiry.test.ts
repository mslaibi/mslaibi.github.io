import { describe, expect, it } from 'vitest'
import { composeBody, composeMailto, emptyInquiry, validateInquiry } from './inquiry'

const valid = {
  ...emptyInquiry,
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  projectType: 'Automation',
  description: 'I need a script that turns weekly CSV exports into a summary report.',
}

describe('validateInquiry', () => {
  it('accepts a complete inquiry', () => {
    expect(validateInquiry(valid)).toEqual({})
  })

  it('reports each missing required field', () => {
    const errors = validateInquiry(emptyInquiry)
    expect(Object.keys(errors).sort()).toEqual(['description', 'email', 'name', 'projectType'])
  })

  it('rejects malformed email addresses', () => {
    expect(validateInquiry({ ...valid, email: 'ada@example' }).email).toMatch(/format/)
    expect(validateInquiry({ ...valid, email: 'ada example.com' }).email).toMatch(/format/)
  })

  it('requires a meaningful description', () => {
    expect(validateInquiry({ ...valid, description: 'Website' }).description).toMatch(/at least/)
  })
})

describe('composeMailto', () => {
  it('encodes subject and body so special characters survive', () => {
    const url = composeMailto('me@example.com', { ...valid, name: 'Zoë & Co', budget: '$500 to $1,500 CAD' })
    expect(url.startsWith('mailto:me@example.com?subject=')).toBe(true)
    const params = new URLSearchParams(url.split('?')[1])
    expect(params.get('subject')).toBe('Project inquiry: Automation from Zoë & Co')
    expect(params.get('body')).toContain('Estimated budget: $500 to $1,500 CAD')
    expect(params.get('body')).toContain('\r\n')
  })

  it('includes the package only when chosen', () => {
    expect(composeBody(valid)).not.toContain('Package:')
    expect(composeBody({ ...valid, packageId: 'premium' })).toContain('Package: Premium')
  })
})
