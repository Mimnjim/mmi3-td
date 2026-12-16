import { BaseMail } from '@adonisjs/mail'

export default class FollowConfirmationNotification extends BaseMail {
  subject = 'Confirmation de suivi d’un film'

  constructor(
    private recipientEmail: string,
    private recipientName: string,
    private movieTitle: string
  ) {
    super()
  }

  prepare() {
    this.message
      .to(this.recipientEmail)
      .text(
        `Bonjour ${this.recipientName},\n\n` +
        `Tu suis maintenant le film "${this.movieTitle}" sur Cine-Cube.\n` +
        `Tu recevras une notification lorsqu'il sortira.\n\n` +
        `À bientôt sur Cine-Cube !`
      )
  }
}