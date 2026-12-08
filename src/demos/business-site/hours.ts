export type Hours = { open: number; close: number } | null

export const weeklyHours: Hours[] = [
  null,
  { open: 9, close: 18 },
  { open: 9, close: 18 },
  { open: 9, close: 18 },
  { open: 9, close: 20 },
  { open: 9, close: 18 },
  { open: 10, close: 16 },
]

export const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const formatHour = (hour: number) => {
  const suffix = hour >= 12 ? 'pm' : 'am'
  const display = hour % 12 === 0 ? 12 : hour % 12
  return `${display} ${suffix}`
}

export function openStatus(now: Date, hours: Hours[] = weeklyHours) {
  const day = now.getDay()
  const time = now.getHours() + now.getMinutes() / 60
  const today = hours[day]
  if (today && time >= today.open && time < today.close) return { open: true, label: `Open now, until ${formatHour(today.close)}` }
  for (let offset = 0; offset < 8; offset++) {
    const index = (day + offset) % 7
    const slot = hours[index]
    if (!slot) continue
    if (offset === 0 && time >= slot.open) continue
    const when = offset === 0 ? 'today' : offset === 1 ? 'tomorrow' : dayNames[index]
    return { open: false, label: `Closed, opens ${when} at ${formatHour(slot.open)}` }
  }
  return { open: false, label: 'Closed' }
}
