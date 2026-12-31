import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { Landmark } from '@/types/trackers'
import type { LandmarkFormPayload } from '@/features/landmarks/components/landmark-form-dialog'
import { Month } from '@/features/completed-days/components/month'
import {
  completedDaysQueryOptions,
  landmarksQueryOptions,
  trackerQueryOptions,
  useCreateLandmarkMutation,
  useDeleteLandmarkMutation,
  useDeleteTrackerMutation,
  useUpdateLandmarkMutation,
} from '@/lib/app/trackers'
import { useCurrentUserQuery } from '@/lib/app/auth'
import { TrackerHeader } from '@/features/trackers/components/tracker-header'
import { DeleteTrackerDialog } from '@/features/trackers/components/delete-tracker-dialog'
import { TodayCard } from '@/features/completed-days/components/today-card'
import { DayList } from '@/features/completed-days/components/day-list'
import { BulkDayActions } from '@/features/completed-days/components/bulk-day-actions'
import { StreaksPanel } from '@/features/completed-days/components/streaks-panel'
import { LandmarkCard } from '@/features/landmarks/components/landmark-card'
import { NextLandmarkCard } from '@/features/landmarks/components/next-landmark-card'
import {
  DeleteLandmarkDialog,
  LandmarkFormDialog,
} from '@/features/landmarks/components/landmark-form-dialog'
import { getDefaultTimezone } from '@/lib/utils/timezone'
import { getFieldError, getFormError, parseApiError } from '@/lib/utils'
import { useCalendarDate } from '@/hooks/use-calendar-date'

export const Route = createFileRoute('/_authenticated/trackers/$trackerId/')({
  component: TrackerDetailPage,
})

function TrackerDetailPage() {
  const { trackerId } = Route.useParams()
  const { data: user } = useCurrentUserQuery()

  const today = useCalendarDate(user?.timezone ?? getDefaultTimezone())

  const trackerQuery = useQuery(trackerQueryOptions(trackerId))
  const daysQuery = useQuery(completedDaysQueryOptions(trackerId))
  const landmarksQuery = useQuery(landmarksQueryOptions(trackerId))

  const deleteTrackerMutation = useDeleteTrackerMutation()
  const createLandmarkMutation = useCreateLandmarkMutation()
  const updateLandmarkMutation = useUpdateLandmarkMutation()
  const deleteLandmarkMutation = useDeleteLandmarkMutation()

  const [isDeleteTrackerOpen, setIsDeleteTrackerOpen] = useState(false)
  const [deleteTrackerError, setDeleteTrackerError] = useState<string | null>(
    null,
  )
  const [showStreaks, setShowStreaks] = useState(false)
  const [dayError, setDayError] = useState<string | null>(null)

  const [landmarkFormState, setLandmarkFormState] = useState<
    'closed' | 'create' | { edit: Landmark }
  >('closed')
  const [landmarkToDelete, setLandmarkToDelete] = useState<Landmark | null>(
    null,
  )
  const [landmarkError, setLandmarkError] = useState<string | null>(null)

  const tracker = trackerQuery.data?.tracker

  if (trackerQuery.isLoading) {
    return <DetailSkeleton />
  }

  const trackerNotFound =
    trackerQuery.isError &&
    parseApiError(trackerQuery.error).code === 'TRACKER_NOT_FOUND'

  if (trackerQuery.isError && !tracker && !trackerNotFound)
    return (
      <div className="p-8" role="alert">
        Couldn’t load this tracker.{' '}
        <button
          className="underline"
          onClick={() => void trackerQuery.refetch()}
        >
          Retry
        </button>
      </div>
    )
  if (trackerNotFound || !tracker) {
    return (
      <div className="min-h-[calc(100dvh-4.5rem)] bg-canvas px-5 py-16 text-center">
        <p className="font-display text-3xl font-semibold text-ink">
          This tracker could not be found.
        </p>
        <p className="mt-2 text-graphite">
          It may have been deleted, or it may belong to another account.
        </p>
      </div>
    )
  }

  const hasCompletionData = Boolean(daysQuery.data)
  const completedDates = new Set(daysQuery.data?.dates ?? [])
  const badDates = new Set(daysQuery.data?.badDates ?? [])
  const landmarks = landmarksQuery.data?.landmarks ?? []

  const submitLandmark = (payload: LandmarkFormPayload) => {
    setLandmarkError(null)

    if (typeof landmarkFormState === 'object') {
      return updateLandmarkMutation.mutateAsync({
        trackerId: tracker.id,
        landmarkId: landmarkFormState.edit.id,
        input: {
          title: payload.title === '' ? null : payload.title,
          targetCount: payload.targetCount,
          celebrationDescription: payload.celebrationDescription,
        },
      })
    }

    return createLandmarkMutation.mutateAsync({
      trackerId: tracker.id,
      input: {
        ...(payload.title === '' ? {} : { title: payload.title }),
        targetCount: payload.targetCount,
        celebrationDescription: payload.celebrationDescription,
      },
    })
  }

  const setLandmarkCelebrated = (landmark: Landmark, celebrated: boolean) => {
    setLandmarkError(null)
    updateLandmarkMutation.mutate(
      {
        trackerId: tracker.id,
        landmarkId: landmark.id,
        input: { celebrated },
      },
      {
        onError: (error) => {
          const parsed = parseApiError(error)
          setLandmarkError(
            getFieldError(parsed, 'celebrated') ??
              getFormError(parsed) ??
              'The celebration could not be updated. Please try again.',
          )
        },
      },
    )
  }

  return (
    <div className="relative min-h-[calc(100dvh-4.5rem)] overflow-hidden bg-canvas px-5 py-10 sm:px-8 lg:px-12 lg:py-14">

      <div className="relative mx-auto max-w-4xl space-y-5 tracker-sheet">
        <TrackerHeader
          tracker={tracker}
          onDelete={() => {
            setDeleteTrackerError(null)
            setIsDeleteTrackerOpen(true)
          }}
        />

        {!hasCompletionData && daysQuery.isPending ? (
          <div
            className="h-36 animate-pulse-soft rounded-3xl border border-divider bg-paper/70"
            aria-label="Completion controls loading"
          />
        ) : !hasCompletionData && daysQuery.isError ? (
          <CompletionLoadError onRetry={() => void daysQuery.refetch()} />
        ) : (
          <TodayCard
            tracker={tracker}
            completedDates={completedDates}
            badDates={badDates}
            today={today}
            onError={setDayError}
          />
        )}

        {hasCompletionData && daysQuery.isError ? (
          <p
            role="status"
            className="rounded-xl border border-control bg-soft px-4 py-3 text-sm text-ink"
          >
            Completion history could not be refreshed. Showing the last loaded
            data.
          </p>
        ) : null}

        {dayError ? (
          <p
            role="alert"
            className="rounded-xl border border-danger bg-danger-soft px-4 py-3 text-sm text-danger-hover"
          >
            {dayError}
          </p>
        ) : null}

        <NextLandmarkCard landmarks={landmarks} />
        {hasCompletionData && (
          <Month
            key={tracker.id}
            tracker={tracker}
            today={today}
            dates={completedDates}
            bad={badDates}
          />
        )}
        {hasCompletionData && (
          <details
            className="runs"
            onToggle={(e) => setShowStreaks(e.currentTarget.open)}
          >
            <summary>Streaks</summary>
            {showStreaks && (
              <StreaksPanel
                tracker={tracker}
                completedDates={completedDates}
                today={today}
              />
            )}
          </details>
        )}

        <section aria-label="Landmarks" className="space-y-4">
          <header className="flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold text-ink">
              Landmarks
            </h2>
            <button
              type="button"
              onClick={() => {
                setLandmarkError(null)
                setLandmarkFormState('create')
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-control bg-transparent px-3.5 py-2 text-sm font-semibold text-graphite transition-colors hover:border-control hover:bg-paper focus-ring"
            >
              <PlusIcon />
              Add landmark
            </button>
          </header>

          {landmarksQuery.isError && (
            <p role="alert">
              Couldn’t refresh landmarks.{' '}
              <button
                className="underline"
                onClick={() => void landmarksQuery.refetch()}
              >
                Try again
              </button>
            </p>
          )}
          {landmarksQuery.isError &&
          !landmarksQuery.data ? null : landmarksQuery.isLoading ? (
            <div
              className="grid animate-pulse-soft gap-4 sm:grid-cols-2"
              aria-hidden="true"
            >
              <div className="h-44 rounded-2xl border border-divider bg-paper/70" />
              <div className="h-44 rounded-2xl border border-divider bg-paper/70" />
            </div>
          ) : landmarks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-control bg-paper/60 p-8 text-center">
              <p className="font-medium text-ink">No landmarks yet.</p>
              <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-muted">
                Add a target and define how you will celebrate reaching it.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {landmarks.map((landmark) => (
                <LandmarkCard
                  key={landmark.id}
                  landmark={landmark}
                  onEdit={() => {
                    setLandmarkError(null)
                    setLandmarkFormState({ edit: landmark })
                  }}
                  onDelete={() => setLandmarkToDelete(landmark)}
                  onCelebrate={() => setLandmarkCelebrated(landmark, true)}
                  onUndoCelebrate={() => setLandmarkCelebrated(landmark, false)}
                  isBusy={
                    (updateLandmarkMutation.isPending &&
                      updateLandmarkMutation.variables.landmarkId ===
                        landmark.id) ||
                    (deleteLandmarkMutation.isPending &&
                      deleteLandmarkMutation.variables.landmarkId ===
                        landmark.id)
                  }
                />
              ))}
            </div>
          )}

          {landmarkError ? (
            <p role="alert" className="text-sm text-danger">
              {landmarkError}
            </p>
          ) : null}
        </section>

        <details className="runs">
          <summary>Day history</summary>
          <section aria-label="Day history" className="space-y-4">
            {!hasCompletionData && daysQuery.isPending ? (
              <div className="animate-pulse-soft space-y-2" aria-hidden="true">
                <div className="mb-4 h-28 rounded-2xl border border-divider bg-paper/70" />
                {Array.from({ length: 5 }, (_, index) => (
                  <div
                    key={index}
                    className="h-14 rounded-2xl border border-divider bg-paper/70"
                  />
                ))}
              </div>
            ) : hasCompletionData ? (
              <>
                <BulkDayActions
                  tracker={tracker}
                  completedDates={completedDates}
                  badDates={badDates}
                  today={today}
                />
                <DayList
                  tracker={tracker}
                  completedDates={completedDates}
                  badDates={badDates}
                  today={today}
                  onError={setDayError}
                />
              </>
            ) : null}
          </section>
        </details>
      </div>

      <DeleteTrackerDialog
        open={isDeleteTrackerOpen}
        trackerTitle={tracker.title}
        daysCount={daysQuery.data?.total ?? tracker.daysCount}
        isDeleting={deleteTrackerMutation.isPending}
        error={deleteTrackerError}
        onConfirm={() => {
          deleteTrackerMutation.mutate(tracker.id, {
            onError: () =>
              setDeleteTrackerError(
                'The tracker could not be deleted. Please try again.',
              ),
          })
        }}
        onCancel={() => setIsDeleteTrackerOpen(false)}
      />

      <LandmarkFormDialog
        open={landmarkFormState !== 'closed'}
        landmark={
          typeof landmarkFormState === 'object' ? landmarkFormState.edit : null
        }
        isPending={
          createLandmarkMutation.isPending || updateLandmarkMutation.isPending
        }
        currentCount={tracker.daysCount}
        onSubmit={(payload) =>
          submitLandmark(payload).catch(() => {
            // Field-level errors are rendered inside the dialog; keep it open.
          })
        }
        onClose={() => setLandmarkFormState('closed')}
      />

      <DeleteLandmarkDialog
        landmark={landmarkToDelete}
        isPending={deleteLandmarkMutation.isPending}
        error={landmarkError}
        onConfirm={() => {
          if (!landmarkToDelete) return
          deleteLandmarkMutation.mutate(
            { trackerId: tracker.id, landmarkId: landmarkToDelete.id },
            {
              onSuccess: () => setLandmarkToDelete(null),
              onError: () =>
                setLandmarkError(
                  'The landmark could not be deleted. Please try again.',
                ),
            },
          )
        }}
        onCancel={() => setLandmarkToDelete(null)}
      />
    </div>
  )
}

function CompletionLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <section
      aria-disabled="true"
      className="rounded-3xl border border-danger bg-danger-soft p-7 text-center"
    >
      <p className="font-display text-xl font-semibold text-ink">
        Completion controls are unavailable.
      </p>
      <p className="mt-2 text-sm text-danger-hover">
        Load the authoritative completion history before changing any day.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-xl border border-danger bg-paper px-4 py-2 text-sm font-semibold text-danger-hover focus-ring"
      >
        Try again
      </button>
    </section>
  )
}

function DetailSkeleton() {
  return (
    <div
      className="min-h-[calc(100dvh-4.5rem)] bg-canvas px-5 py-10 sm:px-8"
      aria-busy="true"
    >
      <div className="mx-auto max-w-3xl animate-pulse-soft space-y-8">
        <div className="space-y-4">
          <div className="h-4 w-28 rounded bg-parchment" />
          <div className="h-12 w-2/3 rounded bg-parchment" />
          <div className="h-4 w-1/3 rounded bg-soft" />
        </div>
        <div className="h-32 rounded-3xl border border-divider bg-paper/70" />
        <div className="h-24 rounded-2xl border border-divider bg-paper/70" />
        <div className="grid grid-cols-2 gap-4">
          <div className="h-40 rounded-2xl border border-divider bg-paper/70" />
          <div className="h-40 rounded-2xl border border-divider bg-paper/70" />
        </div>
      </div>
    </div>
  )
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="size-4" aria-hidden="true">
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}
