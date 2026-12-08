import { describe, expect, it } from 'vitest'
import { cancel, createState, launch, pause, progressOf, resume, retry, seedState, tick, totals } from './engine'

const runUntilSettled = (state: ReturnType<typeof createState>) => {
  let next = state
  for (let i = 0; i < 400 && next.runs.some((run) => run.status === 'running' || run.status === 'queued'); i++) next = tick(next, 250)
  return next
}

describe('command center engine', () => {
  it('respects the concurrency limit', () => {
    let state = createState(2)
    for (let i = 0; i < 4; i++) state = launch(state, 'triage')
    expect(state.runs.filter((run) => run.status === 'running')).toHaveLength(2)
    expect(state.runs.filter((run) => run.status === 'queued')).toHaveLength(2)
  })

  it('finishes every run as done or failed', () => {
    let state = createState(5)
    for (const id of ['triage', 'invoice', 'summary', 'leads', 'review']) state = launch(state, id)
    state = runUntilSettled(state)
    for (const run of state.runs) expect(['done', 'failed']).toContain(run.status)
    const done = state.runs.filter((run) => run.status === 'done')
    for (const run of done) expect(progressOf(run)).toBe(1)
  })

  it('is deterministic for the same sequence of actions', () => {
    expect(seedState()).toEqual(seedState())
  })

  it('pauses and resumes without losing progress', () => {
    let state = launch(createState(), 'summary')
    state = tick(state, 1000)
    const id = state.runs[0].id
    const before = progressOf(state.runs[0])
    state = pause(state, id)
    state = tick(state, 5000)
    expect(progressOf(state.runs[0])).toBe(before)
    state = resume(state, id)
    expect(state.runs[0].status).toBe('running')
  })

  it('cancels and retries', () => {
    let state = launch(createState(), 'invoice')
    const id = state.runs[0].id
    state = cancel(state, id)
    expect(state.runs[0].status).toBe('cancelled')
    expect(state.runs[0].steps.every((step) => step.status === 'skipped' || step.status === 'done')).toBe(true)
    state = retry(state, id)
    expect(state.runs[0].status).toBe('running')
    expect(state.runs[0].attempt).toBe(2)
  })

  it('computes totals from the runs', () => {
    const state = runUntilSettled(seedState())
    const result = totals(state)
    expect(result.runs).toBe(6)
    expect(result.tokens).toBe(state.runs.reduce((sum, run) => sum + run.tokens, 0))
    expect(result.failureRate).toBeGreaterThanOrEqual(0)
    expect(result.failureRate).toBeLessThanOrEqual(1)
  })
})
