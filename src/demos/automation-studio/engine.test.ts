import { describe, expect, it } from 'vitest'
import { initialGraph, runGraph, sampleOrders, topologicalOrder, wouldCreateCycle, type Graph } from './engine'

describe('automation engine', () => {
  it('orders nodes so every block runs after its inputs', () => {
    const order = topologicalOrder(initialGraph)!
    for (const edge of initialGraph.edges) expect(order.indexOf(edge.from)).toBeLessThan(order.indexOf(edge.to))
  })

  it('runs the default workflow end to end', () => {
    const result = runGraph(initialGraph)
    expect(result.ok).toBe(true)
    const paid = sampleOrders.filter((order) => order.status === 'paid')
    expect(result.results.n2.records).toHaveLength(paid.length)
    const top = result.results.n5.records
    expect(top).toHaveLength(5)
    expect(top[0].total).toBe(Math.max(...paid.map((order) => Number(order.total))))
    expect(top[0].tax).toBeCloseTo(Number(top[0].total) * 0.13, 2)
    const regions = result.results.n7.records
    expect(regions.reduce((sum, row) => sum + Number(row.count), 0)).toBe(sampleOrders.length)
  })

  it('detects cycles before they are added', () => {
    expect(wouldCreateCycle(initialGraph, { from: 'n5', to: 'n2' })).toBe(true)
    expect(wouldCreateCycle(initialGraph, { from: 'n5', to: 'n7' })).toBe(false)
    expect(wouldCreateCycle(initialGraph, { from: 'n3', to: 'n3' })).toBe(true)
  })

  it('reports disconnected blocks and bad fields without crashing', () => {
    const graph: Graph = {
      nodes: [...initialGraph.nodes, { id: 'x', type: 'sort', title: 'Loose', x: 0, y: 0, config: { field: 'total' } }],
      edges: initialGraph.edges,
    }
    const result = runGraph(graph)
    expect(result.ok).toBe(false)
    expect(result.results.x.error).toMatch(/Not connected/)

    const broken: Graph = {
      nodes: initialGraph.nodes.map((node) => (node.id === 'n2' ? { ...node, config: { field: 'colour', op: '=', value: 'red' } } : node)),
      edges: initialGraph.edges,
    }
    const brokenResult = runGraph(broken)
    expect(brokenResult.results.n2.error).toMatch(/colour/)
    expect(brokenResult.results.n3.error).toMatch(/Waiting/)
  })
})
