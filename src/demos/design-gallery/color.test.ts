import { describe, expect, it } from 'vitest'
import { relativeLuminance } from '../dev-toolkit/tools'
import { buildScale, oklchToRgb, toHex } from './color'

describe('OKLCH conversion', () => {
  it('maps the achromatic extremes to black and white', () => {
    expect(toHex(oklchToRgb(1, 0, 0).rgb)).toBe('#ffffff')
    expect(toHex(oklchToRgb(0, 0, 0).rgb)).toBe('#000000')
  })

  it('matches a known reference colour', () => {
    const { rgb } = oklchToRgb(0.6279554, 0.2576833, 29.2338851)
    expect(rgb[0]).toBeGreaterThanOrEqual(254)
    expect(rgb[1]).toBeLessThanOrEqual(1)
    expect(rgb[2]).toBeLessThanOrEqual(1)
  })

  it('reduces chroma to stay inside sRGB', () => {
    const result = oklchToRgb(0.9, 0.4, 150)
    expect(result.clipped).toBe(true)
    result.rgb.forEach((value) => expect(value).toBeGreaterThanOrEqual(0))
  })

  it('builds scales that get steadily darker', () => {
    const scale = buildScale(260, 0.16)
    const luminance = scale.map((step) => relativeLuminance(step.rgb))
    for (let i = 1; i < luminance.length; i++) expect(luminance[i]).toBeLessThan(luminance[i - 1])
  })
})
