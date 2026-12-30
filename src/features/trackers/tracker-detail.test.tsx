import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { Route } from '@/routes/_authenticated/trackers/$trackerId/index'
import { createDemo } from '@/demo'
import { axiosClient } from '@/lib/common/axios-client'
import { trackerQueryKey } from '@/lib/app/trackers'

vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useNavigate: () => vi.fn(),
  Link: ({ children, to }: { children: ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}))

const originalAdapter = axiosClient.defaults.adapter
afterEach(() => {
  axiosClient.defaults.adapter = originalAdapter
  vi.restoreAllMocks()
})

it('keeps cached details on network failure but hides them after deletion', async () => {
  const demo = createDemo()
  axiosClient.defaults.adapter = demo
  vi.spyOn(Route, 'useParams').mockReturnValue({ trackerId: 'drawing' })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const DetailPage = Route.options.component!
  await DetailPage.preload?.()
  render(
    <QueryClientProvider client={client}>
      <DetailPage />
    </QueryClientProvider>,
  )
  const edit = await screen.findByRole('link', { name: 'Edit' })
  const queryKey = trackerQueryKey('drawing')
  const refresh = () => client.refetchQueries({ queryKey, exact: true })

  axiosClient.defaults.adapter = () => Promise.reject(new Error('Offline'))
  await act(refresh)
  expect(client.getQueryState(queryKey)?.status).toBe('error')
  expect(edit).toBeInTheDocument()

  axiosClient.defaults.adapter = demo
  await axiosClient.delete('/api/trackers/drawing')
  await act(refresh)
  expect(
    await screen.findByText('This tracker could not be found.'),
  ).toBeInTheDocument()
  expect(edit).not.toBeInTheDocument()
  expect(screen.queryByText('Days I drew something')).not.toBeInTheDocument()
})
