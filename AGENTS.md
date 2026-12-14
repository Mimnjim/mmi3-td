# AGENTS.md

## 1. Contexte du projet

Projet `mmi3-td`, réalisé dans le cadre du BUT MMI 3, pour le TP de développement back avancé.

L'objectif est de synchroniser un catalogue de films avec l'API TMDB, d'importer les prochaines sorties en France et de permettre aux utilisateurs de recevoir des alertes par email le jour de la sortie d'un film suivi.

**Stack technique :**
- AdonisJS et TypeScript
- Lucid ORM
- SQLite
- Luxon pour la gestion des dates et des fuseaux horaires
- API TMDB pour les données des films
- `@adonisjs/queue` pour les traitements en arrière-plan
- `@adonisjs/mail` pour les emails

Le projet est un fork de `batosai/mmi3-td`.

## 2. Commandes du projet

Commandes principales :

| Action | Commande |
|---|---|
| Installer les dépendances | `npm install` |
| Démarrer le serveur | `npm run dev` |
| Générer la clé de l'application | `node ace generate:key` |
| Exécuter les migrations | `node ace migration:run` |
| Exécuter le seeder | `node ace db:seed` |
| Vérifier les types | `npm run typecheck` |

Avant de proposer une commande pour le worker, les tests ou la planification, vérifier les scripts et la configuration réellement présents dans le projet.

## 3. Contraintes obligatoires du TP

- Utiliser `@adonisjs/queue` avec le driver `database` et SQLite pour tous les traitements en arrière-plan.
- Utiliser les files dédiées `tmdb` pour les traitements liés aux films et `mails` pour les emails.
- Les jobs doivent être exécutés par un worker.
- Utiliser la planification de `@adonisjs/queue` pour les tâches récurrentes.
- Utiliser le fuseau horaire `Europe/Paris` pour les planifications.
- La synchronisation complète du catalogue doit être planifiée à 3h.
- L'import des prochaines sorties doit être planifié avant cette synchronisation.
- Les alertes de sortie doivent être planifiées à 8h, après la synchronisation.
- Utiliser `@adonisjs/mail` pour les emails.

**Interdictions :**
- Ne pas utiliser de cron système.
- Ne pas utiliser `node-cron` ou un autre planificateur externe.
- Ne pas utiliser `setInterval` pour les tâches récurrentes.
- Ne pas exécuter de traitement long directement dans une requête HTTP.
- Ne pas envoyer un email en attendant sa livraison dans une requête HTTP.

## 4. Organisation et conventions de développement

Avant de créer un fichier, vérifier l'organisation existante du projet et respecter les conventions AdonisJS déjà utilisées.

- Placer les services, jobs, commandes Ace, modèles et contrôleurs dans les emplacements adaptés à leur rôle.
- Réutiliser les services existants plutôt que dupliquer du code.
- Centraliser la conversion des données TMDB vers les attributs du modèle Film.
- Centraliser les règles métier qui doivent être partagées entre plusieurs parties de l'application.
- Utiliser TypeScript et respecter les types existants.
- Utiliser Luxon pour les calculs et comparaisons de dates lorsque nécessaire.
- Conserver les commentaires en français lorsqu'ils sont utiles.
- Garder les noms de classes, méthodes, variables et fichiers cohérents avec les conventions du projet.

## 5. Jobs et traitements en arrière-plan

- Prévoir un job individuel par film pour la synchronisation TMDB.
- Une erreur sur un film ne doit pas bloquer les autres films.
- Configurer les nouvelles tentatives avec un délai progressif.
- Ne pas réessayer les erreurs 404 de TMDB.
- Gérer les films supprimés de la base avant l'exécution d'un job.
- Enregistrer les erreurs définitives et les informations utiles dans les logs.
- Éviter les doublons lors de la mise en file et de l'import des films.
- Pour les emails, prévoir un job individuel par email.
- Ne marquer une alerte comme envoyée qu'après la réussite de son envoi.
- Garantir qu'un utilisateur ne reçoit pas deux fois la même alerte.

## 6. Base de données et dates

- Utiliser Lucid ORM pour les interactions avec la base de données.
- Éviter les écritures inutiles : ne sauvegarder un film que si ses données ont changé.
- Prévoir les contraintes d'unicité nécessaires directement dans la base.
- Utiliser les clés étrangères et les suppressions en cascade lorsque le besoin le demande.
- Respecter le format de date TMDB `AAAA-MM-JJ` et la gestion des dates côté Luxon.
- Faire attention au fuseau horaire lors des comparaisons avec la date du jour.
- Ne pas modifier une migration déjà exécutée sans vérifier les conséquences sur la base existante.

## 7. Sécurité

- Ne jamais lire, afficher, partager ou commiter le contenu de `.env`.
- Ne jamais exposer les clés TMDB, les jetons ou les secrets.
- Ne jamais ajouter `.env` à Git.
- Vérifier `.gitignore` avant tout commit.
- Ne pas commiter les fichiers de configuration locaux contenant des secrets, notamment `.claude/settings.local.json`.
- Utiliser les variables d'environnement pour les informations sensibles.

## 8. Méthode de travail avec l'agent IA

Pour chaque nouvelle étape du TP :

1. Expliquer le besoin et proposer un plan avant de coder.
2. Présenter les fichiers qui seront créés ou modifiés et leur rôle.
3. Privilégier la documentation officielle d'AdonisJS et des paquets utilisés.
4. Avancer progressivement, sans modifier plusieurs parties du projet inutilement.
5. Expliquer le code et les choix techniques de manière accessible.
6. Fournir les commandes de vérification et expliquer les résultats attendus.
7. Signaler les limites, les erreurs possibles et les éventuelles alternatives.
8. Ne pas prétendre qu'une fonctionnalité fonctionne sans l'avoir vérifiée.

L'objectif est de comprendre chaque fichier et chaque choix technique afin de pouvoir les expliquer à l'enseignant.

## 9. Git et suivi du TP

- Faire des commits réguliers, avec des messages explicites.
- Utiliser des messages de commit courts et descriptifs, de préférence en anglais.
- Faire évoluer `AGENTS.md` au fil du TP lorsque de nouvelles règles sont nécessaires.
- Effectuer des commits dédiés aux modifications d'`AGENTS.md`.
- Mettre à jour le `README.md` à la fin de chaque étape importante, avec ses propres explications.
- Conserver les conversations IA importantes dans `docs/ia/`.
- Pousser le travail sur le fork GitHub à la fin de chaque séance.