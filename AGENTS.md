# Anglais : consignes pour les agents

Application React de révision d’anglais par répétition espacée, pour un utilisateur francophone. README.md décrit le fonctionnement, les règles de révision, l’import du `.docx` et les commandes : le lire avant de modifier l’un d’eux.

## Environnement

- Avant tout `npm` ou `npx` dans PowerShell, appliquer la section « Node.js sur ce poste » du README (PATH et `npx.cmd`).
- Dans l’outil PowerShell des agents, les lignes `npm notice` sur stderr apparaissent comme un `NativeCommandError` sans gravité : juger une commande à son code de sortie.
- Sous Windows, un fichier créé par un agent peut recevoir des fins de ligne CRLF, que Prettier refuse (LF attendu) : lancer `npx.cmd prettier --write <fichier>` après chaque création.
- Node a été extrait sans droits administrateur (`winget download`, puis `msiexec /a`), car `curl` vers nodejs.org échoue avec `CRYPT_E_NO_REVOCATION_CHECK` ; garder la vérification de révocation active.

## Conventions

- Écrire les tests en TDD (red, puis green) aux seams existants : `scheduling`, `progress`, `session`, `parseDocx` et `App`. Confirmer avec l’utilisateur tout nouveau seam avant d’écrire un test.
- Rédiger textes d’interface, commentaires et documentation en français, avec l’apostrophe typographique `’` dans les textes affichés. Commenter le pourquoi seulement.
- Garder un seul `dist\index.html` autonome (`vite-plugin-singlefile`) : l’application s’ouvre par double-clic en `file://`, donc sans serveur, chunk ni ressource externe.

## Décisions et pièges

- Les intervalles (valeurs dans `scheduling.ts`) ont été confirmés par l’utilisateur : en changer les valeurs se décide avec lui, puis se reporte dans le tableau « Règles de révision » du README. Depuis décembre 2026, chaque réponse donne un niveau de connaissance qui borne un cran d’une échelle commune (1, 3, 7, 14, 30, 60, 90 j). Les intervalles 28 et 56 j de l’ancien planning (doublement) passent au cran supérieur.
- « Pas du tout » donne un intervalle de 0 jour (`dueDate` = aujourd’hui) : `App` remet la phrase en fin de file. L’utilisateur a choisi cette solution plutôt qu’une vraie attente de 10 minutes, qui demanderait une heure d’échéance et un compte à rebours. Le format enregistré reste donc `anglais-react:v1`.
- Après affichage de la réponse, « Écouter la réponse » utilise la synthèse vocale du navigateur avec la langue `en-US`; l’application signale l’indisponibilité ou l’échec de la lecture.
- La progression vit dans le `localStorage` du navigateur (clé `anglais-react:v1`, valeur `{ phrases, progress }`). Pour changer ce format, migrer vers une nouvelle clé versionnée (`anglais-react:v2`) en convertissant l’ancien contenu : `loadState` repart de zéro sur tout format inconnu.
- Le catalogue de phrases fonctionne hors ligne. L’import Word fusionne avec la liste existante, y compris les ajouts du catalogue, et actualise l’anglais des phrases reconnues par leur français.
- La version PWA enregistre `public/sw.js` en production et met en cache l’application, son manifeste et son icône. L’installation et le service worker nécessitent HTTPS ou `localhost`; conserver le lancement autonome depuis `file://`, où le service worker n’est pas disponible.
- GitHub Pages est déployé par `.github/workflows/deploy-pages.yml`; le workflow tente d’activer Pages avec la source GitHub Actions, puis le build utilise `/app_anglais/` seulement quand `GITHUB_PAGES=true`, afin de garder les builds locaux et le lancement autonome inchangés.
- Le `.docx` source (OneDrive) peut être verrouillé tant que Word est ouvert : en lire une copie. Il porte une étiquette de sensibilité (Purview) : garder lui et `src/data/phrases.json` sur ce poste, et demander l’accord de l’utilisateur avant tout `git remote` ou `git push`.

## Terminer une évolution

Une évolution est terminée quand `npm test`, `npm run lint`, `npm run format:check` et `npm run build` sortent avec le code 0 (le build produit le `dist\index.html` que l’utilisateur lance ; `dist` n’est pas versionné), que « Décisions et pièges » et « À faire » reflètent l’évolution, et que l’utilisateur a validé le commit.

## À faire (idées, non décidées)

1. Export et import de la progression en fichier : priorité, car elle n’existe que dans le navigateur.
2. Ordre aléatoire dans la séance.
3. Sens anglais vers français.
4. Mode d’entraînement libre, hors planning.

## Origine

Conception : session Copilot `12ea8909-dca4-48d2-aeb6-0e3a132881b4` (25/11/2026), dont les résumés sont dans `C:\Users\r392149\.copilot\session-state\12ea8909-dca4-48d2-aeb6-0e3a132881b4\checkpoints\`. La consulter quand une décision ci-dessus manque de contexte ; sinon ce fichier, le README et les tests suffisent.
