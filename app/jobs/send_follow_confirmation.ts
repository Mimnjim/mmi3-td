import { Job } from '@adonisjs/queue'
import type { JobOptions } from '@adonisjs/queue/types'
import User from '#models/user'
import Movie from '#models/movie'
import mail from '@adonisjs/mail/services/main'
import FollowConfirmationNotification from '#mails/follow_confirmation_notification'

interface SendFollowConfirmationPayload {
  userId: number
  movieId: number
}

export default class SendFollowConfirmation extends Job<SendFollowConfirmationPayload> {
  static options: JobOptions = {
    queue: 'mails',
    maxRetries: 3,
  }

  async execute() {
    const user = await User.find(this.payload.userId)
    const movie = await Movie.find(this.payload.movieId)

    if (!user || !movie) {
      return
    }

    await mail.send(
      new FollowConfirmationNotification(user.email, user.fullName, movie.title)
    )
  }

  async failed(error: Error) {
    console.error('SendFollowConfirmation failed:', error.message)
  }
}