export type Result<T> = { ok: true; value: T } | { ok: false; error: string }

export function locateJsonError(input: string): number {
  let i = 0
  const fail = (): never => {
    throw i
  }
  const ws = () => {
    while (i < input.length && ' \t\n\r'.includes(input[i])) i++
  }
  const literal = (word: string) => {
    if (input.startsWith(word, i)) i += word.length
    else fail()
  }
  const string = () => {
    i++
    while (i < input.length && input[i] !== '"') {
      if (input[i] === '\\') {
        i++
        if (input[i] === 'u') {
          if (!/^[0-9a-fA-F]{4}$/.test(input.slice(i + 1, i + 5))) fail()
          i += 4
        } else if (!'"\\/bfnrt'.includes(input[i] ?? '')) fail()
      } else if (input.charCodeAt(i) < 0x20) fail()
      i++
    }
    if (input[i] !== '"') fail()
    i++
  }
  const number = () => {
    const match = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(input.slice(i))
    if (!match) fail()
    i += match![0].length
  }
  const value = (): void => {
    ws()
    const char = input[i]
    if (char === '{') {
      i++
      ws()
      if (input[i] === '}') {
        i++
        return
      }
      for (;;) {
        ws()
        if (input[i] !== '"') fail()
        string()
        ws()
        if (input[i] !== ':') fail()
        i++
        value()
        ws()
        if (input[i] === ',') i++
        else if (input[i] === '}') {
          i++
          return
        } else fail()
      }
    }
    if (char === '[') {
      i++
      ws()
      if (input[i] === ']') {
        i++
        return
      }
      for (;;) {
        value()
        ws()
        if (input[i] === ',') i++
        else if (input[i] === ']') {
          i++
          return
        } else fail()
      }
    }
    if (char === '"') return string()
    if (char === 't') return literal('true')
    if (char === 'f') return literal('false')
    if (char === 'n') return literal('null')
    if (char === '-' || (char >= '0' && char <= '9')) return number()
    fail()
  }
  try {
    value()
    ws()
    return i < input.length ? i : -1
  } catch (position) {
    return position as number
  }
}

export function formatJson(input: string, indent: number | 'minify' = 2): Result<string> {
  if (!input.trim()) return { ok: false, error: 'Paste some JSON to format.' }
  try {
    const parsed = JSON.parse(input)
    return { ok: true, value: indent === 'minify' ? JSON.stringify(parsed) : JSON.stringify(parsed, null, indent) }
  } catch {
    const index = Math.max(0, locateJsonError(input))
    const before = input.slice(0, index)
    const line = before.split('\n').length
    const column = index - before.lastIndexOf('\n')
    const found = index >= input.length ? 'the end of the input' : `“${input[index]}”`
    return { ok: false, error: `Invalid JSON at line ${line}, column ${column}: unexpected ${found}.` }
  }
}

const bytesToBinary = (bytes: Uint8Array) => Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')
const binaryToBytes = (binary: string) => Uint8Array.from(binary, (char) => char.charCodeAt(0))

export function base64Encode(text: string, urlSafe = false) {
  const encoded = btoa(bytesToBinary(new TextEncoder().encode(text)))
  return urlSafe ? encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : encoded
}

export function base64Decode(input: string): Result<string> {
  const cleaned = input.trim().replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/')
  if (!cleaned) return { ok: false, error: 'Paste Base64 text to decode.' }
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) return { ok: false, error: 'This is not valid Base64. Only letters, numbers, +, /, - and _ are allowed.' }
  const padded = cleaned + '='.repeat((4 - (cleaned.length % 4)) % 4)
  try {
    return { ok: true, value: new TextDecoder('utf-8', { fatal: true }).decode(binaryToBytes(atob(padded))) }
  } catch {
    return { ok: false, error: 'Decoded bytes are not valid UTF-8 text.' }
  }
}

export function urlDecode(input: string): Result<string> {
  try {
    return { ok: true, value: decodeURIComponent(input.replace(/\+/g, ' ')) }
  } catch {
    return { ok: false, error: 'This text contains a broken percent-encoding sequence.' }
  }
}

export type DecodedJwt = { header: unknown; payload: Record<string, unknown>; signaturePresent: boolean; expires?: Date; issued?: Date }

export function decodeJwt(token: string): Result<DecodedJwt> {
  const parts = token.trim().split('.')
  if (parts.length !== 3) return { ok: false, error: 'A JWT has three parts separated by dots.' }
  const header = base64Decode(parts[0])
  const payload = base64Decode(parts[1])
  if (!header.ok || !payload.ok) return { ok: false, error: 'The header or payload is not valid Base64URL.' }
  try {
    const parsedPayload = JSON.parse(payload.value) as Record<string, unknown>
    const toDate = (value: unknown) => (typeof value === 'number' ? new Date(value * 1000) : undefined)
    return {
      ok: true,
      value: { header: JSON.parse(header.value), payload: parsedPayload, signaturePresent: parts[2].length > 0, expires: toDate(parsedPayload.exp), issued: toDate(parsedPayload.iat) },
    }
  } catch {
    return { ok: false, error: 'The header or payload is not valid JSON.' }
  }
}

export type HashAlgorithm = 'SHA-1' | 'SHA-256' | 'SHA-512'

export async function hashText(text: string, algorithm: HashAlgorithm) {
  const digest = await crypto.subtle.digest(algorithm, new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export type RegexMatch = { index: number; text: string; groups: string[] }

export function testRegex(pattern: string, flags: string, text: string): Result<RegexMatch[]> {
  if (!pattern) return { ok: true, value: [] }
  let regex: RegExp
  try {
    regex = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g')
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Invalid pattern.' }
  }
  const matches: RegexMatch[] = []
  for (const match of text.matchAll(regex)) {
    matches.push({ index: match.index ?? 0, text: match[0], groups: match.slice(1).map((group) => group ?? '') })
    if (matches.length >= 500) break
  }
  return { ok: true, value: matches }
}

export function parseTimestamp(input: string): Result<Date> {
  const trimmed = input.trim()
  if (!trimmed) return { ok: false, error: 'Enter a Unix timestamp or a date.' }
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const number = Number(trimmed)
    const ms = Math.abs(number) >= 1e11 ? number : number * 1000
    const date = new Date(ms)
    return Number.isNaN(date.getTime()) ? { ok: false, error: 'That number is out of range.' } : { ok: true, value: date }
  }
  const date = new Date(trimmed)
  return Number.isNaN(date.getTime()) ? { ok: false, error: 'Could not read that as a date. Try ISO format, such as 2026-03-14T09:30:00Z.' } : { ok: true, value: date }
}

export function parseHex(hex: string): [number, number, number] | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!match) return null
  const value = match[1].length === 3 ? match[1].replace(/./g, (c) => c + c) : match[1]
  return [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16)) as [number, number, number]
}

export function relativeLuminance([r, g, b]: [number, number, number]) {
  const channel = (value: number) => {
    const c = value / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function contrastRatio(a: [number, number, number], b: [number, number, number]) {
  const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

export const wcagRatings = (ratio: number) => ({
  aaNormal: ratio >= 4.5,
  aaLarge: ratio >= 3,
  aaaNormal: ratio >= 7,
  aaaLarge: ratio >= 4.5,
})
