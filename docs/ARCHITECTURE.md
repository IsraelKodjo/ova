# Architecture du sprint OVA

Une seule application Next.js en TypeScript, avec des routes serveur courtes. Supabase détient l'état canonique et les médias ; Gemini propose les plans ; fal exécute les tâches longues. Les éléments M1 décrits ci-dessous sont implémentés et vérifiés localement ; Gemini, la sélection finale et l'export restent la cible M2. Aucune intégration cloud n'est encore validée.

## Décisions qui réduisent le travail

| Besoin                | Décision                                                                                            |
| --------------------- | --------------------------------------------------------------------------------------------------- |
| Frontend et backend   | Next.js App Router ; pas de service FastAPI séparé                                                  |
| Validation            | Un contrat de domaine partagé ; validation runtime côté serveur et types dérivés                    |
| Données               | Supabase/PostgreSQL via son client ; pas d'ORM supplémentaire pour le sprint                        |
| Tâches vidéo          | File persistante fal ; pas de Redis, Celery ou processus local à garder ouvert                      |
| Mise à jour de statut | Interrogation depuis l'application ouverte, avec reprise à la réouverture                           |
| Historique            | Révisions immuables et tentatives ; pas d'event sourcing ni de graphe générique                     |
| AI Director           | Une requête structurée pour trois plans, puis validation humaine ; pas de boucle d'agents           |
| Médias                | Buckets privés Supabase et accès temporaires ; aucun fichier durable dans le disque Vercel          |
| Export                | `fal-ai/ffmpeg-api/merge-videos`, soumis comme une tâche ; pas de FFmpeg embarqué dans une fonction |

Les versions sont verrouillées dans package-lock.json. M1 implémente uniquement `fal-ai/kling-video/v2.5-turbo/pro/image-to-video` ; son acceptation finale dépend du premier appel réel. Wan reste une comparaison ultérieure, sans deuxième intégration pendant ce jalon.

## Flux minimal

```mermaid
flowchart LR
  UI[Next.js UI] --> API[Routes serveur]
  UI -->|Upload autorisé| ST[Supabase Storage privé]
  API --> DB[(PostgreSQL)]
  API -->|Draft des plans| GM[Gemini API]
  API -->|Soumission courte| FQ[File persistante fal]
  API -->|Statut et résultat| FQ
  FQ --> OUT[Résultat fournisseur]
  API -->|Copie et vérification| ST
```

Le MVP reprend la récupération d'un résultat lors de la réouverture du projet. Il ne promet pas de finaliser les copies de médias pendant que personne n'utilise l'application. Les calculs déjà soumis continuent chez fal. Une action authentifiée `Sync status` sert aussi de récupération manuelle. La durée de disponibilité des résultats fournisseur doit être vérifiée au premier essai.

## Données et propriété

| Table M1            | Rôle                                                                                                                                              |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `projects`          | Propriétaire authentifié, titre, version courante ; verrou de sauvegarde et contrôle de concurrence.                                              |
| `project_revisions` | Document JSONB complet : contexte, Bible et exactement trois Shot Specs. Révision append-only.                                                    |
| `jobs`              | Tentative vidéo : révision, position, clé d'idempotence, snapshot, modèle, request ID, URLs de file, état, réservation et coût confirmé nullable. |
| `assets`            | Chemin Storage, type, dimensions, hash, provenance, références parentes et état vérifié.                                                          |
| `sprint_budget`     | Une ligne globale : plafond, réserve protégée, dépenses externes et verrou d'admission.                                                           |

Les trois plans vivent ensemble dans une révision du projet. Cela évite deux tables et plusieurs compteurs concurrents pour un document de trois éléments. Une génération capture la révision complète, sa position et son prompt compilé : modifier la Bible n'altère jamais une ancienne tentative. Les mutations passent par le serveur ; le navigateur reçoit des droits de lecture avec RLS.

Le schéma canonique est `src/domain/production.ts` (Zod). Types TypeScript et JSON Schema public en dérivent. `npm run contract` régénère `contracts/production.schema.json` ; `check:project` refuse un contrat périmé. Les règles interchamps et d'unicité restent exécutées au runtime. Les identifiants, propriétaires et statuts proviennent du serveur. Un brouillon peut ne pas avoir de références ; une soumission exige les références vérifiées du même projet et une image approuvée liée à ces références.

M2 ajoutera la sélection explicite de trois prises réussies et un job d'export contenant leurs identifiants ordonnés et figés. M1 affiche la dernière vidéo réussie disponible dans son historique : les 30 dernières tentatives, plus toutes les tentatives encore actives, même anciennes. Les autres restent en base. La fonction SQL `project_jobs` conserve les politiques RLS du compte appelant. Aucun assemblage ni choix final de prises n'est encore implémenté.

## Contrat VideoProvider

L'interface effective et son adaptateur sont dans [fal.ts](../src/server/providers/fal.ts). Ils exposent les capacités du modèle, une estimation en micro-USD, `submit`, `getStatus` et `getResult`. L'estimation et la date du tarif vérifié sont conservées avec le snapshot. Le serveur valide les entrées avant l'admission et valide les URLs retournées avant récupération. Les requêtes utilisent `fetch` sans reprise automatique des POST ; une bibliothèque fournisseur ne doit pas ajouter silencieusement de retries payants.

Pour l'entrée `first_frame`, le serveur exige une image composée à partir des références personnage/produit ; il ne prétend pas transmettre deux références séparées à un endpoint qui n'accepte qu'une seule image. Ne jamais tronquer silencieusement les contraintes pour respecter une limite de prompt.

## Soumission et récupération fiables

1. Vérifier session, propriété, révisions attendues, image validée, durée et modèle autorisé.
2. Une transaction verrouille le budget global, déduplique la clé d'idempotence et réserve le coût avant tout appel externe. Une deuxième requête avec la même clé renvoie la tentative existante ; payload différent avec même clé : conflit.
3. Insérer le snapshot immuable et passer à `submitting`. Une seule soumission vidéo active par plan est admise ; les rafraîchissements n'en créent jamais.
4. Appeler `queue.submit`, enregistrer immédiatement le `request_id`, puis répondre `202`. Aucun `subscribe`, sleep ou polling long dans cette route.
5. Le client appelle une route authentifiée `POST /api/jobs/:id/sync`, une fois toutes les 5 secondes puis 10–15 secondes. Le serveur limite aussi cette fréquence et consulte le modèle/request ID stockés.
6. Si le fournisseur indique un résultat prêt, lire et valider le résultat avant de conclure au succès : une tâche terminée peut contenir une erreur.
7. Contrôler le MIME, la taille, la durée et le ratio, puis copier le média sous un chemin privé contenant propriétaire, projet, job et hash SHA-256. L'upload n'autorise aucun écrasement ; un conflit réutilise le fichier seulement après vérification de ses octets. Enregistrer l'actif et le succès dans une même transaction. Si la copie échoue, retenter la copie, jamais la génération.

États applicatifs : `submitting → queued → running → saving → succeeded` (la réservation et la création en `submitting` sont atomiques). Branches : `failed` et `submission_unknown`. Les états ne régressent pas ; PostgreSQL vérifie le jeton et l'expiration du bail à chaque progression et finalisation. Un ancien traitement ne peut ni écraser un fichier ni remplacer le résultat retenu. Une tâche restée `submitting` au-delà du délai d'appel devient `submission_unknown`.

La reprise reçoit seulement les opérations de lecture du fournisseur, jamais `submit`. Une erreur terminale dans le statut ou un HTTP 422 du résultat produit `failed`, avec coût toujours réservé. Une erreur réseau ou HTTP 5xx libère le bail et conserve l'état récupérable, notamment `saving` : l'appel suivant récupère le même résultat. La quatrième migration ajoute ces transitions et la consultation des anciennes tâches actives ; l'appliquer avant le code, sans rejouer les migrations initiales.

Si un timeout survient après l'envoi mais avant l'enregistrement de l'identifiant, ne pas renvoyer aveuglément une génération payante. Conserver la réservation, signaler l'incertitude et réconcilier avec le tableau de bord fournisseur. Nous ne revendiquons pas un « exactly once » que l'API ne garantit pas. Ne libérer le budget que sur preuve d'absence de facturation ou coût confirmé.

## AI Director

Entrée : contexte/Bible, références autorisées et capacités du modèle actif. Sortie : exactement trois intentions, actions, caméras, durées, prompts et contraintes spécifiques. Gemini propose ; l'application attribue les identifiants, vérifie la somme des durées et sauvegarde après validation.

Le contexte de marque et les instructions créatives sont des données non fiables ; ils ne peuvent sélectionner un outil, une URL réseau, un modèle arbitraire ou un montant. Le serveur compose les contraintes héritées et interdit qu'un plan les contredise silencieusement. Changer de Bible rend visibles les plans basés sur une ancienne révision ; aucune régénération automatique.

Utiliser une sortie JSON structurée compatible avec le modèle Gemini disponible, suivie d'une validation locale. Le schéma projet complet n'est pas envoyé tel quel à Gemini : construire un petit schéma limité aux Shot Specs. Au plus une réparation explicite, également comptabilisée ; conserver l'erreur si le résultat reste invalide.

## Budget et sécurité de la bêta

Le plafond de 20 USD est global, pas 20 USD par testeur. Comptabiliser vidéos, images préparées hors application, Director et exports. Calcul : dépenses confirmées + engagements non réconciliés + réservation nouvelle <= plafond autorisé. À 17 USD engagés, arrêter les nouvelles générations vidéo ; conserver jusqu'à 3 USD pour récupération et export. Une réallocation est une action explicite du fondateur, sans augmenter le plafond.

Calculer les tarifs et réserver côté serveur. Prix non vérifié ou tarification sans borne connue : génération désactivée. Le compteur d'estimations ne garantit pas seul la facture externe ; vérifier les tableaux de bord après chaque lot, y compris les appels hors application. L'échec visuel ou un rejet humain ne signifie pas que la tentative est gratuite.

Comptes individuels email/mot de passe créés par l'admin, inscription publique désactivée. Le fondateur distribue lui-même les accès de test ; pas de dépendance au SMTP par défaut. RLS sur toutes les tables exposées et Storage ; clé privilégiée uniquement côté serveur pour opérations administratives bornées. Les routes ne font jamais confiance à un `owner_id` transmis par le navigateur.

Références PNG/JPEG/WebP, plafond initial 10 Mo ; médias générés plafonnés selon les essais, proposition 50 Mo/clip. Upload direct vers Storage avec autorisation bornée, puis vérification avant usage. Pas de médias dans les corps des routes Next.js. Les URL envoyées à fal sont signées côté serveur avec une durée couvrant la file ; vérifier leur disponibilité avant soumission. Les copies distantes acceptent uniquement les hôtes fournisseur documentés, contrôlent aussi les redirections et refusent les destinations privées/locales.

## Hébergement et export

Vercel reste le choix préféré si le compte possède un plan compatible. Hobby est réservé à l'usage personnel non commercial ; ne pas supposer que le projet OVA y est éligible. Pas d'activation d'offre payante avant validation du workflow et décision du fondateur. Repli proposé : Next.js complet sur un service Node Render gratuit, avec démarrage à froid possible après inactivité ; garder PostgreSQL et fichiers dans Supabase.

L'export utilise les trois actifs privés via des accès temporaires, cible 720 × 1280 et 24 fps, et stocke un nouveau MP4. Tester le payload exact de `merge-videos` avant de le figer : la documentation présente une incohérence de nom de champ dans un exemple de résolution. Contrôler le fichier réel, pas seulement sa métadonnée. Aucun simple ZIP ne remplace le critère MP4 assemblé.

## Sources officielles vérifiées le 2 octobre 2026

- [fal Queue](https://fal.ai/docs/documentation/model-apis/inference/queue) : soumission et récupération persistantes.
- [Kling 2.5 Turbo API](https://fal.ai/models/fal-ai/kling-video/v2.5-turbo/pro/image-to-video/api) et [Wan 2.5 API](https://fal.ai/models/fal-ai/wan-25-preview/image-to-video/api) : image de départ, durées et paramètres propres aux modèles.
- [fal merge-videos](https://fal.ai/models/fal-ai/ffmpeg-api/merge-videos/api) : assemblage ordonné et sortie média.
- [Gemini Structured Outputs](https://ai.google.dev/gemini-api/docs/structured-output) : JSON Schema partiel et nécessité de validation applicative.
- [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client?queryGroups=framework&framework=nextjs), [Storage RLS](https://supabase.com/docs/guides/storage/security/access-control), [SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [création admin de comptes](https://supabase.com/docs/reference/javascript/auth-admin-createuser).
- [Limites Vercel](https://vercel.com/docs/functions/limitations) : durée bornée et payload limité à 4,5 Mo ; [Vercel Hobby](https://vercel.com/docs/plans/hobby) : usage personnel non commercial.
- [Next.js sur Render](https://render.com/docs/deploy-nextjs-app) et [offre gratuite](https://render.com/docs/free) : service Node et contraintes de disponibilité.

Vérifications complémentaires du 3 octobre 2026 : [erreurs fal](https://fal.ai/docs/documentation/model-apis/errors), [erreurs de requête](https://fal.ai/docs/documentation/model-apis/request-errors), [rétention des médias](https://fal.ai/docs/documentation/model-apis/media-expiration) et [conflits Storage](https://supabase.com/docs/guides/storage/debugging/error-codes). L'exemple public de l'API Kling utilise le bucket Google `falserverless` ; seul ce chemin est ajouté aux destinations autorisées. Les médias fournisseur doivent être copiés avant leur expiration.
