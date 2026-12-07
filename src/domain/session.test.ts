import { describe, expect, it } from 'vitest'
import { phraseKey, type Phrase } from './phrase.ts'
import type { CardProgress, ProgressMap } from './progress.ts'
import { planSession } from './session.ts'

const bonjour: Phrase = { french: 'Bonjour', english: 'Hello' }
const merci: Phrase = { french: 'Merci', english: 'Thank you' }
const salut: Phrase = { french: 'Salut', english: 'Hi' }

const review = (dueDate: string, intervalDays = 1): CardProgress => ({
  intervalDays,
  dueDate,
  history: [],
})

describe('planSession', () => {
  it('au premier lancement, propose toutes les phrases dans l’ordre du document', () => {
    const { queue, nextDueDate } = planSession(
      [bonjour, merci, salut],
      {},
      '2026-03-10',
    )

    expect(queue).toEqual([bonjour, merci, salut])
    expect(nextDueDate).toBeNull()
  })

  it('ne repropose pas une phrase avant sa date de revue et annonce la prochaine échéance', () => {
    const progress: ProgressMap = {
      [phraseKey(bonjour.french)]: review('2026-03-12'),
      [phraseKey(merci.french)]: review('2026-03-11'),
    }

    const { queue, nextDueDate } = planSession(
      [bonjour, merci, salut],
      progress,
      '2026-03-10',
    )

    expect(queue).toEqual([salut])
    expect(nextDueDate).toBe('2026-03-11')
  })

  it('pose d’abord les révisions les plus en retard, puis celles du jour, puis les nouvelles phrases', () => {
    const auRevoir: Phrase = { french: 'Au revoir', english: 'Goodbye' }
    const progress: ProgressMap = {
      [phraseKey(merci.french)]: review('2026-03-10'),
      [phraseKey(salut.french)]: review('2026-03-07'),
      [phraseKey(auRevoir.french)]: review('2026-03-10'),
    }

    const { queue } = planSession(
      [bonjour, merci, salut, auRevoir],
      progress,
      '2026-03-10',
    )

    expect(queue).toEqual([salut, merci, auRevoir, bonjour])
  })

  it('retrouve la progression d’une phrase malgré espaces, majuscules et apostrophes typographiques', () => {
    const retouchée: Phrase = {
      french: ' Qu’est-ce  que c’est\u00a0? ',
      english: 'What is it?',
    }
    const progress: ProgressMap = {
      [phraseKey("qu'est-ce que c'est ?")]: review('2026-03-20'),
    }

    const { queue, nextDueDate } = planSession(
      [retouchée],
      progress,
      '2026-03-10',
    )

    expect(queue).toEqual([])
    expect(nextDueDate).toBe('2026-03-20')
  })

  it('ignore la progression d’une phrase qui ne figure plus dans le document', () => {
    const progress: ProgressMap = {
      [phraseKey(merci.french)]: review('2026-03-11'),
    }

    const { queue, nextDueDate } = planSession(
      [bonjour],
      progress,
      '2026-03-10',
    )

    expect(queue).toEqual([bonjour])
    expect(nextDueDate).toBeNull()
  })
})
