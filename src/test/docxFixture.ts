import { strToU8, zipSync } from 'fflate'

// Cellule : un paragraphe d'un seul morceau, un paragraphe en plusieurs morceaux (runs Word), ou plusieurs paragraphes.
export type FixtureCell = string | { runs: string[] } | { paragraphs: string[] }

const escapeXml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const run = (text: string) =>
  `<w:r><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`

const paragraph = (runs: string[]) => `<w:p>${runs.map(run).join('')}</w:p>`

function cellXml(cell: FixtureCell): string {
  const paragraphs =
    typeof cell === 'string'
      ? [[cell]]
      : 'runs' in cell
        ? [cell.runs]
        : cell.paragraphs.map((text) => [text])
  return `<w:tc>${paragraphs.map(paragraph).join('')}</w:tc>`
}

const rowXml = (cells: FixtureCell[]) =>
  `<w:tr>${cells.map(cellXml).join('')}</w:tr>`

export function zipDocumentXml(documentXml: string): Uint8Array {
  return zipSync({ 'word/document.xml': strToU8(documentXml) })
}

function docxFromBody(bodyXml: string): Uint8Array {
  return zipDocumentXml(
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      `<w:body>${bodyXml}</w:body></w:document>`,
  )
}

// Reproduit la forme du vrai fichier : un titre, puis un tableau français / anglais.
export function buildDocx(rows: FixtureCell[][]): Uint8Array {
  return docxFromBody(
    `${paragraph(['ANGLAIS'])}<w:tbl>${rows.map(rowXml).join('')}</w:tbl>`,
  )
}

export function buildDocxWithoutTable(): Uint8Array {
  return docxFromBody(paragraph(['ANGLAIS']))
}
