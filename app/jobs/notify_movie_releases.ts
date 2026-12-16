
import { Job } from '@adonisjs/queue'
import type { JobOptions } from '@adonisjs/queue/types'
import { DateTime } from 'luxon'
import MovieFollow from '#models/movie_follow'
import SendMovieReleaseAlert from '#jobs/send_movie_release_alert'
import logger from '@adonisjs/core/services/logger'

export default class NotifyMovieReleases extends Job {
  static options: JobOptions = {
    queue: 'mails',
    maxRetries: 3,
  }

  async execute() {
    const today = DateTime.now()
      .setZone('Europe/Paris')
      .toISODate()

    if (!today) {
      throw new Error('Impossible de déterminer la date du jour.')
    }

    // Recherche les suivis dont le film est sorti aujourd'hui ou avant.
    const follows = await MovieFollow.query()
      .where('alertSent', false)
      .where('alertQueued', false)
      .whereHas('movie', (movieQuery) => {
        movieQuery.where('releaseDate', '<=', today)
      })

    let queuedCount = 0

    for (const follow of follows) {
      // Réserve le suivi pour éviter de mettre deux fois le même e-mail en file.
      const updatedCount = await MovieFollow.query()
        .where('id', follow.id)
        .where('alertSent', false)
        .where('alertQueued', false)
        .update({ alertQueued: true })

      if (updatedCount.length === 0) {
        continue
      }

      try {
        await SendMovieReleaseAlert.dispatch({
          followId: follow.id,
        }).toQueue('mails')

        queuedCount++
      } catch (error) {
        // Si la mise en file échoue, le prochain passage pourra retenter.
        await MovieFollow.query()
          .where('id', follow.id)
          .where('alertSent', false)
          .update({ alertQueued: false })

        throw error
      }
    }

    logger.info(
      { count: queuedCount },
      'Jobs d’alertes de sortie ajoutés à la file mails'
    )
  }

  async failed(error: Error) {
    logger.error(
      { err: error },
      'Échec de la mise en file des alertes de sortie'
    )
  }
}
