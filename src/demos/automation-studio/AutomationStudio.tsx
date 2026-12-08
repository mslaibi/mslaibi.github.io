import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import {
  defaultConfig,
  initialGraph,
  nodeLabels,
  runGraph,
  sampleFields,
  wouldCreateCycle,
  type FlowNode,
  type Graph,
  type NodeConfig,
  type NodeType,
  type RunResult,
} from './engine'
import styles from './AutomationStudio.module.css'

const NODE_W = 168
const NODE_H = 88
const CANVAS_W = 960
const CANVAS_H = 400

const addable: NodeType[] = ['filter', 'compute', 'sort', 'limit', 'summarise', 'output']

const edgePath = (from: FlowNode, to: FlowNode) => {
  const x1 = from.x + NODE_W
  const y1 = from.y + NODE_H / 2
  const x2 = to.x
  const y2 = to.y + NODE_H / 2
  const bend = Math.max(40, Math.abs(x2 - x1) / 2)
  return `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`
}

function fieldsFor(graph: Graph, result: RunResult | null, nodeId: string) {
  const parents = graph.edges.filter((edge) => edge.to === nodeId).map((edge) => edge.from)
  const fields = new Set<string>()
  for (const parent of parents) {
    const first = result?.results[parent]?.records[0]
    if (first) Object.keys(first).forEach((key) => fields.add(key))
  }
  return fields.size ? [...fields] : sampleFields
}

function ConfigEditor({ node, fields, onChange }: { node: FlowNode; fields: string[]; onChange: (config: NodeConfig) => void }) {
  const c = node.config
  const set = (patch: Partial<NodeConfig>) => onChange({ ...c, ...patch })
  const fieldSelect = (label: string, key: 'field' | 'groupBy' | 'sumField') => (
    <label className={styles.field}>
      <span>{label}</span>
      <select value={c[key] ?? ''} onChange={(event) => set({ [key]: event.target.value })}>
        {!fields.includes(c[key] ?? '') && <option value={c[key] ?? ''}>{c[key] || 'Choose'}</option>}
        {fields.map((field) => (
          <option key={field}>{field}</option>
        ))}
      </select>
    </label>
  )
  switch (node.type) {
    case 'filter':
      return (
        <>
          {fieldSelect('Field', 'field')}
          <label className={styles.field}>
            <span>Condition</span>
            <select value={c.op} onChange={(event) => set({ op: event.target.value })}>
              {['=', '!=', '>', '<', 'contains'].map((op) => (
                <option key={op}>{op}</option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            <span>Value</span>
            <input value={c.value ?? ''} onChange={(event) => set({ value: event.target.value })} />
          </label>
        </>
      )
    case 'compute':
      return (
        <>
          <label className={styles.field}>
            <span>New field name</span>
            <input value={c.target ?? ''} onChange={(event) => set({ target: event.target.value.replace(/\s+/g, '_') })} />
          </label>
          {fieldSelect('From field', 'field')}
          <label className={styles.field}>
            <span>Operation</span>
            <select value={c.op} onChange={(event) => set({ op: event.target.value })}>
              {['×', '+', '-'].map((op) => (
                <option key={op}>{op}</option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            <span>Number</span>
            <input type="number" step="any" value={c.operand ?? 0} onChange={(event) => set({ operand: Number(event.target.value) })} />
          </label>
        </>
      )
    case 'sort':
      return (
        <>
          {fieldSelect('Sort by', 'field')}
          <label className={styles.field}>
            <span>Direction</span>
            <select value={c.direction} onChange={(event) => set({ direction: event.target.value as 'asc' | 'desc' })}>
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
          </label>
        </>
      )
    case 'limit':
      return (
        <label className={styles.field}>
          <span>Keep the first</span>
          <input type="number" min={0} value={c.count ?? 0} onChange={(event) => set({ count: Math.max(0, Number(event.target.value)) })} />
        </label>
      )
    case 'summarise':
      return (
        <>
          {fieldSelect('Group by', 'groupBy')}
          {fieldSelect('Add up', 'sumField')}
        </>
      )
    default:
      return <p className={styles.muted}>{node.type === 'source' ? 'Provides 24 fictional orders.' : 'Collects whatever is connected to it.'}</p>
  }
}

export default function AutomationStudio() {
  const [graph, setGraph] = useState<Graph>(initialGraph)
  const [selected, setSelected] = useState<string | null>('n5')
  const [result, setResult] = useState<RunResult | null>(() => runGraph(initialGraph))
  const [stale, setStale] = useState(false)
  const [connecting, setConnecting] = useState<string | null>(null)
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null)
  const [message, setMessage] = useState('')
  const [pulse, setPulse] = useState(0)
  const canvasRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [overflows, setOverflows] = useState(false)
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null)
  const nextId = useRef(8)

  const change = (next: Graph) => {
    setGraph(next)
    setStale(true)
  }

  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const measure = () => setOverflows(scroller.scrollWidth > scroller.clientWidth + 1)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(scroller)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!connecting) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setConnecting(null)
        setMessage('Connection cancelled.')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [connecting])

  const local = (event: { clientX: number; clientY: number }) => {
    const rect = canvasRef.current!.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  const startDrag = (event: ReactPointerEvent, node: FlowNode) => {
    if (event.button !== 0) return
    const point = local(event)
    drag.current = { id: node.id, dx: point.x - node.x, dy: point.y - node.y }
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    setSelected(node.id)
  }

  const onPointerMove = (event: ReactPointerEvent) => {
    const point = local(event)
    if (connecting) setPointer(point)
    const current = drag.current
    if (!current) return
    const x = Math.max(0, Math.min(CANVAS_W - NODE_W, point.x - current.dx))
    const y = Math.max(0, Math.min(CANVAS_H - NODE_H, point.y - current.dy))
    setGraph((g) => ({ ...g, nodes: g.nodes.map((node) => (node.id === current.id ? { ...node, x, y } : node)) }))
  }

  const endDrag = () => {
    drag.current = null
  }

  const connect = (from: string, to: string) => {
    if (graph.edges.some((edge) => edge.from === from && edge.to === to)) {
      setMessage('Those blocks are already connected.')
      return false
    }
    if (wouldCreateCycle(graph, { from, to })) {
      setMessage('That connection would create a loop, so it was not added.')
      return false
    }
    change({ ...graph, edges: [...graph.edges, { from, to }] })
    setMessage('Connected.')
    return true
  }

  const disconnect = (from: string, to: string) => {
    change({ ...graph, edges: graph.edges.filter((edge) => !(edge.from === from && edge.to === to)) })
    setMessage('Connection removed.')
  }

  const onInputPort = (nodeId: string) => {
    if (!connecting) {
      setMessage('Choose an output port first, on the right edge of a block.')
      return
    }
    connect(connecting, nodeId)
    setConnecting(null)
    setPointer(null)
  }

  const addNode = (type: NodeType) => {
    const id = `n${nextId.current++}`
    const count = graph.nodes.length
    const node: FlowNode = { id, type, title: nodeLabels[type], x: 32 + ((count * 70) % 700), y: CANVAS_H - NODE_H - 16, config: defaultConfig(type) }
    change({ ...graph, nodes: [...graph.nodes, node] })
    setSelected(id)
    setMessage(`${nodeLabels[type]} block added. Connect it to an input to use it.`)
  }

  const removeNode = (id: string) => {
    change({ nodes: graph.nodes.filter((node) => node.id !== id), edges: graph.edges.filter((edge) => edge.from !== id && edge.to !== id) })
    setSelected(null)
    setMessage('Block removed.')
  }

  const run = () => {
    const next = runGraph(graph)
    setResult(next)
    setStale(false)
    setPulse((value) => value + 1)
    setMessage(next.ok ? 'Workflow ran successfully.' : next.error)
  }

  const reset = () => {
    setGraph(initialGraph)
    setResult(runGraph(initialGraph))
    setStale(false)
    setSelected('n5')
    setMessage('Workflow reset.')
  }

  const node = graph.nodes.find((item) => item.id === selected) ?? null
  const nodeResult = node && result && !stale ? result.results[node.id] : undefined
  const byId = new Map(graph.nodes.map((item) => [item.id, item]))
  const connectingNode = connecting ? byId.get(connecting) : null

  return (
    <div className={styles.app}>
      <div className={styles.toolbar}>
        <p className={styles.product}>Automation Studio</p>
        <div className={styles.add} role="group" aria-label="Add a block">
          {addable.map((type) => (
            <button key={type} type="button" onClick={() => addNode(type)}>
              + {nodeLabels[type]}
            </button>
          ))}
        </div>
        <div className={styles.runGroup}>
          <button type="button" className={styles.secondary} onClick={reset}>
            Reset
          </button>
          <button type="button" className={styles.primary} onClick={run}>
            Run workflow
          </button>
        </div>
      </div>

      <p className={styles.status} role="status">
        {connecting ? `Connecting from ${connectingNode?.title}. Choose an input port on the left edge of another block, or press Escape.` : message || (stale ? 'Changes since the last run. Run the workflow to update results.' : `Drag blocks to move them. Click an output port, then an input port, to connect.${overflows ? ' Scroll sideways to see every block.' : ''}`)}
      </p>

      <div className={styles.body}>
        <div ref={scrollerRef} className={styles.scroller}>
          <div
            ref={canvasRef}
            className={styles.canvas}
            style={{ width: CANVAS_W, height: CANVAS_H }}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            data-connecting={connecting ? true : undefined}
          >
            <svg className={styles.edges} width={CANVAS_W} height={CANVAS_H} aria-hidden="true">
              {graph.edges.map((edge) => {
                const from = byId.get(edge.from)
                const to = byId.get(edge.to)
                if (!from || !to) return null
                const d = edgePath(from, to)
                return (
                  <g key={`${edge.from}-${edge.to}`}>
                    <path d={d} className={styles.edge} />
                    {pulse > 0 && !stale && <path key={pulse} d={d} className={styles.flow} />}
                  </g>
                )
              })}
              {connectingNode && pointer && (
                <path
                  d={`M ${connectingNode.x + NODE_W} ${connectingNode.y + NODE_H / 2} L ${pointer.x} ${pointer.y}`}
                  className={styles.pending}
                />
              )}
            </svg>
            {graph.nodes.map((item) => {
              const res = result && !stale ? result.results[item.id] : undefined
              return (
                <div
                  key={item.id}
                  className={styles.node}
                  style={{ transform: `translate(${item.x}px, ${item.y}px)`, width: NODE_W, height: NODE_H }}
                  data-selected={item.id === selected || undefined}
                  data-error={res?.error ? true : undefined}
                >
                  {item.type !== 'source' && (
                    <button
                      type="button"
                      className={`${styles.port} ${styles.inPort}`}
                      aria-label={`Input of ${item.title}`}
                      onClick={() => onInputPort(item.id)}
                    />
                  )}
                  <button
                    type="button"
                    className={styles.nodeHandle}
                    onPointerDown={(event) => startDrag(event, item)}
                    onClick={() => setSelected(item.id)}
                    aria-pressed={item.id === selected}
                  >
                    <span className={styles.nodeType}>{nodeLabels[item.type]}</span>
                    <span className={styles.nodeTitle}>{item.title}</span>
                    <span className={styles.nodeCount}>{res ? (res.error ? res.error : `${res.records.length} records`) : stale ? 'Not run yet' : ''}</span>
                  </button>
                  {item.type !== 'output' && (
                    <button
                      type="button"
                      className={`${styles.port} ${styles.outPort}`}
                      aria-label={`Output of ${item.title}. Start a connection.`}
                      aria-pressed={connecting === item.id}
                      onClick={() => {
                        setConnecting(connecting === item.id ? null : item.id)
                        setPointer(null)
                      }}
                    />
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <aside className={styles.inspector} aria-label="Block settings">
          {node ? (
            <>
              <div className={styles.inspectorHead}>
                <label className={styles.field}>
                  <span>Block name</span>
                  <input
                    value={node.title}
                    onChange={(event) => setGraph((g) => ({ ...g, nodes: g.nodes.map((item) => (item.id === node.id ? { ...item, title: event.target.value } : item)) }))}
                  />
                </label>
              </div>
              <div className={styles.config}>
                <ConfigEditor
                  node={node}
                  fields={fieldsFor(graph, result, node.id)}
                  onChange={(config) => change({ ...graph, nodes: graph.nodes.map((item) => (item.id === node.id ? { ...item, config } : item)) })}
                />
              </div>
              {node.type !== 'source' && (
                <fieldset className={styles.inputs}>
                  <legend>Inputs</legend>
                  {graph.nodes
                    .filter((other) => other.id !== node.id && other.type !== 'output')
                    .map((other) => {
                      const checked = graph.edges.some((edge) => edge.from === other.id && edge.to === node.id)
                      return (
                        <label key={other.id} className={styles.checkRow}>
                          <input type="checkbox" checked={checked} onChange={() => (checked ? disconnect(other.id, node.id) : connect(other.id, node.id))} />
                          {other.title}
                        </label>
                      )
                    })}
                </fieldset>
              )}
              {node.type !== 'source' && (
                <button type="button" className={styles.danger} onClick={() => removeNode(node.id)}>
                  Remove block
                </button>
              )}
              <div className={styles.preview}>
                <p className={styles.previewTitle}>Output</p>
                {stale || !nodeResult ? (
                  <p className={styles.muted}>Run the workflow to see what this block produces.</p>
                ) : nodeResult.error ? (
                  <p className={styles.errorText}>{nodeResult.error}</p>
                ) : nodeResult.records.length === 0 ? (
                  <p className={styles.muted}>No records reached this block.</p>
                ) : (
                  <div className={styles.tableWrap} tabIndex={0} aria-label={`${node.title} output records`}>
                    <table>
                      <thead>
                        <tr>
                          {Object.keys(nodeResult.records[0]).map((key) => (
                            <th key={key} scope="col">
                              {key}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {nodeResult.records.slice(0, 8).map((record, index) => (
                          <tr key={index}>
                            {Object.values(record).map((value, cell) => (
                              <td key={cell}>{value}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {nodeResult.records.length > 8 && <p className={styles.muted}>Showing 8 of {nodeResult.records.length} records.</p>}
                  </div>
                )}
              </div>
            </>
          ) : (
            <p className={styles.muted}>Select a block to edit its settings and see its output.</p>
          )}
        </aside>
      </div>
    </div>
  )
}
