import { strFromU8, unzipSync } from 'fflate'
import { phraseKey, type Phrase } from '../domain/phrase.ts'

const WORD_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'

export type ParsedDocx = {
  phrases: Phrase[]
  skippedRows: number
}

export class DocxImportError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DocxImportError'
  }
}

const INVALID_FILE_MESSAGE =
  'Ce fichier n’est pas un document Word (.docx) valide.'
const NO_PHRASE_MESSAGE =
  'Aucune phrase trouvée : le document doit contenir un tableau avec le français dans la première colonne et l’anglais dans la seconde.'

const normalizeText = (text: string) => text.replace(/\s+/g, ' ').trim()

const descendants = (parent: Element, localName: string) =>
  Array.from(parent.getElementsByTagNameNS(WORD_NS, localName))

// Seuls les w:t comptent : le texte supprimé (w:delText) et les codes de champ (w:instrText) restent hors de la phrase.
function cellText(cell: Element): string {
  const paragraphs = descendants(cell, 'p').map((paragraph) =>
    descendants(paragraph, 't')
      .map((text) => text.textContent)
      .join(''),
  )
  return normalizeText(paragraphs.join(' '))
}

function readDocumentXml(bytes: Uint8Array): Document {
  try {
    const files = unzipSync(bytes, {
      filter: (file) => file.name === 'word/document.xml',
    })
    const entry = files['word/document.xml']
    if (entry) {
      const xml = new DOMParser().parseFromString(
        strFromU8(entry),
        'application/xml',
      )
      // Les navigateurs signalent une erreur XML par un élément parsererror au lieu de lever.
      if (xml.getElementsByTagName('parsererror').length === 0) return xml
    }
  } catch {
    // Archive illisible : même message que pour un contenu invalide.
  }
  throw new DocxImportError(INVALID_FILE_MESSAGE)
}

export function parseDocx(bytes: Uint8Array): ParsedDocx {
  const documentXml = readDocumentXml(bytes)

  const phrases: Phrase[] = []
  const seenKeys = new Set<string>()
  let skippedRows = 0

  for (const row of descendants(documentXml.documentElement, 'tr')) {
    const [french = '', english = ''] = descendants(row, 'tc').map(cellText)
    if (!french && !english) continue
    if (!french || !english || seenKeys.has(phraseKey(french))) {
      skippedRows++
      continue
    }
    seenKeys.add(phraseKey(french))
    phrases.push({ french, english })
  }

  if (phrases.length === 0) throw new DocxImportError(NO_PHRASE_MESSAGE)

  return { phrases, skippedRows }
}
