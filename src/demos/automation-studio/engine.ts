export type Value = string | number
export type Record_ = Record<string, Value>

export type NodeType = 'source' | 'filter' | 'compute' | 'sort' | 'limit' | 'summarise' | 'output'

export type NodeConfig = {
  field?: string
  op?: string
  value?: string
  target?: string
  operand?: number
  direction?: 'asc' | 'desc'
  count?: number
  groupBy?: string
  sumField?: string
}

export type FlowNode = { id: string; type: NodeType; title: string; x: number; y: number; config: NodeConfig }
export type Edge = { from: string; to: string }
export type Graph = { nodes: FlowNode[]; edges: Edge[] }

export type NodeResult = { records: Record_[]; error?: string }
export type RunResult = { ok: true; order: string[]; results: Record<string, NodeResult> } | { ok: false; error: string; results: Record<string, NodeResult> }

export const nodeLabels: Record<NodeType, string> = {
  source: 'Sample orders',
  filter: 'Filter',
  compute: 'Compute',
  sort: 'Sort',
  limit: 'Limit',
  summarise: 'Summarise',
  output: 'Output',
}

const customers = ['Aster Co', 'Birch Studio', 'Cobalt Labs', 'Dune Supply', 'Elm & Oak', 'Fern Digital', 'Granite Works', 'Harbour Goods']
const regions = ['East', 'West', 'North', 'South']
const statuses = ['paid', 'paid', 'paid', 'pending', 'refunded']

export const sampleOrders: Record_[] = Array.from({ length: 24 }, (_, index) => {
  const n = index + 1
  return {
    id: `ORD-${1000 + n}`,
    customer: customers[(n * 5) % customers.length],
    region: regions[(n * 3) % regions.length],
    status: statuses[(n * 7) % statuses.length],
    items: ((n * 13) % 6) + 1,
    total: Math.round((((n * 7919) % 900) + 45 + ((n * 31) % 100) / 100) * 100) / 100,
  }
})

export const sampleFields = Object.keys(sampleOrders[0])

export function topologicalOrder(graph: Graph): string[] | null {
  const incoming = new Map(graph.nodes.map((node) => [node.id, 0]))
  for (const edge of graph.edges) incoming.set(edge.to, (incoming.get(edge.to) ?? 0) + 1)
  const queue = graph.nodes.filter((node) => incoming.get(node.id) === 0).map((node) => node.id)
  const order: string[] = []
  while (queue.length) {
    const id = queue.shift()!
    order.push(id)
    for (const edge of graph.edges.filter((item) => item.from === id)) {
      const remaining = (incoming.get(edge.to) ?? 0) - 1
      incoming.set(edge.to, remaining)
      if (remaining === 0) queue.push(edge.to)
    }
  }
  return order.length === graph.nodes.length ? order : null
}

export function wouldCreateCycle(graph: Graph, edge: Edge) {
  if (edge.from === edge.to) return true
  return topologicalOrder({ ...graph, edges: [...graph.edges, edge] }) === null
}

const compare = (a: Value, op: string, b: string) => {
  const numeric = typeof a === 'number' && b.trim() !== '' && !Number.isNaN(Number(b))
  const left = numeric ? a : String(a).toLowerCase()
  const right = numeric ? Number(b) : b.toLowerCase()
  switch (op) {
    case '=':
      return left === right
    case '!=':
      return left !== right
    case '>':
      return left > right
    case '<':
      return left < right
    case 'contains':
      return String(left).includes(String(right))
    default:
      return false
  }
}

const requireField = (records: Record_[], field: string | undefined) => {
  if (!field) throw new Error('Choose a field.')
  if (records.length && !(field in records[0])) throw new Error(`Field “${field}” is not in the input.`)
  return field
}

export function applyNode(node: FlowNode, input: Record_[]): Record_[] {
  const { config } = node
  switch (node.type) {
    case 'source':
      return sampleOrders.map((record) => ({ ...record }))
    case 'filter': {
      const field = requireField(input, config.field)
      return input.filter((record) => compare(record[field], config.op ?? '=', config.value ?? ''))
    }
    case 'compute': {
      const field = requireField(input, config.field)
      const target = (config.target ?? '').trim()
      if (!target) throw new Error('Name the new field.')
      const operand = Number(config.operand ?? 0)
      return input.map((record) => {
        const base = Number(record[field])
        if (Number.isNaN(base)) throw new Error(`Field “${field}” is not numeric.`)
        const value = config.op === '+' ? base + operand : config.op === '-' ? base - operand : base * operand
        return { ...record, [target]: Math.round(value * 100) / 100 }
      })
    }
    case 'sort': {
      const field = requireField(input, config.field)
      const direction = config.direction === 'desc' ? -1 : 1
      return [...input].sort((a, b) => (a[field] > b[field] ? direction : a[field] < b[field] ? -direction : 0))
    }
    case 'limit':
      return input.slice(0, Math.max(0, Math.floor(config.count ?? 0)))
    case 'summarise': {
      const groupBy = requireField(input, config.groupBy)
      const sumField = requireField(input, config.sumField)
      const groups = new Map<Value, { count: number; sum: number }>()
      for (const record of input) {
        const key = record[groupBy]
        const group = groups.get(key) ?? { count: 0, sum: 0 }
        group.count += 1
        group.sum += Number(record[sumField]) || 0
        groups.set(key, group)
      }
      return [...groups.entries()].map(([key, group]) => ({ [groupBy]: key, count: group.count, [`sum_${sumField}`]: Math.round(group.sum * 100) / 100 }))
    }
    case 'output':
      return input
  }
}

export function runGraph(graph: Graph): RunResult {
  const order = topologicalOrder(graph)
  const results: Record<string, NodeResult> = {}
  if (!order) return { ok: false, error: 'The workflow contains a loop. Remove a connection so data flows in one direction.', results }
  let failed = false
  for (const id of order) {
    const node = graph.nodes.find((item) => item.id === id)!
    const parents = graph.edges.filter((edge) => edge.to === id).map((edge) => edge.from)
    if (node.type !== 'source' && parents.length === 0) {
      results[id] = { records: [], error: 'Not connected to an input.' }
      failed = true
      continue
    }
    const parentError = parents.find((parent) => results[parent]?.error)
    if (parentError) {
      results[id] = { records: [], error: 'Waiting on a block with an error.' }
      continue
    }
    const input = parents.flatMap((parent) => results[parent].records)
    try {
      results[id] = { records: applyNode(node, input) }
    } catch (error) {
      results[id] = { records: [], error: error instanceof Error ? error.message : 'Unknown error.' }
      failed = true
    }
  }
  return failed ? { ok: false, error: 'Some blocks need attention.', results } : { ok: true, order, results }
}

export const defaultConfig = (type: NodeType): NodeConfig => {
  switch (type) {
    case 'filter':
      return { field: 'status', op: '=', value: 'paid' }
    case 'compute':
      return { field: 'total', op: '×', operand: 0.13, target: 'tax' }
    case 'sort':
      return { field: 'total', direction: 'desc' }
    case 'limit':
      return { count: 5 }
    case 'summarise':
      return { groupBy: 'region', sumField: 'total' }
    default:
      return {}
  }
}

export const initialGraph: Graph = {
  nodes: [
    { id: 'n1', type: 'source', title: 'Sample orders', x: 16, y: 150, config: {} },
    { id: 'n2', type: 'filter', title: 'Paid only', x: 206, y: 60, config: { field: 'status', op: '=', value: 'paid' } },
    { id: 'n3', type: 'compute', title: 'Add tax', x: 396, y: 60, config: { field: 'total', op: '×', operand: 0.13, target: 'tax' } },
    { id: 'n4', type: 'sort', title: 'Largest first', x: 586, y: 60, config: { field: 'total', direction: 'desc' } },
    { id: 'n5', type: 'limit', title: 'Top five', x: 776, y: 60, config: { count: 5 } },
    { id: 'n6', type: 'summarise', title: 'Revenue by region', x: 396, y: 270, config: { groupBy: 'region', sumField: 'total' } },
    { id: 'n7', type: 'output', title: 'Report', x: 776, y: 270, config: {} },
  ],
  edges: [
    { from: 'n1', to: 'n2' },
    { from: 'n2', to: 'n3' },
    { from: 'n3', to: 'n4' },
    { from: 'n4', to: 'n5' },
    { from: 'n1', to: 'n6' },
    { from: 'n6', to: 'n7' },
  ],
}
