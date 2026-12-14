
import { DateTime } from 'luxon'
import type { TmdbMovie } from '#services/tmdb_service'

/**
 * Convertit les données d'un film TMDB au format attendu par la base de données.
 */
export function mapTmdbMovie(movie: TmdbMovie) {
  return {
    tmdbId: movie.id,
    title: movie.title,
    originalTitle: movie.original_title || null,
    overview: movie.overview || null,
    posterPath: movie.poster_path,
    backdropPath: movie.backdrop_path,
    releaseDate: movie.release_date
      ? DateTime.fromISO(movie.release_date)
      : null,
    voteAverage: movie.vote_average,
    voteCount: movie.vote_count,
    popularity: movie.popularity,
    originalLanguage: movie.original_language || null,
  }
}
