
import env from '#start/env'
import { defineConfig, drivers, exponentialBackoff } from '@adonisjs/queue'

export default defineConfig({
  default: env.get('QUEUE_DRIVER', 'database'),

  adapters: {
    database: drivers.database(),
    sync: drivers.sync(),
  },

  queues: {
    tmdb: {
      adapter: 'database',
      retry: {
        maxRetries: 3,
        backoff: exponentialBackoff({
          baseDelay: '5s',
          maxDelay: '5m',
        }),
      },
    },

    mails: {
      adapter: 'database',
      retry: {
        maxRetries: 3,
        backoff: exponentialBackoff({
          baseDelay: '5s',
          maxDelay: '5m',
        }),
      },
    },
  },

  worker: {
    concurrency: 5,
    idleDelay: '2s',
  },

  locations: ['./app/jobs/**/*.{ts,js}'],
})