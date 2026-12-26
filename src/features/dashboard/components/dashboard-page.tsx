import { Link } from '@tanstack/react-router'
import { TimezoneMismatchBanner } from './timezone-mismatch-banner'
import type { ReactNode } from 'react'
import { useCurrentUserQuery } from '@/lib/app/auth'
import { useDashboardSummaryQuery } from '@/lib/app/dashboard'
import { ROUTES } from '@/lib/constants/routes'
import { cn } from '@/lib/utils/cn'

const primaryLinkClasses = cn(
  'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold',
  'bg-action text-inverse shadow-organic-sm transition-all duration-200 ease-out',
  'hover:-translate-y-0.5 hover:bg-action-hover hover:shadow-organic-md active:translate-y-0 active:bg-action-pressed focus-ring select-none',
)

export function DashboardPage() {
  const { data: user } = useCurrentUserQuery()
  const summaryQuery = useDashboardSummaryQuery()
  const stats = summaryQuery.data?.stats

  return (
    <div className="relative min-h-[calc(100dvh-4.5rem)] overflow-hidden bg-canvas px-5 py-9 sm:px-8 lg:px-12 lg:py-12">
      <div className="relative mx-auto max-w-6xl">
        <header className="grid gap-7 border-b border-divider/80 pb-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-graphite">
              Your progress
            </p>
            <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Hi {user?.username ?? 'there'}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-graphite sm:text-lg">
              Every day you’ve counted, across all your trackers.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to={ROUTES.trackers.index}
              className="inline-flex items-center justify-center rounded-xl border border-control bg-paper/80 px-4 py-2.5 text-sm font-semibold text-ink shadow-xs transition-colors hover:bg-soft focus-ring"
            >
              View trackers
            </Link>
            <Link to={ROUTES.trackers.new} className={primaryLinkClasses}>
              <PlusIcon />
              Create tracker
            </Link>
          </div>
        </header>

        {user ? (
          <div className="mt-6 max-w-2xl">
            <TimezoneMismatchBanner user={user} />
          </div>
        ) : null}

        <main className="mt-8">
          {stats?.trackerCount === 0 && (
            <section className="intro">
              <h2>What would you like to make time for?</h2>
              <Link className="press" to={ROUTES.trackers.new}>
                Create your first tracker →
              </Link>
            </section>
          )}
          {summaryQuery.isError && summaryQuery.data ? (
            <WarningBanner onRetry={() => void summaryQuery.refetch()} />
          ) : null}
          {summaryQuery.isLoading ? (
            <DashboardSkeleton />
          ) : summaryQuery.isError && !summaryQuery.data ? (
            <BlockingError onRetry={() => void summaryQuery.refetch()} />
          ) : stats ? (
            <section aria-label="Dashboard statistics" className="ledger">
              <MetricCard
                className="md:col-span-1 xl:col-span-3"
                eyebrow="Trackers"
              >
                <p className="font-display text-6xl font-semibold tracking-tight text-ink">
                  {stats.trackerCount.toLocaleString()}
                </p>
                <p className="mt-3 text-sm leading-6 text-muted">
                  {stats.trackerCount === 1
                    ? 'One thing you’re tracking.'
                    : 'Things you’re tracking.'}
                </p>
              </MetricCard>

              <MetricCard
                className="overflow-hidden bg-charcoal text-inverse md:col-span-1 xl:col-span-5"
                eyebrow="Total completed days"
              >
                <p className="relative font-display text-7xl font-semibold tracking-[-0.05em] text-inverse sm:text-8xl">
                  {stats.totalCompletedDays.toLocaleString()}
                </p>
                <p className="relative mt-3 max-w-sm text-sm leading-6 text-parchment">
                  Each check-in counts, even with days away.
                </p>
              </MetricCard>

              <MetricCard
                className="md:col-span-1 xl:col-span-4"
                eyebrow="Highest tracker"
              >
                {stats.highestTracker ? (
                  <Link
                    to={ROUTES.trackers.detail(stats.highestTracker.id)}
                    className="group block rounded-xl focus-ring"
                  >
                    <p className="font-display text-3xl font-semibold leading-tight text-ink transition-colors group-hover:text-graphite">
                      {stats.highestTracker.title}
                    </p>
                    <p className="mt-4 flex items-baseline gap-2">
                      <span className="font-display text-5xl font-semibold text-graphite">
                        {stats.highestTracker.daysCount.toLocaleString()}
                      </span>
                      <span className="text-sm font-semibold text-muted">
                        {stats.highestTracker.daysCount === 1
                          ? 'completed day'
                          : 'completed days'}
                      </span>
                    </p>
                    {stats.highestTracker.tiedWithCount > 0 ? (
                      <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-graphite">
                        Tied with {stats.highestTracker.tiedWithCount}{' '}
                        {stats.highestTracker.tiedWithCount === 1
                          ? 'other tracker'
                          : 'other trackers'}
                      </p>
                    ) : null}
                  </Link>
                ) : (
                  <NeutralMetric
                    title="No progress yet"
                    description="Complete the first day on any tracker to set the pace."
                  />
                )}
              </MetricCard>

              <MetricCard
                className="md:col-span-2 xl:col-span-12"
                eyebrow="Closest landmark"
              >
                {stats.closestLandmark ? (
                  <Link
                    to={ROUTES.trackers.detail(
                      stats.closestLandmark.tracker.id,
                    )}
                    className="group grid gap-6 rounded-xl focus-ring md:grid-cols-[1fr_auto] md:items-end"
                  >
                    <div>
                      <p className="text-sm font-semibold text-graphite">
                        {stats.closestLandmark.tracker.title}
                      </p>
                      <h2 className="mt-1 font-display text-3xl font-semibold text-ink transition-colors group-hover:text-graphite">
                        {stats.closestLandmark.title ??
                          `${stats.closestLandmark.targetCount}-day landmark`}
                      </h2>
                      <div
                        className="mt-5 h-2.5 overflow-hidden rounded-full bg-soft"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full bg-completed"
                          style={{
                            width: `${landmarkProgress(
                              stats.closestLandmark.currentCount,
                              stats.closestLandmark.targetCount,
                            )}%`,
                          }}
                        />
                      </div>
                      <p className="mt-2 text-sm text-muted">
                        {stats.closestLandmark.currentCount.toLocaleString()} of{' '}
                        {stats.closestLandmark.targetCount.toLocaleString()}{' '}
                        days
                        {stats.closestLandmark.tiedWithCount > 0
                          ? ` · ${stats.closestLandmark.tiedWithCount} equally close`
                          : ''}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-soft px-6 py-5 text-center ring-1 ring-inset ring-divider">
                      <p className="font-display text-4xl font-semibold text-ink">
                        {stats.closestLandmark.remaining.toLocaleString()}
                      </p>
                      <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-graphite">
                        {stats.closestLandmark.remaining === 1
                          ? 'day to go'
                          : 'days to go'}
                      </p>
                    </div>
                  </Link>
                ) : (
                  <NeutralMetric
                    title="No upcoming landmark"
                    description="Add a future target to a tracker and it will appear here."
                  />
                )}
              </MetricCard>
            </section>
          ) : null}
        </main>
      </div>
    </div>
  )
}

function MetricCard({
  eyebrow,
  children,
  className,
}: {
  eyebrow: string
  children: ReactNode
  className?: string
}) {
  return (
    <article
      className={cn(
        'animate-fade-in-up relative rounded-3xl border border-divider/80 bg-paper/85 p-6 shadow-organic-sm backdrop-blur sm:p-7',
        className,
      )}
    >
      <p className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
        {eyebrow}
      </p>
      {children}
    </article>
  )
}

function NeutralMetric({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="rounded-2xl border border-dashed border-control bg-canvas/80 p-5">
      <p className="font-display text-2xl font-semibold text-ink">{title}</p>
      <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading dashboard statistics"
      className="grid gap-5 md:grid-cols-2 xl:grid-cols-12"
    >
      <div className="h-64 animate-pulse-soft rounded-3xl border border-divider bg-paper shadow-organic-sm md:col-span-1 xl:col-span-3" />
      <div className="h-64 animate-pulse-soft rounded-3xl border border-divider bg-charcoal shadow-organic-sm md:col-span-1 xl:col-span-5" />
      <div className="h-64 animate-pulse-soft rounded-3xl border border-divider bg-paper shadow-organic-sm md:col-span-1 xl:col-span-4" />
      <div className="h-64 animate-pulse-soft rounded-3xl border border-divider bg-paper shadow-organic-sm md:col-span-2 xl:col-span-12" />
    </div>
  )
}

function WarningBanner({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="status"
      className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-control bg-soft px-4 py-3 text-sm text-ink"
    >
      <span>
        Dashboard updates could not be refreshed. Showing the last saved view.
      </span>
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
        Your dashboard could not be loaded.
      </h2>
      <p className="mt-2 text-graphite">
        Your progress is safe. Try the request again.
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

function landmarkProgress(currentCount: number, targetCount: number): number {
  return Math.min(100, Math.max(0, (currentCount / targetCount) * 100))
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
