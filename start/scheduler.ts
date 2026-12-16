/*
|--------------------------------------------------------------------------
| Scheduler
|--------------------------------------------------------------------------
|
| This file is used to define scheduled jobs. You can schedule jobs to run
| at specific intervals using cron expressions or duration strings.
|
| Example:
|
|   import SendWeeklyReport from '#jobs/send_weekly_report'
|
|   SendWeeklyReport.schedule({ userId: 1 })
|     .cron('0 9 * * MON')
|     .run()
|
*/


import ImportUpcomingMovies from '#jobs/import_upcoming_movies'
import SyncAllMovies from '#jobs/sync_all_movies'
import NotifyMovieReleases from '#jobs/notify_movie_releases'

await ImportUpcomingMovies.schedule({})
  .id('daily-upcoming-movies-import')
  .cron('0 2 * * *')
  .timezone('Europe/Paris')
  .run()

await SyncAllMovies.schedule({})
  .id('daily-movie-sync')
  .cron('0 3 * * *')
  .timezone('Europe/Paris')
  .run()

await NotifyMovieReleases.schedule({})
  .id('daily-movie-release-alerts')
  .cron('0 8 * * *')
  .timezone('Europe/Paris')
  .run()
