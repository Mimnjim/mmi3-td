
import Movie from '#models/movie'
import { mapTmdbMovie } from '#services/movie_mapper'
import tmdb from '#services/tmdb_service'

export interface MovieChange {
  field: string
  oldValue: unknown
  newValue: unknown
}

export class MovieSyncService {
  async sync(movie: Movie): Promise<MovieChange[] | null> {
    const tmdbMovie = await tmdb.details(movie.tmdbId)

    if (!tmdbMovie) {
      return null
    }

    const data = mapTmdbMovie(tmdbMovie)
    const changes: MovieChange[] = []

    const checkChange = (
      field: string,
      oldValue: unknown,
      newValue: unknown
    ) => {
      if (oldValue !== newValue) {
        changes.push({ field, oldValue, newValue })
      }
    }

    checkChange('title', movie.title, data.title)
    checkChange('originalTitle', movie.originalTitle, data.originalTitle)
    checkChange('overview', movie.overview, data.overview)
    checkChange('posterPath', movie.posterPath, data.posterPath)
    checkChange('backdropPath', movie.backdropPath, data.backdropPath)

    checkChange(
      'releaseDate',
      movie.releaseDate ? movie.releaseDate.toISODate() : null,
      data.releaseDate ? data.releaseDate.toISODate() : null
    )

    checkChange('voteAverage', movie.voteAverage, data.voteAverage)
    checkChange('voteCount', movie.voteCount, data.voteCount)
    checkChange('popularity', movie.popularity, data.popularity)
    checkChange('originalLanguage', movie.originalLanguage, data.originalLanguage)

    if (changes.length > 0) {
      movie.merge(data)
      await movie.save()
    }

    return changes
  }
}

export default new MovieSyncService()
