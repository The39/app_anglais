import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App.tsx'
import type { Phrase } from './domain/phrase.ts'
import type { StateStorage } from './storage/appStorage.ts'
import { buildDocx } from './test/docxFixture.ts'

const bonjour: Phrase = { french: 'Bonjour', english: 'Hello' }
const merci: Phrase = { french: 'Merci', english: 'Thank you' }
const salut: Phrase = { french: 'Salut', english: 'Hi' }
const deck = [bonjour, merci, salut]

function launch(
  day = '2026-03-10',
  seedPhrases = deck,
  storage?: StateStorage | null,
) {
  return render(
    <App
      now={() => new Date(`${day}T09:00:00`)}
      seedPhrases={seedPhrases}
      storage={storage}
    />,
  )
}

// La copie donne un Uint8Array<ArrayBuffer>, seul type que TypeScript accepte comme BlobPart.
const docxFile = (rows: string[][]) =>
  new File([new Uint8Array(buildDocx(rows))], 'ANGLAIS.docx')

const importInput = () =>
  screen.getByLabelText('Mettre à jour depuis ANGLAIS.docx')

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('App', () => {
  it('au premier lancement, pose la première phrase en français sans montrer la réponse', () => {
    launch()

    expect(screen.getByText('Bonjour')).toBeInTheDocument()
    expect(screen.getByText('Phrase 1 sur 3')).toBeInTheDocument()
    expect(screen.queryByText('Hello')).not.toBeInTheDocument()
  })

  it('montre la réponse en anglais puis les trois façons de noter sa réponse, avec le délai de revue', async () => {
    const user = userEvent.setup()
    launch()

    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))

    expect(screen.getByText('Hello')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Voir la réponse' }),
    ).not.toBeInTheDocument()
    const expectedDelays = [
      [/^Rapidement, sans hésitation/, 'À revoir dans 7 jours'],
      [/^Moyennement/, 'À revoir demain'],
      [/^Pas du tout/, 'À revoir en fin de séance'],
    ] as const
    for (const [name, delay] of expectedDelays) {
      const button = screen.getByRole('button', { name })
      expect(within(button).getByText(delay)).toBeInTheDocument()
    }
  })

  it('lit la réponse en anglais à la demande', async () => {
    const user = userEvent.setup()
    const speak = vi.fn()
    const cancel = vi.fn()
    class MockUtterance {
      lang = ''
      onerror: ((event: SpeechSynthesisErrorEvent) => void) | null = null
      onend: ((event: SpeechSynthesisEvent) => void) | null = null
      readonly text: string

      constructor(text: string) {
        this.text = text
      }
    }
    vi.stubGlobal('speechSynthesis', { speak, cancel })
    vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance)
    launch('2026-03-10', [bonjour])

    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByRole('button', { name: 'Écouter la réponse' }))

    expect(cancel).toHaveBeenCalledOnce()
    expect(speak).toHaveBeenCalledOnce()
    expect(speak.mock.calls[0][0]).toMatchObject({
      text: 'Hello',
      lang: 'en-US',
    })
  })

  it('remplace une lecture en cours sans afficher une erreur d’annulation', async () => {
    const user = userEvent.setup()
    const speak = vi.fn()
    const cancel = vi.fn()
    class MockUtterance {
      lang = ''
      onerror: ((event: SpeechSynthesisErrorEvent) => void) | null = null
      onend: ((event: SpeechSynthesisEvent) => void) | null = null
      readonly text: string

      constructor(text: string) {
        this.text = text
      }
    }
    vi.stubGlobal('speechSynthesis', { speak, cancel })
    vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance)
    launch('2026-03-10', [bonjour])

    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    const button = screen.getByRole('button', { name: 'Écouter la réponse' })
    await user.click(button)
    const firstUtterance = speak.mock.calls[0][0]
    await user.click(button)

    expect(firstUtterance.onerror).toBeNull()
    expect(firstUtterance.onend).toBeNull()
    expect(cancel).toHaveBeenCalledTimes(2)
    expect(speak).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('signale quand la lecture audio n’est pas disponible', async () => {
    const user = userEvent.setup()
    vi.stubGlobal('speechSynthesis', undefined)
    vi.stubGlobal('SpeechSynthesisUtterance', undefined)
    launch('2026-03-10', [bonjour])

    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByRole('button', { name: 'Écouter la réponse' }))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'La lecture audio n’est pas disponible dans ce navigateur.',
    )
  })

  it('après une note, passe à la phrase suivante sans montrer sa réponse', async () => {
    const user = userEvent.setup()
    launch()

    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByRole('button', { name: /^Moyennement/ }))

    expect(screen.getByText('Merci')).toBeInTheDocument()
    expect(screen.getByText('Phrase 2 sur 3')).toBeInTheDocument()
    expect(screen.queryByText('Bonjour')).not.toBeInTheDocument()
    expect(screen.queryByText('Thank you')).not.toBeInTheDocument()
  })

  it('au premier lancement, passe toutes les phrases puis annonce la fin de la séance', async () => {
    const user = userEvent.setup()
    launch()

    for (const { french, english } of deck) {
      expect(screen.getByText(french)).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
      expect(screen.getByText(english)).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: /^Moyennement/ }))
    }

    expect(
      screen.getByRole('heading', { name: 'Séance terminée' }),
    ).toBeInTheDocument()
  })

  it('en fin de séance, annonce la date de la prochaine révision', async () => {
    const user = userEvent.setup()
    launch('2026-03-10', [bonjour])

    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByRole('button', { name: /^Moyennement/ }))

    expect(
      screen.getByText('Prochaine révision : demain (mercredi 11 mars).'),
    ).toBeInTheDocument()
  })

  it('repose en fin de séance une phrase notée « Pas du tout », jusqu’à ce qu’elle soit sue', async () => {
    const user = userEvent.setup()
    launch('2026-03-10', [bonjour, merci])

    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByRole('button', { name: /^Pas du tout/ }))
    expect(screen.getByText('Merci')).toBeInTheDocument()
    expect(screen.getByText('Phrase 2 sur 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByRole('button', { name: /^Moyennement/ }))

    expect(screen.getByText('Bonjour')).toBeInTheDocument()
    expect(screen.getByText('Phrase 3 sur 3')).toBeInTheDocument()
    expect(screen.queryByText('Hello')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByRole('button', { name: /^Pas du tout/ }))
    expect(screen.getByText('Phrase 4 sur 4')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByRole('button', { name: /^Moyennement/ }))

    expect(
      screen.getByRole('heading', { name: 'Séance terminée' }),
    ).toBeInTheDocument()
  })

  it('reprend au lancement suivant du jour une phrase ratée qui n’a pas été reposée', async () => {
    const user = userEvent.setup()
    const firstLaunch = launch('2026-03-10', [bonjour, merci])
    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByRole('button', { name: /^Pas du tout/ }))
    firstLaunch.unmount()

    launch('2026-03-10', [bonjour, merci])

    expect(screen.getByText('Bonjour')).toBeInTheDocument()
    expect(screen.getByText('Phrase 1 sur 2')).toBeInTheDocument()
  })

  it('allonge le délai annoncé pour « Rapidement » quand la phrase a déjà été réussie', async () => {
    const user = userEvent.setup()
    const firstLaunch = launch('2026-03-10', [bonjour])
    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByRole('button', { name: /^Rapidement/ }))
    firstLaunch.unmount()

    launch('2026-03-17', [bonjour])
    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))

    const easyButton = screen.getByRole('button', { name: /^Rapidement/ })
    expect(
      within(easyButton).getByText('À revoir dans 14 jours'),
    ).toBeInTheDocument()
  })

  it('permet de noter au clavier avec 1, 2 ou 3, seulement quand la réponse est visible', async () => {
    const user = userEvent.setup()
    launch()

    await user.keyboard('2')
    expect(screen.getByText('Bonjour')).toBeInTheDocument()
    expect(screen.queryByText('Hello')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.keyboard('2')

    expect(screen.getByText('Merci')).toBeInTheDocument()
    expect(screen.getByText('Phrase 2 sur 3')).toBeInTheDocument()
  })

  it.each([
    { rating: 'Moyennement', tooEarly: '2026-03-10', due: '2026-03-11' },
    {
      rating: 'Rapidement, sans hésitation',
      tooEarly: '2026-03-16',
      due: '2026-03-17',
    },
  ])(
    'une phrase notée « $rating » le 2026-03-10 ne revient pas avant le $due',
    async ({ rating, tooEarly, due }) => {
      const user = userEvent.setup()
      const firstLaunch = launch('2026-03-10', [bonjour])
      await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
      await user.click(
        screen.getByRole('button', { name: new RegExp(`^${rating}`) }),
      )
      firstLaunch.unmount()

      const earlyLaunch = launch(tooEarly, [bonjour])
      expect(
        screen.getByRole('heading', { name: 'Rien à réviser aujourd’hui' }),
      ).toBeInTheDocument()
      expect(screen.queryByText('Bonjour')).not.toBeInTheDocument()
      earlyLaunch.unmount()

      launch(due, [bonjour])
      expect(screen.getByText('Bonjour')).toBeInTheDocument()
    },
  )

  it('met le paquet à jour depuis un fichier Word : pose les nouvelles phrases et garde la progression', async () => {
    const user = userEvent.setup()
    launch('2026-03-10', [bonjour])
    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByRole('button', { name: /^Rapidement/ }))

    await user.upload(
      importInput(),
      docxFile([
        ['Bonjour', 'Hello'],
        ['Au revoir', 'Goodbye'],
      ]),
    )

    expect(
      await within(screen.getByRole('status')).findByText(
        '2 phrases importées, dont 1 nouvelle.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('Au revoir')).toBeInTheDocument()
    expect(screen.getByText('Phrase 1 sur 1')).toBeInTheDocument()
  })

  it('fusionne le document avec les phrases existantes et conserve leur progression', async () => {
    const user = userEvent.setup()
    const firstLaunch = launch('2026-03-10', [bonjour, merci])
    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByRole('button', { name: /^Rapidement/ }))

    await user.upload(
      importInput(),
      docxFile([
        ['Bonjour', 'Good morning'],
        ['Au revoir', 'Goodbye'],
      ]),
    )

    expect(await screen.findByText('Merci')).toBeInTheDocument()
    expect(screen.getByText('Phrase 1 sur 2')).toBeInTheDocument()
    firstLaunch.unmount()

    launch('2026-03-17', [bonjour, merci])
    expect(screen.getByText('Bonjour')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    expect(screen.getByText('Good morning')).toBeInTheDocument()
    expect(screen.getByText('Phrase 1 sur 3')).toBeInTheDocument()
  })

  it('garde le paquet importé au lancement suivant', async () => {
    const user = userEvent.setup()
    const firstLaunch = launch('2026-03-10', [bonjour])
    await user.upload(
      importInput(),
      docxFile([
        ['Bonjour', 'Hello'],
        ['Au revoir', 'Goodbye'],
      ]),
    )
    await within(screen.getByRole('status')).findByText(/phrases importées/)
    firstLaunch.unmount()

    launch('2026-03-10', [bonjour])

    expect(screen.getByText('Phrase 1 sur 2')).toBeInTheDocument()
  })

  it('ajoute les phrases cochées des thèmes et les conserve après un import Word', async () => {
    const user = userEvent.setup()
    const firstLaunch = launch('2026-03-10', [bonjour])
    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByRole('button', { name: /^Rapidement/ }))

    await user.click(screen.getByText('Ajouter des phrases par thème'))
    await user.selectOptions(screen.getByLabelText('Thème'), 'Travail')
    const proposition = screen.getByRole('checkbox', {
      name: /Nous devons fixer une échéance/,
    })
    expect(proposition).toHaveAccessibleName(/We need to set a deadline/)
    await user.click(proposition)
    await user.selectOptions(
      screen.getByLabelText('Thème'),
      'Réunions en science des données',
    )
    await user.click(
      screen.getByRole('checkbox', {
        name: /Examinons les résultats du modèle/,
      }),
    )
    await user.click(
      screen.getByRole('button', { name: 'Ajouter les phrases sélectionnées' }),
    )
    await user.click(screen.getByText('Ajouter des phrases par thème'))

    expect(
      within(screen.getByRole('main')).getByText(
        'Nous devons fixer une échéance.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('Phrase 1 sur 2')).toBeInTheDocument()
    firstLaunch.unmount()

    launch('2026-03-10', [bonjour])
    expect(
      screen.getByText('Nous devons fixer une échéance.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Phrase 1 sur 2')).toBeInTheDocument()
    await user.upload(importInput(), docxFile([['Au revoir', 'Goodbye']]))
    expect(await screen.findByText('Phrase 1 sur 3')).toBeInTheDocument()
    await user.click(screen.getByText('Ajouter des phrases par thème'))
    await user.selectOptions(screen.getByLabelText('Thème'), 'Travail')
    expect(
      screen.getByRole('checkbox', { name: /Nous devons fixer une échéance/ }),
    ).toBeDisabled()
    await user.selectOptions(
      screen.getByLabelText('Thème'),
      'Réunions en science des données',
    )
    expect(
      screen.getByRole('checkbox', {
        name: /Examinons les résultats du modèle/,
      }),
    ).toBeDisabled()
  })

  it('ne note pas la réponse quand un raccourci est saisi dans le sélecteur de thème', async () => {
    const user = userEvent.setup()
    launch('2026-03-10', [bonjour, merci])
    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByText('Ajouter des phrases par thème'))
    await user.click(screen.getByLabelText('Thème'))

    await user.keyboard('2')

    expect(
      within(screen.getByRole('main')).getByText('Bonjour'),
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('main')).getByText('Hello'),
    ).toBeInTheDocument()
  })

  it('masque la réponse si un ajout place une autre phrase en tête de séance', async () => {
    const user = userEvent.setup()
    const cataloguePhrase = {
      french: 'Nous devons fixer une échéance.',
      english: 'We need to set a deadline.',
    }
    const firstLaunch = launch('2026-03-10', [cataloguePhrase, bonjour])
    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByRole('button', { name: /^Pas du tout/ }))
    firstLaunch.unmount()

    launch('2026-03-11', [bonjour])
    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByText('Ajouter des phrases par thème'))
    await user.selectOptions(screen.getByLabelText('Thème'), 'Travail')
    await user.click(
      screen.getByRole('checkbox', { name: /Nous devons fixer une échéance/ }),
    )
    await user.click(
      screen.getByRole('button', { name: 'Ajouter les phrases sélectionnées' }),
    )

    const main = within(screen.getByRole('main'))
    expect(
      main.getByText('Nous devons fixer une échéance.'),
    ).toBeInTheDocument()
    expect(
      main.queryByText('We need to set a deadline.'),
    ).not.toBeInTheDocument()
    expect(
      main.getByRole('button', { name: 'Voir la réponse' }),
    ).toBeInTheDocument()
  })

  it.each([
    {
      rows: [['Bonjour', 'Hello']],
      message: '1 phrase importée, aucune nouvelle.',
    },
    {
      rows: [
        ['Bonjour', 'Hello'],
        ['Au revoir', 'Goodbye'],
        ['Merci', 'Thank you'],
      ],
      message: '3 phrases importées, dont 2 nouvelles.',
    },
    {
      rows: [
        ['Bonjour', 'Hello'],
        ['Sans traduction', ''],
      ],
      message:
        '1 phrase importée, aucune nouvelle. Lignes ignorées (incomplètes ou en double) : 1.',
    },
  ])(
    'annonce le résultat de l’import : $message',
    async ({ rows, message }) => {
      const user = userEvent.setup()
      launch('2026-03-10', [bonjour])

      await user.upload(importInput(), docxFile(rows))

      expect(
        await within(screen.getByRole('status')).findByText(message),
      ).toBeInTheDocument()
    },
  )

  it('refuse un fichier illisible : affiche l’erreur et garde le paquet actuel', async () => {
    const user = userEvent.setup()
    launch('2026-03-10', [bonjour])

    await user.upload(
      importInput(),
      new File(['ceci n’est pas un zip'], 'ANGLAIS.docx'),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ce fichier n’est pas un document Word (.docx) valide.',
    )
    expect(screen.getByText('Bonjour')).toBeInTheDocument()
    expect(screen.getByText('Phrase 1 sur 1')).toBeInTheDocument()
  })

  it.each([
    '{pas du json',
    'null',
    '[]',
    '{"progress":"oups"}',
    '{"phrases":"oups","progress":{}}',
    '{"progress":{"bonjour":{"dueDate":"2026-03-11"}}}',
  ])(
    'repart de zéro si les données enregistrées sont inutilisables : %s',
    async (garbage) => {
      const user = userEvent.setup()
      const firstLaunch = launch('2026-03-10', [bonjour])
      await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
      await user.click(screen.getByRole('button', { name: /^Rapidement/ }))
      firstLaunch.unmount()
      const [storageKey] = Object.keys(localStorage)
      localStorage.setItem(storageKey, garbage)

      launch('2026-03-10', [bonjour])

      expect(screen.getByText('Bonjour')).toBeInTheDocument()
    },
  )

  it('prévient quand la progression ne peut pas être enregistrée', async () => {
    const user = userEvent.setup()
    const fullStorage: StateStorage = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('Quota dépassé', 'QuotaExceededError')
      },
    }
    launch('2026-03-10', [bonjour], fullStorage)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Voir la réponse' }))
    await user.click(screen.getByRole('button', { name: /^Rapidement/ }))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Impossible d’enregistrer la progression',
    )
  })

  it('prévient dès le lancement quand le navigateur refuse tout stockage', () => {
    launch('2026-03-10', [bonjour], null)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Impossible d’enregistrer la progression',
    )
  })

  it('se pilote entièrement au clavier : le focus suit la réponse puis la phrase suivante', async () => {
    const user = userEvent.setup()
    launch()
    expect(
      screen.getByRole('button', { name: 'Voir la réponse' }),
    ).toHaveFocus()

    await user.keyboard('{Enter}')
    expect(screen.getByText('Hello')).toHaveFocus()

    await user.tab()
    expect(
      screen.getByRole('button', { name: 'Écouter la réponse' }),
    ).toHaveFocus()

    await user.tab()
    expect(screen.getByRole('button', { name: /^Rapidement/ })).toHaveFocus()

    await user.keyboard('{Enter}')
    expect(screen.getByText('Merci')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Voir la réponse' }),
    ).toHaveFocus()
  })
})
