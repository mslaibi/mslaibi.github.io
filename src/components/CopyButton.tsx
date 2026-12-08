import { useEffect, useRef, useState } from 'react'

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    return fallbackCopy(text)
  }
  return fallbackCopy(text)
}

function fallbackCopy(text: string) {
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  area.remove()
  return ok
}

type Props = {
  text: string
  label: string
  copiedLabel?: string
  className?: string
}

export function CopyButton({ text, label, copiedLabel = 'Copied', className }: Props) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const onClick = async () => {
    const ok = await copyText(text)
    setState(ok ? 'copied' : 'failed')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setState('idle'), 2200)
  }

  return (
    <button type="button" className={className} onClick={onClick}>
      <span aria-hidden={state !== 'idle'}>{state === 'idle' ? label : state === 'copied' ? copiedLabel : 'Copy failed'}</span>
      <span className="visually-hidden" role="status" aria-live="polite">
        {state === 'copied' ? `${copiedLabel}: ${text}` : state === 'failed' ? 'Could not copy. Select the text and copy it manually.' : ''}
      </span>
    </button>
  )
}
