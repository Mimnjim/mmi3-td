import { Job } from '@adonisjs/queue'
import type { JobOptions } from '@adonisjs/queue/types'
import MovieFollow from '#models/movie_follow'
import mail from '@adonisjs/mail/services/main'
import MovieReleaseNotification from '#mails/movie_release_notification'

interface SendMovieReleaseAlertPayload {
  followId: number
}

export default class SendMovieReleaseAlert extends Job<SendMovieReleaseAlertPayload> {
  static options: JobOptions = {
    queue: 'mails',
    maxRetries: 3,
  }

  async execute() {
    const follow = await MovieFollow.query()
      .where('id', this.payload.followId)
      .preload('user')
      .preload('movie')
      .first()

    // Le suivi peut avoir été supprimé ou l'alerte déjà envoyée.
    if (!follow || follow.alertSent) {
      return
    }

    await mail.send(
      new MovieReleaseNotification(
        follow.user.email,
        follow.user.fullName,
        follow.movie.title
      )
    )

    // On marque l'alerte comme envoyée seulement après le succès de l'e-mail.
    follow.alertSent = true
    follow.alertQueued = false
    await follow.save()
  }

  async failed(error: Error) {
    const follow = await MovieFollow.find(this.payload.followId)

    // Après l'échec définitif, le prochain passage pourra retenter l'envoi.
    if (follow && !follow.alertSent) {
      follow.alertQueued = false
      await follow.save()
    }

    console.error('SendMovieReleaseAlert failed:', error.message)
  }
}