import { useEffect, useId, useMemo, useState, type ReactNode } from 'react'
import { copyText } from '../../components/CopyButton'
import {
  base64Decode,
  base64Encode,
  contrastRatio,
  decodeJwt,
  formatJson,
  hashText,
  parseHex,
  parseTimestamp,
  testRegex,
  urlDecode,
  wcagRatings,
  type HashAlgorithm,
} from './tools'
import styles from './DevToolkit.module.css'

function CopyResult({ text }: { text: string }) {
  const [state, setState] = useState('')
  return (
    <span className={styles.copyWrap}>
      <button
        type="button"
        className={styles.small}
        disabled={!text}
        onClick={async () => {
          setState((await copyText(text)) ? 'Copied' : 'Copy failed')
          window.setTimeout(() => setState(''), 1800)
        }}
      >
        Copy
      </button>
      <span role="status" className={styles.copied}>
        {state}
      </span>
    </span>
  )
}

function Area({ label, value, onChange, rows = 8, readOnly = false, mono = true }: { label: string; value: string; onChange?: (value: string) => void; rows?: number; readOnly?: boolean; mono?: boolean }) {
  const id = useId()
  return (
    <div className={styles.areaField}>
      <div className={styles.areaHead}>
        <label htmlFor={id}>{label}</label>
        {readOnly && <CopyResult text={value} />}
      </div>
      <textarea
        id={id}
        className={styles.area}
        data-mono={mono || undefined}
        rows={rows}
        value={value}
        readOnly={readOnly}
        spellCheck={false}
        onChange={(event) => onChange?.(event.target.value)}
      />
    </div>
  )
}

const ErrorLine = ({ children }: { children: ReactNode }) => (
  <p className={styles.error} role="alert">
    {children}
  </p>
)

function JsonTool() {
  const [input, setInput] = useState('{"project":"Developer Toolkit","tools":7,"local":true,"tags":["json","base64","jwt"]}')
  const [indent, setIndent] = useState<'2' | '4' | 'minify'>('2')
  const result = formatJson(input, indent === 'minify' ? 'minify' : Number(indent))
  return (
    <>
      <div className={styles.options}>
        <label>
          Output
          <select value={indent} onChange={(event) => setIndent(event.target.value as typeof indent)}>
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
            <option value="minify">Minified</option>
          </select>
        </label>
        {result.ok && <span className={styles.ok}>Valid JSON</span>}
      </div>
      <div className={styles.split}>
        <Area label="Input" value={input} onChange={setInput} />
        <Area label="Formatted" value={result.ok ? result.value : ''} readOnly />
      </div>
      {!result.ok && <ErrorLine>{result.error}</ErrorLine>}
    </>
  )
}

function EncodeTool() {
  const [mode, setMode] = useState<'b64-encode' | 'b64-decode' | 'url-encode' | 'url-decode'>('b64-encode')
  const [input, setInput] = useState('Hello from Windsor, Ontario ✓')
  const result = useMemo(() => {
    switch (mode) {
      case 'b64-encode':
        return { ok: true as const, value: base64Encode(input) }
      case 'b64-decode':
        return base64Decode(input)
      case 'url-encode':
        return { ok: true as const, value: encodeURIComponent(input) }
      case 'url-decode':
        return urlDecode(input)
    }
  }, [mode, input])
  return (
    <>
      <div className={styles.options}>
        <label>
          Operation
          <select value={mode} onChange={(event) => setMode(event.target.value as typeof mode)}>
            <option value="b64-encode">Base64 encode</option>
            <option value="b64-decode">Base64 decode (standard or URL-safe)</option>
            <option value="url-encode">URL encode</option>
            <option value="url-decode">URL decode</option>
          </select>
        </label>
        <button
          type="button"
          className={styles.small}
          disabled={!result.ok}
          onClick={() => {
            if (!result.ok) return
            setInput(result.value)
            setMode((current) => ({ 'b64-encode': 'b64-decode', 'b64-decode': 'b64-encode', 'url-encode': 'url-decode', 'url-decode': 'url-encode' })[current] as typeof mode)
          }}
        >
          Swap direction
        </button>
      </div>
      <div className={styles.split}>
        <Area label="Input" value={input} onChange={setInput} />
        <Area label="Output" value={result.ok ? result.value : ''} readOnly />
      </div>
      {!result.ok && <ErrorLine>{result.error}</ErrorLine>}
    </>
  )
}

const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJkZW1vLXVzZXIiLCJuYW1lIjoiRXhhbXBsZSBVc2VyIiwicm9sZSI6ImVkaXRvciIsImlhdCI6MTc2NzIyNTYwMCwiZXhwIjoxNzk4NzYxNjAwfQ.c2lnbmF0dXJlLW5vdC12ZXJpZmllZA'

function JwtTool() {
  const [token, setToken] = useState(SAMPLE_JWT)
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => setNow(Date.now()), [])
  const result = decodeJwt(token)
  return (
    <>
      <p className={styles.notice}>Decoding only. This tool cannot verify the signature, so never trust a token’s contents because it decodes cleanly.</p>
      <Area label="Token" value={token} onChange={setToken} rows={4} />
      {result.ok ? (
        <div className={styles.split}>
          <Area label="Header" value={JSON.stringify(result.value.header, null, 2)} readOnly rows={6} />
          <Area label="Payload" value={JSON.stringify(result.value.payload, null, 2)} readOnly rows={6} />
          <dl className={styles.facts}>
            <div>
              <dt>Issued</dt>
              <dd>{result.value.issued ? result.value.issued.toUTCString() : 'Not set'}</dd>
            </div>
            <div>
              <dt>Expires</dt>
              <dd>
                {result.value.expires ? result.value.expires.toUTCString() : 'Not set'}
                {result.value.expires && now !== null && (result.value.expires.getTime() < now ? ' (expired)' : ' (not yet expired)')}
              </dd>
            </div>
          </dl>
        </div>
      ) : (
        <ErrorLine>{result.error}</ErrorLine>
      )}
    </>
  )
}

function HashTool() {
  const [input, setInput] = useState('The quick brown fox jumps over the lazy dog')
  const [hashes, setHashes] = useState<Record<HashAlgorithm, string>>({ 'SHA-1': '', 'SHA-256': '', 'SHA-512': '' })
  useEffect(() => {
    let cancelled = false
    const algorithms: HashAlgorithm[] = ['SHA-1', 'SHA-256', 'SHA-512']
    Promise.all(algorithms.map((algorithm) => hashText(input, algorithm)))
      .then((values) => {
        if (!cancelled) setHashes({ 'SHA-1': values[0], 'SHA-256': values[1], 'SHA-512': values[2] })
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [input])
  return (
    <>
      <Area label="Text to hash" value={input} onChange={setInput} rows={4} mono={false} />
      <dl className={styles.hashes}>
        {(Object.keys(hashes) as HashAlgorithm[]).map((algorithm) => (
          <div key={algorithm}>
            <dt>
              {algorithm}
              <CopyResult text={hashes[algorithm]} />
            </dt>
            <dd>{hashes[algorithm]}</dd>
          </div>
        ))}
      </dl>
      <p className={styles.hint}>SHA-1 is shown for compatibility checks only. Use SHA-256 or stronger for anything security related.</p>
    </>
  )
}

function RegexTool() {
  const [pattern, setPattern] = useState('(\\w+)@(\\w+)\\.com')
  const [flags, setFlags] = useState('gi')
  const [text, setText] = useState('Contact alex@example.com or sam@studio.com for details. Old address: jo@legacy.org')
  const result = testRegex(pattern, flags, text)
  const highlighted = useMemo(() => {
    if (!result.ok || result.value.length === 0) return [text]
    const parts: ReactNode[] = []
    let cursor = 0
    result.value.forEach((match, index) => {
      if (match.text.length === 0) return
      parts.push(text.slice(cursor, match.index))
      parts.push(<mark key={index}>{match.text}</mark>)
      cursor = match.index + match.text.length
    })
    parts.push(text.slice(cursor))
    return parts
  }, [result, text])
  return (
    <>
      <div className={styles.regexRow}>
        <label className={styles.inline}>
          Pattern
          <input value={pattern} onChange={(event) => setPattern(event.target.value)} spellCheck={false} className={styles.mono} />
        </label>
        <label className={styles.inline}>
          Flags
          <input value={flags} onChange={(event) => setFlags(event.target.value.replace(/[^dgimsuvy]/g, ''))} spellCheck={false} className={styles.mono} size={5} />
        </label>
      </div>
      <Area label="Test text" value={text} onChange={setText} rows={4} mono={false} />
      {result.ok ? (
        <>
          <p className={styles.preview} aria-label="Matches highlighted">
            {highlighted}
          </p>
          <p className={styles.hint} role="status">
            {result.value.length} {result.value.length === 1 ? 'match' : 'matches'}
          </p>
          {result.value.length > 0 && result.value[0].groups.length > 0 && (
            <div className={styles.tableWrap}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Match</th>
                    {result.value[0].groups.map((_, index) => (
                      <th key={index} scope="col">
                        Group {index + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.value.slice(0, 20).map((match, index) => (
                    <tr key={index}>
                      <td>{match.text}</td>
                      {match.groups.map((group, g) => (
                        <td key={g}>{group}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <ErrorLine>{result.error}</ErrorLine>
      )}
    </>
  )
}

function TimeTool() {
  const [input, setInput] = useState('')
  useEffect(() => setInput(String(Math.floor(Date.now() / 1000))), [])
  const result = parseTimestamp(input)
  return (
    <>
      <div className={styles.options}>
        <label className={styles.inline}>
          Timestamp or date
          <input value={input} onChange={(event) => setInput(event.target.value)} className={styles.mono} spellCheck={false} />
        </label>
        <button type="button" className={styles.small} onClick={() => setInput(String(Math.floor(Date.now() / 1000)))}>
          Use now
        </button>
      </div>
      {input && !result.ok && <ErrorLine>{result.error}</ErrorLine>}
      {result.ok && (
        <dl className={styles.facts}>
          {[
            ['Unix seconds', String(Math.floor(result.value.getTime() / 1000))],
            ['Unix milliseconds', String(result.value.getTime())],
            ['ISO 8601 (UTC)', result.value.toISOString()],
            ['Your local time', result.value.toLocaleString('en-CA', { dateStyle: 'full', timeStyle: 'long' })],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>
                {label}
                <CopyResult text={value} />
              </dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  )
}

function ContrastTool() {
  const [fg, setFg] = useState('#17202a')
  const [bg, setBg] = useState('#ecede8')
  const a = parseHex(fg)
  const b = parseHex(bg)
  const ratio = a && b ? contrastRatio(a, b) : null
  const ratings = ratio ? wcagRatings(ratio) : null
  const swatch = (value: string, set: (value: string) => void, label: string) => {
    const valid = parseHex(value)
    return (
      <div className={styles.colorField}>
        <label className={styles.inline}>
          {label}
          <span className={styles.colorRow}>
            <input type="color" value={valid ? `#${value.replace('#', '').length === 3 ? value.replace('#', '').replace(/./g, (c) => c + c) : value.replace('#', '')}` : '#000000'} onChange={(event) => set(event.target.value)} aria-label={`${label} picker`} />
            <input value={value} onChange={(event) => set(event.target.value)} className={styles.mono} aria-invalid={!valid || undefined} />
          </span>
        </label>
      </div>
    )
  }
  return (
    <>
      <div className={styles.options}>
        {swatch(fg, setFg, 'Text colour')}
        {swatch(bg, setBg, 'Background colour')}
      </div>
      {ratio && ratings ? (
        <div className={styles.contrast}>
          <div className={styles.sample} style={{ color: fg, background: bg }}>
            <p className={styles.sampleLarge}>Large text sample</p>
            <p>Body text sample at normal size, to judge readability.</p>
          </div>
          <div>
            <p className={styles.ratio}>{ratio.toFixed(2)}:1</p>
            <ul role="list" className={styles.ratings}>
              {[
                ['AA normal text', ratings.aaNormal],
                ['AA large text', ratings.aaLarge],
                ['AAA normal text', ratings.aaaNormal],
                ['AAA large text', ratings.aaaLarge],
              ].map(([label, pass]) => (
                <li key={String(label)} data-pass={pass || undefined}>
                  {pass ? 'Pass' : 'Fail'}: {label}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <ErrorLine>Enter both colours as hex values, such as #1a2b3c.</ErrorLine>
      )}
    </>
  )
}

const tools = [
  { id: 'json', name: 'JSON formatter', Component: JsonTool },
  { id: 'encode', name: 'Base64 and URL', Component: EncodeTool },
  { id: 'jwt', name: 'JWT decoder', Component: JwtTool },
  { id: 'hash', name: 'Hash generator', Component: HashTool },
  { id: 'regex', name: 'Regex tester', Component: RegexTool },
  { id: 'time', name: 'Timestamps', Component: TimeTool },
  { id: 'contrast', name: 'Contrast checker', Component: ContrastTool },
]

export default function DevToolkit() {
  const [active, setActive] = useState('json')
  const tool = tools.find((item) => item.id === active)!
  const move = (delta: number) => {
    const index = tools.findIndex((item) => item.id === active)
    const next = tools[(index + delta + tools.length) % tools.length]
    setActive(next.id)
    document.getElementById(`tool-tab-${next.id}`)?.focus()
  }
  return (
    <div className={styles.app}>
      <div className={styles.side}>
        <p className={styles.product}>Developer Toolkit</p>
        <p className={styles.hint}>Everything runs in your browser. Nothing is uploaded.</p>
        <div className={styles.tabs} role="tablist" aria-orientation="vertical" aria-label="Tools">
          {tools.map((item) => (
            <button
              key={item.id}
              id={`tool-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={item.id === active}
              aria-controls="tool-panel"
              tabIndex={item.id === active ? 0 : -1}
              onClick={() => setActive(item.id)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
                  event.preventDefault()
                  move(1)
                }
                if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
                  event.preventDefault()
                  move(-1)
                }
              }}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>
      <section id="tool-panel" role="tabpanel" aria-labelledby={`tool-tab-${active}`} className={styles.panel}>
        <h3 className={styles.panelTitle}>{tool.name}</h3>
        <tool.Component key={tool.id} />
      </section>
    </div>
  )
}
