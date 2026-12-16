# Cine-Cube

## Présentation

Dans le cadre du TP de développement back-end avancé en BUT MMI3, je travaille sur le projet Cine-Cube, une application autour du cinéma.

Le but de ce TP est d'ajouter de nouvelles fonctionnalités au projet existant, notamment la mise à jour des informations des films depuis TMDB et l'envoi de notifications par e-mail aux utilisateurs.

Pour cela, j'utilise AdonisJS et son système de files d'attente, qui permet d'exécuter certaines tâches en arrière-plan sans bloquer le fonctionnement du site.

## Étape 0 — Mise en place du projet

J'ai commencé par créer un fork du dépôt fourni par l'enseignant sur GitHub, puis je l'ai cloné sur mon ordinateur pour pouvoir travailler dessus.

J'ai ensuite installé les dépendances avec `npm install` et configuré mon fichier `.env` à partir du fichier `.env.example`. Ce fichier contient notamment les informations nécessaires pour utiliser l'API TMDB. Il reste local et n'est pas envoyé sur GitHub, car il contient des informations confidentielles.

J'ai également généré la clé de l'application avec `node ace generate:key`, puis lancé les migrations et les seeders pour préparer la base de données.

Enfin, j'ai vérifié que le projet fonctionnait correctement en lançant le serveur avec `npm run dev`.

## Étape 1 — Mise en place des files d'attente

Pour pouvoir exécuter des tâches en arrière-plan, j'ai installé le paquet `@adonisjs/queue` avec la commande `node ace add @adonisjs/queue`.

J'ai choisi le pilote SQLite, qui permet de stocker les tâches directement dans la base de données du projet. J'ai ensuite lancé la migration créée par le paquet pour ajouter les tables nécessaires au fonctionnement des files d'attente.

J'ai configuré deux files différentes : `tmdb`, qui servira pour les tâches liées aux films, et `mails`, qui sera utilisée pour les envois d'e-mails. J'ai également défini des paramètres de relance en cas d'erreur.

Pour vérifier que le worker pouvait démarrer et écouter ces deux files, j'ai utilisé la commande :

`node ace queue:work --queue=tmdb,mails --hmr`

Le worker s'est bien lancé. Le message indiquant qu'aucun job n'a été trouvé était normal à ce moment-là, car je n'avais pas encore créé de tâches.

### Comprendre le fonctionnement des files d'attente

**Quels processus tournent quand l'application fonctionne ? Qui enregistre une planification, qui l'exécute ?**

L'application fonctionne avec plusieurs rôles distincts. Le serveur HTTP reçoit les demandes des utilisateurs et leur renvoie les pages du site. Le worker fonctionne séparément : il récupère les tâches enregistrées dans les files d'attente et les exécute en arrière-plan.

Les tâches récurrentes sont déclarées dans le système de planification de l'application. Celui-ci permet de définir à quel moment un job doit être ajouté à une file d'attente. Le worker prend ensuite en charge son exécution.

L'intérêt de ce fonctionnement est de ne pas bloquer le serveur pendant les traitements plus longs. Les tâches sont enregistrées dans la base de données et peuvent être retentées en cas d'erreur, contrairement à une simple tâche lancée directement pendant une requête HTTP.

## Étape 2 — Première synchronisation avec TMDB

J'ai ensuite commencé à travailler sur la mise à jour des informations des films déjà présents dans la base de données.

J'ai d'abord ajouté une méthode dans le service TMDB pour récupérer les détails d'un film à partir de son identifiant. Elle permet notamment de distinguer un film introuvable d'une véritable erreur de requête.

J'ai créé un fichier `movie_mapper.ts` pour centraliser la conversion des données reçues depuis TMDB vers le format utilisé par la base de données. J'ai également repris ce traitement dans le seeder afin de ne pas avoir plusieurs endroits avec la même correspondance entre les champs.

Enfin, j'ai créé `movie_sync_service.ts`. Ce service compare les informations du film enregistrées localement avec celles récupérées depuis TMDB. Il conserve la liste des champs modifiés avec leur ancienne et leur nouvelle valeur. La sauvegarde en base de données est effectuée uniquement lorsqu'une différence est détectée.

Pour tester le fonctionnement, j'ai utilisé le REPL d'AdonisJS afin de récupérer un film de la base de données et de lancer sa synchronisation. Le test a renvoyé une liste vide (`[]`), ce qui signifie qu'aucune différence n'a été détectée pour ce film.

## Étape 3 — Jobs de synchronisation

Pour cette étape, j'ai créé deux jobs dans le dossier `app/jobs`.

Le premier, `sync_movie.ts`, permet de synchroniser un film précis. Il reçoit son identifiant dans la base de données, récupère le film puis utilise le service `movie_sync_service.ts` créé précédemment. Si le film n'existe plus dans la base, le job s'arrête avec un avertissement dans les logs. Si TMDB ne trouve pas le film, il s'arrête également sans provoquer de nouvelle tentative.

Le second, `sync_all_movies.ts`, permet de lancer la synchronisation de tout le catalogue. Il récupère les identifiants des films présents en base et ajoute un job individuel pour chacun dans la file `tmdb`.

Les deux jobs utilisent la file `tmdb`. Les erreurs temporaires peuvent être retentées grâce à la configuration des tentatives et du délai progressif dans `config/queue.ts`. En cas d'échec définitif, un message est enregistré dans les logs.

J'ai testé les deux jobs depuis le REPL d'AdonisJS. J'ai pu les ajouter à la file et vérifier leur exécution en lançant le worker avec `node ace queue:work --queue=tmdb --hmr`. La synchronisation globale a ajouté 99 jobs individuels. Les logs ont montré que certains films étaient déjà à jour et que d'autres avaient été modifiés depuis TMDB.

### Pourquoi créer un job par film plutôt qu'un seul job qui boucle sur tout le catalogue ?

Créer un job par film permet de traiter chaque synchronisation indépendamment. Si un film provoque une erreur, cela n'empêche pas les autres films d'être synchronisés. On peut également retenter uniquement le job qui a échoué, sans devoir recommencer toute la synchronisation du catalogue.

Cela permet aussi au worker de répartir les tâches et de mieux gérer la charge de travail.

## Étape 4 — Planification de la synchronisation quotidienne

J'ai ensuite ajouté une planification dans le fichier `start/scheduler.ts` pour lancer automatiquement la synchronisation de tout le catalogue chaque jour à 3 h du matin.

J'utilise une expression cron (`0 3 * * *`) avec le fuseau horaire `Europe/Paris`, afin que l'exécution respecte l'heure locale, y compris lors des changements d'heure.

J'ai également attribué un identifiant fixe à cette planification (`daily-movie-sync`). Cela permet de retrouver la même planification lorsque l'application redémarre, plutôt que d'en créer une nouvelle à chaque fois.

Pour vérifier son fonctionnement sans attendre 3 h du matin, j'ai utilisé le REPL d'AdonisJS pour retrouver la planification et déclencher son exécution manuellement avec `schedule.trigger()`.

Le worker a ensuite traité le job de synchronisation globale, qui a ajouté 99 jobs individuels dans la file `tmdb`. Les logs ont confirmé leur traitement.

## Étape 5 — Création de la commande `movies:sync`

J'ai créé une commande Ace avec `node ace make:command movies:sync`, dans le fichier `commands/movies_sync.ts`.

Elle permet de synchroniser un film directement avec son identifiant, ou de lancer la synchronisation de tout le catalogue avec `--all`. L'option `--queue` permet de placer le travail dans la file `tmdb` au lieu de l'exécuter immédiatement.

Pour éviter de refaire le même code, la commande réutilise le service `movie_sync_service` et les jobs `SyncMovie` et `SyncAllMovies` créés aux étapes précédentes.

J'ai ajouté des vérifications pour refuser les identifiants invalides, les films absents de la base et les combinaisons d'arguments incorrectes. La commande affiche aussi les changements détectés ou indique qu'un film est déjà à jour.

J'ai effectué plusieurs tests :
- `node ace movies:sync 1` : le film était déjà à jour.
- `node ace movies:sync 1 --queue` : la demande a été ajoutée à la file.
- `node ace movies:sync --all --queue` : la synchronisation du catalogue a été ajoutée à la file.
- `node ace movies:sync --all` : les 99 films ont été vérifiés, sans modification ni erreur.
- `node ace movies:sync 999999` : le film introuvable a été signalé.
- `node ace movies:sync 1 --all` : la combinaison incorrecte a été refusée.

Le `npm run typecheck` ne signale plus d'erreur dans ma nouvelle commande. Il reste deux erreurs déjà présentes dans le projet : une variable inutilisée dans `reviews_controller.ts` et un problème de type dans `api_provider.ts`.

## Étape 6 — Import des prochaines sorties

Pour cette étape, j'ai ajouté une fonctionnalité permettant de récupérer les films prochainement à l'affiche en France depuis TMDB.

J'ai commencé par ajouter une méthode `upcoming()` dans `tmdb_service.ts`. Elle utilise la route Upcoming de TMDB avec la région `FR` et la langue française. Elle permet également de récupérer le nombre total de pages disponibles.

J'ai ensuite créé `upcoming_movie_import_service.ts` pour gérer l'import. Le service récupère plusieurs pages de résultats, avec une limite de cinq pages, puis conserve les films qui ont une date de sortie valide et qui sortent aujourd'hui ou plus tard. J'utilise le fuseau horaire `Europe/Paris` pour déterminer la date du jour.

Les données sont converties avec le mapper déjà créé à l'étape 2. Avant l'enregistrement, le service vérifie quels films existent déjà dans la base grâce à leur identifiant TMDB. Il utilise ensuite `updateOrCreateMany()` pour ajouter les nouveaux films ou mettre à jour ceux qui existent déjà. Cela évite de créer plusieurs fois le même film.

J'ai également créé le job `ImportUpcomingMovies` dans `app/jobs/import_upcoming_movies.ts`. Il utilise le service d'import et enregistre le résultat dans les logs. J'ai ensuite créé la commande `movies:upcoming` dans `commands/movies_upcoming.ts`. Elle permet de lancer l'import directement ou de l'ajouter à la file `tmdb` avec l'option `--queue`.

J'ai repris le même service dans le seeder `movie_seeder.ts`, afin que l'import des prochaines sorties utilise le même traitement que la commande.

Enfin, j'ai ajouté une deuxième planification dans `start/scheduler.ts`. L'import des prochaines sorties est prévu chaque jour à 2 h du matin, avant la synchronisation complète du catalogue qui reste programmée à 3 h. Les deux planifications utilisent le fuseau horaire `Europe/Paris`.

### Vérifications effectuées

J'ai d'abord compté les films dont la date de sortie est aujourd'hui ou plus tard avec le REPL d'AdonisJS. J'en avais 48 avant l'import.

J'ai ensuite lancé deux fois la commande `node ace movies:upcoming`. À chaque exécution, le résultat était de 0 film ajouté et 46 films mis à jour. Le nombre de films à venir est resté à 48 après le premier import.

J'ai également testé l'ajout du job dans la file avec `node ace movies:upcoming --queue`. Le worker a bien exécuté le job et les logs ont confirmé l'import de 46 films mis à jour.

Pour terminer, j'ai vérifié les planifications avec `node ace queue:scheduler:list`. Les deux planifications sont actives : `daily-upcoming-movies-import` à 2 h et `daily-movie-sync` à 3 h.

Le `npm run typecheck` ne signale pas de nouvelle erreur liée aux fichiers de cette étape. Les deux erreurs déjà présentes dans `reviews_controller.ts` et `api_provider.ts` sont toujours les seules signalées.

## Étape 7 — Affichage des prochaines sorties sur l'accueil

Pour cette étape, j'ai ajouté un rail « Prochainement au cinéma » sur la page d'accueil.

J'ai modifié `home_controller.ts` pour récupérer les films dont la date de sortie est aujourd'hui ou plus tard, en utilisant le fuseau horaire `Europe/Paris`. La requête trie les films par date de sortie croissante et en récupère six au maximum.

J'ai ajouté la date complète de sortie dans la méthode `toSummary()` de `movie_transformer.ts`, afin de pouvoir l'utiliser dans les cartes de films.

J'ai ensuite adapté `movie_card.tsx` pour pouvoir afficher la date au format français, sans afficher l'année seule ni la note. Dans `movie_rail.tsx`, j'ai ajouté deux propriétés facultatives pour choisir l'affichage de la date et masquer le lien « Tout voir ». Ces options ne sont activées que pour le nouveau rail.

Enfin, j'ai ajouté le rail à `home.tsx`, sous les trois rails déjà présents. Le composant ne s'affiche pas si la liste des films est vide. Je n'ai pas modifié la bannière principale ni le fonctionnement des autres rails.

### Vérifications effectuées

J'ai vérifié le rendu de la page d'accueil dans le navigateur. Le nouveau rail s'affiche correctement avec les dates en français, sans note ni lien « Tout voir ».

J'ai également lancé `npx tsc --noEmit --project inertia/tsconfig.json`. Deux erreurs déjà présentes dans le projet sont toujours signalées : une variable `request` inutilisée dans `reviews_controller.ts` et un problème de type dans `api_provider.ts`. Aucune nouvelle erreur liée à cette étape n'a été relevée.

La commande `git diff --check` ne signale pas d'erreur.

## Étape 8 — Suivi des films et e-mail de confirmation

Pour cette étape, j'ai ajouté une fonctionnalité permettant aux utilisateurs connectés de suivre les films à venir afin de recevoir une alerte lorsqu'ils sortiront au cinéma.

J'ai commencé par créer une migration pour ajouter la table `movie_follows`. Elle permet d'associer un utilisateur à un film, avec un champ `alert_sent` pour savoir si l'alerte de sortie a déjà été envoyée. Une contrainte d'unicité sur le couple utilisateur/film évite qu'un même utilisateur suive plusieurs fois le même film.

J'ai ensuite créé le modèle `MovieFollow` dans `app/models/movie_follow.ts` et ajouté les relations nécessaires dans les modèles `User` et `Movie`.

Dans `movie.ts`, j'ai également ajouté la propriété `isUpcoming`, qui permet de vérifier si la date de sortie du film est aujourd'hui ou plus tard. J'ai transmis cette information avec le transformer pour pouvoir l'utiliser dans l'interface.

J'ai ensuite modifié la page `inertia/pages/movies/show.tsx` pour afficher un bouton « M'avertir à la sortie » lorsqu'un utilisateur connecté consulte un film à venir. Si l'utilisateur suit déjà le film, le bouton devient « Ne plus suivre ».

Le contrôleur `movie_follows_controller.ts` gère les deux actions. Lorsqu'un utilisateur suit un film, le contrôleur vérifie que le film est encore à venir et qu'il ne le suit pas déjà, puis enregistre le suivi en base de données. Il est également possible de supprimer ce suivi.

### Envoi de l'e-mail de confirmation

J'ai installé et configuré le paquet `@adonisjs/mail` pour gérer les e-mails. J'ai créé `follow_confirmation_notification.ts` dans `app/mails` pour préparer le contenu du message, avec le nom de l'utilisateur et le titre du film.

J'ai également créé le job `send_follow_confirmation.ts`. Il récupère l'utilisateur et le film à partir de leurs identifiants, puis utilise la classe de notification pour envoyer l'e-mail.

L'envoi est placé dans la file `mails`. Ainsi, le contrôleur ne bloque pas la requête HTTP en attendant l'envoi du message : il ajoute simplement le job à la file, puis le worker s'occupe de l'exécuter en arrière-plan.

### Vérifications effectuées

Pour tester les e-mails sans les envoyer réellement à une adresse, j'ai installé MailDev avec `npm install --save-dev maildev`.

J'ai lancé MailDev avec :

`npx maildev`

Son serveur SMTP utilise le port `1025` et son interface de consultation est disponible sur `http://localhost:1080`. Ces paramètres correspondent à la configuration SMTP du projet.

J'ai ensuite lancé le worker avec :

`node ace queue:work --queue=tmdb,mails --hmr`

Et le serveur de développement avec :

`npm run dev`

J'ai testé le suivi d'un film à venir depuis son écran de détail. Les boutons de suivi et de désabonnement s'affichent correctement et le worker traite les tâches ajoutées à la file `mails`.

MailDev a bien reçu trois e-mails de confirmation avec l'objet « Confirmation de suivi d’un film ». Les messages contenaient l'adresse du compte connecté et le contenu attendu.

Ces tests confirment le fonctionnement de l'enregistrement du suivi et de l'envoi des e-mails de confirmation en arrière-plan.

## Étape 9 — Alertes quotidiennes le jour de la sortie

L'objectif de cette étape est d'envoyer automatiquement un mail aux utilisateurs qui suivent un film dont la date de sortie est arrivée.

J'ai ajouté une colonne `alert_queued` dans la table `movie_follows`. Elle permet de savoir si une alerte a déjà été placée dans la file d'attente. La colonne `alert_sent` permet de savoir si le mail a bien été envoyé.

J'ai créé deux jobs :
- `NotifyMovieReleases` recherche les suivis qui n'ont pas encore reçu d'alerte et dont le film est sorti ou sort aujourd'hui. Il ajoute ensuite un job d'envoi dans la file `mails` pour chaque suivi éligible.
- `SendMovieReleaseAlert` récupère le suivi, l'utilisateur et le film, puis envoie le mail. Après l'envoi, il passe `alert_sent` à `true` et remet `alert_queued` à `false`.

J'ai également créé `MovieReleaseNotification`, qui contient le sujet et le texte du mail envoyé à l'utilisateur.

Dans `start/scheduler.ts`, j'ai programmé le job `NotifyMovieReleases` tous les jours à 8 h, dans le fuseau horaire `Europe/Paris`. Il est donc exécuté après la synchronisation du catalogue prévue à 3 h.

Les mails sont envoyés par la file `mails`, grâce au worker. Cela évite de faire attendre une requête HTTP pendant l'envoi : le traitement est effectué en arrière-plan par le worker.

**Vérifications effectuées :**
- Le scheduler affiche bien les trois tâches quotidiennes comme actives.
- Un suivi éligible a été trouvé pour le film *Avengers : Doomsday*.
- Le premier lancement a ajouté un job dans la file (`count: 1`) et le mail a bien été reçu dans MailDev.
- Après l'envoi, `alert_sent` vaut `1` et `alert_queued` vaut `0` dans la base SQLite.
- Un deuxième lancement n'a ajouté aucun job (`count: 0`) et aucun deuxième mail n'a été reçu.
- J'ai arrêté MailDev pour simuler un échec d'envoi. Le job a atteint le nombre maximal de tentatives et son traitement `failed()` a remis le suivi à disposition en réinitialisant `alert_queued`.
- J'ai ensuite vérifié l'envoi à deux utilisateurs suivant le même film *Avengers : Doomsday*. Chacun a reçu son mail et les deux suivis sont passés à `alert_sent = 1` et `alert_queued = 0`. Le premier utilisateur n'a pas reçu de doublon.

Ces tests confirment que les alertes sont traitées indépendamment pour chaque utilisateur et que plusieurs lancements ne provoquent pas de doublons dans les conditions testées.

**Réponse à la question :** l'envoi des alertes ne ralentit pas les requêtes HTTP, car il n'est pas déclenché depuis un contrôleur. Le scheduler ajoute des jobs dans la file `mails`, puis un worker indépendant les exécute en arrière-plan. Le serveur peut donc continuer à répondre aux utilisateurs pendant l'envoi des mails.

## Étape 10 — Commande d'envoi manuel des alertes

Pour cette étape, j'ai créé une nouvelle commande Ace dans `commands/notify_movie_releases.ts`. Elle permet de lancer manuellement l'envoi des alertes de sortie des films, sans attendre la planification quotidienne de 8 h.

La commande propose deux utilisations :
- `node ace notify:movie-releases` : ajoute le traitement des alertes à la file `mails`.
- `node ace notify:movie-releases --dry-run` : affiche les films et les adresses e-mail concernés, sans envoyer de mails ni modifier les suivis en base de données.

Pour éviter de dupliquer le traitement, la commande réutilise le job `NotifyMovieReleases` créé à l'étape précédente. C'est donc le même fonctionnement que celui utilisé par le scheduler, avec les mêmes tentatives et la même protection contre les doublons.

Avant de lancer le traitement, la commande recherche les suivis qui n'ont pas encore reçu leur alerte et dont le film est sorti ou sort aujourd'hui. Si aucun suivi ne correspond, elle affiche un message indiquant qu'il n'y a aucune alerte à envoyer.

### Vérifications effectuées

J'ai d'abord vérifié que la commande apparaissait bien dans la liste des commandes disponibles avec `node ace list`.

Pour tester son fonctionnement, j'ai utilisé le film *Avengers : Doomsday*, suivi par deux utilisateurs. Sa date de sortie était déjà celle du jour. J'ai réinitialisé les indicateurs `alert_sent` et `alert_queued` des deux suivis afin de pouvoir refaire le test.

J'ai ensuite effectué les vérifications suivantes :
- `node ace notify:movie-releases --dry-run` : les deux alertes ont été affichées avec les bonnes adresses e-mail, sans envoyer de mail.
- `node ace notify:movie-releases` : les deux alertes ont été ajoutées à la file `mails`.
- J'ai relancé immédiatement la même commande : elle a indiqué qu'il n'y avait plus d'alerte à envoyer.
- Le worker a traité les deux jobs et MailDev a reçu exactement deux nouveaux e-mails, un pour chaque utilisateur.

Ces tests confirment que la commande fonctionne avec le système de files d'attente existant et que deux lancements consécutifs ne provoquent pas de doublons dans les conditions testées.


---

## Bilan du projet

### Fonctionnement général

Le projet utilise des services pour communiquer avec l'API TMDB et gérer les informations des films. Les traitements qui prennent du temps, comme l'envoi des e-mails, sont exécutés en arrière-plan grâce aux files d'attente et au worker. Le scheduler permet de lancer automatiquement certaines tâches à des horaires définis. Une commande Ace permet également de déclencher manuellement les alertes et de vérifier leur fonctionnement avec l'option --dry-run.

### Utilisation de l'intelligence artificielle

J'ai utilisé ChatGPT pour m'accompagner pendant le TP. Je lui ai notamment demandé de m'aider à comprendre les étapes, à organiser les fichiers, à écrire et corriger du code, ainsi qu'à analyser les résultats des commandes dans le terminal.

J'ai avancé étape par étape en exécutant les commandes et en vérifiant les résultats sur mon propre projet. Les propositions ont donc été testées avant de considérer une fonctionnalité comme terminée.

Certaines propositions ont également été adaptées après vérification. Par exemple, lors de la dernière vérification, les tables techniques de la file d'attente étaient encore présentes dans `database/schema.ts`. La configuration excluait les noms `jobs` et `schedules`, alors que les véritables tables SQLite s'appelaient `queue_jobs` et `queue_schedules`. J'ai corrigé les noms dans `config/database.ts`, puis relancé `node ace schema:generate`. Les deux classes techniques ont alors disparu du fichier généré.

Je n'ai pas utilisé de skills spécifiques au projet ni créé de fichiers de skills.

Le dépôt contient également un fichier `AGENTS.md`. Il regroupe des consignes sur le contexte du projet, les contraintes du TP, les conventions de développement, la sécurité et la méthode de travail avec un agent IA. Je ne me suis cependant pas appuyé directement sur ce fichier pendant les échanges car j'ai travaillé avec ChatGPT.

### Difficultés rencontrées et corrections

Pendant le TP, j'ai notamment rencontré les difficultés suivantes :

- **Compréhension des files d'attente :** il a fallu distinguer le serveur HTTP, le scheduler et le worker. Les tests avec les commandes Ace et les logs m'ont permis de comprendre leur rôle respectif.
- **Gestion des erreurs TMDB :** j'ai dû différencier les erreurs temporaires des films introuvables afin de ne pas relancer inutilement certains jobs.
- **Gestion des e-mails :** MailDev m'a permis de tester les envois sans utiliser un véritable service d'envoi d'e-mails.
- **Prévention des doublons :** les colonnes `alert_queued` et `alert_sent` permettent de suivre l'état des alertes et d'éviter les renvois dans les situations testées.
- **Exclusion des tables techniques :** j'ai corrigé la configuration de génération des schémas pour exclure les véritables noms des tables de queue. La régénération a confirmé la correction.

Il reste deux erreurs TypeScript déjà présentes dans le projet et qui ne sont pas liées aux fonctionnalités ajoutées pendant ce TP : une variable inutilisée dans `reviews_controller.ts` et une incompatibilité de type dans `api_provider.ts`.

### Commandes utiles pour lancer le projet

Pour retrouver les principales commandes utilisées pendant le développement :
- Installer les dépendances : `npm install`
- Lancer le serveur : `npm run dev`
- Lancer MailDev : `npx maildev`
- Démarrer le worker : `node ace queue:work --queue=tmdb,mails --hmr`
- Importer les prochaines sorties : `node ace movies:upcoming`
- Synchroniser le catalogue : `node ace movies:sync --all --queue`
- Simuler les alertes : `node ace notify:movie-releases --dry-run`
- Lancer les alertes manuellement : `node ace notify:movie-releases`
- Afficher les planifications : `node ace queue:scheduler:list`
- Régénérer les schémas : `node ace schema:generate`

### Vérifications finales

À la fin du TP, j'ai vérifié les points suivants :

- Les commandes créées sont disponibles dans `node ace list`.
- Les trois planifications quotidiennes sont actives dans le scheduler.
- Les e-mails de confirmation et les alertes de sortie ont été reçus dans MailDev.
- Les tests avec deux utilisateurs suivant le même film ont confirmé l'envoi d'un e-mail à chacun, sans doublon dans les conditions testées.
- La commande `git diff --check` ne signale pas d'erreur.
- La génération des schémas n'inclut plus les tables techniques `queue_jobs` et `queue_schedules`.
- La vérification TypeScript signale toujours les deux erreurs préexistantes mentionnées plus haut.

