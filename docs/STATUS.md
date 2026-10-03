# État du projet

Mis à jour le 3 octobre 2026. Point de reprise pour le fondateur, Codex et Antigravity. Distinguer code implémenté, vérifications locales et preuves cloud.

## Jalon actif

**M1 — première génération persistante.** Le code de la tranche applicative existe. Sa sortie exige encore la configuration Supabase/fal et un clip réellement généré, sauvegardé et récupéré après réouverture. Ne pas présenter M1 comme livré en ligne.

Le [jalon de validation réelle](MILESTONE-1.md) est maintenant défini : un premier plan de cinq secondes sur une URL privée, deux comptes isolés et coût vérifié. Cible de travail : 4–6 heures après disponibilité des accès/références, avec une enveloppe maximale de 3 USD prélevée dans les 20 USD du sprint. Antigravity a livré la refonte visuelle premium (thème sombre, typographie Playfair/Inter, hiérarchie clarifiée) ; Codex conserve le parcours serveur et l'intégration. La refonte UI est intégrée mais le jalon M1 attend encore la validation cloud réelle.

## Disponible dans le dépôt

- Cadre d'ingénierie : trois skills, trois règles, hooks Git, contrôle commun et CI Windows/Linux préparée. Dépôt local sur `main`, remote `origin` configuré. Le premier commit `97fe272` ne contient que cinq fichiers ; le reste de l'application et du cadre doit encore être ajouté à Git. Aucun push réussi n'est confirmé.
- Application Next.js/TypeScript, interface anglaise adaptative : aperçu NÉRÉ identifié comme exemple, connexion privée, liste de productions, édition contexte/Bible/trois Shot Specs, historique.
- Schéma Zod canonique, types dérivés et JSON Schema généré ; suppression de l'ancien validateur Ajv pour éviter deux sources de vérité.
- Quatre migrations : projets et révisions, actifs et tentatives, budget global, politiques d'isolation et bucket privé, finalisation transactionnelle, reprise protégée par un bail et accès aux anciennes tentatives actives.
- Références importées avec provenance, contrôle des fichiers et approbation de l'image de départ. Le modèle reçoit cette image composée, pas deux références séparées.
- Adaptateur `VideoProvider` Kling/fal : réservation en base avant POST, déduplication, incertitude conservée, reprise par statut, validation MP4 et copie privée sans écrasement. Les erreurs terminales quittent `saving` ; les interruptions de copie reprennent le même résultat sans nouvelle soumission. Tarification non renseignée ou périmée : génération désactivée.
- `npm run check:services` : contrôle distant en lecture seule de Supabase, des migrations et du budget ; aucun appel de génération. Le 3 octobre, il confirme l'absence des six variables requises et s'arrête avant tout accès réseau. Aucun `.env.local` disponible.
- [Guide de connexion et de récupération](SETUP.md), [critères M1](MILESTONE-1.md), architecture et décisions mises à jour.

## Preuves locales observées

- 37 tests passants : hooks Git, validation des trois plans, mapping fournisseur sans réseau, prix périmé, fichiers et destinations autorisés ; SQL PostgreSQL réel exécuté par PGlite pour propriété, révisions, conflit de sauvegarde, déduplication, réserve conservée, baux expirés/remplacés, reprise après interruption et admission budgétaire partagée. Les tests de Storage contrôlent la reprise d'un upload dont la réponse est perdue, la vérification des octets et l'absence d'écrasement.
- `npm run check` réussi, puis confirmé après correction du formatage de `globals.css`, `shot-sequence.tsx` et `workbench.tsx` : contrat généré, métadonnées et liens, signatures de secrets, format, 37 tests, ESLint, TypeScript strict et build Next.js de production. Le blocage local du hook de push est corrigé ; les changements doivent encore être commités.
- Aperçu contrôlé dans le navigateur : thème sombre cinématographique (Playfair/Inter), trois plans, Bible en lecture seule, historique vide, génération désactivée. Contrôle à 390 px sans débordement horizontal. Aucun parcours cloud simulé dans ces écrans.

PGlite simule les schémas système Auth/Storage et sérialise ses requêtes. Il ne prouve ni la configuration du projet Supabase distant, ni une concurrence entre plusieurs connexions cloud. Les réponses fal des tests sont contrôlées. Le MP4 public de l'[exemple Kling](https://fal.ai/models/fal-ai/kling-video/v2.5-turbo/pro/image-to-video/api) a été lu sans génération payante : 1920 × 1080, H.264, environ 5,04 s, rejeté comme attendu pour son ratio horizontal. Aucun clip OVA n'a encore été généré ; cette inspection structurelle ne prouve ni la lecture visuelle ni la fidélité au personnage/produit.

## Reste pour fermer M1

1. Fondateur : configurer Supabase et fal dans `.env.local`, appliquer les migrations, fermer les inscriptions et créer deux comptes individuels. Vérifier le prix actif et comptabiliser les dépenses externes éventuelles.
2. Préparer/valider personnage, produit et premier cadre vertical autorisés ; charger puis sauvegarder ces références.
3. Générer un seul plan de cinq secondes. Relever le request ID et le coût réel, fermer/réouvrir le projet, vérifier le même job et le fichier sauvegardé.
4. Tester deux propriétaires avec les services réels, puis reproduire le parcours sur l'hébergement compatible choisi.

## Ensuite : M2 — publicité complète démontrable

1. Gemini API : produire exactement trois Shot Specs structurées, validées puis sauvegardées avec suivi de coût.
2. Générer les trois plans cohérents, conserver/rejeter les prises et sélectionner explicitement une version par plan ; montrer une régénération ciblée.
3. Exporter un vrai MP4 vertical de 20–30 secondes depuis les trois prises sélectionnées, vérifier sa lecture et son coût.
4. Donner une URL privée à 3–5 testeurs ; enregistrer le parcours PearX de 60–90 secondes et les retours réels. Les 10 contacts et 3–5 sessions restent des objectifs, aucun résultat n'est revendiqué.

## Limites et responsables

| Limite                                                                        | Impact                                                                                 | Responsable / résolution                             |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Comptes, clés et configuration distante non fournis                           | Aucune preuve cloud, aucun appel payé, aucune URL déployée                             | Fondateur puis implémentation : guide SETUP          |
| Première génération fal non exécutée                                          | Payload, codec, hébergement du résultat, rétention et tarif restent à accepter en réel | Implémentation : première preuve M1                  |
| Finalisation uniquement pendant une session ouverte                           | Copie reprise à la réouverture ; le calcul continue chez fal                           | Accepté pour M1 ; worker seulement si besoin mesuré  |
| Coûts confirmés et réconciliation administrés manuellement                    | La réserve reste engagée tant que la facture n'est pas vérifiée                        | Fondateur après chaque lot ; procédure SETUP         |
| Historique limité aux 30 derniers jobs plus les actifs, sans sélection finale | Anciens jobs terminés en base, choix pour export reporté à M2                          | Implémentation M2                                    |
| Premier commit incomplet, push et protection de branche non confirmés         | CI préparée mais exécution distante non vérifiée                                       | Ajouter les fichiers du projet, committer et pousser |

Aucun abonnement, achat, appel de génération, déploiement ou contact externe n'a été réalisé pendant cette implémentation.
