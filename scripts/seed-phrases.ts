// Régénère src/data/phrases.json depuis ANGLAIS.docx, avec le même lecteur que le bouton d'import de l'application.
import { readFileSync, writeFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'
import { parseDocx } from '../src/docx/parseDocx.ts'

const docxPath = process.argv[2]
if (!docxPath) {
  console.error('Usage : npm run seed -- "<chemin vers ANGLAIS.docx>"')
  process.exit(1)
}

// Node n'a pas de DOMParser : on emprunte celui de jsdom.
globalThis.DOMParser = new JSDOM('').window.DOMParser

const { phrases, skippedRows } = parseDocx(readFileSync(docxPath))
const target = new URL('../src/data/phrases.json', import.meta.url)
writeFileSync(target, `${JSON.stringify(phrases, null, 2)}\n`)

console.log(
  `${phrases.length} phrases écrites dans src/data/phrases.json (${skippedRows} ligne(s) ignorée(s)).`,
)
