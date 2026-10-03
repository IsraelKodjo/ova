# Contribuer à OVA

Le dépôt contient le cadre d'ingénierie et la première tranche applicative Next.js. Les tests locaux ne constituent pas une validation des services cloud. Consulter [SETUP](docs/SETUP.md) pour connecter le parcours réel.

## Prise en main

Prérequis : Git et Node.js 22 ou supérieur. Utiliser une version LTS maintenue et corrigée. Depuis la racine :

```sh
npm ci
npm run setup
npm run check
```

`setup` configure uniquement `core.hooksPath` dans ce dépôt. Il n'écrase pas un autre chemin de hooks existant et ne modifie aucune configuration globale. Les hooks sont réinstallés pour chaque clone ; aucune exécution implicite à l'installation des dépendances.

Copier `.env.example` vers `.env.local` seulement quand les comptes sont disponibles. Les variables publiques Supabase sont identifiées ; les clés Gemini/fal et la clé privilégiée Supabase restent serveur. Les contrôles de fondation ne lisent pas les secrets et ne font aucun appel IA.

## Structure et responsabilités

| Emplacement                 | Responsabilité                                                             |
| --------------------------- | -------------------------------------------------------------------------- |
| `AGENTS.md`                 | Point d'entrée commun pour les agents                                      |
| `.agents/skills/`           | Procédures ciblées de changement, intégration fournisseur et livraison     |
| `.agents/rules/`            | Invariants du code, des données et de la validation                        |
| `hooks/`                    | Contrôles Git exécutables                                                  |
| `scripts/`                  | Implémentation des contrôles ; pas de code produit caché ici               |
| `tests/`                    | Tests des garde-fous existants ; futurs tests métier près du code concerné |
| `docs/`                     | Produit, architecture, sprint, décisions, état et preuves                  |
| `contracts/` et `examples/` | Contrat de production et exemple validé                                    |
| `.github/workflows/`        | Même commande de qualité exécutée en CI                                    |

Le code applicatif est organisé ainsi : `src/app` pour routes et écrans, `src/domain` pour règles pures et validation, `src/server` pour données et fournisseurs. Un composant local reste avec sa fonctionnalité jusqu'à un besoin réel de partage. La scalabilité vient des responsabilités claires et des contrats, pas du nombre de couches.

## Cycle de changement

1. Choisir un critère du PRD et repérer le code existant à réutiliser.
2. Implémenter la plus petite tranche complète, y compris états vides, chargement et échec pertinents.
3. Tester le comportement à risque. Un bug reproductible reçoit un test de régression utile ; un simple changement de texte ne demande pas un test artificiel.
4. Lancer les vérifications. Mettre à jour la décision ou le document concerné quand le comportement public change.
5. Faire relire le diff. Indiquer le résultat, les tests réels et les limites dans la PR ou le passage de relais.

Une fonctionnalité terminée a un parcours utilisable, des entrées validées, des erreurs explicites, des contrôles d'accès adaptés et une preuve de son critère de sortie. Une simulation reste identifiée. Une limitation connue est datée, accompagnée de son impact, de son responsable et d'un déclencheur de résolution dans `docs/STATUS.md`.

## Contrôles automatiques

| Contrôle     | Ce qu'il exécute                                                                                        | Portée                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `pre-commit` | Espaces invalides du diff, chemins sensibles et signatures de secrets dans le contenu réellement indexé | Ne lit pas une version nettoyée du fichier à la place de l'index                               |
| `pre-push`   | `npm run check`                                                                                         | Contrat, format, règles/skills, liens locaux, secrets et tests ; code applicatif quand présent |
| CI           | `npm ci --ignore-scripts` puis `npm run check` sur Windows et Linux                                     | S'exécute après connexion du dépôt à GitHub et push                                            |

Le scanner de secrets est limité à des formats connus et à certains noms de variables. Il ne remplace pas un audit ; il ne journalise jamais les valeurs détectées. `npm run check` scanne les fichiers suivis et les fichiers non ignorés du répertoire courant ; il ne scanne pas l'historique Git. Les hooks peuvent être contournés par Git : activer les contrôles CI requis dans la protection de branche dès que le dépôt distant existe. Aucun paramètre distant n'est supposé activé à ce stade.

`npm run check` exige ESLint, TypeScript strict et un build Next.js de production. Les tests utilisent le runner Node et tsx : contrat de production, hooks réels dans des dépôts temporaires, PostgreSQL embarqué PGlite et réponses fournisseur contrôlées. Aucun appel IA n'est effectué. Les modules serveur sont testés avec la condition Node `react-server` ; le build Next.js vérifie leur séparation du code navigateur. `npm run contract` régénère le JSON Schema public après une modification du schéma Zod.

`npm run format` corrige le format sans indexer ni committer. Les hooks n'ajoutent jamais de fichiers à l'index. Conserver le lockfile ; justifier chaque nouvelle dépendance par un besoin concret et inspecter ses scripts d'installation avant de les autoriser.

## Évolution et maintenance

Les migrations Supabase sont versionnées et testées dans PGlite ; elles doivent également être vérifiées sur un projet Supabase de développement avant déploiement. Sur données existantes : préférer ajout compatible, reprise des données, bascule, puis retrait ultérieur ; préparer le retour arrière. Les changements de schéma et d'API mettent à jour leurs consommateurs dans le même changement ou explicitent une transition compatible.

Mesurer avant d'ajouter un cache, un worker séparé ou un service Python. À mesure que le produit grandit, ajouter des contrôles d'observabilité, de sauvegarde/restauration et de capacité à partir d'incidents ou d'objectifs mesurés. Réviser les règles devenues obsolètes au lieu d'empiler des exceptions.

## Sources de configuration

Les emplacements sont ceux documentés pour [Codex Skills](https://learn.chatgpt.com/docs/build-skills), [AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md), [Antigravity Skills](https://antigravity.google/docs/skills), [Antigravity Rules](https://antigravity.google/docs/rules) et [Git hooks](https://git-scm.com/docs/githooks), consultés le 2 octobre 2026. Les hooks de ce dépôt sont des hooks Git portables ; ils ne prétendent pas être des événements internes propres à un agent.
