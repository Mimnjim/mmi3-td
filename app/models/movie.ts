import env from '#start/env'
import { MovieSchema } from '#database/schema'
import MovieFollow from '#models/movie_follow'
import { hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'

export default class Movie extends MovieSchema {
  @hasMany(() => MovieFollow)
  declare movieFollows: HasMany<typeof MovieFollow>

  get posterUrl(): string | null {
    return this.posterPath
      ? `${env.get('TMDB_IMAGE_BASE_URL').replace(/\/$/, '')}/w500${this.posterPath}`
      : null
  }

  get backdropUrl(): string | null {
    return this.backdropPath
      ? `${env.get('TMDB_IMAGE_BASE_URL').replace(/\/$/, '')}/w1280${this.backdropPath}`
      : null
  }

  get releaseYear(): number | null {
    return this.releaseDate?.year ?? null
  }

  get isUpcoming(): boolean {
    const today = DateTime.now().setZone('Europe/Paris').toISODate()
    const releaseDate = this.releaseDate?.toISODate()

    return releaseDate !== null && releaseDate !== undefined && today !== null && releaseDate >= today
  }
}
