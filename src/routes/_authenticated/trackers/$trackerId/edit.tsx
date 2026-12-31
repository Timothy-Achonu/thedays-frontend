import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { ROUTES } from '@/lib/constants/routes'
import { useCurrentUserQuery } from '@/lib/app/auth'
import {
  trackerQueryOptions,
  useUpdateTrackerMutation,
} from '@/lib/app/trackers'
import { TrackerForm } from '@/features/trackers/components/tracker-form'
import { getDefaultTimezone } from '@/lib/utils/timezone'
import { useCalendarDate } from '@/hooks/use-calendar-date'

export const Route = createFileRoute(
  '/_authenticated/trackers/$trackerId/edit',
)({
  component: EditTrackerPage,
})

function EditTrackerPage() {
  const navigate = useNavigate()
  const { trackerId } = Route.useParams()
  const { data: user } = useCurrentUserQuery()
  const trackerQuery = useQuery(trackerQueryOptions(trackerId))
  const updateMutation = useUpdateTrackerMutation()

  const today = useCalendarDate(user?.timezone ?? getDefaultTimezone())

  const tracker = trackerQuery.data?.tracker

  if (trackerQuery.isLoading) {
    return (
      <div className="min-h-[calc(100dvh-4.5rem)] bg-canvas px-5 py-10 sm:px-8">
        <div className="mx-auto max-w-2xl animate-pulse-soft space-y-4">
          <div className="h-5 w-40 rounded bg-parchment" />
          <div className="h-10 w-3/4 rounded bg-parchment" />
          <div className="h-72 rounded-3xl border border-divider bg-paper/70" />
        </div>
      </div>
    )
  }

  if (trackerQuery.isError || !tracker) {
    return (
      <div className="min-h-[calc(100dvh-4.5rem)] bg-canvas px-5 py-16 text-center">
        <p className="font-display text-2xl font-semibold text-ink">
          This tracker could not be loaded.
        </p>
        <p className="mt-2 text-graphite">
          It may have been deleted, or you may not have access to it.
        </p>
        <button
          type="button"
          onClick={() => navigate({ to: ROUTES.dashboard })}
          className="mt-6 rounded-xl px-4 py-2.5 text-sm font-semibold text-graphite transition-colors hover:bg-paper focus-ring"
        >
          Back to dashboard
        </button>
      </div>
    )
  }

  return (
    <div className="relative min-h-[calc(100dvh-4.5rem)] overflow-hidden bg-canvas px-5 py-10 sm:px-8 lg:px-12 lg:py-14">

      <div className="relative mx-auto max-w-2xl">
        <button
          type="button"
          onClick={() => navigate({ to: ROUTES.trackers.detail(tracker.id) })}
          className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-muted transition-colors hover:text-ink focus-ring"
        >
          ← Back to tracker
        </button>

        <header className="mb-9 mt-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-graphite">
            Refine the count
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            Edit tracker
          </h1>
          <p className="mt-3 max-w-xl text-base leading-7 text-graphite">
            Adjust “{tracker.title}”. Your {tracker.daysCount.toLocaleString()}{' '}
            completed{' '}
            {tracker.daysCount === 1
              ? 'day stays exactly where it is'
              : 'days stay exactly where they are'}
            .
          </p>
        </header>

        <section className="rounded-3xl border border-divider bg-paper p-6 shadow-organic-md sm:p-8">
          <TrackerForm
            mode="edit"
            today={today}
            initialTitle={tracker.title}
            initialDescription={tracker.description}
            initialStartDate={tracker.startDate}
            currentCompletionMode={tracker.completionMode}
            submitLabel="Save changes"
            pendingLabel="Saving…"
            isPending={updateMutation.isPending}
            onSubmit={async (payload) => {
              await updateMutation.mutateAsync({
                trackerId: tracker.id,
                input: {
                  title: payload.title,
                  description: payload.description,
                  startDate: payload.startDate,
                },
              })
              await navigate({ to: ROUTES.trackers.detail(tracker.id) })
            }}
            onCancel={() =>
              navigate({ to: ROUTES.trackers.detail(tracker.id) })
            }
          />
        </section>
      </div>
    </div>
  )
}
