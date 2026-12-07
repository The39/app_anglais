import { daysBetween } from '../domain/dates.ts'
import { formatDate, formatDelay } from '../format.ts'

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
    <section className="card summary">
      <h2>{title}</h2>
      {nextDueDate && (
        <p>{`Prochaine révision : ${formatDelay(daysBetween(today, nextDueDate))} (${formatDate(nextDueDate)}).`}</p>
      )}
    </section>
  )
}
