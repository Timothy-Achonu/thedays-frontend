import { getCompletionStreaks } from '../streaks'
import type { Tracker } from '@/types/trackers'
import { formatDateString } from '@/lib/utils/dates'

interface StreaksPanelProps {
  tracker: Tracker
  completedDates: ReadonlySet<string>
  today: string
}

export function StreaksPanel({
  tracker,
  completedDates,
  today,
}: StreaksPanelProps) {
  const { currentStreak, streaks } = getCompletionStreaks({
    completedDates,
    completionMode: tracker.completionMode,
    startDate: tracker.startDate,
    today,
  })
  const historicalStreaks = [...streaks].reverse()

  return (
    <section
      aria-label="Streaks"
      className="animate-fade-in-up relative overflow-hidden rounded-3xl border border-divider bg-paper p-6 shadow-organic-sm sm:p-7"
    >
      <div
        aria-hidden="true"
        className="absolute -right-16 -top-20 size-44 rounded-full bg-parchment/60 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 h-1 w-full bg-completed"
      />

      <div className="relative">
        <div className="w-fit rounded-2xl border border-control bg-soft px-4 py-3 text-right shadow-inner">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink">
            Current streak
          </p>
          <p className="font-display text-3xl font-semibold text-ink tabular-nums">
            {currentStreak?.dayCount ?? 0}
            <span className="ml-1 text-sm font-medium text-muted">
              {currentStreak?.dayCount === 1 ? 'day' : 'days'}
            </span>
          </p>
        </div>

        {currentStreak ? (
          <p className="mt-4 max-w-xl text-sm leading-6 text-graphite">
            Current run: {formatDateString(currentStreak.startDate, 'medium')}{' '}
            through {formatDateString(currentStreak.endDate, 'medium')}.
          </p>
        ) : (
          <p className="mt-4 max-w-xl text-sm leading-6 text-graphite">
            No active streak right now. Your completed days still count toward
            this tracker.
          </p>
        )}

        <div className="mt-6 border-t border-dashed border-divider pt-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-ink">
              Streak history
            </h2>
            {historicalStreaks.length > 0 ? (
              <span className="rounded-full bg-soft px-2.5 py-1 text-xs font-semibold text-graphite">
                {historicalStreaks.length.toLocaleString()}{' '}
                {historicalStreaks.length === 1 ? 'run' : 'runs'}
              </span>
            ) : null}
          </div>

          {historicalStreaks.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-control bg-canvas/70 px-4 py-5 text-sm leading-6 text-muted">
              No streaks of 2+ days yet.
            </div>
          ) : (
            <ol className="mt-4 space-y-2">
              {historicalStreaks.map((streak) => (
                <li
                  key={`${streak.startDate}-${streak.endDate}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-divider bg-canvas/70 px-4 py-3"
                >
                  <p className="min-w-0 text-sm font-medium text-ink">
                    <time dateTime={streak.startDate}>
                      {formatDateString(streak.startDate, 'medium')}
                    </time>{' '}
                    to{' '}
                    <time dateTime={streak.endDate}>
                      {formatDateString(streak.endDate, 'medium')}
                    </time>
                  </p>
                  <p className="shrink-0 rounded-full bg-soft px-3 py-1 text-sm font-semibold text-ink tabular-nums">
                    {streak.dayCount.toLocaleString()}{' '}
                    {streak.dayCount === 1 ? 'day' : 'days'}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  )
}
