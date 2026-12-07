import { phraseKey, type Phrase } from './phrase.ts'
import { nextReview, type Rating } from './scheduling.ts'

export type ReviewEntry = {
  date: string
  rating: Rating
}

export type CardProgress = {
  intervalDays: number
  dueDate: string
  history: ReviewEntry[]
}

// Indexée par phraseKey(phrase.french).
export type ProgressMap = Record<string, CardProgress>

export function recordReview(
  progress: ProgressMap,
  phrase: Phrase,
  rating: Rating,
  today: string,
): ProgressMap {
  const key = phraseKey(phrase.french)
  const previous = progress[key]
  const { intervalDays, dueDate } = nextReview(
    rating,
    today,
    previous?.intervalDays,
  )

  return {
    ...progress,
    [key]: {
      intervalDays,
      dueDate,
      history: [...(previous?.history ?? []), { date: today, rating }],
    },
  }
}
