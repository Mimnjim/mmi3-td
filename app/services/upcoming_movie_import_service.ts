import { DateTime } from 'luxon'
import Movie from '#models/movie'
import tmdb from '#services/tmdb_service'
import { mapTmdbMovie } from '#services/movie_mapper'

const MAX_PAGES = 5

export interface UpcomingImportResult {
  added: number
  updated: number
}

export class UpcomingMovieImportService {
  async import(): Promise<UpcomingImportResult> {
    const today = DateTime.now()
      .setZone('Europe/Paris')
      .toISODate()!

    const movies = new Map<number, Awaited<ReturnType<typeof tmdb.upcoming>>['results'][number]>()

    const firstPage = await tmdb.upcoming(1)

    for (const movie of firstPage.results) {
      movies.set(movie.id, movie)
    }

    const pagesToFetch = Math.min(firstPage.totalPages, MAX_PAGES)

    for (let page = 2; page <= pagesToFetch; page++) {
      const response = await tmdb.upcoming(page)

      for (const movie of response.results) {
        movies.set(movie.id, movie)
      }
    }

    const upcomingMovies = [...movies.values()].filter((movie) => {
      if (!movie.release_date) {
        return false
      }

      const releaseDate = DateTime.fromISO(movie.release_date)

      return releaseDate.isValid && movie.release_date >= today
    })

    const payload = upcomingMovies.map(mapTmdbMovie)

    if (payload.length === 0) {
      return { added: 0, updated: 0 }
    }

    const existingMovies = await Movie.query()
      .whereIn(
        'tmdbId',
        payload.map((movie) => movie.tmdbId)
      )
      .select('tmdbId')

    const existingIds = new Set(existingMovies.map((movie) => movie.tmdbId))

    const added = payload.filter((movie) => !existingIds.has(movie.tmdbId)).length
    const updated = payload.length - added

    await Movie.updateOrCreateMany('tmdbId', payload)

    return { added, updated }
  }
}

export default new UpcomingMovieImportService()