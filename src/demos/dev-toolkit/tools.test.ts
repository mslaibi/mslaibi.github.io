import { describe, expect, it } from 'vitest'
import { locateJsonError, base64Decode, base64Encode, contrastRatio, decodeJwt, formatJson, hashText, parseHex, parseTimestamp, testRegex, urlDecode } from './tools'

describe('developer toolkit', () => {
  it('formats and minifies JSON', () => {
    expect(formatJson('{"a":1,"b":[1,2]}')).toEqual({ ok: true, value: '{\n  "a": 1,\n  "b": [\n    1,\n    2\n  ]\n}' })
    expect(formatJson('{ "a": 1 }', 'minify')).toEqual({ ok: true, value: '{"a":1}' })
  })

  it('locates JSON errors', () => {
    const result = formatJson('{\n  "a": 1,\n  "b": }')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toBe('Invalid JSON at line 3, column 8: unexpected “}”.')
    const unterminated = formatJson('[1, 2')
    if (!unterminated.ok) expect(unterminated.error).toMatch(/end of the input/)
    expect(locateJsonError('{"a": [1, 2, {"b": "c\\n"}], "d": -1.5e3, "e": null}')).toBe(-1)
  })

  it('round-trips Unicode through Base64 and Base64URL', () => {
    const text = 'Windsor → Détroit ✓'
    expect(base64Decode(base64Encode(text))).toEqual({ ok: true, value: text })
    const urlSafe = base64Encode(text, true)
    expect(urlSafe).not.toMatch(/[+/=]/)
    expect(base64Decode(urlSafe)).toEqual({ ok: true, value: text })
    expect(base64Decode('not base64!').ok).toBe(false)
  })

  it('decodes URL encoding and rejects broken sequences', () => {
    expect(urlDecode('a%20b+c')).toEqual({ ok: true, value: 'a b c' })
    expect(urlDecode('%E0%A4%A').ok).toBe(false)
  })

  it('decodes a JWT without verifying it', () => {
    const header = base64Encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }), true)
    const payload = base64Encode(JSON.stringify({ sub: '42', exp: 1893456000 }), true)
    const result = decodeJwt(`${header}.${payload}.signature`)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.payload.sub).toBe('42')
      expect(result.value.expires?.toISOString()).toBe('2030-01-01T00:00:00.000Z')
    }
    expect(decodeJwt('one.two').ok).toBe(false)
  })

  it('hashes with SubtleCrypto', async () => {
    expect(await hashText('abc', 'SHA-256')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })

  it('finds regex matches with groups and reports bad patterns', () => {
    const result = testRegex('(\\d+)-(\\d+)', '', 'a 10-20 b 3-4')
    expect(result).toEqual({ ok: true, value: [{ index: 2, text: '10-20', groups: ['10', '20'] }, { index: 10, text: '3-4', groups: ['3', '4'] }] })
    expect(testRegex('(', '', 'x').ok).toBe(false)
  })

  it('reads seconds, milliseconds and ISO dates', () => {
    const seconds = parseTimestamp('1700000000')
    const ms = parseTimestamp('1700000000000')
    expect(seconds.ok && ms.ok && seconds.value.getTime() === ms.value.getTime()).toBe(true)
    expect(parseTimestamp('nonsense').ok).toBe(false)
  })

  it('computes WCAG contrast', () => {
    expect(contrastRatio(parseHex('#000')!, parseHex('#fff')!)).toBeCloseTo(21, 5)
    expect(contrastRatio(parseHex('#777777')!, parseHex('#ffffff')!)).toBeCloseTo(4.48, 2)
    expect(parseHex('#12345')).toBeNull()
  })
})
