export type Phrase = {
  french: string
  english: string
}

// Clé stable d'une phrase : insensible à la casse, aux espaces (dont insécables) et aux apostrophes typographiques.
export function phraseKey(french: string): string {
  return french
    .normalize('NFC')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}
