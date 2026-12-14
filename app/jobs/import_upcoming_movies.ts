import { Job } from '@adonisjs/queue'
import type { JobOptions } from '@adonisjs/queue/types'
import logger from '@adonisjs/core/services/logger'
import upcomingMovieImport from '#services/upcoming_movie_import_service'

export default class ImportUpcomingMovies extends Job {
  static options: JobOptions = {
    queue: 'tmdb',
  }

  async execute() {
    const result = await upcomingMovieImport.import()

    logger.info(
      result,
      'Import des prochaines sorties terminé'
    )
  }

  async failed(error: Error) {
    logger.error(
      { err: error },
      'Échec de l’import des prochaines sorties'
    )
  }
}