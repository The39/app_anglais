import { useState, type ChangeEvent } from 'react'
import {
  DocxImportError,
  parseDocx,
  type ParsedDocx,
} from '../docx/parseDocx.ts'
import { describeImport } from '../format.ts'
import Icon from './Icon.tsx'

const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

type DeckImportProps = {
  // Reçoit le contenu du fichier et renvoie le nombre de phrases nouvelles.
  onImport: (parsed: ParsedDocx) => number
}

type Feedback = { kind: 'status' | 'error'; text: string }

export default function DeckImport({ onImport }: DeckImportProps) {
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return

    try {
      const parsed = parseDocx(new Uint8Array(await file.arrayBuffer()))
      const added = onImport(parsed)
      setFeedback({
        kind: 'status',
        text: describeImport(parsed.phrases.length, added, parsed.skippedRows),
      })
    } catch (error) {
      setFeedback({
        kind: 'error',
        text:
          error instanceof DocxImportError
            ? error.message
            : 'Impossible de lire ce fichier.',
      })
    } finally {
      // Permet de choisir à nouveau le même fichier après l'avoir modifié.
      input.value = ''
    }
  }

  return (
    <div className="deck-import">
      <label className="resource-action import-button">
        <span className="resource-icon">
          <Icon name="upload" />
        </span>
        <span>Mettre à jour depuis ANGLAIS.docx</span>
        <input
          type="file"
          className="visually-hidden"
          accept={`.docx,${DOCX_MIME}`}
          onChange={handleChange}
        />
      </label>
      <p role="status">{feedback?.kind === 'status' ? feedback.text : ''}</p>
      {feedback?.kind === 'error' && (
        <p role="alert" className="banner">
          {feedback.text}
        </p>
      )}
    </div>
  )
}
