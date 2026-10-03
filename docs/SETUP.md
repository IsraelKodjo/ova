# Connecter et vérifier le premier parcours

L'application peut afficher un aperçu sans compte ni clé. Les opérations persistantes utilisent un projet Supabase réel ; aucune base locale fictive ne remplace le cloud dans le produit.

## Démarrage local

```sh
npm ci --ignore-scripts
npm run setup
npm run dev
```

Ouvrir `http://localhost:3000`. `/preview` présente le scénario NÉRÉ en lecture seule. Les contrôles `npm run check` restent sans réseau fournisseur et sans clés. Utiliser Node 22 LTS ou une version LTS ultérieure compatible.

## Supabase privé

1. Créer un projet Supabase de développement. Dans le SQL Editor, exécuter **dans l'ordre** les quatre fichiers : [production](../supabase/migrations/202610020001_production.sql), [Storage](../supabase/migrations/202610020002_storage.sql), [finalisation](../supabase/migrations/202610020003_completion.sql), puis [reprise](../supabase/migrations/202610030001_recovery.sql). Chaque fichier s'applique une seule fois : sur une base existante, appliquer uniquement les migrations manquantes, avant le nouveau code. Avec la CLI configurée, `supabase db push` maintient leur historique ; ne pas mélanger les deux méthodes sans réconcilier cet historique.
2. Désactiver les nouvelles inscriptions publiques dans les réglages Auth. Créer un compte individuel via l'administration Auth, avec email confirmé et mot de passe transmis au testeur par le fondateur. Aucun SMTP n'est requis pour ce parcours.
3. Copier `.env.example` vers `.env.local`. Renseigner URL du projet, clé publishable et clé secrète Supabase. Seules les deux premières variables portent le préfixe `NEXT_PUBLIC_`. Ne pas coller de secret dans une conversation ou le dépôt.
4. Relancer Next.js, se connecter, créer une production. Modifier son titre, sauvegarder, recharger : la version doit augmenter et le titre persister.
5. Créer un second compte et vérifier qu'il ne voit pas le premier projet, même avec son URL. Faire de même avec ses médias. Les URL déjà signées restent des accès temporaires utilisables jusqu'à expiration : ne pas les partager entre testeurs.

Le bucket `production` est privé. Les uploads passent directement du navigateur à Storage avec un jeton limité à un chemin neuf. Le serveur vérifie le contenu, le type et les dimensions avant que l'actif soit utilisable. Le jeton ne permet pas d'écraser un actif déjà chargé.

Sur une base comportant des données, lire les migrations avant application et conserver une sauvegarde. Ces migrations initiales ne suppriment rien. Pour revenir au code précédent après leur application, arrêter les nouvelles soumissions et conserver les tables : ne pas supprimer les tâches ou leurs réservations.

## Références et premier appel fal

1. Préparer une référence autorisée du personnage, une du produit et une composition 9:16 les représentant tous deux. L'import exige la provenance et une validation humaine. Cette validation ne constitue pas une vérification automatique de ressemblance.
2. Dans `Context & Bible`, charger les deux références. Dans le plan 1, charger la composition approuvée. Sauvegarder la révision.
3. Renseigner `FAL_KEY`. Vérifier le prix de **Kling 2.5 Turbo Pro image-to-video** dans le compte fal et renseigner `FAL_KLING_USD_PER_SECOND` et `FAL_PRICE_VERIFIED_ON` (date UTC `YYYY-MM-DD`). Un tarif absent, invalide ou vérifié depuis plus de sept jours désactive toute nouvelle génération. Le tarif documentaire utilisé pour préparer le sprint était 0,07 USD/seconde ; il ne remplace pas cette vérification.
4. Comptabiliser les dépenses déjà effectuées hors OVA dans `sprint_budget.external_microusd` avant tout appel. Les unités sont des millionièmes de dollar : 1 USD = 1 000 000 micro-USD. Ne pas y compter une dépense déjà attribuée à `jobs.actual_microusd`.
5. Exécuter `npm run check:services`, puis relancer l'application. Vérifier l'estimation du plan 1 (5 s), puis cliquer une seule fois sur `Generate shot`. Relever l'identifiant visible dans l'historique.
6. Fermer le projet, le rouvrir et utiliser `Sync`. La même tentative doit reprendre sans nouvel appel de génération. Vérifier le MP4 sauvegardé, sa lecture, son ratio 9:16, sa durée et la fidélité au personnage/produit.
7. Comparer le coût dans fal. Renseigner la dépense confirmée du job en base seulement avec cette preuve. Un succès vidéo ne confirme pas automatiquement la facture ; un échec ne remet jamais le coût à zéro.

`npm run check:services` charge `.env.local` et vérifie en lecture seule l'accès administratif Supabase, les révisions, la migration de reprise, le budget et le bucket privé. Il n'affiche aucune clé, ne modifie aucune donnée et ne soumet aucune génération. Un échec renvoie un code non nul ; des variables manquantes empêchent tout accès distant. La fermeture des inscriptions, l'isolation entre deux comptes et la validité de l'accès fal restent à vérifier par le parcours réel.

Le registre bloque les nouvelles vidéos au-delà de 17 USD engagés et protège 3 USD dans l'enveloppe globale de 20 USD. Tous les comptes partagent ce plafond. Le plafond applicatif ne couvre pas des appels externes non déclarés ; le fondateur suit aussi les tableaux de bord fournisseurs.

## Récupération

| État                                  | Action                                                                                                                                                                                                                                                                                          |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `queued` / `running`                  | Ouvrir le projet et synchroniser. Le fournisseur continue son calcul même si l'onglet est fermé.                                                                                                                                                                                                |
| `saving` avec erreur                  | Synchroniser pour récupérer à nouveau le résultat de la même requête. Aucune nouvelle soumission vidéo.                                                                                                                                                                                         |
| `submitting` depuis plus d'une minute | La synchronisation le classe `submission_unknown`. Conserver la réservation.                                                                                                                                                                                                                    |
| `submission_unknown`                  | Vérifier dans fal la fenêtre horaire, le modèle et l'image. Si un request ID est identifié avec certitude, renseigner sur **ce job** les URL de statut/résultat retournées par fal, puis passer à `queued`. Sinon garder l'état incertain ; ne pas cliquer ailleurs pour contourner le blocage. |
| `failed`                              | Consigner l'erreur et vérifier le coût avant de décider d'une nouvelle tentative.                                                                                                                                                                                                               |

Une erreur de génération signalée par fal, y compris un résultat HTTP 422, passe le job à `failed` et conserve sa réservation de coût. Une indisponibilité temporaire du résultat laisse le job récupérable. Les 30 tentatives les plus récentes et toutes les tentatives encore actives restent accessibles à la synchronisation. Une copie interrompue réutilise un fichier identique après vérification de son hash, sans écrasement ; un bail expiré ne peut pas finaliser le job.

Les corrections administratives de coût ou de réconciliation se font uniquement avec la clé serveur ou le SQL Editor, jamais depuis un compte testeur. Une réconciliation sans facturation prouvée peut classer un job incertain `failed` avec coût confirmé zéro ; garder la preuve externe avec son identifiant. Le snapshot, la révision et les actifs historiques restent inchangés.

Les liens de lecture expirent après une heure : `Sync` les renouvelle. Le lien de l'image soumis à fal expire après 24 heures. Vérifier cette durée face à la file réelle et la rétention fal pendant la première preuve. Les copies acceptent uniquement HTTPS sur `fal.media` et ses sous-domaines, ainsi que le chemin `/falserverless/` sur `storage.googleapis.com`, présent dans l'[exemple officiel Kling](https://fal.ai/models/fal-ai/kling-video/v2.5-turbo/pro/image-to-video/api). Ce contrôle s'applique aussi aux redirections ; les autres buckets Google sont refusés. Un nouvel hôte nécessite une vérification de provenance et un changement explicite de la liste autorisée.

## Déploiement et preuve de sortie

Configurer les mêmes variables sur l'hébergement choisi, compiler avec `npm ci --ignore-scripts && npm run build`, démarrer avec `npm start` pour un hébergement Node. Pour Vercel, sélectionner le preset Next.js. Les clés publiques sont intégrées au build : reconstruire après modification. Le plan d'hébergement doit autoriser cet usage et des routes serveur jusqu'à 60 secondes ; aucun abonnement n'est engagé automatiquement.

Avant les invitations : migrations appliquées, inscription publique fermée, deux comptes isolés, budget renseigné, premier clip réel sauvegardé et parcours reproduit sur l'URL distante. Enregistrer dans [STATUS](STATUS.md) la date, le résultat, le job/request ID non secret, la durée, le coût vérifié et la preuve de reprise. La connexion cloud, la génération réelle et le déploiement restent **non validés** tant que ces preuves manquent.
