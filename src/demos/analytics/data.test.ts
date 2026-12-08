import { describe, expect, it } from 'vitest'
import { MONTHS, categories, channels, generateRows, regions, summarise } from './data'

const rows = generateRows()

describe('analytics data', () => {
  it('generates a full, deterministic grid of rows', () => {
    expect(rows).toHaveLength(MONTHS * regions.length * channels.length * categories.length)
    expect(generateRows()).toEqual(rows)
  })

  it('keeps totals, monthly points and categories consistent', () => {
    const summary = summarise(rows, { period: 12, region: 'All', channel: 'All' })
    const monthly = summary.current.reduce((sum, point) => sum + point.revenue, 0)
    const byCategory = summary.byCategory.reduce((sum, item) => sum + item.revenue, 0)
    expect(summary.current).toHaveLength(12)
    expect(monthly).toBe(summary.totals.revenue)
    expect(byCategory).toBe(summary.totals.revenue)
    expect(summary.byCategory.reduce((sum, item) => sum + item.share, 0)).toBeCloseTo(1, 6)
  })

  it('compares against the immediately preceding period', () => {
    const summary = summarise(rows, { period: 3, region: 'All', channel: 'All' })
    expect(summary.current.map((point) => point.month)).toEqual([21, 22, 23])
    expect(summary.previous.map((point) => point.month)).toEqual([18, 19, 20])
  })

  it('narrows every figure when filtered', () => {
    const all = summarise(rows, { period: 12, region: 'All', channel: 'All' })
    const ontario = summarise(rows, { period: 12, region: 'Ontario', channel: 'All' })
    const ontarioOnline = summarise(rows, { period: 12, region: 'Ontario', channel: 'Online' })
    expect(ontario.totals.revenue).toBeLessThan(all.totals.revenue)
    expect(ontarioOnline.totals.revenue).toBeLessThan(ontario.totals.revenue)
    const expected = rows.filter((row) => row.region === 'Ontario' && row.channel === 'Online' && row.month >= 12).reduce((sum, row) => sum + row.revenue, 0)
    expect(ontarioOnline.totals.revenue).toBe(expected)
  })
})
