import portrait from '../content/portrait.json'

type Props = { className?: string; sizes: string; eager?: boolean }

export const hasPortrait = portrait.available

export function Portrait({ className, sizes, eager = false }: Props) {
  if (!portrait.available) return null
  const base = '/images/portrait'
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={`${base}-600.avif 600w, ${base}-1200.avif 1200w`} sizes={sizes} />
      <source type="image/webp" srcSet={`${base}-600.webp 600w, ${base}-1200.webp 1200w`} sizes={sizes} />
      <img
        src={`${base}-1200.jpg`}
        alt={portrait.alt}
        width={portrait.width}
        height={portrait.height}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={eager ? 'high' : 'auto'}
      />
    </picture>
  )
}
