# Périmètre du MVP OVA

Livrer une URL privée utilisable par 3 à 5 testeurs et une démonstration enregistrable de 60 à 90 secondes. Le produit doit produire une publicité verticale de 20 à 30 secondes et conserver le contexte lorsqu'un seul plan change.

## Promesse à vérifier

Un créateur peut corriger une séquence sans reconstruire son contexte ni régénérer les plans déjà retenus. Une Bible et des références communes sont des moyens de contrôle ; leur présence ne constitue pas une preuve de continuité visuelle.

## Parcours retenu

1. Se connecter avec un compte de test individuel provisionné par le fondateur.
2. Créer un projet : marque, objectif, audience, message et ton.
3. Définir la Production Bible : personnage, produit, décor, palette et contraintes. Importer les références avec leur provenance.
4. Demander trois Shot Specs à Gemini, les relire et les modifier. Aucun appel vidéo automatique.
5. Importer et valider une image de départ par plan, dérivée des mêmes références. La création de ces images peut rester accompagnée, en dehors d'OVA, pendant ce sprint.
6. Générer les plans, voir leur état et le montant estimé engagé, puis examiner les sorties.
7. Retenir une version ou la rejeter avec une raison. Modifier le plan 2 et le régénérer ; les sélections des plans 1 et 3 restent identiques.
8. Exporter les trois versions retenues en un fichier MP4 vertical ; conserver l'historique et la composition exacte de l'export.

## Interface

Trois vues suffisent : connexion, liste des projets, espace de production. Dans l'espace de production : contexte et références à gauche, trois cartes de plans au centre, détail/version du plan sélectionné à droite. L'historique appartient au plan ; il ne demande pas un module séparé.

Actions explicites : `Save context`, `Draft 3 shots`, `Approve start frame`, `Generate`, `Accept take`, `Reject`, `Regenerate shot`, `Export video`. Afficher séparément `Estimated committed`, `Confirmed spend` et `Pending reconciliation` si nécessaire. Ne jamais afficher un montant inconnu comme zéro.

## Critères de livraison

| Critère             | Vérification observable                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Accès privé         | Deux comptes distincts ; B ne peut lire ni modifier les projets ou médias privés de A, même en changeant un identifiant        |
| Persistance         | Brief, Bible, plans, références et sélections sont identiques après déconnexion/reconnexion                                    |
| AI Director réel    | Réponse API valide, exactement trois plans, références existantes et durées acceptées par le modèle choisi                     |
| Génération réelle   | Les trois clips possèdent un identifiant fournisseur et une provenance consultable                                             |
| Asynchrone          | Rafraîchir ou fermer l'onglet ne relance pas une génération ; réouvrir reprend la consultation de la même tâche                |
| Régénération isolée | Seule une nouvelle tentative du plan 2 est créée ; les identifiants retenus des plans 1 et 3 ne changent pas                   |
| Versions            | Modifier la Bible ne réécrit pas les paramètres ni les références des générations précédentes                                  |
| Budget              | Deux appels simultanés ne peuvent engager ensemble plus que le budget restant ; appels Director, références et exports comptés |
| Export              | Un MP4 9:16 de 20 à 30 secondes est téléchargeable depuis l'URL déployée et utilise les trois versions explicitement retenues  |
| Continuité          | Un évaluateur examine personnage, produit et style ; les défauts et les rejets sont consignés                                  |
| Preuves             | Durées réelles, tentatives, coûts et retours existent ; aucun résultat simulé n'est présenté comme une mesure                  |

## Limites assumées

Une seule personne propriétaire par projet ; pas de partage collaboratif ni de droits complexes. Testeurs sur des projets séparés, avec copie du projet de démonstration s'ils le souhaitent. Provisionnement des comptes par le fondateur, pas d'inscription publique.

Un modèle vidéo actif. Export avec coupes simples, sans éditeur de montage, musique ou typographie obligatoires. Import d'images préparées avec assistance ; pas de générateur de références intégré exigé. Aucun lancement public, paiement, Campaign Intelligence, publication sociale, analytics publicitaires ou évaluation automatique de continuité.

Ces limites ne retirent ni l'AI Director, ni la génération réelle, ni l'export de l'application. Un montage externe éventuel de la présentation PearX doit être clairement distingué de l'export OVA.
