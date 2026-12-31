import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import {
  TRACKERS_QUERY_KEY,
  completedDaysQueryKey,
  landmarksQueryKey,
  landmarksQueryOptions,
  trackerQueryKey,
} from './queries'
import {
  checkAllCompletedDays,
  clearAllCompletedDays,
  createLandmark,
  createTracker,
  deleteLandmark,
  deleteTracker,
  markBadDay,
  markCompletedDay,
  unmarkBadDay,
  unmarkCompletedDay,
  updateLandmark,
  updateTracker,
} from './services'
import type {
  CompletedDaysResponse,
  CreateLandmarkInput,
  CreateTrackerInput,
  LandmarksResponse,
  MarkBadDayInput,
  MarkCompletedDayInput,
  Tracker,
  TrackersResponse,
  UnmarkBadDayInput,
  UnmarkCompletedDayInput,
  UpdateLandmarkInput,
  UpdateTrackerInput,
} from '@/types/trackers'
import { DASHBOARD_QUERY_KEY } from '@/lib/app/dashboard'
import { insertDateSorted, removeDate } from '@/lib/utils/dates'
import { getNewlyReachedLandmarks } from '@/features/landmarks/newly-reached'
import { toastLandmarkReached } from '@/features/landmarks/landmark-reached-toast'
import { ROUTES } from '@/lib/constants/routes'

type OptimisticContext = {
  previousCompletedDays?: CompletedDaysResponse
}

function invalidateDashboardSummary(
  queryClient: ReturnType<typeof useQueryClient>,
): void {
  void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY })
}

export const COMPLETED_DAY_MUTATION_KEY = ['completed-day-mutations'] as const
export const BULK_COMPLETED_DAY_MUTATION_KEY = [
  ...COMPLETED_DAY_MUTATION_KEY,
  'bulk',
] as const

async function refreshCompletionDependentQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  trackerId: string,
): Promise<void> {
  invalidateDashboardSummary(queryClient)
  await queryClient.invalidateQueries({ queryKey: trackerQueryKey(trackerId) })
  await queryClient.refetchQueries({
    queryKey: TRACKERS_QUERY_KEY,
    exact: true,
  })
}

async function cacheSavedTracker(
  queryClient: ReturnType<typeof useQueryClient>,
  tracker: Tracker,
) {
  // Inactive lists won't refetch on mount. Discard any pre-save response.
  const collection = { queryKey: TRACKERS_QUERY_KEY, exact: true }
  await queryClient.cancelQueries(collection)
  queryClient.setQueryData(trackerQueryKey(tracker.id), { tracker })
  queryClient.setQueryData<TrackersResponse>(TRACKERS_QUERY_KEY, (current) => {
    if (!current) return undefined
    const trackers = [...current.trackers]
    const index = trackers.findIndex((item) => item.id === tracker.id)
    if (index >= 0) {
      trackers[index] = tracker
    } else {
      // An edit can also restore a missing entry in a stale collection.
      trackers.push(tracker)
      trackers.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    }
    return { ...current, trackers }
  })
  void queryClient.invalidateQueries({ ...collection, refetchType: 'all' })
  invalidateDashboardSummary(queryClient)
}

async function celebrateIfLandmarksReached(
  queryClient: ReturnType<typeof useQueryClient>,
  trackerId: string,
  previousCount: number,
  nextCount: number,
): Promise<void> {
  if (nextCount <= previousCount) return
  const daysKey = completedDaysQueryKey(trackerId)
  const initialHistory =
    queryClient.getQueryState<CompletedDaysResponse>(daysKey)
  // Cached data and an in-flight landmark load may predate this completion.
  // A failed fresh lookup must not turn a saved completion into a mutation error.
  const landmarksKey = landmarksQueryKey(trackerId)
  await queryClient.cancelQueries({ queryKey: landmarksKey, exact: true })
  const data = await queryClient
    .fetchQuery(landmarksQueryOptions(trackerId))
    .catch(() => undefined)
  if (!data) return
  // Check-all returns its total before history refreshes. Only a newer
  // history write can supersede that total while the landmarks load.
  const history = queryClient.getQueryState<CompletedDaysResponse>(daysKey)
  if (initialHistory?.data && !history?.data) return
  const currentCount =
    history?.dataUpdateCount !== initialHistory?.dataUpdateCount
      ? (history?.data?.total ?? 0)
      : nextCount
  const newlyReached = getNewlyReachedLandmarks(
    data.landmarks.filter((landmark) => landmark.reached),
    previousCount,
    Math.min(nextCount, currentCount),
  )
  if (newlyReached.length === 0) return

  toastLandmarkReached(newlyReached)
}

export function useCreateTrackerMutation() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: async (input: CreateTrackerInput): Promise<Tracker> => {
      const response = await createTracker(input)
      return response.tracker
    },
    onSuccess: async (tracker) => {
      await cacheSavedTracker(queryClient, tracker)
      queryClient.setQueryData(completedDaysQueryKey(tracker.id), {
        dates: [],
        total: 0,
        badDates: [],
        badTotal: 0,
      })
      navigate({ to: ROUTES.trackers.detail(tracker.id) })
    },
  })
}

export function useUpdateTrackerMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      trackerId,
      input,
    }: {
      trackerId: string
      input: UpdateTrackerInput
    }): Promise<Tracker> => {
      const response = await updateTracker(trackerId, input)
      return response.tracker
    },
    onSuccess: (tracker) => cacheSavedTracker(queryClient, tracker),
  })
}

export function useDeleteTrackerMutation() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: async (trackerId: string): Promise<void> => {
      await deleteTracker(trackerId)
    },
    onSuccess: async (_data, trackerId) => {
      // The inactive collection won't refetch on mount. Stop an older list
      // response from restoring the deleted tracker after navigation.
      await queryClient.cancelQueries({
        queryKey: TRACKERS_QUERY_KEY,
        exact: true,
      })
      queryClient.setQueryData<TrackersResponse>(
        TRACKERS_QUERY_KEY,
        (current) =>
          current && {
            ...current,
            trackers: current.trackers.filter(
              (tracker) => tracker.id !== trackerId,
            ),
          },
      )
      queryClient.removeQueries({ queryKey: trackerQueryKey(trackerId) })
      void queryClient.invalidateQueries({
        queryKey: TRACKERS_QUERY_KEY,
        exact: true,
        refetchType: 'all',
      })
      invalidateDashboardSummary(queryClient)
      navigate({ to: ROUTES.trackers.index })
    },
  })
}

/**
 * Marks a day complete with an optimistic cache update. The cached date list
 * is patched immediately and rolled back on failure; counts and landmark
 * progress are refreshed via invalidation once the request settles.
 */
export function useMarkCompletedDayMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: [...COMPLETED_DAY_MUTATION_KEY, 'mark'],
    mutationFn: async (input: MarkCompletedDayInput): Promise<void> => {
      await markCompletedDay(input)
    },
    onMutate: async (input): Promise<OptimisticContext> => {
      const queryKey = completedDaysQueryKey(input.trackerId)
      await queryClient.cancelQueries({ queryKey, exact: true })
      const previous = queryClient.getQueryData<CompletedDaysResponse>(queryKey)

      if (previous && !previous.dates.includes(input.date)) {
        queryClient.setQueryData<CompletedDaysResponse>(queryKey, {
          ...previous,
          dates: insertDateSorted(previous.dates, input.date),
          total: previous.total + 1,
          badDates: removeDate(previous.badDates, input.date),
          badTotal: previous.badDates.includes(input.date)
            ? Math.max(0, previous.badTotal - 1)
            : previous.badTotal,
        })
      }

      return { previousCompletedDays: previous }
    },
    onError: (_error, input, context) => {
      if (context?.previousCompletedDays) {
        queryClient.setQueryData(
          completedDaysQueryKey(input.trackerId),
          context.previousCompletedDays,
        )
      }
    },
    onSuccess: (_data, input, context) => {
      const previous = context.previousCompletedDays
      if (!previous) {
        void queryClient.invalidateQueries({
          queryKey: landmarksQueryKey(input.trackerId),
          exact: true,
        })
        return
      }
      if (previous.dates.includes(input.date)) return
      void celebrateIfLandmarksReached(
        queryClient,
        input.trackerId,
        previous.total,
        previous.total + 1,
      )
    },
    onSettled: (_data, _error, input) => {
      // Keep this targeted: invalidating the tracker subtree here could cancel
      // the fresh landmark read used by the delayed celebration check.
      void queryClient.invalidateQueries({
        queryKey: trackerQueryKey(input.trackerId),
        exact: true,
      })
      void queryClient.invalidateQueries({
        queryKey: completedDaysQueryKey(input.trackerId),
        exact: true,
      })
      // The dashboard list is inactive here, and refetchOnMount is disabled.
      void queryClient.refetchQueries({
        queryKey: TRACKERS_QUERY_KEY,
        exact: true,
      })
      invalidateDashboardSummary(queryClient)
    },
  })
}

/** Marks an Abstinence date bad, replacing a completion when necessary. */
export function useMarkBadDayMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: [...COMPLETED_DAY_MUTATION_KEY, 'mark-bad'],
    mutationFn: async (input: MarkBadDayInput): Promise<void> => {
      await markBadDay(input)
    },
    onMutate: async (input): Promise<OptimisticContext> => {
      const queryKey = completedDaysQueryKey(input.trackerId)
      await queryClient.cancelQueries({ queryKey, exact: true })
      const previous = queryClient.getQueryData<CompletedDaysResponse>(queryKey)

      if (previous && !previous.badDates.includes(input.date)) {
        const wasCompleted = previous.dates.includes(input.date)
        queryClient.setQueryData<CompletedDaysResponse>(queryKey, {
          ...previous,
          dates: removeDate(previous.dates, input.date),
          total: wasCompleted
            ? Math.max(0, previous.total - 1)
            : previous.total,
          badDates: insertDateSorted(previous.badDates, input.date),
          badTotal: previous.badTotal + 1,
        })
      }

      return { previousCompletedDays: previous }
    },
    onError: (_error, input, context) => {
      if (context?.previousCompletedDays) {
        queryClient.setQueryData(
          completedDaysQueryKey(input.trackerId),
          context.previousCompletedDays,
        )
      }
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: TRACKERS_QUERY_KEY })
      void queryClient.refetchQueries({
        queryKey: TRACKERS_QUERY_KEY,
        exact: true,
      })
      void queryClient.invalidateQueries({
        queryKey: landmarksQueryKey(input.trackerId),
      })
      invalidateDashboardSummary(queryClient)
    },
  })
}

/** Removes an explicit bad state without marking the date good. */
export function useUnmarkBadDayMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: [...COMPLETED_DAY_MUTATION_KEY, 'unmark-bad'],
    mutationFn: async (input: UnmarkBadDayInput): Promise<void> => {
      await unmarkBadDay(input)
    },
    onMutate: async (input): Promise<OptimisticContext> => {
      const queryKey = completedDaysQueryKey(input.trackerId)
      await queryClient.cancelQueries({ queryKey, exact: true })
      const previous = queryClient.getQueryData<CompletedDaysResponse>(queryKey)

      if (previous?.badDates.includes(input.date)) {
        queryClient.setQueryData<CompletedDaysResponse>(queryKey, {
          ...previous,
          badDates: removeDate(previous.badDates, input.date),
          badTotal: Math.max(0, previous.badTotal - 1),
        })
      }

      return { previousCompletedDays: previous }
    },
    onError: (_error, input, context) => {
      if (context?.previousCompletedDays) {
        queryClient.setQueryData(
          completedDaysQueryKey(input.trackerId),
          context.previousCompletedDays,
        )
      }
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({
        queryKey: completedDaysQueryKey(input.trackerId),
      })
    },
  })
}

/**
 * Unmarks a day with an optimistic cache update, mirroring the mark flow.
 */
export function useUnmarkCompletedDayMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: [...COMPLETED_DAY_MUTATION_KEY, 'unmark'],
    mutationFn: async (input: UnmarkCompletedDayInput): Promise<void> => {
      await unmarkCompletedDay(input)
    },
    onMutate: async (input): Promise<OptimisticContext> => {
      const queryKey = completedDaysQueryKey(input.trackerId)
      await queryClient.cancelQueries({ queryKey, exact: true })
      const previous = queryClient.getQueryData<CompletedDaysResponse>(queryKey)

      if (previous?.dates.includes(input.date)) {
        queryClient.setQueryData<CompletedDaysResponse>(queryKey, {
          ...previous,
          dates: removeDate(previous.dates, input.date),
          total: Math.max(0, previous.total - 1),
        })
      }

      return { previousCompletedDays: previous }
    },
    onError: (_error, input, context) => {
      if (context?.previousCompletedDays) {
        queryClient.setQueryData(
          completedDaysQueryKey(input.trackerId),
          context.previousCompletedDays,
        )
      }
    },
    onSettled: () => {
      // Same refresh strategy as the mark flow (see above).
      void queryClient.invalidateQueries({ queryKey: TRACKERS_QUERY_KEY })
      void queryClient.refetchQueries({
        queryKey: TRACKERS_QUERY_KEY,
        exact: true,
      })
      invalidateDashboardSummary(queryClient)
    },
  })
}

export function useCheckAllCompletedDaysMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: [...BULK_COMPLETED_DAY_MUTATION_KEY, 'check'],
    mutationFn: checkAllCompletedDays,
    onSuccess: (response, trackerId) => {
      const previous = queryClient.getQueryData<CompletedDaysResponse>(
        completedDaysQueryKey(trackerId),
      )
      const previousCount = previous?.total ?? response.total - response.added
      void celebrateIfLandmarksReached(
        queryClient,
        trackerId,
        previousCount,
        response.total,
      )
      return refreshCompletionDependentQueries(queryClient, trackerId)
    },
  })
}

export function useClearAllCompletedDaysMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: [...BULK_COMPLETED_DAY_MUTATION_KEY, 'clear'],
    mutationFn: clearAllCompletedDays,
    onSuccess: async (response, trackerId) => {
      const queryKey = completedDaysQueryKey(trackerId)
      await queryClient.cancelQueries({ queryKey, exact: true })
      queryClient.setQueryData<CompletedDaysResponse>(
        queryKey,
        (current) =>
          current && { ...current, dates: [], total: response.total },
      )
      return refreshCompletionDependentQueries(queryClient, trackerId)
    },
  })
}

export function useCreateLandmarkMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      trackerId,
      input,
    }: {
      trackerId: string
      input: CreateLandmarkInput
    }) => {
      const response = await createLandmark(trackerId, input)
      return response.landmark
    },
    onSuccess: (_landmark, variables) => {
      void queryClient.invalidateQueries({
        queryKey: landmarksQueryKey(variables.trackerId),
      })
      invalidateDashboardSummary(queryClient)
    },
  })
}

type LandmarkUpdateContext = {
  previousLandmarks?: LandmarksResponse
}

export function useUpdateLandmarkMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      trackerId,
      landmarkId,
      input,
    }: {
      trackerId: string
      landmarkId: string
      input: UpdateLandmarkInput
    }) => {
      const response = await updateLandmark(trackerId, landmarkId, input)
      return response.landmark
    },
    onMutate: async (variables): Promise<LandmarkUpdateContext> => {
      if (variables.input.celebrated === undefined) return {}

      const queryKey = landmarksQueryKey(variables.trackerId)
      await queryClient.cancelQueries({ queryKey, exact: true })
      const previous = queryClient.getQueryData<LandmarksResponse>(queryKey)

      if (previous) {
        const celebrated = variables.input.celebrated
        queryClient.setQueryData<LandmarksResponse>(queryKey, {
          landmarks: previous.landmarks.map((landmark) => {
            if (landmark.id !== variables.landmarkId) return landmark
            return {
              ...landmark,
              celebrated,
              celebratedAt: celebrated
                ? (landmark.celebratedAt ?? new Date().toISOString())
                : null,
            }
          }),
        })
      }

      return { previousLandmarks: previous }
    },
    onError: (_error, variables, context) => {
      if (context?.previousLandmarks) {
        queryClient.setQueryData(
          landmarksQueryKey(variables.trackerId),
          context.previousLandmarks,
        )
      }
    },
    onSuccess: (landmark, variables) => {
      queryClient.setQueryData<LandmarksResponse>(
        landmarksQueryKey(variables.trackerId),
        (current) => {
          if (!current) return current
          return {
            landmarks: current.landmarks.map((item) =>
              item.id === landmark.id ? landmark : item,
            ),
          }
        },
      )
      invalidateDashboardSummary(queryClient)
    },
    onSettled: (_data, _error, variables) => {
      void queryClient.invalidateQueries({
        queryKey: landmarksQueryKey(variables.trackerId),
      })
    },
  })
}

export function useDeleteLandmarkMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      trackerId,
      landmarkId,
    }: {
      trackerId: string
      landmarkId: string
    }): Promise<void> => {
      await deleteLandmark(trackerId, landmarkId)
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: landmarksQueryKey(variables.trackerId),
      })
      invalidateDashboardSummary(queryClient)
    },
  })
}
