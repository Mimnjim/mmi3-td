import type { HttpContext } from '@adonisjs/core/http'
import Movie from '#models/movie'
import MovieFollow from '#models/movie_follow'
import SendFollowConfirmation from '#jobs/send_follow_confirmation'

export default class MovieFollowsController {
  async follow({ params, auth, response, session }: HttpContext) {
    const user = auth.user!
    const movie = await Movie.findOrFail(params.id)

    // Vérification côté serveur : on ne peut suivre qu'un film à venir.
    if (!movie.isUpcoming) {
      session.flash('error', 'Ce film est déjà sorti.')
      return response.redirect().toRoute('movies.show', { id: movie.id })
    }

    const existingFollow = await MovieFollow.query()
      .where('userId', user.id)
      .where('movieId', movie.id)
      .first()

    if (existingFollow) {
      session.flash('success', 'Tu suis déjà ce film.')
      return response.redirect().toRoute('movies.show', { id: movie.id })
    }

    await MovieFollow.create({
      userId: user.id,
      movieId: movie.id,
      alertSent: false,
    })

    // L'envoi du mail est confié à un job en arrière-plan.
    await SendFollowConfirmation.dispatch({
      userId: user.id,
      movieId: movie.id,
    }).toQueue('mails')

    session.flash('success', 'Tu suis maintenant ce film !')
    return response.redirect().toRoute('movies.show', { id: movie.id })
  }

  async unfollow({ params, auth, response, session }: HttpContext) {
    const user = auth.user!
    const movie = await Movie.findOrFail(params.id)

    const follow = await MovieFollow.query()
      .where('userId', user.id)
      .where('movieId', movie.id)
      .first()

    if (follow) {
      await follow.delete()
      session.flash('success', 'Tu ne suis plus ce film.')
    }

    return response.redirect().toRoute('movies.show', { id: movie.id })
  }
}