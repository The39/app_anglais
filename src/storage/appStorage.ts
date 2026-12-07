import type { Phrase } from '../domain/phrase.ts'
import type { CardProgress, ProgressMap } from '../domain/progress.ts'

const STORAGE_KEY = 'anglais-react:v1'

export type StateStorage = Pick<Storage, 'getItem' | 'setItem'>

export type AppState = {
  // null tant qu'aucun fichier Word n'a été importé : le paquet livré avec l'application sert alors de base.
  phrases: Phrase[] | null
  progress: ProgressMap
}

const freshState = (): AppState => ({ phrases: null, progress: {} })

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isPhrase = (value: unknown): value is Phrase =>
  isRecord(value) &&
  typeof value.french === 'string' &&
  typeof value.english === 'string'

const isCardProgress = (value: unknown): value is CardProgress =>
  isRecord(value) &&
  typeof value.intervalDays === 'number' &&
  typeof value.dueDate === 'string' &&
  Array.isArray(value.history)

function parseState(raw: string): AppState | null {
  const data: unknown = JSON.parse(raw)
  if (!isRecord(data)) return null
  const { phrases = null, progress } = data
  const phrasesAreValid =
    phrases === null || (Array.isArray(phrases) && phrases.every(isPhrase))
  const progressIsValid =
    isRecord(progress) && Object.values(progress).every(isCardProgress)
  return phrasesAreValid && progressIsValid
    ? ({ phrases, progress } as AppState)
    : null
}

export function browserStorage(): StateStorage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function loadState(storage: StateStorage | null): AppState {
  try {
    const raw = storage?.getItem(STORAGE_KEY)
    return (raw && parseState(raw)) || freshState()
  } catch {
    // JSON illisible ou stockage inaccessible : on repart de zéro.
    return freshState()
  }
}

export function saveState(
  storage: StateStorage | null,
  state: AppState,
): boolean {
  try {
    if (!storage) return false
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    // Quota dépassé ou stockage bloqué par le navigateur.
    return false
  }
}
