import { BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import upcomingMovieImport from '#services/upcoming_movie_import_service'
import ImportUpcomingMovies from '#jobs/import_upcoming_movies'

export default class MoviesUpcoming extends BaseCommand {
  static commandName = 'movies:upcoming'
  static description = 'Importe les prochaines sorties en France'

  static options: CommandOptions = {
    startApp: true,
  }

  @flags.boolean({
    description: 'Ajouter l’import dans la file TMDB',
  })
  declare queue: boolean

  async run() {
    if (this.queue) {
      await ImportUpcomingMovies.dispatch({}).toQueue('tmdb')

      this.logger.success(
        'Import des prochaines sorties ajouté à la file TMDB.'
      )
      return
    }

    try {
      const result = await upcomingMovieImport.import()

      this.logger.success(
        `Import terminé : ${result.added} film(s) ajouté(s), ${result.updated} film(s) mis à jour.`
      )
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)

      this.logger.error(`Échec de l'import : ${message}`)
      this.exitCode = 1
    }
  }
}