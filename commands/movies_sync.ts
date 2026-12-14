
import { BaseCommand, args, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import Movie from '#models/movie'
import movieSync from '#services/movie_sync_service'
import SyncMovie from '#jobs/sync_movie'
import SyncAllMovies from '#jobs/sync_all_movies'

export default class MoviesSync extends BaseCommand {
  static commandName = 'movies:sync'
  static description = 'Synchronise un film ou tout le catalogue avec TMDB'

  static options: CommandOptions = {
    startApp: true,
  }

  @args.string({
    description: 'Identifiant du film dans la base de données',
    required: false,
  })
  declare movieId?: string

  @flags.boolean({
    description: 'Synchroniser tout le catalogue',
  })
  declare all: boolean

  @flags.boolean({
    description: 'Ajouter les synchronisations dans la file TMDB',
  })
  declare queue: boolean

  async run() {
    if (this.all && this.movieId) {
      this.logger.error('Il faut choisir entre un film et --all.')
      this.exitCode = 1
      return
    }

    if (!this.all && !this.movieId) {
      this.logger.error('Indiquez un identifiant de film ou utilisez --all.')
      this.exitCode = 1
      return
    }

    if (this.all) {
      await this.syncAll()
      return
    }

    const movieId = Number(this.movieId)

    if (!Number.isInteger(movieId) || movieId <= 0) {
      this.logger.error('L’identifiant du film doit être un nombre entier positif.')
      this.exitCode = 1
      return
    }

    const movie = await Movie.find(movieId)

    if (!movie) {
      this.logger.error(`Aucun film trouvé avec l'identifiant ${movieId}.`)
      this.exitCode = 1
      return
    }

    if (this.queue) {
      await SyncMovie.dispatch({ movieId: movie.id }).toQueue('tmdb')
      this.logger.success(`Synchronisation du film "${movie.title}" ajoutée à la file TMDB.`)
      return
    }

    await this.syncOne(movie)
  }

  private async syncAll() {
    if (this.queue) {
      await SyncAllMovies.dispatch({}).toQueue('tmdb')
      this.logger.success('Synchronisation du catalogue ajoutée à la file TMDB.')
      return
    }

    const movies = await Movie.all()
    let updated = 0
    let unchanged = 0
    let failed = 0

    this.logger.info(`Synchronisation de ${movies.length} films avec TMDB...`)

    for (const movie of movies) {
      try {
        const changes = await movieSync.sync(movie)

        if (changes === null) {
          this.logger.warning(`Film "${movie.title}" introuvable sur TMDB.`)
          failed++
        } else if (changes.length === 0) {
          unchanged++
        } else {
          updated++
          this.logger.info(`${movie.title} : ${changes.length} changement(s).`)
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)

        this.logger.error(`Erreur pour "${movie.title}" : ${message}`)
        failed++
      }
    }

    this.logger.success(
      `Synchronisation terminée : ${updated} modifié(s), ${unchanged} déjà à jour, ${failed} erreur(s).`
    )

    if (failed > 0) {
      this.exitCode = 1
    }
  }

  private async syncOne(movie: Movie) {
    const changes = await movieSync.sync(movie)

    if (changes === null) {
      this.logger.error(`Le film "${movie.title}" est introuvable sur TMDB.`)
      this.exitCode = 1
      return
    }

    if (changes.length === 0) {
      this.logger.success(`Le film "${movie.title}" est déjà à jour.`)
      return
    }

    this.logger.success(`Film "${movie.title}" synchronisé :`)

    for (const change of changes) {
      let oldValue = String(change.oldValue ?? '—')
      let newValue = String(change.newValue ?? '—')

      if (change.field === 'overview') {
        oldValue = oldValue.slice(0, 100)
        newValue = newValue.slice(0, 100)
      }

      this.logger.info(
        `${change.field} : "${oldValue}" → "${newValue}"`
      )
    }
  }
}
