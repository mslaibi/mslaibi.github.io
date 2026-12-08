import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { formatCurrency, formatNumber, formatPercent } from '../shared/format'
import { change, channels, generateRows, monthLabel, regions, summarise, type Filters, type MonthPoint, type Period, type Summary } from './data'
import styles from './Analytics.module.css'

const compactCurrency = (value: number) =>
  new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', notation: 'compact', maximumFractionDigits: value >= 1_000_000 ? 2 : 0 }).format(value)

function niceMax(value: number) {
  if (value <= 0) return 1
  const magnitude = 10 ** Math.floor(Math.log10(value))
  const step = [1, 2, 2.5, 5, 10].find((candidate) => candidate * magnitude >= value / 4)! * magnitude
  return Math.ceil(value / step) * step
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

function TrendChart({ current, previous }: { current: MonthPoint[]; previous: MonthPoint[] }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)
  const height = 260
  const pad = { top: 16, right: 20, bottom: 28, left: 56 }
  const innerW = Math.max(10, width - pad.left - pad.right)
  const innerH = height - pad.top - pad.bottom
  const max = niceMax(Math.max(...current.map((p) => p.revenue), ...previous.map((p) => p.revenue)))
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max)
  const x = (index: number) => pad.left + (current.length === 1 ? innerW / 2 : (index / (current.length - 1)) * innerW)
  const y = (value: number) => pad.top + innerH - (value / max) * innerH
  const path = (points: MonthPoint[]) => points.map((point, index) => `${index ? 'L' : 'M'} ${x(index).toFixed(1)} ${y(point.revenue).toFixed(1)}`).join(' ')
  const area = `${path(current)} L ${x(current.length - 1)} ${y(0)} L ${x(0)} ${y(0)} Z`
  const last = current.length - 1

  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const relative = event.clientX - rect.left - pad.left
    const index = Math.round((relative / innerW) * (current.length - 1))
    setActive(Math.max(0, Math.min(last, index)))
  }

  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      setActive((value) => {
        const start = value ?? (event.key === 'ArrowRight' ? -1 : current.length)
        return Math.max(0, Math.min(last, start + (event.key === 'ArrowRight' ? 1 : -1)))
      })
    }
    if (event.key === 'Escape') setActive(null)
  }

  const point = active !== null ? current[active] : null
  const prior = active !== null ? previous[active] : null
  const tooltipLeft = active !== null ? Math.min(Math.max(x(active) - 90, 0), Math.max(0, width - 180)) : 0

  return (
    <div ref={ref} className={styles.chart}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Revenue by month, ${monthLabel(current[0].month, 'long')} to ${monthLabel(current[last].month, 'long')}. Use left and right arrow keys to read each month.`}
          tabIndex={0}
          onPointerMove={onMove}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} className={styles.grid} />
              <text x={pad.left - 10} y={y(tick)} dy="0.32em" textAnchor="end" className={styles.axis}>
                {compactCurrency(tick)}
              </text>
            </g>
          ))}
          {current.map((p, index) => {
            const every = current.length > 8 && width < 560 ? 2 : 1
            return index % every === 0 ? (
              <text key={p.month} x={x(index)} y={height - 8} textAnchor="middle" className={styles.axis}>
                {monthLabel(p.month)}
              </text>
            ) : null
          })}
          <path d={area} className={styles.area} />
          <path d={path(previous)} className={styles.linePrevious} />
          <path d={path(current)} className={styles.lineCurrent} />
          {active !== null && <line x1={x(active)} x2={x(active)} y1={pad.top} y2={pad.top + innerH} className={styles.crosshair} />}
          <circle cx={x(last)} cy={y(previous[last].revenue)} r={4} className={styles.dotPrevious} />
          <circle cx={x(last)} cy={y(current[last].revenue)} r={4} className={styles.dotCurrent} />
          {active !== null && (
            <>
              <circle cx={x(active)} cy={y(previous[active].revenue)} r={4} className={styles.dotPrevious} />
              <circle cx={x(active)} cy={y(current[active].revenue)} r={4} className={styles.dotCurrent} />
            </>
          )}
        </svg>
      )}
      {point && prior && (
        <div className={styles.tooltip} style={{ left: tooltipLeft }} aria-live="polite">
          <p className={styles.tooltipTitle}>{monthLabel(point.month, 'long')}</p>
          <p>
            <span className={styles.keyCurrent} aria-hidden="true" />
            <strong>{formatCurrency(point.revenue)}</strong> this period
          </p>
          <p>
            <span className={styles.keyPrevious} aria-hidden="true" />
            <strong>{formatCurrency(prior.revenue)}</strong> {monthLabel(prior.month, 'long')}
          </p>
        </div>
      )}
    </div>
  )
}

function CategoryBars({ data }: { data: Summary['byCategory'] }) {
  const [hovered, setHovered] = useState<string | null>(null)
  const max = Math.max(...data.map((item) => item.revenue), 1)
  return (
    <ul role="list" className={styles.bars}>
      {data.map((item) => (
        <li
          key={item.category}
          className={styles.barRow}
          data-dim={hovered && hovered !== item.category ? true : undefined}
          onPointerEnter={() => setHovered(item.category)}
          onPointerLeave={() => setHovered(null)}
          title={`${item.category}: ${formatCurrency(item.revenue)} (${formatPercent(item.share)})`}
        >
          <span className={styles.barLabel}>{item.category}</span>
          <span className={styles.barTrack}>
            <span className={styles.barFill} style={{ transform: `scaleX(${item.revenue / max})` }} />
          </span>
          <span className={styles.barValue}>
            {compactCurrency(item.revenue)}
            <span className="visually-hidden">, {formatPercent(item.share)} of revenue</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

function Delta({ now, before, label }: { now: number; before: number; label: string }) {
  const value = change(now, before)
  const direction = value > 0.0005 ? 'up' : value < -0.0005 ? 'down' : 'flat'
  return (
    <span className={styles.delta} data-direction={direction}>
      <span aria-hidden="true">{direction === 'up' ? '▲' : direction === 'down' ? '▼' : '■'}</span> {formatPercent(Math.abs(value))}
      <span className={styles.deltaLabel}>
        {' '}
        {direction === 'down' ? 'lower' : direction === 'up' ? 'higher' : 'unchanged'} than {label}
      </span>
    </span>
  )
}

type SortKey = 'month' | 'revenue' | 'orders' | 'aov'

export default function Analytics() {
  const rows = useMemo(() => generateRows(), [])
  const [filters, setFilters] = useState<Filters>({ period: 12, region: 'All', channel: 'All' })
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'month', dir: 1 })
  const summary = useMemo(() => summarise(rows, filters), [rows, filters])
  const previousLabel = `the previous ${filters.period} months`

  const tableRows = useMemo(() => {
    const list = summary.current.map((point, index) => ({ ...point, aov: point.orders ? point.revenue / point.orders : 0, prev: summary.previous[index].revenue }))
    return list.sort((a, b) => (a[sort.key] - b[sort.key]) * sort.dir)
  }, [summary, sort])

  const sortBy = (key: SortKey) => setSort((current) => (current.key === key ? { key, dir: current.dir === 1 ? -1 : 1 } : { key, dir: key === 'month' ? 1 : -1 }))
  const ariaSort = (key: SortKey) => (sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none')

  return (
    <div className={styles.app}>
      <header className={styles.head}>
        <div>
          <p className={styles.product}>Sales overview</p>
          <p className={styles.note}>Simulated data for a fictional company, generated in your browser.</p>
        </div>
      </header>

      <div className={styles.filters} role="group" aria-label="Filters">
        <div className={styles.segment} role="group" aria-label="Period">
          {([3, 6, 12] as Period[]).map((period) => (
            <button key={period} type="button" aria-pressed={filters.period === period} onClick={() => setFilters((f) => ({ ...f, period }))}>
              {period === 12 ? 'Last 12 months' : `Last ${period} months`}
            </button>
          ))}
        </div>
        <label>
          <span>Region</span>
          <select value={filters.region} onChange={(event) => setFilters((f) => ({ ...f, region: event.target.value as Filters['region'] }))}>
            <option value="All">All regions</option>
            {regions.map((region) => (
              <option key={region}>{region}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Channel</span>
          <select value={filters.channel} onChange={(event) => setFilters((f) => ({ ...f, channel: event.target.value as Filters['channel'] }))}>
            <option value="All">All channels</option>
            {channels.map((channel) => (
              <option key={channel}>{channel}</option>
            ))}
          </select>
        </label>
      </div>

      <dl className={styles.tiles}>
        <div>
          <dt>Revenue</dt>
          <dd className={styles.tileValue}>{compactCurrency(summary.totals.revenue)}</dd>
          <dd>
            <Delta now={summary.totals.revenue} before={summary.previousTotals.revenue} label={previousLabel} />
          </dd>
        </div>
        <div>
          <dt>Orders</dt>
          <dd className={styles.tileValue}>{formatNumber(summary.totals.orders)}</dd>
          <dd>
            <Delta now={summary.totals.orders} before={summary.previousTotals.orders} label={previousLabel} />
          </dd>
        </div>
        <div>
          <dt>Average order</dt>
          <dd className={styles.tileValue}>{formatCurrency(summary.totals.aov)}</dd>
          <dd>
            <Delta now={summary.totals.aov} before={summary.previousTotals.aov} label={previousLabel} />
          </dd>
        </div>
      </dl>

      <section className={styles.trend} aria-labelledby="an-trend">
        <div className={styles.cardHead}>
          <h3 id="an-trend">Revenue by month</h3>
          <ul role="list" className={styles.legend}>
            <li>
              <span className={styles.keyCurrent} aria-hidden="true" />
              This period
            </li>
            <li>
              <span className={styles.keyPrevious} aria-hidden="true" />
              Previous {filters.period} months
            </li>
          </ul>
        </div>
        <TrendChart key={filters.period} current={summary.current} previous={summary.previous} />
      </section>

      <section className={styles.categories} aria-labelledby="an-cat">
        <div className={styles.cardHead}>
          <h3 id="an-cat">Revenue by category</h3>
        </div>
        <CategoryBars data={summary.byCategory} />
      </section>

      <section className={styles.table} aria-labelledby="an-table">
        <div className={styles.cardHead}>
          <h3 id="an-table">Monthly figures</h3>
        </div>
        <div className={styles.tableWrap} tabIndex={0} aria-labelledby="an-table">
          <table>
            <thead>
              <tr>
                {(
                  [
                    ['month', 'Month'],
                    ['revenue', 'Revenue'],
                    ['orders', 'Orders'],
                    ['aov', 'Average order'],
                  ] as [SortKey, string][]
                ).map(([key, label]) => (
                  <th key={key} scope="col" aria-sort={ariaSort(key)}>
                    <button type="button" onClick={() => sortBy(key)}>
                      {label}
                      <span aria-hidden="true">{sort.key === key ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}</span>
                    </button>
                  </th>
                ))}
                <th scope="col">Versus previous</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row) => {
                const delta = change(row.revenue, row.prev)
                return (
                  <tr key={row.month}>
                    <th scope="row">{monthLabel(row.month, 'long')}</th>
                    <td>{formatCurrency(row.revenue)}</td>
                    <td>{formatNumber(row.orders)}</td>
                    <td>{formatCurrency(row.aov)}</td>
                    <td data-direction={delta >= 0 ? 'up' : 'down'}>
                      {delta >= 0 ? '+' : '−'}
                      {formatPercent(Math.abs(delta))}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
