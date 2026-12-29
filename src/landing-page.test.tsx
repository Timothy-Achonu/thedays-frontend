import { StrictMode } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AxiosError } from 'axios'
import { afterEach, expect, it, vi } from 'vitest'
import { LandingPage } from './landing-page'
import {
  Provider,
  getContext,
} from './integrations/tanstack-query/root-provider'
import { axiosClient } from '@/lib/common/axios-client'
import { SESSION_STATE_STORAGE_KEY } from '@/lib/auth/session-state'

const user = { id: 'returning' }
function failure(status: number, code?: string) {
  return Object.assign(new AxiosError(), {
    response: { status, data: { error: { code } } },
  })
}

function visit() {
  render(
    <StrictMode>
      <Provider {...getContext()}>
        <LandingPage />
      </Provider>
    </StrictMode>,
  )
  expect(screen.queryByText('Sign in')).toBeNull()
  expect(screen.queryByText('Create an account')).toBeNull()
  expect(screen.getByText('Explore sample trackers')).toHaveAttribute(
    'href',
    '/demo/trackers',
  )
}

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

it('verifies once, overrides stale hints and keeps both demos available', async () => {
  localStorage.setItem(SESSION_STATE_STORAGE_KEY, 'signed-out')
  const get = vi.spyOn(axiosClient, 'get').mockResolvedValue({ data: { user } })
  visit()
  await screen.findByText('Continue tracking')
  expect(document.querySelectorAll('a[href="/dashboard"]')).toHaveLength(3)
  expect(
    document.querySelector('a[href="/register"], a[href="/login"]'),
  ).toBeNull()
  expect(screen.getByText(/Try the demo/)).toHaveAttribute(
    'href',
    '/demo/trackers/drawing',
  )
  expect(localStorage.getItem(SESSION_STATE_STORAGE_KEY)).toBe('authenticated')
  fireEvent.click(screen.getByText('Abstinence'))
  expect(get).toHaveBeenCalledTimes(1)
  expect(get).toHaveBeenCalledWith(
    '/api/auth/me',
    expect.objectContaining({ fetcherOptions: { skipAuthRedirect: true } }),
  )
})

it.each([failure(401), failure(403, 'EMAIL_NOT_VERIFIED')])(
  'shows guest links after session rejection',
  async (error) => {
    localStorage.setItem(SESSION_STATE_STORAGE_KEY, 'authenticated')
    vi.spyOn(axiosClient, 'get').mockRejectedValue(error)
    visit()
    expect(await screen.findByText('Sign in')).toHaveAttribute('href', '/login')
    expect(document.querySelectorAll('a[href="/register"]')).toHaveLength(3)
    expect(screen.getByText('Try TheDays')).toHaveAttribute(
      'href',
      '/demo/trackers/drawing',
    )
    expect(localStorage.getItem(SESSION_STATE_STORAGE_KEY)).toBe('signed-out')
  },
)

it.each([failure(500), new AxiosError('Network Error')])(
  'keeps a neutral entry on failure and rechecks on restore and storage changes',
  async (error) => {
    localStorage.setItem(SESSION_STATE_STORAGE_KEY, 'authenticated')
    const get = vi
      .spyOn(axiosClient, 'get')
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce({ data: { user } })
      .mockRejectedValueOnce(failure(401))
    visit()
    await waitFor(() =>
      expect(screen.getAllByText(/Open TheDays/)).toHaveLength(3),
    )
    expect(localStorage.getItem(SESSION_STATE_STORAGE_KEY)).toBe(
      'authenticated',
    )
    fireEvent(window, new PageTransitionEvent('pageshow', { persisted: true }))
    await screen.findByText('Continue tracking')
    fireEvent(
      window,
      new StorageEvent('storage', {
        key: SESSION_STATE_STORAGE_KEY,
        newValue: 'signed-out',
      }),
    )
    await screen.findByText('Sign in')
    expect(get).toHaveBeenCalledTimes(3)
  },
)
