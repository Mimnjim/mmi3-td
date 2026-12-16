import { BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { DateTime } from 'luxon'
import MovieFollow from '#models/movie_follow'
import NotifyMovieReleases from '#jobs/notify_movie_releases'

export default class NotifyMovieReleasesCommand extends BaseCommand {
  static commandName = 'notify:movie-releases'
  static description = 'Envoie les alertes des films sortis aujourd’hui'

  static options: CommandOptions = {
    startApp: true,
  }

  @flags.boolean({
    description: 'Afficher les alertes sans envoyer de mails',
  })
  declare dryRun: boolean

  async run() {
    const today = DateTime.now()
      .setZone('Europe/Paris')
      .toISODate()

    if (!today) {
      this.logger.error('Impossible de déterminer la date du jour.')
      this.exitCode = 1
      return
    }

    const follows = await MovieFollow.query()
      .where('alertSent', false)
      .where('alertQueued', false)
      .whereHas('movie', (movieQuery) => {
        movieQuery.where('releaseDate', '<=', today)
      })
      .preload('movie')
      .preload('user')

    if (follows.length === 0) {
      this.logger.info('Aucune alerte à envoyer aujourd’hui.')
      return
    }

    if (this.dryRun) {
      this.logger.info(`${follows.length} alerte(s) à envoyer :`)

      for (const follow of follows) {
        this.logger.info(
          `${follow.movie.title} → ${follow.user.email}`
        )
      }

      this.logger.success('Simulation terminée. Aucun mail envoyé.')
      return
    }

    await NotifyMovieReleases.dispatch({}).toQueue('mails')

    this.logger.success(
      `Traitement de ${follows.length} alerte(s) ajouté à la file mails.`
    )
  }
}
