// Dates calendaires 'AAAA-MM-JJ' : l'arithmétique passe par UTC pour ignorer fuseau et changement d'heure.
export function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10)
}

// Jour calendaire local de l'utilisateur, pas le jour UTC.
export function toISODate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function daysBetween(from: string, to: string): number {
  const utcDay = (isoDate: string) => {
    const [year, month, day] = isoDate.split('-').map(Number)
    return Date.UTC(year, month - 1, day)
  }
  return (utcDay(to) - utcDay(from)) / 86_400_000
}
