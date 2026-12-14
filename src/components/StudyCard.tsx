import { useEffect, useRef, useState } from 'react'
import type { Phrase } from '../domain/phrase.ts'
import { nextReview, type Rating } from '../domain/scheduling.ts'
import { formatDelay } from '../format.ts'

const ratingChoices: { rating: Rating; label: string; key: string }[] = [
  { rating: 'easy', label: 'Rapidement, sans hésitation', key: '1' },
  { rating: 'medium', label: 'Moyennement', key: '2' },
  { rating: 'hard', label: 'Pas du tout', key: '3' },
]

type StudyCardProps = {
  phrase: Phrase
  today: string
  previousIntervalDays: number
  onRate: (rating: Rating) => void
}

export default function StudyCard({
  phrase,
  today,
  previousIntervalDays,
  onRate,
}: StudyCardProps) {
  const [revealed, setRevealed] = useState(false)
  const [speechError, setSpeechError] = useState<string | null>(null)
  const answerRef = useRef<HTMLParagraphElement>(null)
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)

  // Le bouton « Voir la réponse » disparaît : sans cela le focus retomberait sur la page entière.
  useEffect(() => {
    if (revealed) answerRef.current?.focus()
  }, [revealed])

  useEffect(
    () => () => {
      if (
        utteranceRef.current &&
        typeof window.speechSynthesis !== 'undefined'
      ) {
        utteranceRef.current.onerror = null
        utteranceRef.current.onend = null
        utteranceRef.current = null
        window.speechSynthesis.cancel()
      }
    },
    [],
  )

  useEffect(() => {
    if (!revealed) return

    function rateWithKeyboard(event: KeyboardEvent) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      if (
        event.target instanceof HTMLSelectElement ||
        event.target instanceof HTMLInputElement
      )
        return
      const choice = ratingChoices.find(({ key }) => key === event.key)
      if (choice) onRate(choice.rating)
    }

    window.addEventListener('keydown', rateWithKeyboard)
    return () => window.removeEventListener('keydown', rateWithKeyboard)
  }, [revealed, onRate])

  function speakAnswer() {
    if (
      typeof window.speechSynthesis === 'undefined' ||
      typeof window.SpeechSynthesisUtterance === 'undefined'
    ) {
      setSpeechError(
        'La lecture audio n’est pas disponible dans ce navigateur.',
      )
      return
    }

    if (utteranceRef.current) {
      utteranceRef.current.onerror = null
      utteranceRef.current.onend = null
      utteranceRef.current = null
    }
    window.speechSynthesis.cancel()
    const utterance = new window.SpeechSynthesisUtterance(phrase.english)
    utterance.lang = 'en-US'
    utterance.onerror = () => {
      if (utteranceRef.current !== utterance) return
      utteranceRef.current = null
      setSpeechError('La lecture audio n’a pas pu démarrer.')
    }
    utterance.onend = () => {
      if (utteranceRef.current === utterance) utteranceRef.current = null
    }
    utteranceRef.current = utterance
    setSpeechError(null)

    try {
      window.speechSynthesis.speak(utterance)
    } catch {
      utteranceRef.current = null
      setSpeechError('La lecture audio n’a pas pu démarrer.')
    }
  }

  return (
    <section className="card">
      <p lang="fr" className="french">
        {phrase.french}
      </p>
      {revealed ? (
        <>
          <p lang="en" tabIndex={-1} ref={answerRef} className="english">
            {phrase.english}
          </p>
          <button type="button" className="primary" onClick={speakAnswer}>
            Écouter la réponse
          </button>
          {speechError && (
            <p role="alert" className="banner">
              {speechError}
            </p>
          )}
          <div
            role="group"
            aria-label="Avez-vous su répondre ?"
            className="ratings"
          >
            {ratingChoices.map(({ rating, label }) => (
              <button
                key={rating}
                type="button"
                className={`rating rating-${rating}`}
                onClick={() => onRate(rating)}
              >
                <span className="rating-label">{label}</span>
                <span className="rating-hint">{`À revoir ${formatDelay(nextReview(rating, today, previousIntervalDays).intervalDays)}`}</span>
              </button>
            ))}
          </div>
          <p className="shortcut-hint">Raccourcis clavier : 1, 2 ou 3.</p>
        </>
      ) : (
        <button
          type="button"
          className="primary"
          autoFocus
          onClick={() => setRevealed(true)}
        >
          Voir la réponse
        </button>
      )}
    </section>
  )
}
