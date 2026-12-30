/** The day on the user's clock, `YYYY-MM-DD`. */
export function localDay(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** "Hôm nay", "Hôm qua" or `dd/MM`. */
export function dayLabel(day: string, now = new Date()): string {
  if (day === localDay(now)) return 'Hôm nay'
  if (day === localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return 'Hôm qua'
  const [, month, date] = day.split('-')
  return `${date}/${month}`
}
