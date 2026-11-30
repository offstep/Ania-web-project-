# LURANIA — dossier de conformité à compléter avant publication des politiques

> **Statut : inventaire de travail — pas une politique juridique publiée.**  
> Ce document décrit les éléments repérés dans le code et le schéma actuels, distingue ce qui fonctionne de ce qui est seulement prévu, et liste les informations à confirmer. Il devra être revu après le développement du checkout et des intégrations, puis validé par un conseil compétent dans les pays ciblés.

Dernière revue technique : 30 novembre 2026.

## 1. Périmètre et juridictions à examiner

- Exploitant actuellement situé au Bénin (à confirmer avec l'identité juridique et l'adresse de l'entreprise).
- Le Code du numérique béninois, loi n° 2017-20 du 20 avril 2018, modifiée par la loi n° 2020-35, encadre notamment les données personnelles et le commerce électronique. L'APDP est l'autorité compétente.
- Si LURANIA cible ou suit des personnes dans l'Union européenne, analyser également le RGPD, les règles nationales transposant ePrivacy/cookies et les règles européennes de vente à distance. Ne pas supposer que le RGPD s'applique automatiquement à tout visiteur : le ciblage, l'offre et le suivi doivent être examinés.
- Autres pays de vente/livraison à déterminer avant de finaliser les conditions.

## 2. Identité du vendeur — informations obligatoires à recueillir

À fournir et vérifier avant publication :
- Nom légal complet de la personne ou raison sociale de la société.
- Nom commercial : LURANIA.
- Forme juridique et pays d'immatriculation.
- Adresse géographique complète et adresse de retour.
- Adresse e-mail de contact client et adresse de contact confidentialité.
- Téléphone de contact.
- RCCM / numéro d'immatriculation, IFU / identifiant fiscal et numéro de TVA, si applicables.
- Capital social et siège social, si requis pour la forme juridique.
- Autorisations/licences éventuelles et organisme de contrôle, si l'activité ou certains produits l'exigent.
- Pays dans lesquels les produits sont effectivement proposés et livrés.

**État : incomplet.** Ces données ne doivent pas être inventées dans les futures pages légales.

## 3. Fonctions et données personnelles repérées dans le projet

| Fonction / statut | Données concernées | Finalité à documenter | État technique constaté |
|---|---|---|---|
| Compte client — intégré côté interface | E-mail, mot de passe géré par Supabase Auth, nom complet fourni à l'inscription, identifiant de compte | Création et sécurisation du compte, connexion, récupération d'accès | Email/mot de passe, lien magique, reset et boutons Google/Apple présents dans le code; configuration réelle des fournisseurs à confirmer |
| Profil — schéma prévu | Nom, avatar, type de peau, type de cheveux, langue | Profil et personnalisation | Colonnes présentes dans le schéma; collecte et usage réels à confirmer |
| Catalogue — actif | Produits, marques, catégories, descriptions, prix, images, variantes | Présenter les produits disponibles | Lecture des produits actifs depuis Supabase |
| Favoris — intégré | Identifiant utilisateur, produit, date | Sauvegarder les produits favoris | Synchronisation Supabase pour utilisateurs connectés |
| Routines / journal — partiellement local | Réponses au questionnaire, détails de routine, étapes et dates de complétion | Construire et suivre une routine | Plusieurs données restent locales/de démonstration; confirmer avant toute persistance |
| Adresses — schéma prévu | Destinataire, téléphone, adresse, ville, code postal, région, pays | Livraison des commandes | Table prévue; collecte et checkout non activés |
| Commandes / paiements — non activés | Articles, variantes, quantités, prix, devise, adresse de livraison, statut, prestataire et référence de paiement | Exécution de commande, paiement, livraison, support et obligations comptables | Checkout affiche un message indiquant qu'il n'est pas connecté; aucune commande ni aucun paiement ne doit être annoncé comme actif |
| Newsletter — formulaire présent | Adresse e-mail, date de consentement, source, date de désinscription | Envoi de communications marketing | Enregistrement Supabase avec case à cocher; aucun mécanisme d'envoi ou de désinscription complet n'a été confirmé |
| Présence boutique en direct — intégrée | UUID visiteur aléatoire en session, page/onglet, dernière activité, horodatages; latitude/longitude arrondies uniquement après action de partage | Compter les sessions actives et afficher les positions partagées dans le globe admin | Heartbeat environ toutes les 30 secondes; géolocalisation facultative, désactivable; aucun champ IP dans la table analytique |
| Notifications — fonctionnalité partielle | Permission de notification du navigateur/appareil | Rappels de routine | Permission demandée après action de l'utilisateur; préciser les notifications réellement envoyées et leur fournisseur |
| Fichiers et médias | Images de catalogue/articles; médias client privés prévus | Affichage catalogue et contenus transmis par le client | Buckets publics pour médias de catalogue et bucket privé client; usage client à confirmer |
| Contenus numériques — prévu | Fichier acheté/téléchargé, identifiant de produit et journal d'accès éventuel | Fourniture du contenu numérique | Flux de livraison sécurisée pas encore finalisé; ne pas décrire comme disponible avant test |

### Données à ne pas confondre

- Le suivi en direct ne doit pas être décrit comme une collecte d'adresse IP par LURANIA : le schéma analytique ne comporte pas de colonne IP. Toutefois, les requêtes passent par l'infrastructure de Supabase et les fournisseurs réseau; ne pas promettre qu'aucun journal technique externe ne peut jamais traiter une adresse IP.
- Les coordonnées ne sont envoyées au suivi boutique qu'après activation volontaire du partage de localisation. Elles sont arrondies à deux décimales côté navigateur : cela reste une localisation approximative pouvant révéler une zone.
- Les types de peau/cheveux peuvent révéler des informations personnelles et doivent être évalués selon les réponses réellement collectées et les lois des pays ciblés. Ne pas collecter de données de santé sans analyse préalable.
- Les champs présents dans une base ou un schéma ne prouvent pas qu'une fonctionnalité est activée.

## 4. Cookies, stockage navigateur et traceurs — registre initial

| Élément observé / à vérifier | Technologie / emplacement | Usage | Durée connue | Consentement / action |
|---|---|---|---|---|
| Session Supabase Auth | Stockage navigateur géré par supabase-js (par défaut localStorage) | Maintenir la session de connexion | Jusqu'à expiration / déconnexion / nettoyage; confirmer paramètres exacts | Strictement nécessaire à l'authentification; décrire et vérifier la configuration réelle |
| Identifiant visiteur anonyme | sessionStorage: `lurania-visitor-id` | Relier les heartbeats d'un même onglet/session pour compter les visiteurs actifs | Session d'onglet | Pas un cookie; informer clairement et faire valider la base légale locale |
| Préférence de géolocalisation | sessionStorage: `lurania-location-consent` | Mémoriser le choix de partage de localisation pendant la session | Session d'onglet | Action positive explicite + permission du navigateur |
| Préférence de comptage | Ancienne clé `lurania-live-consent` supprimée du code courant | Ancienne fenêtre de consentement | N/A | Confirmer qu'aucune ancienne version/caches ne la réintroduit |
| Service worker / PWA | `public/sw.js` et Cache API | Fonctionnement de l'application installable et ressources en cache | Selon le code de cache; audit détaillé requis | Ce n'est pas nécessairement un cookie; documenter les ressources et règles d'expiration |
| Notifications navigateur | API Notification / permissions navigateur | Rappels, si réellement activés | Géré par navigateur et appareil | Permission distincte du consentement cookies |
| Polices / ressources externes | Dépendances et URLs à inventorier dans les builds finaux | Chargement de polices, cartes, textures ou médias | Dépend du fournisseur | Vérifier les requêtes réseau et les éventuels cookies/transferts tiers |
| Google / Apple OAuth | Fournisseurs d'identité externes, seulement si activés | Authentification | Selon le fournisseur | Documenter le fournisseur, ses données reçues et ses propres cookies après activation |
| Paiement / livraison / analytics / publicité | Non confirmés à ce stade | À définir | À définir | Ne pas installer de traceur non essentiel avant analyse et mécanisme de choix approprié |

**Point de décision :** ne pas ajouter un bandeau qui bloque artificiellement la boutique tant que l'inventaire réel n'est pas terminé. Si des cookies/traceurs non essentiels sont ajoutés (mesure d'audience non exemptée, publicité, retargeting, etc.), concevoir un gestionnaire permettant accepter, refuser et modifier le choix avec une granularité adaptée. Les traceurs strictement nécessaires doivent être distingués des traceurs facultatifs. Une entrée dans localStorage/sessionStorage n'est pas automatiquement un cookie, mais peut rester un traitement de données personnelles ou une technologie d'accès au terminal à analyser.

## 5. Fournisseurs et transferts de données à confirmer

- Supabase : authentification, base de données, stockage et fonctions; projet hébergé en région Paris (eu-west-3) selon la configuration connue. Confirmer l'entité contractante, le rôle de sous-traitant, les clauses contractuelles, les sous-traitants et les transferts éventuels.
- GitHub Pages / GitHub Actions : hébergement statique et déploiement; confirmer les journaux, régions, conditions et éventuels transferts.
- Google OAuth et Apple OAuth : boutons présents dans le code; état d'activation et attributs transmis à vérifier.
- Service e-mail : aucun prestataire transactionnel/marketing confirmé; identifier qui envoie les liens magiques, réinitialisations et newsletters.
- Paiement : aucun prestataire de paiement de la boutique confirmé; choisir avant d'écrire la politique.
- Livraison : transporteurs, agrégateurs, pays et données transmises à choisir.
- Polices, images, CDN, textures de globe et autres ressources tierces : dresser la liste des domaines effectivement appelés depuis le site public et l'admin.
- Outils de mesure d'audience, publicité, chat, support, anti-fraude : aucun outil additionnel confirmé; ne pas en annoncer dans la politique tant qu'il n'est pas installé.

## 6. Pages et documents à préparer après validation des faits

1. Mentions légales / identification du vendeur.
2. Politique de confidentialité : responsable, finalités, bases légales, catégories de données, destinataires/sous-traitants, transferts internationaux, durées de conservation, droits, contact et autorité de contrôle.
3. Politique cookies et technologies similaires : inventaire réel, finalités, durées, fournisseurs, choix et retrait.
4. Conditions générales de vente (CGV) : prix/devise/taxes, commande, paiement, disponibilité, livraison, retours, rétractation, conformité, garanties, remboursements, réclamations, droit applicable et litiges.
5. Conditions d'utilisation du site / compte : règles d'accès, contenu, propriété intellectuelle, comportements interdits, disponibilité, suspension et responsabilité.
6. Politique de livraison et retours (si séparée des CGV).
7. Conditions propres aux produits numériques : format, compatibilité, accès/téléchargement, licence d'utilisation, support, traitement de la rétractation lorsque l'exécution numérique immédiate est choisie, selon la loi applicable.
8. Politique newsletter / communications commerciales et procédure de désinscription.
9. Informations de sécurité et procédure de demande d'accès/suppression/correction.
10. Registre interne des traitements et analyse des formalités préalables auprès de l'APDP; déterminer si une déclaration, autorisation ou désignation particulière est requise avant mise en production.

## 7. Questions bloquantes à résoudre avant la rédaction finale

- Quelle est l'identité légale exacte du vendeur, son adresse, ses numéros d'immatriculation et de fiscalité ?
- Quels pays seront ciblés et livrés au lancement ? Site uniquement francophone, anglophone, ou multilingue ?
- Les produits physiques seront-ils expédiés depuis quel pays, par quels transporteurs, avec quels délais et frais ?
- Quels moyens de paiement seront réellement proposés, dans quelles devises et par quels prestataires ?
- Les commandes pourront-elles être passées sans compte ?
- Quels e-mails sont envoyés : confirmation de compte, réinitialisation, commande, livraison, marketing ?
- Le formulaire newsletter déclenche-t-il réellement un e-mail de confirmation ? Quel outil envoie et gère les désinscriptions ?
- Quelles données de profil seront réellement demandées (type de peau/cheveux, avatar, date de naissance, etc.) ?
- Quelles données seront conservées pour les visites en direct, pendant combien de temps, et qui peut y accéder ?
- Souhaite-t-on des statistiques sans géolocalisation par défaut, et quelle granularité de localisation est réellement utile ?
- Quels outils externes seront ajoutés (analytics, pixels publicitaires, chat, vidéos, cartes, CDN, polices) ?
- Quelle adresse de contact sera dédiée aux demandes relatives aux données personnelles ?
- Quelle procédure permettra d'exporter, rectifier et supprimer les comptes et données associées ?
- Quelle durée de conservation est nécessaire pour comptes inactifs, commandes, factures, newsletters, journaux de sécurité et demandes clients ?

## 8. Vérifications techniques à effectuer avant validation

- Auditer le stockage réellement utilisé par Supabase Auth et les cookies définis par les domaines de l'hébergement.
- Vérifier le contenu de `public/sw.js`, les caches, leurs clés et leurs durées.
- Examiner les requêtes réseau du site public et de l'admin pour identifier chaque domaine tiers.
- Tester l'inscription, le lien magique, la réinitialisation, OAuth et la déconnexion.
- Corriger le texte newsletter qui annonce une confirmation par e-mail si aucun e-mail de confirmation n'est envoyé; ajouter une vraie désinscription.
- Définir les durées de conservation et automatiser la purge des données de présence obsolètes.
- Vérifier la sécurité/RLS des données de compte, adresses, commandes, newsletter, présence et médias privés.
- Ne pas activer le checkout ni la vente de contenus numériques tant que le flux de paiement, les informations précontractuelles et la livraison ne sont pas testés.
- Faire valider les textes finaux par un juriste connaissant le Bénin et chaque marché effectivement ciblé.

## 9. Sources juridiques de départ

- Ministère béninois chargé du numérique — textes en vigueur, Code du numérique et loi modificative : https://innovation.gouv.bj/textes-juridiques
- APDP Bénin — Code du numérique et fiche pratique de mise en conformité : https://apdp.bj/
- APDP — droits des personnes et principes de protection : https://archive.apdp.bj/proteger/
- Union européenne — information des personnes (RGPD, articles 12 à 14) : https://commission.europa.eu/law/law-topic/data-protection/information-business-and-organisations/obligations_en
- EUR-Lex — directive 2011/83/UE sur les droits des consommateurs et les contrats à distance : https://eur-lex.europa.eu/eli/dir/2011/83/oj

Ces sources sont une base de recherche, pas un avis juridique. Les textes officiels publiés au Journal officiel et les règles nationales applicables aux pays réellement ciblés priment.
