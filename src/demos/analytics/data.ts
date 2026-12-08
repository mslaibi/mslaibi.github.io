import { mulberry32 } from '../shared/rng'

export const regions = ['Ontario', 'Quebec', 'West', 'Atlantic'] as const
export const channels = ['Online', 'Retail', 'Partner'] as const
export const categories = ['Hardware', 'Software', 'Services', 'Training'] as const

export type Region = (typeof regions)[number]
export type Channel = (typeof channels)[number]
export type Category = (typeof categories)[number]

export type Row = { month: number; region: Region; channel: Channel; category: Category; revenue: number; orders: number }

export const MONTHS = 24
const START = { year: 2025, month: 0 }

export const monthLabel = (index: number, style: 'short' | 'long' = 'short') => {
  const date = new Date(START.year, START.month + index, 1)
  return date.toLocaleDateString('en-CA', style === 'short' ? { month: 'short' } : { month: 'long', year: 'numeric' })
}

const regionWeight: Record<Region, number> = { Ontario: 1.35, Quebec: 1, West: 1.1, Atlantic: 0.55 }
const channelWeight: Record<Channel, number> = { Online: 1.2, Retail: 0.9, Partner: 0.7 }
const categoryBase: Record<Category, { price: number; volume: number }> = {
  Hardware: { price: 420, volume: 34 },
  Software: { price: 180, volume: 70 },
  Services: { price: 950, volume: 9 },
  Training: { price: 260, volume: 16 },
}

export function generateRows(seed = 20260101): Row[] {
  const random = mulberry32(seed)
  const rows: Row[] = []
  for (let month = 0; month < MONTHS; month++) {
    const season = 1 + 0.16 * Math.sin(((month % 12) / 12) * Math.PI * 2 - 1.2) + (month % 12 === 10 || month % 12 === 11 ? 0.18 : 0)
    const growth = 1 + month * 0.012
    for (const region of regions)
      for (const channel of channels)
        for (const category of categories) {
          const base = categoryBase[category]
          const noise = 0.82 + random() * 0.36
          const orders = Math.max(1, Math.round(base.volume * regionWeight[region] * channelWeight[channel] * season * growth * noise))
          const price = base.price * (0.92 + random() * 0.16)
          rows.push({ month, region, channel, category, orders, revenue: Math.round(orders * price) })
        }
  }
  return rows
}

export type Period = 3 | 6 | 12
export type Filters = { period: Period; region: Region | 'All'; channel: Channel | 'All' }

export type MonthPoint = { month: number; revenue: number; orders: number }

export type Summary = {
  current: MonthPoint[]
  previous: MonthPoint[]
  byCategory: { category: Category; revenue: number; share: number }[]
  totals: { revenue: number; orders: number; aov: number }
  previousTotals: { revenue: number; orders: number; aov: number }
}

const sumMonths = (rows: Row[], months: number[]): MonthPoint[] =>
  months.map((month) => {
    const matching = rows.filter((row) => row.month === month)
    return { month, revenue: matching.reduce((sum, row) => sum + row.revenue, 0), orders: matching.reduce((sum, row) => sum + row.orders, 0) }
  })

const totalsOf = (points: MonthPoint[]) => {
  const revenue = points.reduce((sum, point) => sum + point.revenue, 0)
  const orders = points.reduce((sum, point) => sum + point.orders, 0)
  return { revenue, orders, aov: orders ? revenue / orders : 0 }
}

export function summarise(rows: Row[], filters: Filters): Summary {
  const scoped = rows.filter((row) => (filters.region === 'All' || row.region === filters.region) && (filters.channel === 'All' || row.channel === filters.channel))
  const currentMonths = Array.from({ length: filters.period }, (_, i) => MONTHS - filters.period + i)
  const previousMonths = currentMonths.map((month) => month - filters.period)
  const current = sumMonths(scoped, currentMonths)
  const previous = sumMonths(scoped, previousMonths)
  const totals = totalsOf(current)
  const inCurrent = scoped.filter((row) => row.month >= currentMonths[0])
  const byCategory = categories
    .map((category) => {
      const revenue = inCurrent.filter((row) => row.category === category).reduce((sum, row) => sum + row.revenue, 0)
      return { category, revenue, share: totals.revenue ? revenue / totals.revenue : 0 }
    })
    .sort((a, b) => b.revenue - a.revenue)
  return { current, previous, byCategory, totals, previousTotals: totalsOf(previous) }
}

export const change = (now: number, before: number) => (before ? (now - before) / before : 0)
