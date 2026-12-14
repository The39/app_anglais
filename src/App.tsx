import { useState } from 'react'
import DeckImport from './components/DeckImport.tsx'
import PhraseCatalogue from './components/PhraseCatalogue.tsx'
import SessionSummary from './components/SessionSummary.tsx'
import StudyCard from './components/StudyCard.tsx'
import defaultSeedPhrases from './data/phrases.json'
import { toISODate } from './domain/dates.ts'
import { phraseKey, type Phrase } from './domain/phrase.ts'
import { recordReview } from './domain/progress.ts'
import type { Rating } from './domain/scheduling.ts'
import { planSession } from './domain/session.ts'
import type { ParsedDocx } from './docx/parseDocx.ts'
import {
  browserStorage,
  loadState,
  saveState,
  type AppState,
  type StateStorage,
} from './storage/appStorage.ts'

type AppProps = {
  now?: () => Date
  seedPhrases?: Phrase[]
  storage?: StateStorage | null
}

export default function App({
  now = () => new Date(),
  seedPhrases = defaultSeedPhrases,
  storage = browserStorage(),
}: AppProps) {
  const today = toISODate(now())
  const [saved] = useState(() => loadState(storage))
  const [importedPhrases, setImportedPhrases] = useState(saved.phrases)
  const [progress, setProgress] = useState(saved.progress)
  const deck = importedPhrases ?? seedPhrases
  const [{ queue }, setPlan] = useState(() =>
    planSession(deck, progress, today),
  )
  const [position, setPosition] = useState(0)
  const [saveFailed, setSaveFailed] = useState(storage === null)

  function persist(state: AppState) {
    setSaveFailed(!saveState(storage, state))
  }

  function handleRate(rating: Rating) {
    const nextProgress = recordReview(progress, queue[position], rating, today)
    setProgress(nextProgress)
    persist({ phrases: importedPhrases, progress: nextProgress })
    setPosition(position + 1)
  }

  // Replanifie avec la progression déjà enregistrée : les phrases notées aujourd'hui ne reviennent pas.
  function handleImport({ phrases }: ParsedDocx): number {
    const knownKeys = new Set(deck.map(({ french }) => phraseKey(french)))
    const addedCount = phrases.filter(
      ({ french }) => !knownKeys.has(phraseKey(french)),
    ).length
    const merged = new Map(
      deck.map((phrase) => [phraseKey(phrase.french), phrase]),
    )
    for (const phrase of phrases) merged.set(phraseKey(phrase.french), phrase)
    const nextPhrases = [...merged.values()]
    setImportedPhrases(nextPhrases)
    setPlan(planSession(nextPhrases, progress, today))
    setPosition(0)
    persist({ phrases: nextPhrases, progress })
    return addedCount
  }

  function handleAddPhrases(phrases: Phrase[]) {
    const nextPhrases = [...deck, ...phrases]
    setImportedPhrases(nextPhrases)
    setPlan(planSession(nextPhrases, progress, today))
    setPosition(0)
    persist({ phrases: nextPhrases, progress })
  }

  return (
    <>
      <header className="app-header">
        <h1>Anglais</h1>
      </header>
      <main>
        {saveFailed && (
          <p role="alert" className="banner">
            Impossible d’enregistrer la progression et les phrases : les
            modifications seront perdues à la fermeture de cette page.
          </p>
        )}
        {position >= queue.length ? (
          <SessionSummary
            title={
              queue.length === 0
                ? 'Rien à réviser aujourd’hui'
                : 'Séance terminée'
            }
            today={today}
            nextDueDate={planSession(deck, progress, today).nextDueDate}
          />
        ) : (
          <>
            <div className="session-progress">
              <p>{`Phrase ${position + 1} sur ${queue.length}`}</p>
              <progress
                aria-label="Avancement de la séance"
                value={position}
                max={queue.length}
              />
            </div>
            <StudyCard
              key={`${position}:${phraseKey(queue[position].french)}`}
              phrase={queue[position]}
              today={today}
              previousIntervalDays={
                progress[phraseKey(queue[position].french)]?.intervalDays ?? 0
              }
              onRate={handleRate}
            />
          </>
        )}
      </main>
      <footer className="app-footer">
        <DeckImport onImport={handleImport} />
        <PhraseCatalogue deck={deck} onAdd={handleAddPhrases} />
      </footer>
    </>
  )
}
