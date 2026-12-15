import { daysBetween } from '../domain/dates.ts'
import { formatDate, formatDelay } from '../format.ts'
import Icon from './Icon.tsx'

type SessionSummaryProps = {
  title: string
  today: string
  nextDueDate: string | null
}

export default function SessionSummary({
  title,
  today,
  nextDueDate,
}: SessionSummaryProps) {
  return (
    <section className="panel summary">
      <span className="summary-mark">
        <Icon name="check" />
      </span>
      <p className="eyebrow">Bilan de révision</p>
      <h2>{title}</h2>
      {nextDueDate && (
        <p>{`Prochaine révision : ${formatDelay(daysBetween(today, nextDueDate))} (${formatDate(nextDueDate)}).`}</p>
      )}
    </section>
  )
}
