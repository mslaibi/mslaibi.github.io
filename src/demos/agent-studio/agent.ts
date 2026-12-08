export type Approval = 'automatic' | 'ask first'

export type ToolDefinition = {
  id: string
  name: string
  description: string
  risk: 'low' | 'medium' | 'high'
  keywords: string[]
}

export type AgentConfig = {
  name: string
  role: string
  instructions: string
  tone: 'neutral' | 'friendly' | 'formal' | 'concise'
  tools: Record<string, { enabled: boolean; approval: Approval }>
  knowledge: string[]
  guardrails: string[]
  temperature: number
  maxSteps: number
  memory: boolean
}

export const toolCatalog: ToolDefinition[] = [
  { id: 'search_docs', name: 'Search knowledge base', description: 'Look up answers in the attached documents.', risk: 'low', keywords: ['policy', 'how do', 'how to', 'docs', 'documentation', 'refund', 'warranty', 'guide'] },
  { id: 'web_search', name: 'Web search', description: 'Search the public web for current information.', risk: 'medium', keywords: ['latest', 'news', 'search', 'current', 'today', 'compare', 'research'] },
  { id: 'calendar', name: 'Calendar', description: 'Read availability and propose meeting times.', risk: 'medium', keywords: ['meeting', 'schedule', 'calendar', 'available', 'book', 'appointment', 'tomorrow'] },
  { id: 'create_ticket', name: 'Create ticket', description: 'Open a ticket in the issue tracker.', risk: 'medium', keywords: ['bug', 'broken', 'issue', 'error', 'ticket', 'not working', 'crash'] },
  { id: 'send_email', name: 'Send email', description: 'Send an email on the user’s behalf.', risk: 'high', keywords: ['email', 'send', 'reply to', 'follow up', 'notify'] },
  { id: 'run_code', name: 'Run code', description: 'Execute code in a sandbox and return the output.', risk: 'high', keywords: ['calculate', 'run', 'script', 'code', 'convert', 'analyse', 'analyze'] },
]

const toolState = (enabled: string[], ask: string[] = []) =>
  Object.fromEntries(toolCatalog.map((tool) => [tool.id, { enabled: enabled.includes(tool.id), approval: (ask.includes(tool.id) ? 'ask first' : 'automatic') as Approval }]))

export const presets: { id: string; label: string; config: AgentConfig }[] = [
  {
    id: 'support',
    label: 'Support assistant',
    config: {
      name: 'Harbour Support',
      role: 'Customer support assistant',
      instructions:
        'You answer customer questions about orders, shipping and returns. Use the knowledge base before answering and quote the relevant policy. If you are unsure, or the customer is upset, say so and offer to escalate to a person. Never promise refunds that the policy does not allow.',
      tone: 'friendly',
      tools: toolState(['search_docs', 'create_ticket', 'send_email'], ['send_email']),
      knowledge: ['Returns policy', 'Shipping times', 'Product FAQ'],
      guardrails: ['Never share another customer’s details', 'Escalate any legal or safety question'],
      temperature: 0.3,
      maxSteps: 6,
      memory: true,
    },
  },
  {
    id: 'research',
    label: 'Research assistant',
    config: {
      name: 'Fieldnotes',
      role: 'Research assistant',
      instructions:
        'You help the user research a topic. Search for current sources, compare what they say and summarise the evidence with links. Separate facts from opinions. If sources disagree or you cannot find good evidence, say that clearly instead of guessing.',
      tone: 'neutral',
      tools: toolState(['web_search', 'search_docs']),
      knowledge: ['Saved reading list'],
      guardrails: ['Cite a source for every factual claim'],
      temperature: 0.4,
      maxSteps: 10,
      memory: false,
    },
  },
  {
    id: 'scheduler',
    label: 'Scheduling assistant',
    config: {
      name: 'Slotfinder',
      role: 'Scheduling assistant',
      instructions:
        'You arrange meetings. Check the calendar, propose up to three times that suit everyone and confirm the time zone. Ask before sending any invitation. If no time works, explain why and suggest the nearest options.',
      tone: 'concise',
      tools: toolState(['calendar', 'send_email'], ['calendar', 'send_email']),
      knowledge: [],
      guardrails: ['Never accept or decline on the user’s behalf'],
      temperature: 0.2,
      maxSteps: 5,
      memory: true,
    },
  },
  {
    id: 'blank',
    label: 'Start from scratch',
    config: {
      name: '',
      role: '',
      instructions: '',
      tone: 'neutral',
      tools: toolState([]),
      knowledge: [],
      guardrails: [],
      temperature: 0.5,
      maxSteps: 8,
      memory: false,
    },
  },
]

export type Check = { id: string; label: string; passed: boolean; detail: string }

const UNCERTAINTY = /\b(unsure|not sure|don'?t know|uncertain|cannot find|can'?t find|escalate|ask (the user|before)|say so|clarify)\b/i

export function reviewConfig(config: AgentConfig): Check[] {
  const enabled = toolCatalog.filter((tool) => config.tools[tool.id]?.enabled)
  const risky = enabled.filter((tool) => tool.risk === 'high')
  const unguarded = risky.filter((tool) => config.tools[tool.id].approval !== 'ask first')
  const words = config.instructions.trim().split(/\s+/).filter(Boolean).length
  return [
    { id: 'name', label: 'Has a name and role', passed: Boolean(config.name.trim() && config.role.trim()), detail: 'A clear role helps the agent decide what is in scope.' },
    { id: 'length', label: 'Instructions are specific', passed: words >= 25, detail: `${words} words. Aim for at least 25 that say what to do, for whom and how.` },
    { id: 'uncertainty', label: 'Says what to do when unsure', passed: UNCERTAINTY.test(config.instructions), detail: 'Looks for wording such as “if you are unsure”, “escalate” or “ask before”.' },
    { id: 'capability', label: 'Has tools or knowledge to work with', passed: enabled.length > 0 || config.knowledge.length > 0, detail: 'Without either, the agent can only answer from the instructions.' },
    {
      id: 'approval',
      label: 'High-risk tools need approval',
      passed: unguarded.length === 0,
      detail: unguarded.length ? `Set ${unguarded.map((tool) => tool.name).join(', ')} to “ask first”.` : 'Actions that send or execute things wait for a person.',
    },
    { id: 'guardrails', label: 'Has at least one guardrail', passed: config.guardrails.length > 0, detail: 'State the things the agent must never do.' },
    { id: 'steps', label: 'Step limit is reasonable', passed: config.maxSteps >= 1 && config.maxSteps <= 15, detail: `${config.maxSteps} steps. Between 1 and 15 keeps runs predictable.` },
  ]
}

export function toJson(config: AgentConfig) {
  const tools = toolCatalog
    .filter((tool) => config.tools[tool.id]?.enabled)
    .map((tool) => ({ name: tool.id, description: tool.description, requires_approval: config.tools[tool.id].approval === 'ask first' }))
  return JSON.stringify(
    {
      name: config.name.trim(),
      role: config.role.trim(),
      instructions: config.instructions.trim(),
      tone: config.tone,
      tools,
      knowledge_sources: config.knowledge,
      guardrails: config.guardrails,
      settings: { temperature: config.temperature, max_steps: config.maxSteps, memory: config.memory },
    },
    null,
    2,
  )
}

export const estimateTokens = (text: string) => Math.ceil(text.length / 4)

export type DryRun = { tools: { tool: ToolDefinition; matched: string; needsApproval: boolean }[]; blocked: { tool: ToolDefinition; matched: string }[] }

export function dryRun(config: AgentConfig, message: string): DryRun {
  const text = message.toLowerCase()
  const result: DryRun = { tools: [], blocked: [] }
  for (const tool of toolCatalog) {
    const matched = tool.keywords.find((keyword) => text.includes(keyword))
    if (!matched) continue
    if (config.tools[tool.id]?.enabled) result.tools.push({ tool, matched, needsApproval: config.tools[tool.id].approval === 'ask first' })
    else result.blocked.push({ tool, matched })
  }
  return result
}
