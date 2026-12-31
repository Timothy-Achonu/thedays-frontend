import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import {
  useCheckAllCompletedDaysMutation,
  useClearAllCompletedDaysMutation,
  useCreateTrackerMutation,
  useDeleteTrackerMutation,
  useMarkBadDayMutation,
  useMarkCompletedDayMutation,
  useUnmarkBadDayMutation,
  useUnmarkCompletedDayMutation,
  useUpdateLandmarkMutation,
  useUpdateTrackerMutation,
} from './mutations'
import {
  TRACKERS_QUERY_KEY,
  completedDaysQueryKey,
  landmarksQueryOptions,
  landmarksQueryKey,
} from './queries'
import type { ReactNode } from 'react'
import type { QueryKey } from '@tanstack/react-query'
import { axiosClient } from '@/lib/common/axios-client'
import { toastLandmarkReached } from '@/features/landmarks/landmark-reached-toast'

const navigate = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }))
vi.mock('@/features/landmarks/landmark-reached-toast', () => ({
  toastLandmarkReached: vi.fn(),
}))

const trackerId = 'tracker'
const date = '2026-01-01'
const daysKey = completedDaysQueryKey(trackerId)
const landmarksKey = landmarksQueryKey(trackerId)
const history = { dates: [], total: 0, badDates: [date], badTotal: 1 }
const landmark = {
  id: 'goal',
  trackerId,
  title: null,
  targetCount: 1,
  celebrationDescription: 'Celebrate this day.',
  currentCount: 1,
  remaining: 0,
  reached: true,
  celebrated: false,
  celebratedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}
const goals = { landmarks: [landmark] }

afterEach(() => {
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

function setup() {
  const client = new QueryClient()
  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }

  function pendingQuery<T>(queryKey: QueryKey, data: T, refetchedData = data) {
    let resolve!: (value: T) => void
    const pending = new Promise<T>((done) => {
      resolve = done
    })
    let queryCount = 0
    const request = client.prefetchQuery({
      queryKey,
      queryFn: () =>
        queryCount++ === 0 ? pending : Promise.resolve(refetchedData),
    })
    return async () => {
      resolve(data)
      await request
    }
  }

  return { client, wrapper, pendingQuery }
}

it.each([
  {
    action: 'recording a setback',
    hook: useMarkBadDayMutation,
    method: 'post',
    expected: history,
  },
  {
    action: 'undoing a completion',
    hook: useUnmarkCompletedDayMutation,
    method: 'delete',
    expected: { dates: [], total: 0, badDates: [], badTotal: 0 },
  },
] as const)(
  'cancels only the affected completion history when $action',
  async ({ hook, method, expected }) => {
    const { client, wrapper, pendingQuery } = setup()
    const completed = { dates: [date], total: 1, badDates: [], badTotal: 0 }
    const otherDaysKey = completedDaysQueryKey('other')
    client.setQueryData(daysKey, completed)
    const finishDays = pendingQuery(daysKey, completed)
    const finishOtherDays = pendingQuery(otherDaysKey, history)
    const finishLandmarks = pendingQuery(landmarksKey, goals)
    vi.spyOn(axiosClient, method).mockResolvedValue({})
    const { result } = renderHook(hook, { wrapper })

    await act(() => result.current.mutateAsync({ trackerId, date }))
    await Promise.all([finishDays(), finishOtherDays(), finishLandmarks()])

    expect(client.getQueryData(daysKey)).toEqual(expected)
    expect(client.getQueryData(landmarksKey)).toEqual(goals)
    expect(client.getQueryData(otherDaysKey)).toEqual(history)
  },
)

it('keeps pending landmarks loading when clearing a setback', async () => {
  const { client, wrapper, pendingQuery } = setup()
  client.setQueryData(daysKey, history)
  const finish = pendingQuery(landmarksKey, goals)
  vi.spyOn(axiosClient, 'delete').mockResolvedValue({})
  const { result } = renderHook(useUnmarkBadDayMutation, { wrapper })

  await act(() => result.current.mutateAsync({ trackerId, date }))
  await finish()
  expect(client.getQueryData(landmarksKey)).toEqual(goals)
  expect(client.getQueryData(daysKey)).toMatchObject({
    badDates: [],
    badTotal: 0,
  })
})

const celebrate = {
  trackerId,
  landmarkId: landmark.id,
  input: { celebrated: true },
}

it('keeps pending completion history loading when celebrating a landmark', async () => {
  const { client, wrapper, pendingQuery } = setup()
  client.setQueryData(landmarksKey, goals)
  const finish = pendingQuery(daysKey, history)
  vi.spyOn(axiosClient, 'patch').mockResolvedValue({
    data: { landmark: { ...landmark, celebrated: true } },
  })
  const { result } = renderHook(useUpdateLandmarkMutation, { wrapper })

  await act(async () => {
    await result.current.mutateAsync(celebrate)
  })
  await finish()
  expect(client.getQueryData(daysKey)).toEqual(history)
  expect(client.getQueryData(landmarksKey)).toMatchObject({
    landmarks: [{ celebrated: true }],
  })
})

it('cancels stale history and restores the setback on failure', async () => {
  const { client, wrapper, pendingQuery } = setup()
  client.setQueryData(daysKey, history)
  const finish = pendingQuery(daysKey, {
    ...history,
    badDates: [],
    badTotal: 0,
  })
  vi.spyOn(axiosClient, 'delete').mockRejectedValue(new Error('failed'))
  const { result } = renderHook(useUnmarkBadDayMutation, { wrapper })

  await act(async () => {
    await expect(
      result.current.mutateAsync({ trackerId, date }),
    ).rejects.toThrow('failed')
  })
  await finish()
  expect(client.getQueryData(daysKey)).toEqual(history)
})

it('cancels stale landmarks and restores celebration state on failure', async () => {
  const { client, wrapper, pendingQuery } = setup()
  client.setQueryData(landmarksKey, goals)
  const finish = pendingQuery(landmarksKey, { landmarks: [] })
  vi.spyOn(axiosClient, 'patch').mockRejectedValue(new Error('failed'))
  const { result } = renderHook(useUpdateLandmarkMutation, { wrapper })

  await act(async () => {
    await expect(result.current.mutateAsync(celebrate)).rejects.toThrow(
      'failed',
    )
  })
  await finish()
  expect(client.getQueryData(landmarksKey)).toEqual(goals)
})

const deleted = { id: trackerId, daysCount: 5 }
const remaining = { id: 'other', daysCount: 3 }

it.each([{ others: [remaining] }, { others: [] }])(
  'removes the deleted tracker and refreshes the inactive list with $others remaining',
  async ({ others }) => {
    const { client, wrapper, pendingQuery } = setup()
    const collection = { trackers: [deleted, ...others] }
    client.setQueryData(TRACKERS_QUERY_KEY, collection)
    const refreshedOthers = others.map((tracker) => ({
      ...tracker,
      daysCount: tracker.daysCount + 1,
    }))
    const finish = pendingQuery(TRACKERS_QUERY_KEY, collection, {
      trackers: refreshedOthers,
    })
    vi.spyOn(axiosClient, 'delete').mockResolvedValue({})
    navigate.mockImplementationOnce(() => {
      expect(client.getQueryData(TRACKERS_QUERY_KEY)).toEqual({
        trackers: others,
      })
    })
    const { result } = renderHook(useDeleteTrackerMutation, { wrapper })

    await act(() => result.current.mutateAsync(trackerId))
    expect(navigate).toHaveBeenCalledOnce()
    await finish()
    await waitFor(() =>
      expect(client.getQueryData(TRACKERS_QUERY_KEY)).toEqual({
        trackers: refreshedOthers,
      }),
    )
  },
)

it('preserves the collection and stays on detail when deletion fails', async () => {
  const { client, wrapper } = setup()
  const collection = { trackers: [deleted] }
  client.setQueryData(TRACKERS_QUERY_KEY, collection)
  vi.spyOn(axiosClient, 'delete').mockRejectedValue(new Error('failed'))
  const { result } = renderHook(useDeleteTrackerMutation, { wrapper })

  await act(async () => {
    await expect(result.current.mutateAsync(trackerId)).rejects.toThrow(
      'failed',
    )
  })
  expect(client.getQueryData(TRACKERS_QUERY_KEY)).toEqual(collection)
  expect(navigate).not.toHaveBeenCalled()
})

const emptyHistory = { dates: [], total: 0, badDates: [], badTotal: 0 }

it.each(['landmarks', 'completion'])(
  'refreshes landmark progress before celebrating when %s finishes first',
  async (first) => {
    const { client, wrapper, pendingQuery } = setup()
    client.setQueryData(daysKey, emptyHistory)
    const staleGoals = {
      landmarks: [
        { ...landmark, currentCount: 0, remaining: 1, reached: false },
      ],
    }
    const finish = pendingQuery(landmarksKey, staleGoals)
    let resolveFresh!: (value: {
      data: { landmarks: typeof goals.landmarks }
    }) => void
    const freshRequest = new Promise<{
      data: { landmarks: typeof goals.landmarks }
    }>((resolve) => {
      resolveFresh = resolve
    })
    const get = vi.spyOn(axiosClient, 'get').mockReturnValue(freshRequest)
    vi.spyOn(axiosClient, 'post').mockImplementation(async () => {
      if (first === 'landmarks') await finish()
      return { data: {} }
    })
    vi.mocked(toastLandmarkReached).mockImplementationOnce(() => {
      expect(client.getQueryData(landmarksKey)).toEqual(goals)
    })
    const { result } = renderHook(
      () => ({
        mark: useMarkCompletedDayMutation(),
        landmarks: useQuery({
          ...landmarksQueryOptions(trackerId),
          staleTime: Infinity,
        }),
      }),
      { wrapper },
    )

    await act(() => result.current.mark.mutateAsync({ trackerId, date }))
    expect(get).toHaveBeenCalledOnce()
    expect(toastLandmarkReached).not.toHaveBeenCalled()
    await finish()
    resolveFresh({ data: goals })
    await waitFor(() =>
      expect(toastLandmarkReached).toHaveBeenCalledExactlyOnceWith([landmark]),
    )
    expect(client.getQueryData(landmarksKey)).toEqual(goals)
    expect(result.current.landmarks.data).toEqual(goals)
  },
)

it('notifies once after a day is marked, undone, and re-marked during a pending lookup', async () => {
  const { client, wrapper } = setup()
  const staleGoal = {
    ...landmark,
    currentCount: 0,
    remaining: 1,
    reached: false,
  }
  client.setQueryData(daysKey, emptyHistory)
  client.setQueryData(landmarksKey, { landmarks: [staleGoal] })
  const pendingReads: Array<(value: { data: typeof goals }) => void> = []
  const get = vi.spyOn(axiosClient, 'get').mockImplementation(
    () =>
      new Promise((resolve) => {
        pendingReads.push(resolve)
      }),
  )
  vi.spyOn(axiosClient, 'post').mockResolvedValue({})
  vi.spyOn(axiosClient, 'delete').mockResolvedValue({})
  const { result } = renderHook(
    () => ({
      mark: useMarkCompletedDayMutation(),
      undo: useUnmarkCompletedDayMutation(),
      landmarks: useQuery({
        ...landmarksQueryOptions(trackerId),
        staleTime: Infinity,
      }),
    }),
    { wrapper },
  )

  await act(async () => {
    await result.current.mark.mutateAsync({ trackerId, date })
  })
  await waitFor(() => expect(get).toHaveBeenCalledTimes(1))

  await act(async () => {
    await result.current.undo.mutateAsync({ trackerId, date })
  })
  await waitFor(() => expect(get).toHaveBeenCalledTimes(2))

  await act(async () => {
    await result.current.mark.mutateAsync({ trackerId, date })
  })
  await waitFor(() => expect(get).toHaveBeenCalledTimes(3))

  pendingReads[0]({ data: { landmarks: [staleGoal] } })
  pendingReads[1]({ data: { landmarks: [staleGoal] } })
  pendingReads[2]({ data: goals })
  await waitFor(() =>
    expect(toastLandmarkReached).toHaveBeenCalledExactlyOnceWith([landmark]),
  )
  expect(result.current.landmarks.data).toEqual(goals)
})

it('keeps the completed day when landmark lookup fails', async () => {
  const { client, wrapper } = setup()
  client.setQueryData(daysKey, emptyHistory)
  vi.spyOn(axiosClient, 'post').mockResolvedValue({})
  const get = vi
    .spyOn(axiosClient, 'get')
    .mockRejectedValue(new Error('failed'))
  const { result } = renderHook(useMarkCompletedDayMutation, { wrapper })

  await act(() => result.current.mutateAsync({ trackerId, date }))
  expect(get).toHaveBeenCalledOnce()
  expect(client.getQueryData(daysKey)).toMatchObject({
    dates: [date],
    total: 1,
  })
  expect(toastLandmarkReached).not.toHaveBeenCalled()
})

it.each(['duplicate', 'unreached', 'failed'])(
  'skips celebration for a %s completion',
  async (scenario) => {
    const { client, wrapper } = setup()
    const previous =
      scenario === 'duplicate'
        ? { ...emptyHistory, dates: [date], total: 1 }
        : emptyHistory
    client.setQueryData(daysKey, previous)
    client.setQueryData(landmarksKey, {
      landmarks: [
        {
          ...landmark,
          targetCount: scenario === 'failed' ? 1 : 2,
          reached: false,
        },
      ],
    })
    vi.spyOn(axiosClient, 'get').mockResolvedValue({
      data: {
        landmarks: [
          {
            ...landmark,
            targetCount: scenario === 'failed' ? 1 : 2,
            reached: false,
          },
        ],
      },
    })
    const post = vi.spyOn(axiosClient, 'post').mockResolvedValue({})
    if (scenario === 'failed') post.mockRejectedValue(new Error('failed'))
    const { result } = renderHook(useMarkCompletedDayMutation, { wrapper })

    await act(async () => {
      const request = result.current.mutateAsync({ trackerId, date })
      if (scenario === 'failed') {
        await expect(request).rejects.toThrow('failed')
        expect(client.getQueryData(daysKey)).toEqual(previous)
      } else {
        await request
      }
    })
    expect(toastLandmarkReached).not.toHaveBeenCalled()
  },
)

const saved = { id: trackerId, title: 'Saved', createdAt: '2026-02-01' }
const old = { ...saved, title: 'Old' }
const other = { id: 'other', title: 'Other', createdAt: '2026-01-01' }

it.each(['create', 'edit'] as const)(
  'keeps the saved tracker and refreshes other totals after a stale list on %s',
  async (action) => {
    const { client, wrapper, pendingQuery } = setup()
    const collection = {
      trackers: action === 'create' ? [other] : [old, other],
    }
    client.setQueryData(TRACKERS_QUERY_KEY, collection)
    const refreshedOther = { ...other, daysCount: 4 }
    const refreshed = { trackers: [saved, refreshedOther] }
    const finish = pendingQuery(TRACKERS_QUERY_KEY, collection, refreshed)
    const method = action === 'create' ? 'post' : 'patch'
    vi.spyOn(axiosClient, method).mockResolvedValue({
      data: { tracker: saved },
    })
    navigate.mockImplementationOnce(() => {
      expect(client.getQueryData(TRACKERS_QUERY_KEY)).toMatchObject({
        trackers: expect.arrayContaining([saved]),
      })
    })
    const { result } = renderHook(useSaveActions, { wrapper })
    await act(async () => {
      await result.current[action]()
    })
    await finish()
    await waitFor(() =>
      expect(client.getQueryData(TRACKERS_QUERY_KEY)).toEqual(refreshed),
    )
    navigate.mockReset()
  },
)

function useSaveActions() {
  const create = useCreateTrackerMutation()
  const edit = useUpdateTrackerMutation()
  return {
    create: () =>
      create.mutateAsync({
        title: saved.title,
        startDate: date,
        completionMode: 'practice',
      }),
    edit: () => edit.mutateAsync({ trackerId, input: { title: saved.title } }),
  }
}

it.each(['create', 'edit'] as const)(
  'handles absent, empty and already populated lists on %s',
  async (action) => {
    const { client, wrapper } = setup()
    const method = action === 'create' ? 'post' : 'patch'
    const save = vi
      .spyOn(axiosClient, method)
      .mockResolvedValue({ data: { tracker: saved } })
    const { result } = renderHook(useSaveActions, { wrapper })
    await act(async () => {
      await result.current[action]()
      expect(client.getQueryData(TRACKERS_QUERY_KEY)).toBeUndefined()
      client.setQueryData(TRACKERS_QUERY_KEY, { trackers: [] })
      await result.current[action]()
      await result.current[action]()
      expect(client.getQueryData(TRACKERS_QUERY_KEY)).toEqual({
        trackers: [saved],
      })

      const original = { trackers: [other] }
      client.setQueryData(TRACKERS_QUERY_KEY, original)
      save.mockRejectedValueOnce(new Error('failed'))
      await expect(result.current[action]()).rejects.toThrow('failed')
      expect(client.getQueryData(TRACKERS_QUERY_KEY)).toEqual(original)
    })
  },
)

it.each(['undo', 'setback', 'clear'] as const)(
  'skips a delayed landmark after %s',
  async (action) => {
    const { client, wrapper } = setup()
    client.setQueryData(daysKey, emptyHistory)
    let resolveLandmarks!: (value: { data: typeof goals }) => void
    const landmarksRequest = new Promise<{ data: typeof goals }>((resolve) => {
      resolveLandmarks = resolve
    })
    vi.spyOn(axiosClient, 'get').mockReturnValue(landmarksRequest)
    vi.spyOn(axiosClient, 'post').mockResolvedValue({})
    vi.spyOn(axiosClient, 'delete').mockResolvedValue({
      data: { cleared: 1, total: 0, preservedBad: 0 },
    })
    const { result } = renderHook(
      () => ({
        mark: useMarkCompletedDayMutation(),
        undo: useUnmarkCompletedDayMutation(),
        setback: useMarkBadDayMutation(),
        clear: useClearAllCompletedDaysMutation(),
      }),
      { wrapper },
    )
    await act(async () => {
      await result.current.mark.mutateAsync({ trackerId, date })
      if (action === 'clear') await result.current.clear.mutateAsync(trackerId)
      else await result.current[action].mutateAsync({ trackerId, date })
    })
    resolveLandmarks({ data: goals })
    await waitFor(() =>
      expect(client.getQueryData(landmarksKey)).toEqual(goals),
    )
    expect(toastLandmarkReached).not.toHaveBeenCalled()
  },
)

it.each([true, false])(
  'checks delayed bulk landmarks against newer history if available (undo: %s)',
  async (undo) => {
    const { client, wrapper } = setup()
    const second = { ...landmark, id: 'second', targetCount: 2 }
    client.setQueryData(daysKey, emptyHistory)
    let resolveLandmarks!: (value: {
      data: { landmarks: typeof goals.landmarks }
    }) => void
    const landmarksRequest = new Promise<{
      data: { landmarks: typeof goals.landmarks }
    }>((resolve) => {
      resolveLandmarks = resolve
    })
    vi.spyOn(axiosClient, 'get').mockReturnValue(landmarksRequest)
    vi.spyOn(axiosClient, 'post').mockResolvedValue({
      data: { added: 2, total: 2, preservedBad: 0 },
    })
    const { result } = renderHook(useCheckAllCompletedDaysMutation, { wrapper })
    await act(async () => {
      await result.current.mutateAsync(trackerId)
      if (undo)
        client.setQueryData(daysKey, {
          ...emptyHistory,
          dates: [date],
          total: 1,
        })
    })
    resolveLandmarks({ data: { landmarks: [landmark, second] } })
    await waitFor(() =>
      expect(client.getQueryData(landmarksKey)).toEqual({
        landmarks: [landmark, second],
      }),
    )
    await waitFor(() =>
      expect(toastLandmarkReached).toHaveBeenCalledExactlyOnceWith(
        undo ? [landmark] : [landmark, second],
      ),
    )
  },
)
