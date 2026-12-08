import { hashString, mulberry32 } from '../shared/rng'

export type StepStatus = 'pending' | 'running' | 'done' | 'failed' | 'skipped'
export type RunStatus = 'queued' | 'running' | 'paused' | 'done' | 'failed' | 'cancelled'

export type Template = {
  id: string
  name: string
  description: string
  steps: { name: string; baseMs: number; tokens: number; failChance: number }[]
}

export type Step = { name: string; durationMs: number; elapsedMs: number; tokens: number; failChance: number; status: StepStatus }

export type Run = {
  id: string
  templateId: string
  name: string
  status: RunStatus
  steps: Step[]
  createdAt: number
  elapsedMs: number
  tokens: number
  attempt: number
  seed: number
}

export type LogEntry = { id: number; at: number; runId: string; message: string; level: 'info' | 'warn' | 'error' }

export type State = { runs: Run[]; log: LogEntry[]; clock: number; nextRun: number; nextLog: number; concurrency: number }

export const COST_PER_1K_TOKENS = 0.004

export const templates: Template[] = [
  {
    id: 'triage',
    name: 'Support ticket triage',
    description: 'Classify an incoming ticket, find the relevant policy and draft a reply for review.',
    steps: [
      { name: 'Fetch ticket', baseMs: 900, tokens: 0, failChance: 0.01 },
      { name: 'Classify intent', baseMs: 1800, tokens: 620, failChance: 0.03 },
      { name: 'Retrieve policy', baseMs: 1500, tokens: 1400, failChance: 0.04 },
      { name: 'Draft reply', baseMs: 3200, tokens: 2100, failChance: 0.05 },
      { name: 'Quality check', baseMs: 1400, tokens: 780, failChance: 0.03 },
    ],
  },
  {
    id: 'invoice',
    name: 'Invoice extraction',
    description: 'Read a PDF invoice, extract line items and validate totals.',
    steps: [
      { name: 'Read document', baseMs: 1200, tokens: 0, failChance: 0.02 },
      { name: 'Extract fields', baseMs: 2600, tokens: 3100, failChance: 0.06 },
      { name: 'Validate totals', baseMs: 900, tokens: 240, failChance: 0.08 },
      { name: 'Export record', baseMs: 700, tokens: 0, failChance: 0.01 },
    ],
  },
  {
    id: 'summary',
    name: 'Meeting summary',
    description: 'Turn a transcript into decisions, owners and follow-ups.',
    steps: [
      { name: 'Load transcript', baseMs: 800, tokens: 0, failChance: 0.01 },
      { name: 'Chunk and summarise', baseMs: 3600, tokens: 5200, failChance: 0.04 },
      { name: 'Extract actions', baseMs: 1700, tokens: 1300, failChance: 0.03 },
      { name: 'Format notes', baseMs: 900, tokens: 450, failChance: 0.01 },
    ],
  },
  {
    id: 'leads',
    name: 'Lead enrichment',
    description: 'Research a new lead, score fit and add notes to the CRM.',
    steps: [
      { name: 'Read lead', baseMs: 600, tokens: 0, failChance: 0.01 },
      { name: 'Search sources', baseMs: 2400, tokens: 900, failChance: 0.07 },
      { name: 'Score fit', baseMs: 1300, tokens: 1100, failChance: 0.03 },
      { name: 'Write CRM note', baseMs: 1100, tokens: 700, failChance: 0.02 },
    ],
  },
  {
    id: 'review',
    name: 'Code review notes',
    description: 'Summarise a pull request diff and flag risky changes.',
    steps: [
      { name: 'Fetch diff', baseMs: 900, tokens: 0, failChance: 0.02 },
      { name: 'Summarise changes', baseMs: 2900, tokens: 4200, failChance: 0.04 },
      { name: 'Flag risks', baseMs: 2100, tokens: 2600, failChance: 0.05 },
      { name: 'Post comment', baseMs: 800, tokens: 0, failChance: 0.03 },
    ],
  },
]

export const findTemplate = (id: string) => templates.find((template) => template.id === id)

function buildSteps(template: Template, seed: number): Step[] {
  const random = mulberry32(seed)
  return template.steps.map((step) => ({
    name: step.name,
    durationMs: Math.round(step.baseMs * (0.7 + random() * 0.7)),
    elapsedMs: 0,
    tokens: Math.round(step.tokens * (0.8 + random() * 0.45)),
    failChance: step.failChance,
    status: 'pending' as StepStatus,
  }))
}

export const createState = (concurrency = 3): State => ({ runs: [], log: [], clock: 0, nextRun: 1, nextLog: 1, concurrency })

function log(state: State, runId: string, message: string, level: LogEntry['level'] = 'info'): State {
  const entry: LogEntry = { id: state.nextLog, at: state.clock, runId, message, level }
  return { ...state, log: [entry, ...state.log].slice(0, 120), nextLog: state.nextLog + 1 }
}

const updateRun = (state: State, runId: string, change: (run: Run) => Run): State => ({
  ...state,
  runs: state.runs.map((run) => (run.id === runId ? change(run) : run)),
})

export function launch(state: State, templateId: string): State {
  const template = findTemplate(templateId)
  if (!template) throw new Error(`Unknown template: ${templateId}`)
  const id = `R-${String(state.nextRun).padStart(3, '0')}`
  const seed = hashString(`${templateId}:${state.nextRun}`)
  const run: Run = {
    id,
    templateId,
    name: template.name,
    status: 'queued',
    steps: buildSteps(template, seed),
    createdAt: state.clock,
    elapsedMs: 0,
    tokens: 0,
    attempt: 1,
    seed,
  }
  return schedule(log({ ...state, runs: [run, ...state.runs], nextRun: state.nextRun + 1 }, id, `${template.name} queued`))
}

export function schedule(state: State): State {
  let next = state
  let running = next.runs.filter((run) => run.status === 'running').length
  const queued = [...next.runs].reverse().filter((run) => run.status === 'queued')
  for (const run of queued) {
    if (running >= next.concurrency) break
    next = updateRun(next, run.id, (current) => ({ ...current, status: 'running' }))
    next = log(next, run.id, 'Started')
    running++
  }
  return next
}

function advanceRun(run: Run, dt: number, random: () => number): { run: Run; events: { message: string; level: LogEntry['level'] }[] } {
  const events: { message: string; level: LogEntry['level'] }[] = []
  let remaining = dt
  const steps = run.steps.map((step) => ({ ...step }))
  let status: RunStatus = run.status
  let tokens = run.tokens
  while (remaining > 0 && status === 'running') {
    const index = steps.findIndex((step) => step.status === 'pending' || step.status === 'running')
    if (index === -1) {
      status = 'done'
      events.push({ message: 'Completed', level: 'info' })
      break
    }
    const step = steps[index]
    step.status = 'running'
    const needed = step.durationMs - step.elapsedMs
    const used = Math.min(needed, remaining)
    step.elapsedMs += used
    remaining -= used
    if (step.elapsedMs >= step.durationMs) {
      if (random() < step.failChance) {
        step.status = 'failed'
        status = 'failed'
        for (const later of steps.slice(index + 1)) later.status = 'skipped'
        events.push({ message: `${step.name} failed`, level: 'error' })
      } else {
        step.status = 'done'
        tokens += step.tokens
        events.push({ message: `${step.name} finished`, level: 'info' })
        if (index === steps.length - 1) {
          status = 'done'
          events.push({ message: 'Completed', level: 'info' })
        }
      }
    }
  }
  return { run: { ...run, steps, status, tokens, elapsedMs: run.elapsedMs + (dt - remaining) }, events }
}

export function tick(state: State, dt: number): State {
  let next: State = { ...state, clock: state.clock + dt }
  for (const run of state.runs) {
    if (run.status !== 'running') continue
    const random = mulberry32(run.seed + run.attempt * 7919 + Math.floor(run.elapsedMs / 50))
    const { run: advanced, events } = advanceRun(run, dt, random)
    next = updateRun(next, run.id, () => advanced)
    for (const event of events) next = log(next, run.id, event.message, event.level)
  }
  return schedule(next)
}

export function pause(state: State, runId: string): State {
  const run = state.runs.find((item) => item.id === runId)
  if (!run || run.status !== 'running') return state
  return schedule(log(updateRun(state, runId, (current) => ({ ...current, status: 'paused' })), runId, 'Paused', 'warn'))
}

export function resume(state: State, runId: string): State {
  const run = state.runs.find((item) => item.id === runId)
  if (!run || run.status !== 'paused') return state
  return schedule(log(updateRun(state, runId, (current) => ({ ...current, status: 'queued' })), runId, 'Resumed'))
}

export function cancel(state: State, runId: string): State {
  const run = state.runs.find((item) => item.id === runId)
  if (!run || !['queued', 'running', 'paused'].includes(run.status)) return state
  const cancelled = updateRun(state, runId, (current) => ({
    ...current,
    status: 'cancelled',
    steps: current.steps.map((step) => (step.status === 'pending' || step.status === 'running' ? { ...step, status: 'skipped' } : step)),
  }))
  return schedule(log(cancelled, runId, 'Cancelled', 'warn'))
}

export function retry(state: State, runId: string): State {
  const run = state.runs.find((item) => item.id === runId)
  if (!run || !['failed', 'cancelled'].includes(run.status)) return state
  const template = findTemplate(run.templateId)!
  const attempt = run.attempt + 1
  const retried = updateRun(state, runId, (current) => ({
    ...current,
    status: 'queued',
    attempt,
    elapsedMs: 0,
    tokens: 0,
    steps: buildSteps(template, current.seed + attempt),
  }))
  return schedule(log(retried, runId, `Retry ${attempt - 1} queued`))
}

export const progressOf = (run: Run) => {
  const total = run.steps.reduce((sum, step) => sum + step.durationMs, 0)
  const done = run.steps.reduce((sum, step) => sum + Math.min(step.elapsedMs, step.durationMs), 0)
  return total ? done / total : 0
}

export function totals(state: State) {
  const finished = state.runs.filter((run) => run.status === 'done' || run.status === 'failed')
  const failed = finished.filter((run) => run.status === 'failed').length
  const tokens = state.runs.reduce((sum, run) => sum + run.tokens, 0)
  return {
    runs: state.runs.length,
    active: state.runs.filter((run) => run.status === 'running' || run.status === 'queued').length,
    tokens,
    cost: (tokens / 1000) * COST_PER_1K_TOKENS,
    failureRate: finished.length ? failed / finished.length : 0,
  }
}

export function seedState(): State {
  let state = createState()
  for (const id of ['triage', 'invoice', 'summary', 'leads', 'review', 'triage']) state = launch(state, id)
  for (let i = 0; i < 70; i++) state = tick(state, 250)
  return state
}
