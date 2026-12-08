import { describe, expect, it } from 'vitest'
import { dryRun, presets, reviewConfig, toJson } from './agent'

const preset = (id: string) => structuredClone(presets.find((item) => item.id === id)!.config)

describe('agent studio', () => {
  it('passes every check for the support preset', () => {
    expect(reviewConfig(preset('support')).every((check) => check.passed)).toBe(true)
  })

  it('flags an empty configuration', () => {
    const failed = reviewConfig(preset('blank')).filter((check) => !check.passed).map((check) => check.id)
    expect(failed).toEqual(expect.arrayContaining(['name', 'length', 'uncertainty', 'capability', 'guardrails']))
  })

  it('requires approval for high-risk tools', () => {
    const config = preset('support')
    config.tools.send_email.approval = 'automatic'
    const approval = reviewConfig(config).find((check) => check.id === 'approval')!
    expect(approval.passed).toBe(false)
    expect(approval.detail).toContain('Send email')
  })

  it('exports only enabled tools', () => {
    const parsed = JSON.parse(toJson(preset('research')))
    expect(parsed.tools.map((tool: { name: string }) => tool.name)).toEqual(['search_docs', 'web_search'])
    expect(parsed.settings.max_steps).toBe(10)
  })

  it('separates tools that are enabled from tools that would be needed', () => {
    const result = dryRun(preset('research'), 'Can you schedule a meeting about the latest news?')
    expect(result.tools.map((item) => item.tool.id)).toEqual(['web_search'])
    expect(result.blocked.map((item) => item.tool.id)).toEqual(['calendar'])
  })
})
