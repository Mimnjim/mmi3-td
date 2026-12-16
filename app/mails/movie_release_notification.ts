import { BaseMail } from '@adonisjs/mail'

export default class MovieReleaseNotification extends BaseMail {
  subject = 'Un film que tu suis sort aujourd’hui !'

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
        `Le film "${this.movieTitle}" que tu suis sort aujourd'hui !\n\n` +
        `À bientôt sur Cine-Cube !`
      )
  }
}