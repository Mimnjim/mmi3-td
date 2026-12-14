import { Job } from '@adonisjs/queue'
import type { JobOptions } from '@adonisjs/queue/types'
import logger from '@adonisjs/core/services/logger'
import Movie from '#models/movie'
import movieSync from '#services/movie_sync_service'

interface SyncMoviePayload {
  movieId: number
}

export default class SyncMovie extends Job<SyncMoviePayload> {
  static options: JobOptions = {
    queue: 'tmdb',
  }

  async execute() {
    const { movieId } = this.payload

    const movie = await Movie.find(movieId)

    if (!movie) {
      logger.warn({ movieId }, 'Film introuvable dans la base de données')
      return
    }

    const changes = await movieSync.sync(movie)

    if (changes === null) {
      logger.warn({ movieId, tmdbId: movie.tmdbId }, 'Film introuvable sur TMDB')
      return
    }

    logger.info(
      { movieId, changes },
      changes.length > 0
        ? 'Film synchronisé avec TMDB'
        : 'Film déjà à jour'
    )
  }

  async failed(error: Error) {
    logger.error(
      { err: error, movieId: this.payload.movieId },
      'Échec définitif de la synchronisation du film'
    )
  }
}