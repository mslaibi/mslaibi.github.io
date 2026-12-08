import { useMemo, useRef, useState } from 'react'
import { copyText } from '../../components/CopyButton'
import { contrastRatio, parseHex } from '../dev-toolkit/tools'
import { mulberry32 } from '../shared/rng'
import { buildScale } from './color'
import styles from './DesignGallery.module.css'

function TypeSpecimen() {
  const [weight, setWeight] = useState(420)
  const [width, setWidth] = useState(112)
  const [text, setText] = useState('Quiet interfaces, sharp ideas')
  return (
    <div className={styles.study}>
      <div className={styles.controls}>
        <label>
          <span>Weight {weight}</span>
          <input type="range" min={200} max={900} step={10} value={weight} onChange={(event) => setWeight(Number(event.target.value))} />
        </label>
        <label>
          <span>Width {width}%</span>
          <input type="range" min={75} max={125} step={1} value={width} onChange={(event) => setWidth(Number(event.target.value))} />
        </label>
        <label className={styles.grow}>
          <span>Sample text</span>
          <input value={text} maxLength={60} onChange={(event) => setText(event.target.value)} />
        </label>
      </div>
      <div className={styles.specimen} style={{ fontWeight: weight, fontStretch: `${width}%` }}>
        <p className={styles.specimenHero}>{text || 'Type something'}</p>
        <p className={styles.glyphs}>ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789 &amp;?!@#%</p>
        <ul role="list" className={styles.waterfall}>
          {[48, 32, 22, 16, 12].map((size) => (
            <li key={size}>
              <span className={styles.size}>{size}px</span>
              <span style={{ fontSize: size }}>{text || 'Type something'}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className={styles.caption}>Mona Sans, a variable typeface with weight and width axes. Both axes interpolate continuously, so every value is a real instance.</p>
    </div>
  )
}

const palettes = [
  { name: 'Harbour', bg: '#e9ebe6', ink: '#17202a', colors: ['#2d44c2', '#17202a', '#c9cec6', '#7f8fd6'] },
  { name: 'Ember', bg: '#1b1d22', ink: '#f1efe9', colors: ['#e1583c', '#f1efe9', '#5b5f6b', '#f2b440'] },
  { name: 'Moss', bg: '#eef0e6', ink: '#1f2b22', colors: ['#2f6b4f', '#1f2b22', '#c7d3b8', '#d9a441'] },
  { name: 'Signal', bg: '#f3f1ee', ink: '#111827', colors: ['#111827', '#e63b2e', '#2c5ce6', '#d8d4cc'] },
]

type Shape = { kind: 'circle' | 'quarter' | 'half' | 'rect' | 'line'; x: number; y: number; size: number; rotate: number; color: string }

function generatePoster(seed: number) {
  const random = mulberry32(seed)
  const palette = palettes[Math.floor(random() * palettes.length)]
  const cols = 4
  const rows = 5
  const cell = 120
  const shapes: Shape[] = []
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      const roll = random()
      if (roll < 0.22) continue
      const kind: Shape['kind'] = roll < 0.42 ? 'quarter' : roll < 0.6 ? 'half' : roll < 0.74 ? 'circle' : roll < 0.9 ? 'rect' : 'line'
      shapes.push({
        kind,
        x: 60 + col * cell,
        y: 60 + row * cell,
        size: cell,
        rotate: Math.floor(random() * 4) * 90,
        color: palette.colors[Math.floor(random() * palette.colors.length)],
      })
    }
  return { palette, shapes }
}

function ShapeEl({ shape }: { shape: Shape }) {
  const { x, y, size, rotate, color } = shape
  const cx = x + size / 2
  const cy = y + size / 2
  const transform = `rotate(${rotate} ${cx} ${cy})`
  switch (shape.kind) {
    case 'circle':
      return <circle cx={cx} cy={cy} r={size / 2 - 4} fill={color} />
    case 'quarter':
      return <path d={`M ${x} ${y} L ${x + size} ${y} A ${size} ${size} 0 0 1 ${x} ${y + size} Z`} fill={color} transform={transform} />
    case 'half':
      return <path d={`M ${x} ${cy} A ${size / 2} ${size / 2} 0 0 1 ${x + size} ${cy} Z`} fill={color} transform={transform} />
    case 'rect':
      return <rect x={x} y={y + size / 4} width={size} height={size / 2} fill={color} transform={transform} />
    case 'line':
      return <rect x={x} y={cy - 3} width={size} height={6} fill={color} transform={transform} />
  }
}

function Poster() {
  const [seed, setSeed] = useState(2026)
  const [title, setTitle] = useState('Signal')
  const svgRef = useRef<SVGSVGElement>(null)
  const poster = useMemo(() => generatePoster(seed), [seed])

  const download = () => {
    const svg = svgRef.current
    if (!svg) return
    const markup = new XMLSerializer().serializeToString(svg)
    const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${markup}`], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `poster-${seed}.svg`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className={`${styles.study} ${styles.posterStudy}`}>
      <div className={styles.posterFrame}>
        <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" className={styles.poster} role="img" aria-label={`Generative poster, seed ${seed}, ${poster.palette.name} palette`}>
          <rect width="600" height="800" fill={poster.palette.bg} />
          <g key={seed} className={styles.shapes}>
            {poster.shapes.map((shape, index) => (
              <ShapeEl key={index} shape={shape} />
            ))}
          </g>
          <text x="60" y="728" fill={poster.palette.ink} fontFamily="Mona Sans, sans-serif" fontSize="64" fontWeight="300" style={{ fontStretch: '125%' }} letterSpacing="-2">
            {title}
          </text>
          <text x="540" y="728" fill={poster.palette.ink} fontFamily="Mona Sans, sans-serif" fontSize="14" textAnchor="end">
            No. {seed}
          </text>
        </svg>
      </div>
      <div className={styles.posterControls}>
        <label>
          <span>Seed</span>
          <input type="number" value={seed} onChange={(event) => setSeed(Math.max(0, Math.floor(Number(event.target.value) || 0)))} />
        </label>
        <label>
          <span>Title</span>
          <input value={title} maxLength={14} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <div className={styles.buttons}>
          <button type="button" className={styles.primary} onClick={() => setSeed(Math.floor(Math.random() * 100000))}>
            New composition
          </button>
          <button type="button" className={styles.secondary} onClick={download}>
            Download SVG
          </button>
        </div>
        <p className={styles.caption}>
          A 4 × 5 grid where each cell may hold a quarter circle, half circle, circle, bar or line, in one of four palettes. The same seed always produces the
          same poster. Palette: {poster.palette.name}.
        </p>
      </div>
    </div>
  )
}

function ColourScales() {
  const [hue, setHue] = useState(265)
  const [chroma, setChroma] = useState(0.16)
  const [copied, setCopied] = useState('')
  const scale = useMemo(() => buildScale(hue, chroma), [hue, chroma])
  const white = parseHex('#ffffff')!
  const black = parseHex('#000000')!
  return (
    <div className={styles.study}>
      <div className={styles.controls}>
        <label>
          <span>Hue {hue}°</span>
          <input type="range" min={0} max={359} value={hue} onChange={(event) => setHue(Number(event.target.value))} />
        </label>
        <label>
          <span>Chroma {chroma.toFixed(2)}</span>
          <input type="range" min={0} max={0.3} step={0.01} value={chroma} onChange={(event) => setChroma(Number(event.target.value))} />
        </label>
        <p className={styles.hint} role="status">
          {copied}
        </p>
      </div>
      <ol role="list" className={styles.scale}>
        {scale.map((step) => {
          const onWhite = contrastRatio(step.rgb, white)
          const onBlack = contrastRatio(step.rgb, black)
          const textColor = onWhite > onBlack ? '#ffffff' : '#000000'
          return (
            <li key={step.name}>
              <button
                type="button"
                className={styles.swatch}
                style={{ background: step.hex, color: textColor }}
                onClick={async () => setCopied((await copyText(step.hex)) ? `Copied ${step.hex}` : 'Copy failed')}
                aria-label={`Step ${step.name}, ${step.hex}. Contrast ${Math.max(onWhite, onBlack).toFixed(1)} to 1 with ${textColor === '#ffffff' ? 'white' : 'black'} text. Copy hex.`}
              >
                <span className={styles.stepName}>{step.name}</span>
                <span className={styles.stepHex}>{step.hex}</span>
                <span className={styles.stepRatio}>
                  {Math.max(onWhite, onBlack).toFixed(1)}:1 {Math.max(onWhite, onBlack) >= 4.5 ? 'AA' : ''}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      <p className={styles.caption}>
        Eleven steps at fixed OKLCH lightness, so equal steps look equally far apart. Chroma tapers at the extremes and is reduced automatically where a colour
        falls outside sRGB. Each swatch shows the better of black or white text and its WCAG ratio. Click a swatch to copy its hex value.
      </p>
    </div>
  )
}

const curves = [
  { name: 'Linear', value: 'linear', points: [0, 0, 1, 1] },
  { name: 'CSS ease', value: 'ease', points: [0.25, 0.1, 0.25, 1] },
  { name: 'Strong ease-out', value: 'cubic-bezier(0.23, 1, 0.32, 1)', points: [0.23, 1, 0.32, 1] },
  { name: 'Strong ease-in-out', value: 'cubic-bezier(0.77, 0, 0.175, 1)', points: [0.77, 0, 0.175, 1] },
  { name: 'Ease-in (avoid for UI)', value: 'cubic-bezier(0.55, 0, 1, 0.45)', points: [0.55, 0, 1, 0.45] },
]

function EasingStudy() {
  const [played, setPlayed] = useState(false)
  const [duration, setDuration] = useState(800)
  return (
    <div className={styles.study}>
      <div className={styles.controls}>
        <label>
          <span>Duration {duration} ms</span>
          <input type="range" min={200} max={1600} step={50} value={duration} onChange={(event) => setDuration(Number(event.target.value))} />
        </label>
        <div className={styles.buttons}>
          <button type="button" className={styles.primary} onClick={() => setPlayed((value) => !value)}>
            {played ? 'Play back' : 'Play'}
          </button>
        </div>
      </div>
      <ul role="list" className={styles.tracks}>
        {curves.map((curve) => {
          const [x1, y1, x2, y2] = curve.points
          return (
            <li key={curve.name}>
              <svg viewBox="-4 -4 48 48" className={styles.curve} aria-hidden="true">
                <rect x="0" y="0" width="40" height="40" className={styles.curveBox} />
                <path d={`M 0 40 C ${x1 * 40} ${40 - y1 * 40}, ${x2 * 40} ${40 - y2 * 40}, 40 0`} className={styles.curveLine} />
              </svg>
              <div className={styles.trackBody}>
                <p className={styles.trackName}>
                  {curve.name} <code>{curve.value}</code>
                </p>
                <div className={styles.track}>
                  <span className={styles.ball} data-played={played || undefined} style={{ transitionTimingFunction: curve.value, transitionDuration: `${duration}ms` }} />
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <p className={styles.caption}>
        All five move the same distance in the same time. Strong ease-out starts fast, so an interface feels like it responds immediately. Ease-in starts slow,
        which reads as lag. If your system prefers reduced motion, the dots jump instead of gliding; the curves still show the difference.
      </p>
    </div>
  )
}

const studies = [
  { id: 'type', name: 'Type specimen', Component: TypeSpecimen },
  { id: 'poster', name: 'Generative poster', Component: Poster },
  { id: 'colour', name: 'Colour scales', Component: ColourScales },
  { id: 'easing', name: 'Easing study', Component: EasingStudy },
]

export default function DesignGallery() {
  const [active, setActive] = useState('poster')
  const study = studies.find((item) => item.id === active)!
  return (
    <div className={styles.app}>
      <div className={styles.tabs} role="tablist" aria-label="Design studies">
        {studies.map((item, index) => (
          <button
            key={item.id}
            id={`study-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={item.id === active}
            aria-controls="study-panel"
            tabIndex={item.id === active ? 0 : -1}
            onClick={() => setActive(item.id)}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
              const next = studies[(index + (event.key === 'ArrowRight' ? 1 : studies.length - 1)) % studies.length]
              setActive(next.id)
              document.getElementById(`study-tab-${next.id}`)?.focus()
            }}
          >
            {item.name}
          </button>
        ))}
      </div>
      <section id="study-panel" role="tabpanel" aria-labelledby={`study-tab-${active}`} className={styles.panel}>
        <h3 className="visually-hidden">{study.name}</h3>
        <study.Component />
      </section>
    </div>
  )
}
