# Anglais

Application React pour réviser des phrases d’anglais avec une répétition espacée. Les phrases viennent de `ANGLAIS.docx`, un tableau à deux colonnes : français | anglais.

Pour chaque phrase :

1. L’application pose la phrase en français.
2. Vous cherchez la traduction anglaise, puis cliquez sur « Voir la réponse ».
3. Vous indiquez si vous avez su répondre : « Rapidement, sans hésitation », « Moyennement » ou « Pas du tout ».
4. L’application enregistre ce choix et décide quand reposer la phrase.

Après affichage, le bouton « Écouter la réponse » lance la lecture vocale en anglais si elle est disponible dans le navigateur.

Au premier lancement, toutes les phrases sont posées.

L’interface « Carnet d’anglais » met la carte de révision au premier plan. La bibliothèque se trouve à droite sur ordinateur et sous la carte sur petit écran. L’illustration de Londres est intégrée au fichier HTML ; les modes clair et sombre suivent le réglage de votre appareil.

## Lancer l’application

Double-cliquez sur `Lancer-Anglais.bat` : le fichier `dist\index.html` s’ouvre dans le navigateur par défaut. Ce fichier est autonome (JavaScript et CSS inclus) : il peut aussi être ouvert directement, sans serveur ni Node.js.

Le build ajoute aussi les fichiers du manifeste et du service worker pour la version installable. Pour installer l’application comme PWA et profiter de son cache hors ligne, ouvrez-la depuis une adresse HTTPS (ou `localhost`), puis utilisez la commande d’installation du navigateur. En local, lancez `npm run build`, puis `npm run preview` et ouvrez l’adresse `localhost` affichée. Les service workers ne fonctionnent pas depuis `file://` ; le lancement par double-clic reste disponible, mais n’installe pas la PWA.

Si `dist\index.html` n’existe pas, construisez l’application (voir « Développement »).

La progression et les phrases ajoutées sont enregistrées dans le navigateur (`localStorage`) : elles restent liées au navigateur utilisé, et changer de navigateur repart de zéro. Si le navigateur refuse d’écrire, un bandeau le signale. Si le navigateur vide ses données à la fermeture, elles sont perdues sans avertissement.

## Déploiement GitHub Pages

Le workflow `.github/workflows/deploy-pages.yml` vérifie le projet, construit le site avec le chemin `/app_anglais/` et le déploie automatiquement après chaque push sur `main`. Il peut aussi être lancé manuellement depuis l’onglet Actions. Il tente d’activer GitHub Pages avec la source **GitHub Actions** si le site n’est pas encore configuré. Après le premier déploiement réussi, le site sera disponible à l’adresse GitHub Pages du dépôt.

## Ajouter des phrases par thème

Dans « Ma bibliothèque », ouvrez « Ajouter des phrases par thème », choisissez un thème et cochez les propositions français–anglais souhaitées. Chaque thème intégré propose 50 phrases. Vous pouvez sélectionner des phrases dans plusieurs thèmes avant de cliquer sur « Ajouter les phrases sélectionnées ». Les phrases déjà présentes sont signalées et ne sont pas ajoutées deux fois.

Les thèmes « Travail » et « Réunions en science des données » sont intégrés à l’application : aucune connexion n’est nécessaire. Les phrases choisies rejoignent la liste à apprendre et la séance est recalculée, sans effacer la progression.

## Mettre à jour les phrases

Dans « Ma bibliothèque », cliquez sur « Mettre à jour depuis ANGLAIS.docx » et choisissez le document. Le contenu est fusionné avec la liste existante : les nouvelles phrases sont ajoutées, celles absentes du document restent dans la liste, la progression est conservée et la séance du jour est recalculée.

Le document doit contenir un tableau dont la première colonne est le français et la deuxième l’anglais. Les lignes incomplètes ou en double sont ignorées ; leur nombre est indiqué après l’import.

Une phrase est reconnue par son texte français, sans tenir compte de la casse, des espaces ni du type d’apostrophe. À l’import, la version du document remplace celle déjà présente pour un même français : corriger l’anglais garde donc la progression. Modifier le français ajoute une nouvelle phrase sans supprimer l’ancienne.

## Règles de révision

Chaque réponse indique votre niveau de connaissance de la phrase :

| Réponse                     | Niveau de connaissance | Révisions                                                                    |
| --------------------------- | ---------------------- | ---------------------------------------------------------------------------- |
| Pas du tout                 | Nouvelle phrase        | en fin de séance, au lieu de 10 minutes après l’apprentissage                |
| Moyennement                 | Déjà un peu connue     | dans 1 jour, puis 3, 7 et 14 jours ; ensuite tous les 14 jours               |
| Rapidement, sans hésitation | Bien maîtrisée         | dans 7 jours, puis 14 et 30 jours, puis 60 jours ; ensuite tous les 90 jours |

Les durées se comptent depuis la révision précédente. Les niveaux partagent une même échelle : fin de séance, 1, 3, 7, 14, 30, 60, puis 90 jours. Chaque réponse fait monter la phrase d’un cran, dans les limites de son niveau :

- « Pas du tout » la ramène toujours en fin de séance, même quand elle était bien connue ;
- « Moyennement » donne entre 1 et 14 jours : une phrase revue à 30 jours ou plus redescend à 14 jours ;
- « Rapidement » donne au moins 7 jours.

Une nouvelle phrase ratée revient donc en fin de séance, puis, si vous répondez « Moyennement », dans 1, 3, 7 et 14 jours.

Une séance contient les phrases à réviser aujourd’hui ou en retard (les plus en retard d’abord), puis les phrases jamais vues, dans l’ordre du document. Une phrase notée « Pas du tout » est reposée en fin de séance jusqu’à ce que vous répondiez « Moyennement » ou « Rapidement » ; si la séance est interrompue, elle revient au lancement suivant. Les autres phrases ne sont posées qu’une fois par séance.

Raccourcis clavier, une fois la réponse affichée : `1` Rapidement, `2` Moyennement, `3` Pas du tout.

## Développement

Stack : Vite, React, TypeScript, Vitest et Testing Library, Oxlint, Prettier. Node.js 22.18 ou plus récent est nécessaire.

```sh
npm install          # dépendances
npm run dev          # serveur de développement
npm run build        # construit dist\index.html et les fichiers de la PWA
npm test             # tests
npm run lint         # Oxlint
npm run format:check # Prettier
```

`npm run seed -- "<chemin>\ANGLAIS.docx"` régénère `src/data/phrases.json`, le jeu de phrases intégré à l’application. Ce jeu sert de base tant qu’aucun import ni ajout par thème n’a été enregistré dans le navigateur ; ensuite, la liste enregistrée est utilisée. Relancez `npm run build` après l’avoir régénéré.

Organisation de `src/` :

- `domain/` : règles métier pures (intervalles, progression, plan de séance) ;
- `docx/` : lecture du fichier `.docx` ;
- `storage/` : lecture et écriture du `localStorage` ;
- `components/` : interface ;
- `App.tsx` : assemblage et état de l’application.

### Node.js sur ce poste

Node.js a été installé sans droits administrateur dans `%LOCALAPPDATA%\Programs\nodejs` et n’est pas dans le `PATH`. Dans PowerShell, avant d’utiliser `npm` :

```powershell
$env:Path = "$env:LOCALAPPDATA\Programs\nodejs;" + $env:Path
```

Utilisez `npx.cmd` à la place de `npx` : la stratégie d’exécution de PowerShell bloque `npx.ps1`.

## Faire évoluer l’application

Inutile de repartir d’une ancienne conversation : le code, les tests, ce README et `AGENTS.md` portent le contexte du projet.

1. Ouvrez une nouvelle session Copilot dans ce dossier. Si l’agent ne connaît pas le projet, demandez-lui de lire `AGENTS.md`.
2. Décrivez une seule évolution par session.
3. À la fin, vérifiez que les sections « Décisions et pièges » et « À faire » de `AGENTS.md` reflètent l’évolution, puis validez le commit.

Chaque évolution étant un commit git, `git log` donne l’historique et `git revert` annule une évolution.
