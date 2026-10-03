# Exécution du 2 au 4 octobre 2026

Le jalon final est une démonstration réelle et un MVP privé utilisable. Le fondateur prépare les comptes, teste le produit et organise les entretiens. Antigravity prend la refonte visuelle ; Codex prend l'intégration serveur et les preuves de fonctionnement, selon les limites de fichiers du [jalon M1](MILESTONE-1.md).

**Replanification du 3 octobre :** le code M1 est vérifié localement, mais le premier appel réel et l'URL distante restent à prouver. Le prochain bloc prioritaire est donc la clôture M1, visée le 3 octobre en 4–6 heures après disponibilité des accès et références. Puis M2 réunit Gemini, les trois prises, la régénération ciblée et l'export. La refonte avance en parallèle ; sa recette s'effectue avant de fermer M1. Le calendrier initial ci-dessous est un repère historique, pas une liste de tâches réalisées.

Pear affiche une échéance au 4 octobre, 23 h 59 PST. Conserver cet intitulé exact : il existe une différence entre PST au sens strict et l'heure locale californienne en octobre. Pour éviter d'en dépendre, viser la soumission le **4 octobre à 22 h UTC**, avec vidéo et preuves figées à **18 h UTC**. [Échéance officielle PearX](https://pear.vc/pearx-application/)

## Calendrier initial et critères conservés

| Quand                          | Travail                                                                                            | Condition de sortie                                                                         |
| ------------------------------ | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 2 octobre, premier bloc de 2 h | Accès Gemini/fal/Supabase ; image autorisée ; 2 clips comparables de 5 s maximum par modèle        | Au moins un aller-retour API réel, coût relevé, résultat récupéré après redémarrage         |
| 2 octobre, bloc suivant        | Application unique, comptes privés, schéma/RLS, stockage ; première URL sur hébergement compatible | Connexion réelle et projet récupérable après reconnexion ; essai d'isolation avec 2 comptes |
| 2 octobre, fin de journée      | Director, première Shot Spec, job persistant et un clip dans OVA                                   | Génération lancée depuis l'interface, fermeture/réouverture sans double appel               |
| 3 octobre, matin               | Trois plans, snapshots, sélection/rejet, correction du plan 2                                      | Les deux autres plans gardent exactement leur version retenue                               |
| 3 octobre, après-midi          | Export MP4, quotas testeurs, récupération d'erreurs                                                | Une publicité de 20 s exportée depuis la version déployée                                   |
| 3 octobre, fin de journée      | Première session externe et corrections                                                            | Un professionnel réalise une tâche ; faits et difficultés consignés                         |
| 4 octobre, avant 18 h UTC      | Autres tests, recette, enregistrement, bilan de coûts                                              | URL vérifiée, vidéo 60–90 s, preuves réelles et limites explicites                          |
| 4 octobre, 18–22 h UTC         | Marge de reprise et candidature                                                                    | Soumission préparée et envoyée par le fondateur                                             |

Si les accès sont retardés, avancer sur persistance, contrôle d'accès et validation des données. Un mode simulé éventuel reste visible et réservé au développement ; il ne valide jamais le jalon vidéo.

## Budget de génération

| Enveloppe                      | USD maximum | Usage                                                                            |
| ------------------------------ | ----------: | -------------------------------------------------------------------------------- |
| Références et images de départ |           3 | Personnage, produit et trois cadres cohérents                                    |
| Director                       |           1 | Specs et réparations limitées                                                    |
| Comparaison initiale           |           2 | Même image et même mouvement pour Wan/Kling                                      |
| Séquence et reprises           |           7 | Trois plans finaux et régénération démontrée                                     |
| Testeurs                       |           3 | Petites allocations individuelles ; entretiens possibles sans génération payante |
| Assemblages                    |           1 | Vérification et export final, tarif à confirmer avant appel                      |
| Réserve protégée               |           3 | Incident ou reprise ; aucune dépense automatique de confort                      |
| **Total**                      |      **20** | Tous les outils et appels compris                                                |

Repères indicatifs vérifiés : Kling 2.5 Turbo Pro est affiché à 0,35 USD/5 s et 0,07 USD/seconde supplémentaire ; Wan 2.5 à 0,10 USD/seconde en 720p. Une séquence 5 + 10 + 5 s correspond donc à environ 1,40 USD ou 2 USD de vidéo brute, avant rejets, images, Director et export. Ce calcul n'est ni une facture ni une garantie de qualité. Reconfirmer les tarifs de l'endpoint au moment de l'appel. [Tarifs Kling publiés par fal](https://fal.ai/explore/image-to-video-apis), [Wan 2.5](https://fal.ai/models/fal-ai/wan-25-preview/image-to-video)

À prix inchangé, deux essais de 5 s par modèle coûtent environ 1,70 USD. Si la première paire suffit à éliminer une option, arrêter à une paire. Choisir d'abord la tenue du visage/flacon et le respect du mouvement ; départager ensuite par coût et latence. Ne pas généraliser ce mini-test en benchmark du marché. Veo reste hors des essais initiaux.

## À préparer par le fondateur

- Un projet Supabase, la configuration URL/clé publique et une clé serveur placée uniquement dans l'environnement privé.
- Une clé Gemini API ; vérifier disponibilité du modèle de texte choisi, quota et facturation. Aucun crédit API présumé depuis Gemini Pro.
- Un compte fal et une clé dédiée au sprint. Déposer/configurer les moyens de paiement soi-même, sans dépasser l'enveloppe convenue.
- Un dépôt distant et accès au déploiement ; indiquer le plan Vercel existant. En l'absence d'offre compatible, décider du repli Render avant publication.
- Les adresses de 3 à 5 testeurs pour créer leurs comptes séparés. Aucun accès au tableau de bord Supabase à leur donner.

Placer les secrets dans un fichier `.env.local` ignoré par Git, puis dans les paramètres du déploiement. Ne pas les coller dans les documents, captures ou journaux. Les identifiants précis des modèles seront ajoutés à la configuration après vérification de leur disponibilité ; aucun modèle d'image ancien n'est présumé disponible.

## Consigne d'implémentation pour Antigravity ou Codex

Lire README, PRD et ARCHITECTURE avant de modifier les fichiers. Construire une tranche fonctionnelle à la fois : compte → projet sauvegardé → plan → soumission → reprise → fichier privé. Présenter le diff et les preuves du jalon avant d'étendre la surface.

Garder les types et validateurs dans un module de domaine, les accès Supabase et fournisseurs côté serveur, et les composants au plus près de leur vue. Éviter les classes de repository génériques, les frameworks d'agents, les faux modules de campagne et les composants inutilisés. Ne pas créer plusieurs représentations manuelles divergentes du même schéma ; dériver les types/validateurs ou remplacer explicitement le contrat initial par une source unique lors de l'implémentation.

Verrouiller les dépendances après installation ; ne jamais renommer une version simulée en version réelle. Aucun agent ne modifie simultanément les mêmes fichiers : si une tâche est confiée à Antigravity, en définir d'abord le périmètre et le responsable.

## Recette ciblée

Automatiser les invariants à impact réel : budget concurrent, déduplication d'un double clic, snapshot immuable, appartenance des références au projet, export des seules versions retenues. Tester l'isolation RLS et Storage avec deux comptes réels. Vérifier une erreur fournisseur, un résultat inconnu, une copie interrompue et une réouverture d'onglet.

Terminer par un parcours de bout en bout sur l'URL déployée. Contrôler la lecture du MP4 téléchargé, ses dimensions/durée et l'identité des trois sources. Vérifier l'interface sans secrets et l'absence d'appel payant au rafraîchissement. Pas de batterie de tests qui recopie simplement les setters ou le texte de l'interface.

## Décisions en cas de blocage

- API vidéo inaccessible au premier bloc : résoudre compte/modèle/quota avant de polir les écrans.
- Continuité insuffisante : améliorer les images de départ, réduire les mouvements et garder le même fournisseur ; ne pas masquer les rejets.
- Coût engagé à 17 USD : suspendre les nouvelles générations et protéger l'export. Le plafond de 20 USD ne se relève pas implicitement.
- Export cloud indisponible : conserver les clips et réparer l'export. Un montage externe peut sauver la présentation, mais le critère d'export MVP reste non atteint et doit être déclaré.
- Peu de testeurs : consigner le nombre réel, leurs tâches et leurs engagements ; aucune traction déduite de simples compliments.

## Contact et apprentissage

Objectif : 10 prises de contact ciblées, 3 à 5 entretiens/tests. Le fondateur choisit les personnes accessibles et envoie les messages ; aucune prospection automatique n'est prévue ici.

Message proposé : « Bonjour [prénom], je construis OVA pour garder le même personnage, le même produit et les références lorsqu'on corrige une vidéo IA de plusieurs plans. Je cherche à observer un professionnel pendant 15 minutes sur une courte publicité, et comprendre comment il fait aujourd'hui. Serais-tu disponible les 3 ou 4 octobre ? Le prototype est encore limité ; un retour critique m'aiderait beaucoup. »

Pendant le test : partir de leur dernière production ; faire modifier le plan 2 ; observer s'ils comprennent ce qui reste conservé ; demander ce qui empêcherait un usage réel. Terminer par une action concrète possible : prochain essai, brief à apporter, date d'une seconde session. Demander l'autorisation avant toute citation nominative.

Consigner par session : rôle, date, tâche, aide nécessaire, durée, tentatives, défauts observés et engagement éventuel. Aucun nom n'est inventé pour remplir un tableau. Tenir séparément les mesures produit et les objectifs commerciaux.
