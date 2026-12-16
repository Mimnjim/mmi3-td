import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'movie_follows'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.boolean('alert_queued').notNullable().defaultTo(false)
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('alert_queued')
    })
  }
}