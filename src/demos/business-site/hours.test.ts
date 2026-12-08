import { describe, expect, it } from 'vitest'
import { openStatus } from './hours'

const at = (iso: string) => new Date(iso)

describe('openStatus', () => {
  it('is open during business hours', () => {
    expect(openStatus(at('2026-12-08T10:30:00'))).toEqual({ open: true, label: 'Open now, until 6 pm' })
  })
  it('points to later today before opening', () => {
    expect(openStatus(at('2026-12-08T07:00:00')).label).toBe('Closed, opens today at 9 am')
  })
  it('points to tomorrow after closing', () => {
    expect(openStatus(at('2026-12-08T19:00:00')).label).toBe('Closed, opens tomorrow at 9 am')
  })
  it('skips Sunday', () => {
    expect(openStatus(at('2026-12-12T17:00:00')).label).toBe('Closed, opens Monday at 9 am')
  })
})
