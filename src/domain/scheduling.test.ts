import { describe, expect, it } from 'vitest'
import { nextReview, type Rating } from './scheduling.ts'

const successiveIntervals = (ratings: Rating[], previousIntervalDays = 0) =>
  ratings.map((rating) => {
    previousIntervalDays = nextReview(
      rating,
      '2026-03-10',
      previousIntervalDays,
    ).intervalDays
    return previousIntervalDays
  })

describe('nextReview', () => {
  it('repose une phrase ratée en fin de séance, le jour même', () => {
    expect(nextReview('hard', '2026-03-10')).toEqual({
      intervalDays: 0,
      dueDate: '2026-03-10',
    })
  })

  it('redemande une phrase moyennement sue dès le lendemain la première fois', () => {
    expect(nextReview('medium', '2026-03-10')).toEqual({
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
    expect(nextReview('medium', today).dueDate).toBe(tomorrow)
  })

  it('redemande une phrase sue sans hésitation dans 7 jours la première fois', () => {
    expect(nextReview('easy', '2026-03-10')).toEqual({
      intervalDays: 7,
      dueDate: '2026-03-17',
    })
  })

  it('nouvelle phrase : en fin de séance, puis 1, 3, 7 et 14 jours', () => {
    expect(
      successiveIntervals(['hard', 'medium', 'medium', 'medium', 'medium']),
    ).toEqual([0, 1, 3, 7, 14])
  })

  it('déjà un peu connue : 1, 3, 7, 14 jours, puis reste à 14 jours', () => {
    expect(
      successiveIntervals(['medium', 'medium', 'medium', 'medium', 'medium']),
    ).toEqual([1, 3, 7, 14, 14])
  })

  it('bien maîtrisée : 7, 14, 30 jours, puis 60 et 90 jours', () => {
    expect(
      successiveIntervals(['easy', 'easy', 'easy', 'easy', 'easy', 'easy']),
    ).toEqual([7, 14, 30, 60, 90, 90])
  })

  it('« Pas du tout » ramène en fin de séance, même une phrase très bien connue', () => {
    expect(successiveIntervals(['hard', 'hard'], 90)).toEqual([0, 0])
  })

  it('« Moyennement » ramène à 14 jours une phrase revue à plus de 14 jours', () => {
    expect(nextReview('medium', '2026-03-10', 30).intervalDays).toBe(14)
    expect(nextReview('medium', '2026-03-10', 90).intervalDays).toBe(14)
  })

  it('« Rapidement » donne au moins 7 jours, ou le cran suivant de l’échelle', () => {
    expect(nextReview('easy', '2026-03-10', 0).intervalDays).toBe(7)
    expect(nextReview('easy', '2026-03-10', 3).intervalDays).toBe(7)
    expect(nextReview('easy', '2026-03-10', 7).intervalDays).toBe(14)
  })

  it.each([
    [28, 30],
    [56, 60],
  ])(
    'reprend un intervalle de l’ancien planning (%i jours) au cran suivant : %i jours',
    (previousIntervalDays, expected) => {
      expect(
        nextReview('easy', '2026-03-10', previousIntervalDays).intervalDays,
      ).toBe(expected)
    },
  )
})
