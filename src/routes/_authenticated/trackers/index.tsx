import { Link, createFileRoute } from '@tanstack/react-router'
import { TrackerCard } from '@/features/trackers/components/tracker-card'
import {
  TrackerListSkeleton,
  TrackerSummarySkeleton,
} from '@/features/trackers/components/tracker-skeletons'
import { useTrackersWithDays } from '@/features/trackers/hooks/use-trackers-with-days'
import { useCalendarDate } from '@/hooks/use-calendar-date'
import { useCurrentUserQuery } from '@/lib/app/auth'
import { ROUTES } from '@/lib/constants/routes'
import { cn } from '@/lib/utils/cn'
import { getDefaultTimezone } from '@/lib/utils/timezone'

export const Route = createFileRoute('/_authenticated/trackers/')({
  component: TrackersPage,
})

const primaryLinkClasses = cn(
  'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-base font-medium',
  'bg-action text-inverse shadow-organic-sm transition-all duration-200 ease-out',
  'hover:bg-action-hover hover:shadow-organic-md active:bg-action-pressed focus-ring select-none',
)

function TrackersPage() {
  const { data: user } = useCurrentUserQuery()
  const today = useCalendarDate(user?.timezone ?? getDefaultTimezone())
  const {
    trackers,
    allTrackers,
    more,
    loadMore,
    isLoading,
    isInitialError,
    isBackgroundError,
    retryTrackers,
    hasFailedStatuses,
    retryFailedStatuses,
  } = useTrackersWithDays(today)

  const totalCount = allTrackers.reduce(
    (sum, entry) => sum + entry.daysCount,
    0,
  )
  const hasTrackers = !isLoading && allTrackers.length > 0

  return (
    <div className="relative min-h-[calc(100dvh-4.5rem)] overflow-hidden bg-canvas px-5 py-10 sm:px-8 lg:px-12 lg:py-14">

      <div className="relative mx-auto max-w-6xl">
        <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-graphite">
              Your collection
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
              Trackers
            </h1>
            <p className="mt-3 max-w-xl text-base leading-7 text-graphite">
              {isLoading ? (
                <TrackerSummarySkeleton />
              ) : hasTrackers ? (
                <span className="font-semibold text-graphite">
                  {totalCount.toLocaleString()}{' '}
                  {totalCount === 1 ? 'day' : 'days'} across{' '}
                  {allTrackers.length === 1
                    ? '1 tracker'
                    : `${allTrackers.length} trackers`}
                  .
                </span>
              ) : null}
            </p>
          </div>

          <Link
            to={ROUTES.trackers.new}
            className={cn(primaryLinkClasses, 'shrink-0')}
          >
            <PlusIcon />
            Create a tracker
          </Link>
        </header>

        <main className="mt-10">
          {isBackgroundError ? (
            <WarningBanner
              message="Tracker updates could not be refreshed. Showing the last saved view."
              onRetry={() => void retryTrackers()}
            />
          ) : null}
          {hasFailedStatuses ? (
            <WarningBanner
              message="Daily status is unavailable for one or more trackers."
              onRetry={() => void retryFailedStatuses()}
            />
          ) : null}
          {isLoading ? (
            <TrackerListSkeleton />
          ) : isInitialError ? (
            <BlockingError onRetry={() => void retryTrackers()} />
          ) : hasTrackers ? (
            <div className="collection">
              {trackers.map((entry, index) => (
                <TrackerCard
                  key={entry.tracker.id}
                  today={today}
                  entry={entry}
                  index={index}
                />
              ))}
              {more && (
                <button className="press" onClick={loadMore}>
                  Show more trackers
                </button>
              )}
            </div>
          ) : (
            <EmptyState />
          )}
        </main>
      </div>
    </div>
  )
}

function WarningBanner({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <div
      role="status"
      className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-control bg-soft px-4 py-3 text-sm text-ink"
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onRetry}
        className="font-semibold underline underline-offset-4 focus-ring"
      >
        Retry
      </button>
    </div>
  )
}

function BlockingError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="rounded-3xl border border-danger bg-danger-soft p-10 text-center">
      <h2 className="font-display text-2xl font-semibold text-ink">
        Trackers could not be loaded.
      </h2>
      <p className="mt-2 text-graphite">
        Your data has not been replaced with an empty list.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 rounded-xl bg-ink px-4 py-2.5 font-semibold text-inverse focus-ring"
      >
        Try again
      </button>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="animate-fade-in-up relative mx-auto mt-4 max-w-lg overflow-hidden rounded-3xl border border-dashed border-control bg-paper/70 p-12 text-center shadow-inner">
      <p className="mx-auto grid size-16 place-items-center rounded-full bg-soft font-display text-2xl font-semibold text-graphite">
        0
      </p>
      <h2 className="mt-6 font-display text-2xl font-semibold text-ink">
        No trackers yet.
      </h2>
      <p className="mx-auto mt-2 max-w-sm leading-7 text-graphite">
        Create the first one to begin counting the days you show up — running,
        reading, or any habit worth celebrating.
      </p>
      <Link to={ROUTES.trackers.new} className={cn(primaryLinkClasses, 'mt-6')}>
        <PlusIcon />
        Create your first tracker
      </Link>
    </div>
  )
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}
