export type Rgb = [number, number, number]

const linearToSrgb = (value: number) => (value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055)

export function oklchToLinear(l: number, c: number, h: number): Rgb {
  const radians = (h * Math.PI) / 180
  const a = c * Math.cos(radians)
  const b = c * Math.sin(radians)
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ]
}

const inGamut = (rgb: Rgb) => rgb.every((value) => value >= -0.0001 && value <= 1.0001)

export function oklchToRgb(l: number, c: number, h: number): { rgb: Rgb; clipped: boolean } {
  let chroma = c
  let linear = oklchToLinear(l, chroma, h)
  let clipped = false
  if (!inGamut(linear)) {
    clipped = true
    let low = 0
    let high = c
    for (let i = 0; i < 24; i++) {
      chroma = (low + high) / 2
      if (inGamut(oklchToLinear(l, chroma, h))) low = chroma
      else high = chroma
    }
    chroma = low
    linear = oklchToLinear(l, chroma, h)
  }
  const rgb = linear.map((value) => Math.round(Math.min(1, Math.max(0, linearToSrgb(value))) * 255)) as Rgb
  return { rgb, clipped }
}

export const toHex = (rgb: Rgb) => `#${rgb.map((value) => value.toString(16).padStart(2, '0')).join('')}`

export const scaleLightness = [0.97, 0.93, 0.86, 0.78, 0.69, 0.6, 0.51, 0.43, 0.35, 0.27, 0.2]
export const scaleNames = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950']

export function buildScale(hue: number, chroma: number) {
  return scaleLightness.map((l, index) => {
    const taper = 1 - Math.abs(l - 0.6) * 0.9
    const { rgb, clipped } = oklchToRgb(l, chroma * Math.max(0.25, taper), hue)
    return { name: scaleNames[index], l, hex: toHex(rgb), rgb, clipped }
  })
}
