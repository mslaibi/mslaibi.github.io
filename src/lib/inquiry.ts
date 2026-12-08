export type Inquiry = {
  name: string
  email: string
  projectType: string
  packageId: string
  description: string
  budget: string
  timeline: string
}

export type InquiryErrors = Partial<Record<keyof Inquiry, string>>

export const emptyInquiry: Inquiry = {
  name: '',
  email: '',
  projectType: '',
  packageId: '',
  description: '',
  budget: '',
  timeline: '',
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const MIN_DESCRIPTION = 30
export const MAX_DESCRIPTION = 1500

export function validateInquiry(inquiry: Inquiry): InquiryErrors {
  const errors: InquiryErrors = {}
  if (!inquiry.name.trim()) errors.name = 'Enter your name.'
  if (!inquiry.email.trim()) errors.email = 'Enter your email address so I can reply.'
  else if (!EMAIL_PATTERN.test(inquiry.email.trim())) errors.email = 'Enter an email address in the format name@example.com.'
  if (!inquiry.projectType) errors.projectType = 'Choose the closest project type.'
  const length = inquiry.description.trim().length
  if (length < MIN_DESCRIPTION) errors.description = `Describe the project in at least ${MIN_DESCRIPTION} characters. A few sentences is enough.`
  else if (length > MAX_DESCRIPTION) errors.description = `Keep the description under ${MAX_DESCRIPTION} characters. You can add more detail when I reply.`
  return errors
}

const packageNames: Record<string, string> = { basic: 'Basic', standard: 'Standard', premium: 'Premium' }

export function composeSubject(inquiry: Inquiry) {
  return `Project inquiry: ${inquiry.projectType || 'General'} from ${inquiry.name.trim()}`
}

export function composeBody(inquiry: Inquiry) {
  const lines = [
    `Name: ${inquiry.name.trim()}`,
    `Email: ${inquiry.email.trim()}`,
    `Project type: ${inquiry.projectType}`,
    inquiry.packageId ? `Package: ${packageNames[inquiry.packageId] ?? inquiry.packageId}` : null,
    `Estimated budget: ${inquiry.budget || 'Not specified'}`,
    `Desired timeline: ${inquiry.timeline || 'Not specified'}`,
    '',
    'Project description:',
    inquiry.description.trim(),
  ]
  return lines.filter((line) => line !== null).join('\n')
}

export function composeMailto(to: string, inquiry: Inquiry) {
  const subject = encodeURIComponent(composeSubject(inquiry))
  const body = encodeURIComponent(composeBody(inquiry).replace(/\r?\n/g, '\r\n'))
  return `mailto:${to}?subject=${subject}&body=${body}`
}
