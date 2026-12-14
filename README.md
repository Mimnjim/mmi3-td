# Cine-Cube

## Présentation

Dans le cadre du TP de développement back-end avancé en BUT MMI3, je travaille sur le projet Cine-Cube, une application autour du cinéma.

Le but de ce TP est d'ajouter de nouvelles fonctionnalités au projet existant, notamment la mise à jour des informations des films depuis TMDB et l'envoi de notifications par e-mail aux utilisateurs.

Pour cela, j'utilise AdonisJS et son système de files d'attente, qui permet d'exécuter certaines tâches en arrière-plan sans bloquer le fonctionnement du site.

## Mise en place

J'ai commencé par créer un fork du dépôt fourni par l'enseignant sur GitHub, puis je l'ai cloné sur mon ordinateur pour pouvoir travailler dessus.

J'ai ensuite installé les dépendances avec `npm install` et configuré mon fichier `.env` à partir du fichier `.env.example`. Ce fichier contient notamment les informations nécessaires pour utiliser l'API TMDB. Il reste local et n'est pas envoyé sur GitHub, car il contient des informations confidentielles.

J'ai également généré la clé de l'application avec `node ace generate:key`, puis lancé les migrations et les seeders pour préparer la base de données.

Enfin, j'ai vérifié que le projet fonctionnait correctement en lançant le serveur avec `npm run dev`.

## Mise en place des files d'attente

Pour pouvoir exécuter des tâches en arrière-plan, j'ai installé le paquet `@adonisjs/queue` avec la commande `node ace add @adonisjs/queue`.

J'ai choisi le pilote SQLite, qui permet de stocker les tâches directement dans la base de données du projet. J'ai ensuite lancé la migration créée par le paquet pour ajouter les tables nécessaires au fonctionnement des files d'attente.

J'ai configuré deux files différentes : `tmdb`, qui servira pour les tâches liées aux films, et `mails`, qui sera utilisée pour les envois d'e-mails. J'ai également défini des paramètres de relance en cas d'erreur.

Pour vérifier que le worker pouvait démarrer et écouter ces deux files, j'ai utilisé la commande :

`node ace queue:work --queue=tmdb,mails --hmr`

Le worker s'est bien lancé. Le message indiquant qu'aucun job n'a été trouvé était normal à ce moment-là, car je n'avais pas encore créé de tâches.

## Première synchronisation avec TMDB

J'ai ensuite commencé à travailler sur la mise à jour des informations des films déjà présents dans la base de données.

J'ai d'abord ajouté une méthode dans le service TMDB pour récupérer les détails d'un film à partir de son identifiant. Elle permet notamment de distinguer un film introuvable d'une véritable erreur de requête.

J'ai créé un fichier `movie_mapper.ts` pour centraliser la conversion des données reçues depuis TMDB vers le format utilisé par la base de données. J'ai également repris ce traitement dans le seeder afin de ne pas avoir plusieurs endroits avec la même correspondance entre les champs.

Enfin, j'ai créé `movie_sync_service.ts`. Ce service compare les informations du film enregistrées localement avec celles récupérées depuis TMDB. Il conserve la liste des champs modifiés avec leur ancienne et leur nouvelle valeur. La sauvegarde en base de données est effectuée uniquement lorsqu'une différence est détectée.

Pour tester le fonctionnement, j'ai utilisé le REPL d'AdonisJS afin de récupérer un film de la base de données et de lancer sa synchronisation. Le test a renvoyé une liste vide (`[]`), ce qui signifie qu'aucune différence n'a été détectée pour ce film.

## Suite du TP

Les prochaines étapes consistent à mettre en place les jobs de synchronisation, leur planification automatique, l'importation des prochains films et le système d'alertes par e-mail.