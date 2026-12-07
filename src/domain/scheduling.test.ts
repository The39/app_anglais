import { describe, expect, it } from 'vitest'
import { nextReview } from './scheduling.ts'

describe('nextReview', () => {
  it('redemande une phrase ratée dès le lendemain', () => {
    expect(nextReview('hard', '2026-03-10')).toEqual({
      intervalDays: 1,
      dueDate: '2026-03-11',
    })
  })

  it.each([
    ['2026-01-31', '2026-02-01'],
    ['2026-12-31', '2027-01-01'],
    ['2028-02-28', '2028-02-29'],
    ['2026-03-28', '2026-03-29'],
    ['2026-10-24', '2026-10-25'],
  ])('le lendemain du %s tombe le %s', (today, tomorrow) => {
    expect(nextReview('hard', today).dueDate).toBe(tomorrow)
  })

  it('redemande une phrase moyennement sue dans 3 jours', () => {
    expect(nextReview('medium', '2026-03-10')).toEqual({
      intervalDays: 3,
      dueDate: '2026-03-13',
    })
  })

  it('redemande une phrase sue sans hésitation dans 7 jours la première fois', () => {
    expect(nextReview('easy', '2026-03-10')).toEqual({
      intervalDays: 7,
      dueDate: '2026-03-17',
    })
  })

  it("double l'intervalle à chaque réussite sans hésitation, plafonné à 90 jours", () => {
    const intervals: number[] = []
    let previousIntervalDays = 0
    for (let i = 0; i < 6; i++) {
      previousIntervalDays = nextReview(
        'easy',
        '2026-03-10',
        previousIntervalDays,
      ).intervalDays
      intervals.push(previousIntervalDays)
    }

    expect(intervals).toEqual([7, 14, 28, 56, 90, 90])
  })

  it('repart de zéro après une hésitation, même sur une phrase très bien connue', () => {
    expect(nextReview('hard', '2026-03-10', 56).intervalDays).toBe(1)
    expect(nextReview('medium', '2026-03-10', 56).intervalDays).toBe(3)
    expect(nextReview('easy', '2026-03-10', 1).intervalDays).toBe(7)
  })
})
