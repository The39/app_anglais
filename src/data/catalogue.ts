import type { Phrase } from '../domain/phrase.ts'

export const catalogue: { name: string; phrases: Phrase[] }[] = [
  {
    name: 'Travail',
    phrases: [
      {
        french: 'Nous devons fixer une échéance.',
        english: 'We need to set a deadline.',
      },
      {
        french: 'Je travaille sur ce projet.',
        english: 'I am working on this project.',
      },
      {
        french: 'Pouvez-vous me faire un retour ?',
        english: 'Can you give me some feedback?',
      },
      {
        french: 'Je vous enverrai une mise à jour demain.',
        english: 'I will send you an update tomorrow.',
      },
      {
        french: 'Nous avons besoin de plus de temps.',
        english: 'We need more time.',
      },
      {
        french: 'Quelle est la prochaine étape ?',
        english: 'What is the next step?',
      },
      {
        french: 'Je ne suis pas disponible cet après-midi.',
        english: 'I am not available this afternoon.',
      },
      {
        french: 'Pouvons-nous en discuter plus tard ?',
        english: 'Can we discuss this later?',
      },
    ],
  },
  {
    name: 'Réunions en science des données',
    phrases: [
      {
        french: 'Examinons les résultats du modèle.',
        english: 'Let’s review the model results.',
      },
      {
        french: 'Quelles données avons-nous utilisées pour l’entraînement ?',
        english: 'What data did we use for training?',
      },
      {
        french: 'Comment avons-nous mesuré la performance du modèle ?',
        english: 'How did we measure the model’s performance?',
      },
      {
        french: 'Nous devons vérifier la qualité des données.',
        english: 'We need to check the quality of the data.',
      },
      {
        french: 'Le modèle risque de surapprendre.',
        english: 'The model may be overfitting.',
      },
      {
        french: 'Avons-nous comparé les résultats avec une référence ?',
        english: 'Did we compare the results with a baseline?',
      },
      {
        french: 'Certaines valeurs sont manquantes dans ce jeu de données.',
        english: 'Some values are missing from this dataset.',
      },
      {
        french: 'Quelle est la prochaine expérience à réaliser ?',
        english: 'What experiment should we run next?',
      },
    ],
  },
]
