import { Job } from '@adonisjs/queue'
import type { JobOptions } from '@adonisjs/queue/types'
import logger from '@adonisjs/core/services/logger'
import Movie from '#models/movie'
import SyncMovie from '#jobs/sync_movie'

export default class SyncAllMovies extends Job {
  static options: JobOptions = {
    queue: 'tmdb',
  }

  async execute() {
    const movies = await Movie.query().select('id')

    for (const movie of movies) {
      await SyncMovie.dispatch({ movieId: movie.id }).toQueue('tmdb')
    }

    logger.info(
      { count: movies.length },
      'Jobs de synchronisation ajoutés à la file TMDB'
    )
  }

  async failed(error: Error) {
    logger.error(
      { err: error },
      'Échec de la mise en file de la synchronisation du catalogue'
    )
  }
}