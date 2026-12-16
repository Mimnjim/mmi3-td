import { UserSchema } from '#database/schema'
import MovieFollow from '#models/movie_follow'
import hash from '@adonisjs/core/services/hash'
import { compose } from '@adonisjs/core/helpers'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { Role } from '#enums/roles'
import { hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'

export default class User extends compose(UserSchema, withAuthFinder(hash)) {
  @hasMany(() => MovieFollow)
  declare movieFollows: HasMany<typeof MovieFollow>

  get initials() {
    return `${this.firstName?.[0] ?? ''}${this.lastName?.[0] ?? ''}`.toUpperCase()
  }

  get fullName(): string {
    return [this.firstName, this.lastName].filter(Boolean).join(' ')
  }

  get isAdmin(): boolean {
    return this.role === Role.ADMIN
  }
}
