import { useEffect, useMemo, useReducer, useState } from 'react'
import { formatCurrency, formatDuration, formatNumber, formatPercent } from '../shared/format'
import { cancel, launch, pause, progressOf, resume, retry, seedState, templates, tick, totals, type Run, type RunStatus, type State } from './engine'
import styles from './CommandCenter.module.css'

type Action =
  | { type: 'tick'; dt: number }
  | { type: 'launch'; templateId: string }
  | { type: 'pause' | 'resume' | 'cancel' | 'retry'; runId: string }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'tick':
      return tick(state, action.dt)
    case 'launch':
      return launch(state, action.templateId)
    case 'pause':
      return pause(state, action.runId)
    case 'resume':
      return resume(state, action.runId)
    case 'cancel':
      return cancel(state, action.runId)
    case 'retry':
      return retry(state, action.runId)
  }
}

const filters: { id: 'all' | RunStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'running', label: 'Running' },
  { id: 'queued', label: 'Queued' },
  { id: 'paused', label: 'Paused' },
  { id: 'done', label: 'Done' },
  { id: 'failed', label: 'Failed' },
]

const statusLabel: Record<RunStatus, string> = {
  queued: 'Queued',
  running: 'Running',
  paused: 'Paused',
  done: 'Done',
  failed: 'Failed',
  cancelled: 'Cancelled',
}

const TICK_MS = 250

function RunActions({ run, dispatch }: { run: Run; dispatch: (action: Action) => void }) {
  return (
    <div className={styles.actions}>
      {run.status === 'running' && (
        <button type="button" onClick={() => dispatch({ type: 'pause', runId: run.id })}>
          Pause
        </button>
      )}
      {run.status === 'paused' && (
        <button type="button" onClick={() => dispatch({ type: 'resume', runId: run.id })}>
          Resume
        </button>
      )}
      {['queued', 'running', 'paused'].includes(run.status) && (
        <button type="button" onClick={() => dispatch({ type: 'cancel', runId: run.id })}>
          Cancel
        </button>
      )}
      {['failed', 'cancelled'].includes(run.status) && (
        <button type="button" onClick={() => dispatch({ type: 'retry', runId: run.id })}>
          Retry
        </button>
      )}
    </div>
  )
}

export default function CommandCenter() {
  const [state, dispatch] = useReducer(reducer, undefined, seedState)
  const [filter, setFilter] = useState<'all' | RunStatus>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const active = state.runs.some((run) => run.status === 'running' || run.status === 'queued')

  useEffect(() => {
    if (!active) return
    let last = performance.now()
    const id = window.setInterval(() => {
      if (document.hidden) {
        last = performance.now()
        return
      }
      const now = performance.now()
      dispatch({ type: 'tick', dt: Math.min(1000, now - last) })
      last = now
    }, TICK_MS)
    return () => window.clearInterval(id)
  }, [active])

  const summary = totals(state)
  const visible = filter === 'all' ? state.runs : state.runs.filter((run) => run.status === filter)
  const selected = state.runs.find((run) => run.id === selectedId) ?? state.runs[0]
  const selectedLog = useMemo(() => state.log.filter((entry) => entry.runId === selected?.id).slice(0, 12), [state.log, selected?.id])

  return (
    <div className={styles.app}>
      <header className={styles.top}>
        <div>
          <p className={styles.product}>Command Center</p>
          <p className={styles.simulated}>Simulated workflows. No AI model or external service is connected.</p>
        </div>
        <dl className={styles.totals}>
          <div>
            <dt>Runs</dt>
            <dd>{summary.runs}</dd>
          </div>
          <div>
            <dt>Active</dt>
            <dd>{summary.active}</dd>
          </div>
          <div>
            <dt>Tokens</dt>
            <dd>{formatNumber(summary.tokens)}</dd>
          </div>
          <div>
            <dt>Est. cost</dt>
            <dd>{formatCurrency(summary.cost, 2)}</dd>
          </div>
          <div>
            <dt>Failure rate</dt>
            <dd>{formatPercent(summary.failureRate, 0)}</dd>
          </div>
        </dl>
      </header>

      <section className={styles.templates} aria-labelledby="cc-templates">
        <h3 id="cc-templates" className={styles.panelTitle}>
          Workflows
        </h3>
        <ul role="list">
          {templates.map((template) => (
            <li key={template.id} className={styles.template}>
              <div>
                <p className={styles.templateName}>{template.name}</p>
                <p className={styles.templateText}>{template.description}</p>
              </div>
              <button
                type="button"
                className={styles.launch}
                onClick={() => dispatch({ type: 'launch', templateId: template.id })}
                aria-label={`Run ${template.name}`}
              >
                Run
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.queue} aria-labelledby="cc-queue">
        <div className={styles.queueHead}>
          <h3 id="cc-queue" className={styles.panelTitle}>
            Queue
          </h3>
          <div className={styles.filters} role="group" aria-label="Filter runs by status">
            {filters.map((item) => {
              const count = item.id === 'all' ? state.runs.length : state.runs.filter((run) => run.status === item.id).length
              return (
                <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>
                  {item.label} <span>{count}</span>
                </button>
              )
            })}
          </div>
        </div>
        {visible.length === 0 ? (
          <p className={styles.empty}>No runs with this status. Start one from the workflows list.</p>
        ) : (
          <ul role="list" className={styles.runs}>
            {visible.map((run) => {
              const progress = progressOf(run)
              return (
                <li key={run.id} className={styles.run} data-status={run.status} data-selected={run.id === selected?.id || undefined}>
                  <button type="button" className={styles.runSelect} onClick={() => setSelectedId(run.id)} aria-pressed={run.id === selected?.id}>
                    <span className={styles.runId}>{run.id}</span>
                    <span className={styles.runName}>{run.name}</span>
                    <span className={styles.runStatus}>
                      <span className={styles.dot} aria-hidden="true" />
                      {statusLabel[run.status]}
                      {run.attempt > 1 ? `, attempt ${run.attempt}` : ''}
                    </span>
                    <span className={styles.bar} role="progressbar" aria-label={`${run.id} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
                      <span style={{ transform: `scaleX(${progress})` }} />
                    </span>
                    <span className={styles.runTime}>{formatDuration(run.elapsedMs)}</span>
                  </button>
                  <RunActions run={run} dispatch={dispatch} />
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className={styles.detail} aria-labelledby="cc-detail">
        <h3 id="cc-detail" className={styles.panelTitle}>
          {selected ? `${selected.id} steps` : 'Run detail'}
        </h3>
        {selected ? (
          <>
            <p className={styles.detailName}>{selected.name}</p>
            <ol className={styles.steps}>
              {selected.steps.map((step) => (
                <li key={step.name} data-status={step.status}>
                  <span className={styles.stepMarker} aria-hidden="true" />
                  <span className={styles.stepName}>{step.name}</span>
                  <span className={styles.stepMeta}>
                    {step.status === 'done' ? `${formatDuration(step.durationMs)}, ${formatNumber(step.tokens)} tokens` : step.status}
                  </span>
                </li>
              ))}
            </ol>
            <h4 className={styles.logTitle}>Events</h4>
            <ul role="list" className={styles.log}>
              {selectedLog.map((entry) => (
                <li key={entry.id} data-level={entry.level}>
                  <span>{formatDuration(entry.at)}</span> {entry.message}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className={styles.empty}>Start a workflow to see its steps.</p>
        )}
      </section>
    </div>
  )
}
