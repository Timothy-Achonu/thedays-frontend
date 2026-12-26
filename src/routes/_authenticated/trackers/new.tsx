import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ROUTES } from '@/lib/constants/routes'
import { useCurrentUserQuery } from '@/lib/app/auth'
import { useCreateTrackerMutation } from '@/lib/app/trackers'
import { TrackerForm } from '@/features/trackers/components/tracker-form'
import { getDefaultTimezone } from '@/lib/utils/timezone'
import { useCalendarDate } from '@/hooks/use-calendar-date'

export const Route = createFileRoute('/_authenticated/trackers/new')({
  component: NewTrackerPage,
})

function NewTrackerPage() {
  const navigate = useNavigate()
  const { data: user } = useCurrentUserQuery()
  const createMutation = useCreateTrackerMutation()

  const today = useCalendarDate(user?.timezone ?? getDefaultTimezone())

  return (
    <div className="relative min-h-[calc(100dvh-4.5rem)] overflow-hidden bg-canvas px-5 py-10 sm:px-8 lg:px-12 lg:py-14">

      <div className="relative mx-auto max-w-2xl">
        <Link
          to={ROUTES.trackers.index}
          className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-muted transition-colors hover:text-ink focus-ring"
        >
          ← All trackers
        </Link>

        <header className="mb-9 mt-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-graphite">
            Begin a count
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            Create a tracker
          </h1>
          <p className="mt-3 max-w-xl text-base leading-7 text-graphite">
            Name the thing you want to count, choose when it began, and decide
            whether you are practising a habit or abstaining from one.
          </p>
        </header>

        <section className="rounded-3xl border border-divider bg-paper p-6 shadow-organic-md sm:p-8">
          <TrackerForm
            mode="create"
            initialStartDate={today}
            today={today}
            submitLabel="Create tracker"
            pendingLabel="Creating…"
            isPending={createMutation.isPending}
            onSubmit={(payload) =>
              createMutation.mutateAsync({
                title: payload.title,
                description: payload.description ?? undefined,
                startDate: payload.startDate,
                completionMode: payload.completionMode!,
              })
            }
            onCancel={() => navigate({ to: ROUTES.trackers.index })}
          />
        </section>
      </div>
    </div>
  )
}
