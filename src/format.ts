export function formatDelay(days: number): string {
  if (days === 0) return 'en fin de séance'
  return days === 1 ? 'demain' : `dans ${days} jours`
}

export function describeImport(
  total: number,
  added: number,
  skippedRows: number,
): string {
  const imported =
    total === 1 ? '1 phrase importée' : `${total} phrases importées`
  const novelty =
    added === 0
      ? 'aucune nouvelle'
      : added === 1
        ? 'dont 1 nouvelle'
        : `dont ${added} nouvelles`
  const skipped =
    skippedRows > 0
      ? ` Lignes ignorées (incomplètes ou en double) : ${skippedRows}.`
      : ''
  return `${imported}, ${novelty}.${skipped}`
}

export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(year, month - 1, day))
}
