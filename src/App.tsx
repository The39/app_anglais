import { useState } from 'react'
import DeckImport from './components/DeckImport.tsx'
import Icon from './components/Icon.tsx'
import LondonPostcard from './components/LondonPostcard.tsx'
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
import { formatDate } from './format.ts'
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
    const phrase = queue[position]
    const nextProgress = recordReview(progress, phrase, rating, today)
    setProgress(nextProgress)
    persist({ phrases: importedPhrases, progress: nextProgress })
    if (nextProgress[phraseKey(phrase.french)].dueDate === today)
      setPlan((plan) => ({ ...plan, queue: [...plan.queue, phrase] }))
    setPosition(position + 1)
  }

  // Replanifie avec la progression déjà enregistrée : seules les phrases à revoir aujourd'hui
  // (notées « Pas du tout ») reviennent parmi celles déjà notées.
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
        <div className="masthead page-width">
          <div className="brand">
            <span className="brand-mark">
              <Icon name="book" />
            </span>
            Carnet d’anglais
          </div>
          <span className="offline">
            <span aria-hidden="true" />
            Disponible hors ligne
          </span>
        </div>
      </header>
      <div className="page-width">
        <div className="hero">
          <div>
            <p className="eyebrow dateline">
              <time dateTime={today}>{formatDate(today)}</time>
            </p>
            <h1>
              La séance du jour<span>.</span>
            </h1>
            <p className="hero-intro">
              Votre rendez-vous avec l’anglais, une phrase à la fois.
            </p>
          </div>
          <LondonPostcard />
        </div>
        <div className="workspace">
          <main aria-label="Révision">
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
              <div className="panel session">
                <div className="session-progress">
                  <div className="session-heading">
                    <h2>
                      <Icon name="cards" /> Carte de révision
                    </h2>
                    <p className="counter">{`Phrase ${position + 1} sur ${queue.length}`}</p>
                  </div>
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
                    progress[phraseKey(queue[position].french)]?.intervalDays ??
                    0
                  }
                  onRate={handleRate}
                />
              </div>
            )}
          </main>
          <aside className="sidebar" aria-labelledby="library-title">
            <div className="panel library">
              <p className="eyebrow">Ressources</p>
              <h2 id="library-title">Ma bibliothèque</h2>
              <PhraseCatalogue deck={deck} onAdd={handleAddPhrases} />
              <DeckImport onImport={handleImport} />
            </div>
            <div className="tip">
              <h3>
                <Icon name="bulb" /> Le bon réflexe
              </h3>
              <p>
                Essayez de dire la phrase à voix haute avant de regarder la
                réponse.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </>
  )
}
