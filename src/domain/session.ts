import { phraseKey, type Phrase } from './phrase.ts'
import type { ProgressMap } from './progress.ts'

export type SessionPlan = {
  queue: Phrase[]
  nextDueDate: string | null
}

export function planSession(
  phrases: Phrase[],
  progress: ProgressMap,
  today: string,
): SessionPlan {
  const reviews: { phrase: Phrase; dueDate: string }[] = []
  const newPhrases: Phrase[] = []
  let nextDueDate: string | null = null

  for (const phrase of phrases) {
    const card = progress[phraseKey(phrase.french)]
    if (!card) {
      newPhrases.push(phrase)
    } else if (card.dueDate <= today) {
      reviews.push({ phrase, dueDate: card.dueDate })
    } else if (nextDueDate === null || card.dueDate < nextDueDate) {
      nextDueDate = card.dueDate
    }
  }

  // Les dates ISO se comparent comme des chaînes ; le tri est stable, l'ordre du document départage.
  reviews.sort((a, b) => a.dueDate.localeCompare(b.dueDate))

  return {
    queue: [...reviews.map(({ phrase }) => phrase), ...newPhrases],
    nextDueDate,
  }
}
