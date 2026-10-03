# M1 — Premier plan réel sur une URL privée

Défini le 3 octobre 2026. Ce jalon ferme la validation réelle du M1 déjà implémenté localement. Le code et les tests locaux existent ; la génération cloud et le déploiement ne sont pas encore prouvés.

## Résultat attendu

Depuis une URL privée, le fondateur se connecte, retrouve son projet NÉRÉ, sauvegarde la Bible et les références, lance un clip vertical de cinq secondes, ferme le projet puis retrouve la même tentative et sa vidéo sauvegardée. Un deuxième compte reste isolé. Le coût est rapproché du tableau de bord fal.

Le livrable de sortie réunit l'URL, deux comptes de recette séparés, un projet persistant, un MP4 réel lisible et un relevé de preuve sans secrets. Il ne constitue pas encore la publicité finale de trois plans.

## Délai et enveloppe

- Cible : clôture le 3 octobre, pour préserver le 4 octobre pour la publicité complète, les tests et la démonstration.
- Charge visée : 4–6 heures de travail concentré à partir de la disponibilité des accès et des références. La file fournisseur et la refonte peuvent modifier cette durée ; ce n'est pas une garantie de délai.
- Plafond de ce jalon : **3 USD**, inclus dans les **20 USD du sprint**, préparation des références et essais compris. Enveloppe de travail à suivre manuellement, pas un nouveau quota déjà imposé par le code.
- Commencer par un clip de 5 secondes. Un second essai de 5 secondes au maximum si une correction précise le justifie et si le budget le permet. Vérifier le tarif avant appel et conserver les coûts des échecs ou résultats incertains.
- Prélever cette enveloppe dans les postes références et essais du sprint ; aucune enveloppe ne s'ajoute au total. Aucun abonnement ni achat de domaine n'est nécessaire à la preuve.

## Répartition et dépendances

| Responsable | Travail                                                                                                                                                              | Livrable / dépendance                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Fondateur   | Fournir le projet Supabase, les accès fal et l'hébergement compatible ; renseigner les secrets dans les environnements ; valider les médias et la direction visuelle | Accès utilisables, plafond connu, références autorisées ; procédure dans [SETUP](SETUP.md) |
| Codex       | Configurer et vérifier la persistance, l'isolation, les appels serveur, la reprise, le budget et le déploiement à partir des accès fournis                           | Parcours réel vérifié et preuves consignées                                                |
| Antigravity | Refaire la présentation de l'écran de production et ses états, puis harmoniser la connexion et la navigation nécessaires au parcours                                 | Interface anglaise, lisible sur desktop et mobile, validée par le fondateur                |

Antigravity travaille sur les composants visuels, les styles, les pages et les layouts. Codex travaille sur `src/server/`, `src/domain/`, `src/app/api/` et `supabase/`. Les fichiers de logique client partagée, notamment `src/components/use-production.ts` et `src/lib/browser.ts`, demandent une coordination avant modification ; aucune édition simultanée. Les contrats serveur et protections de coût doivent rester opérationnels après la refonte.

La connexion au cloud peut avancer pendant la refonte. La recette finale porte sur l'interface fusionnée et déployée. Tout changement de contrat nécessaire est discuté avant de modifier ses consommateurs.

## Ordre d'exécution

| Étape        | Travail borné                                                                                                                              | Preuve de sortie                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| 1. Connecter | Appliquer les migrations, configurer Auth et Storage privés, fermer l'inscription publique, créer deux comptes, renseigner le tarif fal    | Connexion et sauvegarde réelle ; second compte isolé                     |
| 2. Préparer  | Importer personnage, produit et une composition verticale approuvée pour le plan 1 ; sauvegarder le contexte, la Bible et les trois fiches | Même document retrouvé après reconnexion, médias rattachés au bon projet |
| 3. Générer   | Admettre le coût, soumettre le plan 1, conserver son identifiant et fermer/réouvrir le projet                                              | Une seule requête fournisseur, même job repris, MP4 copié dans Storage   |
| 4. Déployer  | Déployer sur l'hébergement compatible choisi, intégrer l'interface validée et les variables privées                                        | URL accessible depuis un autre navigateur, sans serveur local requis     |
| 5. Recetter  | Répéter le parcours sur cette URL, vérifier le résultat et rapprocher la dépense                                                           | Tous les critères ci-dessous documentés                                  |

Préparer le déploiement dès l'étape 1 pour ne pas découvrir une incompatibilité d'hébergement à la fin. La validation locale peut débloquer une erreur d'intégration, mais seule la recette distante ferme le jalon.

## Critères d'acceptation obligatoires

- [ ] L'URL distante fonctionne après arrêt du serveur local ; la connexion privée fonctionne et les inscriptions publiques sont fermées.
- [ ] Contexte, Bible, références et trois fiches de plans persistent après déconnexion/reconnexion ; une sauvegarde crée une révision sans modifier la précédente.
- [ ] Le deuxième compte ne voit pas le projet du premier et ne peut ni le modifier ni obtenir un accès à ses médias par les routes/API ou les politiques Storage.
- [ ] Le premier clip est un vrai MP4 vertical 9:16, lisible, d'environ cinq secondes ; le fondateur reconnaît le personnage et le produit des références, sans déformation majeure acceptée silencieusement.
- [ ] Après fermeture/réouverture, la même tentative est récupérée. Rafraîchissement, synchronisation et répétition de la même demande ne créent pas un deuxième appel payant.
- [ ] Le résultat est copié dans le bucket privé et reste accessible depuis OVA indépendamment de son URL fournisseur.
- [ ] Réservation, modèle, request ID et coût confirmé sont traçables ; les dépenses externes et éventuels essais rejetés sont inclus dans le bilan.
- [ ] L'interface finale est approuvée par le fondateur ; chargement, attente, succès et erreurs sont compréhensibles, et aucune donnée d'exemple ne se présente comme un résultat réel.
- [ ] `npm run check` passe après intégration des changements ; les contrôles locaux et les preuves cloud restent distingués.

Consigner dans [STATUS](STATUS.md) la date, l'URL, la révision, l'identifiant du job et du fournisseur, le chemin privé de l'actif, durée/ratio, coût vérifié et résultat des contrôles. Ne pas publier de mots de passe, clés ou URLs signées dans ce relevé.

## Règles d'arrêt et de reprise

- Accès manquants : finaliser les préparatifs et la refonte, mais garder le jalon ouvert ; aucune simulation ne remplace la preuve.
- Soumission incertaine : conserver la réservation et réconcilier dans fal ; aucune relance automatique.
- Visuel incohérent : corriger l'image de départ ou réduire le mouvement avant le second essai. Après deux essais ou 3 USD engagés, arrêter et identifier la cause avant toute réallocation explicite.
- Hébergement incompatible : utiliser le repli documenté après vérification de sa disponibilité, sans ajouter un abonnement implicitement.
- Refonte tardive : valider le parcours fonctionnel sur l'interface actuelle, puis refaire la recette critique après intégration du visuel. Ne pas considérer la validation visuelle comme acquise.

## Jalon suivant

**M2 — publicité NÉRÉ complète et démonstration PearX.** Ajouter la proposition de trois Shot Specs par Gemini, les trois clips cohérents, la sélection explicite des prises, une régénération ciblée, puis l'export MP4 de 20–30 secondes. Donner accès à 3–5 testeurs ciblés et enregistrer un parcours de 60–90 secondes ; documenter uniquement les retours effectivement obtenus.

Gemini, export et sélection finale restent des exigences du MVP. Leur report à M2 réduit le nombre d'intégrations à déboguer simultanément ; il ne les retire pas du périmètre final. Les fonctions de campagne, de publication et d'analytics restent hors sprint.
