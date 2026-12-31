import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import type { TrackerWithDays } from '../hooks/use-trackers-with-days'
import { landmarksQueryOptions } from '@/lib/app/trackers'
import { ROUTES } from '@/lib/constants/routes'
import { latestDayWindow } from '@/lib/utils/dates'

export function TrackerCard({
  entry,
  today,
}: {
  entry: TrackerWithDays
  today: string
  index: number
}) {
  const { tracker: t, status, statusState, completedDates, badDates } = entry
  const query = useQuery(landmarksQueryOptions(t.id))
  const next = query.data?.landmarks.find((l) => !l.reached)
  return (
    <Link className="collection-row" to={ROUTES.trackers.detail(t.id)}>
      <div>
        <small>{t.completionMode}</small>
        <h2>{t.title}</h2>
        <p>
          {status?.lines[0].value ??
            (statusState === 'loading' ? 'Checking…' : 'Status unavailable')}
        </p>
      </div>
      <div>
        <strong>
          {t.daysCount} {t.daysCount === 1 ? 'day' : 'days'}
        </strong>
        <p>
          {next
            ? 'Next · ' +
              next.targetCount +
              ' days (' +
              next.remaining +
              ' left)'
            : query.isError
              ? 'Landmarks unavailable'
              : query.isPending
                ? 'Checking landmarks…'
                : 'No upcoming landmark'}
        </p>
      </div>
      <div className="flex gap-1" aria-hidden="true">
        {status &&
          latestDayWindow(t.startDate, today, 7)
            .reverse()
            .map((d) => (
              <i
                className={
                  completedDates.has(d) || badDates.has(d) ? 'impression' : ''
                }
                key={d}
              />
            ))}
      </div>
      <span aria-hidden="true">↗</span>
    </Link>
  )
}
