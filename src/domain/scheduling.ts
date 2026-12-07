import { addDays } from './dates.ts'

export type Rating = 'easy' | 'medium' | 'hard'

export type Review = {
  intervalDays: number
  dueDate: string
}

const HARD_DAYS = 1
const MEDIUM_DAYS = 3
const EASY_FIRST_DAYS = 7
const EASY_MAX_DAYS = 90

function nextIntervalDays(
  rating: Rating,
  previousIntervalDays: number,
): number {
  switch (rating) {
    case 'hard':
      return HARD_DAYS
    case 'medium':
      return MEDIUM_DAYS
    case 'easy':
      return Math.min(
        EASY_MAX_DAYS,
        Math.max(EASY_FIRST_DAYS, previousIntervalDays * 2),
      )
  }
}

export function nextReview(
  rating: Rating,
  today: string,
  previousIntervalDays = 0,
): Review {
  const intervalDays = nextIntervalDays(rating, previousIntervalDays)
  return { intervalDays, dueDate: addDays(today, intervalDays) }
}
