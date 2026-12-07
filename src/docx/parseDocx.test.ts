import { strToU8, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import {
  buildDocx,
  buildDocxWithoutTable,
  zipDocumentXml,
} from '../test/docxFixture.ts'
import { DocxImportError, parseDocx } from './parseDocx.ts'

describe('parseDocx', () => {
  it('lit le français et l’anglais de chaque ligne du tableau, sans le titre', () => {
    const bytes = buildDocx([
      ['Bonjour', 'Hello'],
      ['Merci', 'Thank you'],
    ])

    expect(parseDocx(bytes)).toEqual({
      phrases: [
        { french: 'Bonjour', english: 'Hello' },
        { french: 'Merci', english: 'Thank you' },
      ],
      skippedRows: 0,
    })
  })

  it('recolle les morceaux d’une cellule, nettoie les espaces et décode les entités XML', () => {
    const bytes = buildDocx([
      [
        { runs: ['Qu’est-ce que ', 'c’est', '\u00a0 ?  '] },
        '  What is it?\u00a0',
      ],
      ['Tom & Jerry', '1 < 2 & 3 > 2'],
    ])

    expect(parseDocx(bytes).phrases).toEqual([
      { french: 'Qu’est-ce que c’est ?', english: 'What is it?' },
      { french: 'Tom & Jerry', english: '1 < 2 & 3 > 2' },
    ])
  })

  it('sépare d’un espace les paragraphes d’une même cellule', () => {
    const bytes = buildDocx([
      [
        { paragraphs: ['Je voudrais', 'un café'] },
        { paragraphs: ['I would like', 'a coffee'] },
      ],
    ])

    expect(parseDocx(bytes).phrases).toEqual([
      { french: 'Je voudrais un café', english: 'I would like a coffee' },
    ])
  })

  it('ignore en silence les lignes vides et compte les lignes à moitié remplies', () => {
    const bytes = buildDocx([
      ['Bonjour', 'Hello'],
      ['', ''],
      ['Merci', ''],
      ['', 'Goodbye'],
      ['  ', '\u00a0'],
      ['Salut', 'Hi'],
    ])

    expect(parseDocx(bytes)).toEqual({
      phrases: [
        { french: 'Bonjour', english: 'Hello' },
        { french: 'Salut', english: 'Hi' },
      ],
      skippedRows: 2,
    })
  })

  it('garde la première de deux phrases françaises identiques et compte l’autre comme ignorée', () => {
    const bytes = buildDocx([
      ['Bonjour', 'Hello'],
      ['  bonjour ', 'Hi there'],
      ['Merci', 'Thank you'],
    ])

    expect(parseDocx(bytes)).toEqual({
      phrases: [
        { french: 'Bonjour', english: 'Hello' },
        { french: 'Merci', english: 'Thank you' },
      ],
      skippedRows: 1,
    })
  })

  it('ignore le texte supprimé en suivi des modifications', () => {
    const bytes = zipDocumentXml(
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:tbl><w:tr>' +
        '<w:tc><w:p><w:r><w:t>Bonjour</w:t></w:r><w:del><w:r><w:delText> ancien</w:delText></w:r></w:del></w:p></w:tc>' +
        '<w:tc><w:p><w:r><w:t>Hello</w:t></w:r></w:p></w:tc>' +
        '</w:tr></w:tbl></w:body></w:document>',
    )

    expect(parseDocx(bytes).phrases).toEqual([
      { french: 'Bonjour', english: 'Hello' },
    ])
  })

  it.each([
    [
      'un fichier qui n’est pas un docx',
      () => strToU8('Bonjour, ceci est du texte'),
    ],
    [
      'une archive sans word/document.xml',
      () => zipSync({ 'autre.txt': strToU8('x') }),
    ],
    ['un document.xml illisible', () => zipDocumentXml('<w:document')],
  ])('refuse %s avec un message en français', (_name, makeBytes) => {
    const parse = () => parseDocx(makeBytes())

    expect(parse).toThrow(DocxImportError)
    expect(parse).toThrow('n’est pas un document Word')
  })

  it.each([
    ['sans tableau', () => buildDocxWithoutTable()],
    [
      'dont le tableau ne contient aucune phrase complète',
      () =>
        buildDocx([
          ['', ''],
          ['Merci', ''],
        ]),
    ],
  ])('refuse un document %s', (_name, makeBytes) => {
    const parse = () => parseDocx(makeBytes())

    expect(parse).toThrow(DocxImportError)
    expect(parse).toThrow('Aucune phrase')
  })
})
