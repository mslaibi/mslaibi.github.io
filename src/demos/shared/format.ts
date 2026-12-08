export const formatNumber = (value: number) => new Intl.NumberFormat('en-CA').format(Math.round(value))

export const formatCurrency = (value: number, digits = 0) =>
  new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)

export const formatPercent = (value: number, digits = 1) =>
  new Intl.NumberFormat('en-CA', { style: 'percent', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)

export const formatDuration = (ms: number) => {
  const seconds = Math.max(0, Math.round(ms / 1000))
  const minutes = Math.floor(seconds / 60)
  return minutes ? `${minutes}m ${String(seconds % 60).padStart(2, '0')}s` : `${seconds}s`
}
