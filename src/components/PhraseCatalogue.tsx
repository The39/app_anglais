import { useState } from 'react'
import { catalogue } from '../data/catalogue.ts'
import { phraseKey, type Phrase } from '../domain/phrase.ts'
import Icon from './Icon.tsx'

type PhraseCatalogueProps = {
  deck: Phrase[]
  onAdd: (phrases: Phrase[]) => void
}

export default function PhraseCatalogue({ deck, onAdd }: PhraseCatalogueProps) {
  const [theme, setTheme] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const knownKeys = new Set(deck.map(({ french }) => phraseKey(french)))
  const phrases = catalogue.find(({ name }) => name === theme)?.phrases ?? []
  const selectedPhrases = catalogue
    .flatMap((entry) => entry.phrases)
    .filter(
      ({ french }) =>
        selected.includes(phraseKey(french)) &&
        !knownKeys.has(phraseKey(french)),
    )

  function toggle(key: string) {
    setSelected((previous) =>
      previous.includes(key)
        ? previous.filter((item) => item !== key)
        : [...previous, key],
    )
    setMessage('')
  }

  function addSelected() {
    onAdd(selectedPhrases)
    const count = selectedPhrases.length
    setMessage(
      `${count} phrase${count > 1 ? 's' : ''} ajoutée${count > 1 ? 's' : ''}.`,
    )
    setSelected([])
  }

  return (
    <details className="phrase-catalogue">
      <summary className="resource-action">
        <span className="resource-icon">
          <Icon name="layers" />
        </span>
        <span>Ajouter des phrases par thème</span>
        <Icon name="chevron" />
      </summary>
      <div className="catalogue-content">
        <label htmlFor="catalogue-theme">Thème</label>
        <select
          id="catalogue-theme"
          value={theme}
          onChange={(event) => setTheme(event.target.value)}
        >
          <option value="">Choisir un thème</option>
          {catalogue.map(({ name }) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        {phrases.length > 0 && (
          <div className="catalogue-list">
            {phrases.map((phrase) => {
              const key = phraseKey(phrase.french)
              const known = knownKeys.has(key)
              return (
                <label className="catalogue-phrase" key={key}>
                  <input
                    type="checkbox"
                    checked={known || selected.includes(key)}
                    disabled={known}
                    onChange={() => toggle(key)}
                  />
                  <span>
                    <span lang="fr">{phrase.french}</span>
                    <span lang="en">{phrase.english}</span>
                    {known && <span>Déjà dans votre liste</span>}
                  </span>
                </label>
              )
            })}
          </div>
        )}
        <p>
          {selectedPhrases.length}{' '}
          {selectedPhrases.length > 1
            ? 'phrases sélectionnées'
            : 'phrase sélectionnée'}
          .
        </p>
        <button
          type="button"
          className="primary"
          disabled={selectedPhrases.length === 0}
          onClick={addSelected}
        >
          Ajouter les phrases sélectionnées
        </button>
        <p aria-live="polite">{message}</p>
      </div>
    </details>
  )
}
