import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import {
  useDeleteTrackerMutation,
  useUnmarkBadDayMutation,
  useUpdateLandmarkMutation,
} from './mutations'
import {
  TRACKERS_QUERY_KEY,
  completedDaysQueryKey,
  landmarksQueryKey,
} from './queries'
import type { ReactNode } from 'react'
import type { QueryKey } from '@tanstack/react-query'
import { axiosClient } from '@/lib/common/axios-client'

const navigate = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }))

const trackerId = 'tracker'
const date = '2026-01-01'
const daysKey = completedDaysQueryKey(trackerId)
const landmarksKey = landmarksQueryKey(trackerId)
const history = { dates: [], total: 0, badDates: [date], badTotal: 1 }
const landmark = { id: 'goal', celebrated: false, celebratedAt: null }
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

  function pendingQuery<T>(queryKey: QueryKey, data: T) {
    let resolve!: (value: T) => void
    const pending = new Promise<T>((done) => {
      resolve = done
    })
    const request = client.prefetchQuery({ queryKey, queryFn: () => pending })
    return async () => {
      resolve(data)
      await request
    }
  }

  return { client, wrapper, pendingQuery }
}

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
  'removes the deleted tracker and its days before navigation with $others remaining',
  async ({ others }) => {
    const { client, wrapper, pendingQuery } = setup()
    const collection = { trackers: [deleted, ...others] }
    client.setQueryData(TRACKERS_QUERY_KEY, collection)
    const finish = pendingQuery(TRACKERS_QUERY_KEY, collection)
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
    expect(client.getQueryData(TRACKERS_QUERY_KEY)).toEqual({
      trackers: others,
    })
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
