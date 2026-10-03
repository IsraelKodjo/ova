# OVA

MVP privé de production vidéo IA pour PearX W27. Un contexte de marque persistant, un personnage, un produit, trois plans et une régénération sélective traçable.

## État au 2 octobre 2026

Le cadre d'ingénierie et le code du milestone 1 existent : interface Next.js en anglais, projets privés versionnés, références, soumission vidéo reprenable et admission budgétaire. L'aperçu est utilisable localement. Supabase/fal réels, déploiement, Gemini et export ne sont pas encore validés. Aucune dépense ni prise de contact n'a été effectuée dans cette session. Consulter [l'état de reprise](docs/STATUS.md) pour les vérifications et limites actuelles.

## Démarrer le travail

Lire [CONTRIBUTING](CONTRIBUTING.md) et [AGENTS.md](AGENTS.md), puis exécuter :

```sh
npm ci --ignore-scripts
npm run setup
npm run check
npm run dev
```

Ouvrir `http://localhost:3000/preview` pour le scénario de démonstration. Suivre [SETUP](docs/SETUP.md) pour connecter les services et [MILESTONE-1](docs/MILESTONE-1.md) pour les critères de sortie.

Les skills et règles sont dans `.agents/skills/` et `.agents/rules/`. Les hooks Git sont dans `hooks/` ; la CI réutilise la même commande de qualité. Ces contrôles restent sans appels IA ni besoin de secrets.

| Document                                                  | Usage                                                |
| --------------------------------------------------------- | ---------------------------------------------------- |
| [Périmètre et critères de livraison](docs/PRD.md)         | Ce que le MVP doit réellement permettre              |
| [Architecture et contrats](docs/ARCHITECTURE.md)          | Décisions techniques et invariants à implémenter     |
| [Exécution du sprint](docs/SPRINT.md)                     | Ordre des tâches, budgets, accès et validation       |
| [Démonstration NÉRÉ](docs/DEMO.md)                        | Direction créative, trois plans et script PearX      |
| [Contrat de production](contracts/production.schema.json) | Structure du contexte, de la Bible et des Shot Specs |
| [Projet de démonstration](examples/nere.project.json)     | Exemple éditorial, sans médias ni résultats inventés |

## Décisions retenues

- Une application Next.js et TypeScript ; Supabase pour les comptes privés, PostgreSQL et les médias.
- Gemini API pour proposer les Shot Specs ; fal.ai pour une génération vidéo asynchrone et l'assemblage.
- Kling 2.5 Turbo Pro image-to-video comme adaptateur initial ; acceptation produit après essai réel, aucune sélection automatique.
- Références personnage et produit persistantes, puis trois images de départ validées avant animation.
- Plafond de sprint de 20 USD pour tous les appels IA et traitements média, tests externes compris.
- Interface en anglais ; documents de travail en français.

Vercel reste la cible proposée, avec vérification du plan autorisé avant déploiement. La solution de repli documentée est un service Node Render, sans modifier l'architecture applicative. Aucun abonnement à engager avant validation du workflow.

## Premier jalon

Depuis l'application : sauvegarder les références, soumettre un premier plan de cinq secondes à fal, conserver son request ID, fermer le projet puis récupérer la même vidéo après réouverture et relever le coût. Tant que cette preuve manque, les intégrations restent non validées.

Le blueprint fourni reste une référence de vision. Les réponses du fondateur et le PRD déterminent le périmètre du sprint.
