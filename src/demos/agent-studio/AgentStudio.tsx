import { useId, useMemo, useState } from 'react'
import { copyText } from '../../components/CopyButton'
import { dryRun, estimateTokens, presets, reviewConfig, toJson, toolCatalog, type AgentConfig, type Approval, type DryRun } from './agent'
import styles from './AgentStudio.module.css'

type Tab = 'review' | 'config' | 'test'

function ListEditor({ label, items, placeholder, onChange }: { label: string; items: string[]; placeholder: string; onChange: (items: string[]) => void }) {
  const [draft, setDraft] = useState('')
  const id = useId()
  const add = (event: { preventDefault: () => void }) => {
    event.preventDefault()
    const value = draft.trim()
    if (!value || items.includes(value)) return
    onChange([...items, value])
    setDraft('')
  }
  return (
    <div className={styles.listEditor}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {items.length > 0 && (
        <ul role="list" className={styles.items}>
          {items.map((item) => (
            <li key={item}>
              <span>{item}</span>
              <button type="button" className={styles.remove} onClick={() => onChange(items.filter((value) => value !== item))} aria-label={`Remove ${item}`}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className={styles.addRow}>
        <input
          id={id}
          className={styles.input}
          value={draft}
          placeholder={placeholder}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') add(event)
          }}
        />
        <button type="button" className={styles.secondary} onClick={add}>
          Add
        </button>
      </div>
    </div>
  )
}

export default function AgentStudio() {
  const [presetId, setPresetId] = useState('support')
  const [config, setConfig] = useState<AgentConfig>(() => structuredClone(presets[0].config))
  const [tab, setTab] = useState<Tab>('review')
  const [message, setMessage] = useState('My order arrived broken. Can you check the refund policy and email me a label?')
  const [result, setResult] = useState<DryRun | null>(null)
  const [copied, setCopied] = useState('')
  const checks = useMemo(() => reviewConfig(config), [config])
  const json = useMemo(() => toJson(config), [config])
  const passed = checks.filter((check) => check.passed).length

  const set = <K extends keyof AgentConfig>(key: K, value: AgentConfig[K]) => setConfig((current) => ({ ...current, [key]: value }))

  const applyPreset = (id: string) => {
    setPresetId(id)
    setConfig(structuredClone(presets.find((preset) => preset.id === id)!.config))
    setResult(null)
  }

  const setTool = (id: string, change: Partial<{ enabled: boolean; approval: Approval }>) =>
    setConfig((current) => ({ ...current, tools: { ...current.tools, [id]: { ...current.tools[id], ...change } } }))

  const download = () => {
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${(config.name.trim() || 'agent').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const copy = async () => setCopied((await copyText(json)) ? 'Configuration copied' : 'Copy failed. Select the text manually.')

  return (
    <div className={styles.app}>
      <form className={styles.editor} onSubmit={(event) => event.preventDefault()} aria-label="Agent configuration">
        <div className={styles.editorHead}>
          <p className={styles.product}>Agent Studio</p>
          <label className={styles.presetLabel}>
            <span>Start from</span>
            <select className={styles.input} value={presetId} onChange={(event) => applyPreset(event.target.value)}>
              {presets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <fieldset className={styles.group}>
          <legend>Identity</legend>
          <div className={styles.two}>
            <label className={styles.field}>
              <span className={styles.label}>Name</span>
              <input className={styles.input} value={config.name} onChange={(event) => set('name', event.target.value)} />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Role</span>
              <input className={styles.input} value={config.role} onChange={(event) => set('role', event.target.value)} />
            </label>
          </div>
          <label className={styles.field}>
            <span className={styles.label}>Instructions</span>
            <textarea className={styles.input} rows={6} value={config.instructions} onChange={(event) => set('instructions', event.target.value)} />
            <span className={styles.hint}>About {estimateTokens(config.instructions)} tokens (rough estimate: characters ÷ 4)</span>
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Tone</span>
            <select className={styles.input} value={config.tone} onChange={(event) => set('tone', event.target.value as AgentConfig['tone'])}>
              <option value="neutral">Neutral</option>
              <option value="friendly">Friendly</option>
              <option value="formal">Formal</option>
              <option value="concise">Concise</option>
            </select>
          </label>
        </fieldset>

        <fieldset className={styles.group}>
          <legend>Tools</legend>
          <ul role="list" className={styles.tools}>
            {toolCatalog.map((tool) => {
              const state = config.tools[tool.id]
              return (
                <li key={tool.id} className={styles.tool} data-enabled={state.enabled || undefined}>
                  <label className={styles.toolToggle}>
                    <input type="checkbox" checked={state.enabled} onChange={(event) => setTool(tool.id, { enabled: event.target.checked })} />
                    <span>
                      <span className={styles.toolName}>{tool.name}</span>
                      <span className={styles.hint}>
                        {tool.description} Risk: {tool.risk}.
                      </span>
                    </span>
                  </label>
                  <select
                    className={styles.input}
                    value={state.approval}
                    disabled={!state.enabled}
                    aria-label={`${tool.name} approval`}
                    onChange={(event) => setTool(tool.id, { approval: event.target.value as Approval })}
                  >
                    <option value="automatic">Automatic</option>
                    <option value="ask first">Ask first</option>
                  </select>
                </li>
              )
            })}
          </ul>
        </fieldset>

        <fieldset className={styles.group}>
          <legend>Knowledge and limits</legend>
          <ListEditor label="Knowledge sources" items={config.knowledge} placeholder="e.g. Pricing sheet" onChange={(items) => set('knowledge', items)} />
          <ListEditor label="Guardrails" items={config.guardrails} placeholder="e.g. Never quote prices" onChange={(items) => set('guardrails', items)} />
          <div className={styles.two}>
            <label className={styles.field}>
              <span className={styles.label}>Temperature: {config.temperature.toFixed(1)}</span>
              <input type="range" min={0} max={1} step={0.1} value={config.temperature} onChange={(event) => set('temperature', Number(event.target.value))} />
              <span className={styles.hint}>Lower is more consistent, higher is more varied.</span>
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Maximum steps</span>
              <input
                className={styles.input}
                type="number"
                min={1}
                max={50}
                value={config.maxSteps}
                onChange={(event) => set('maxSteps', Math.max(1, Math.min(50, Number(event.target.value) || 1)))}
              />
            </label>
          </div>
          <label className={styles.check}>
            <input type="checkbox" checked={config.memory} onChange={(event) => set('memory', event.target.checked)} />
            Remember earlier messages in a conversation
          </label>
        </fieldset>
      </form>

      <section className={styles.output} aria-label="Agent output">
        <div className={styles.tabs} role="tablist" aria-label="Output views">
          {(
            [
              ['review', `Review ${passed}/${checks.length}`],
              ['config', 'Configuration'],
              ['test', 'Dry run'],
            ] as [Tab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`agent-tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`agent-panel-${id}`}
              tabIndex={tab === id ? 0 : -1}
              onClick={() => setTab(id)}
              onKeyDown={(event) => {
                const order: Tab[] = ['review', 'config', 'test']
                const index = order.indexOf(tab)
                if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                  const next = order[(index + (event.key === 'ArrowRight' ? 1 : order.length - 1)) % order.length]
                  setTab(next)
                  document.getElementById(`agent-tab-${next}`)?.focus()
                }
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'review' && (
          <div role="tabpanel" id="agent-panel-review" aria-labelledby="agent-tab-review" className={styles.panel}>
            <ul role="list" className={styles.checks}>
              {checks.map((check) => (
                <li key={check.id} data-passed={check.passed || undefined}>
                  <span className={styles.mark} aria-hidden="true">
                    {check.passed ? '✓' : '!'}
                  </span>
                  <span>
                    <span className={styles.checkLabel}>
                      {check.label}
                      <span className="visually-hidden">{check.passed ? ', passed' : ', needs attention'}</span>
                    </span>
                    <span className={styles.hint}>{check.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === 'config' && (
          <div role="tabpanel" id="agent-panel-config" aria-labelledby="agent-tab-config" className={styles.panel}>
            <div className={styles.configActions}>
              <button type="button" className={styles.primary} onClick={copy}>
                Copy JSON
              </button>
              <button type="button" className={styles.secondary} onClick={download}>
                Download file
              </button>
              <span className={styles.hint} role="status">
                {copied}
              </span>
            </div>
            <pre className={styles.code} tabIndex={0} aria-label="Configuration JSON">
              {json}
            </pre>
          </div>
        )}

        {tab === 'test' && (
          <div role="tabpanel" id="agent-panel-test" aria-labelledby="agent-tab-test" className={styles.panel}>
            <p className={styles.notice}>
              This preview does not call an AI model. It matches your message against each tool’s keywords to show which tools the agent would have
              available, and which it would need.
            </p>
            <form
              className={styles.testForm}
              onSubmit={(event) => {
                event.preventDefault()
                setResult(dryRun(config, message))
              }}
            >
              <label className={styles.field}>
                <span className={styles.label}>Test message</span>
                <textarea className={styles.input} rows={3} value={message} onChange={(event) => setMessage(event.target.value)} />
              </label>
              <button type="submit" className={styles.primary}>
                Preview tool use
              </button>
            </form>
            {result && (
              <div className={styles.result} role="status">
                {result.tools.length === 0 && result.blocked.length === 0 && <p>No tool keywords matched. The agent would answer from its instructions{config.knowledge.length ? ' and knowledge sources' : ''}.</p>}
                {result.tools.length > 0 && (
                  <>
                    <p className={styles.resultTitle}>Tools it could use</p>
                    <ul>
                      {result.tools.map(({ tool, matched, needsApproval }) => (
                        <li key={tool.id}>
                          {tool.name}, matched “{matched}”{needsApproval ? '. Waits for your approval.' : '.'}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {result.blocked.length > 0 && (
                  <>
                    <p className={styles.resultTitle}>Tools it would need but does not have</p>
                    <ul>
                      {result.blocked.map(({ tool, matched }) => (
                        <li key={tool.id}>
                          {tool.name}, matched “{matched}”. Enable it in Tools if this request is in scope.
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
