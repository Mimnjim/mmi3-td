import { type Data } from '@generated/data'
import { Link } from '@adonisjs/inertia/react'

type MovieCardProps = {
  movie: Data.Movie.Variants['toSummary']
  displayReleaseDate?: boolean
}

function formatReleaseDate(releaseDate: string | null) {
  if (!releaseDate) {
    return 'Date à confirmer'
  }

  const [year, month, day] = releaseDate.split('-').map(Number)

  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, day))
}

export default function MovieCard({
  movie,
  displayReleaseDate = false,
}: MovieCardProps) {
  return (
    <Link route="movies.show" routeParams={{ id: movie.id }}>
      {movie.posterUrl ? (
        <img src={movie.posterUrl} alt={movie.title} loading="lazy" />
      ) : (
        <div className="poster-placeholder">Pas d&apos;affiche</div>
      )}
      <h3>{movie.title}</h3>
      <p>
        {displayReleaseDate
          ? formatReleaseDate(movie.releaseDate)
          : `${movie.releaseYear ?? '—'} · ${movie.voteAverage.toFixed(1)}/10`}
      </p>
    </Link>
  )
}