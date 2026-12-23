import { addDays } from './dates.ts'

export type Rating = 'easy' | 'medium' | 'hard'

export type Review = {
  intervalDays: number
  dueDate: string
}

const STEPS_DAYS = [1, 3, 7, 14, 30, 60, 90]

// La réponse donne le niveau de connaissance, qui borne l'intervalle : répéter la même réponse
// parcourt les révisions conseillées pour ce niveau. 0 jour : la phrase est reposée en fin de
// séance, à la place des « 10 minutes après l'apprentissage » d'une nouvelle phrase.
const LEVEL_BOUNDS_DAYS: Record<Rating, { min: number; max: number }> = {
  hard: { min: 0, max: 0 }, // Nouvelle phrase
  medium: { min: 1, max: 14 }, // Déjà un peu connue
  easy: { min: 7, max: 90 }, // Bien maîtrisée
}

function nextIntervalDays(
  rating: Rating,
  previousIntervalDays: number,
): number {
  const { min, max } = LEVEL_BOUNDS_DAYS[rating]
  // « Le cran au-dessus » plutôt qu'une recherche exacte : les intervalles de l'ancien planning
  // (28 et 56 jours) passent ainsi au cran supérieur.
  const nextStep =
    STEPS_DAYS.find((days) => days > previousIntervalDays) ??
    STEPS_DAYS[STEPS_DAYS.length - 1]
  return Math.min(max, Math.max(min, nextStep))
}

export function nextReview(
  rating: Rating,
  today: string,
  previousIntervalDays = 0,
): Review {
  const intervalDays = nextIntervalDays(rating, previousIntervalDays)
  return { intervalDays, dueDate: addDays(today, intervalDays) }
}
