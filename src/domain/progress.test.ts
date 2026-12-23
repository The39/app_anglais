import { describe, expect, it } from 'vitest'
import { phraseKey, type Phrase } from './phrase.ts'
import { recordReview, type ProgressMap } from './progress.ts'

const bonjour: Phrase = { french: 'Bonjour', english: 'Hello' }

describe('recordReview', () => {
  it('enregistre la réponse et la date de la prochaine revue', () => {
    const progress = recordReview({}, bonjour, 'medium', '2026-03-10')

    expect(progress[phraseKey('Bonjour')]).toEqual({
      intervalDays: 1,
      dueDate: '2026-03-11',
      history: [{ date: '2026-03-10', rating: 'medium' }],
    })
  })

  it('s’appuie sur l’intervalle déjà enregistré pour allonger les réussites', () => {
    let progress: ProgressMap = {}
    progress = recordReview(progress, bonjour, 'easy', '2026-03-10')
    progress = recordReview(progress, bonjour, 'easy', '2026-03-17')

    expect(progress[phraseKey('Bonjour')]).toEqual({
      intervalDays: 14,
      dueDate: '2026-03-31',
      history: [
        { date: '2026-03-10', rating: 'easy' },
        { date: '2026-03-17', rating: 'easy' },
      ],
    })
  })
})
