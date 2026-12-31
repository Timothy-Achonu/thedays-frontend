import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Month } from './month'
import type { Tracker } from '@/types/trackers'

const tracker: Tracker = {
  id: 'tracker_1',
  title: 'Days without soda',
  description: null,
  startDate: '2026-08-22',
  completionMode: 'abstinence',
  createdAt: '2026-08-22T00:00:00Z',
  updatedAt: '2026-08-22T00:00:00Z',
  daysCount: 0,
}

function renderMonth(dates: Array<string>, bad: Array<string>) {
  const client = new QueryClient()
  function calendar(completed: Array<string>, setbacks: Array<string>) {
    return (
      <QueryClientProvider client={client}>
        <Month
          tracker={tracker}
          dates={new Set(completed)}
          bad={new Set(setbacks)}
          today="2026-08-24"
        />
      </QueryClientProvider>
    )
  }
  const { rerender } = render(calendar(dates, bad))
  return (completed: Array<string>, setbacks: Array<string>) =>
    rerender(calendar(completed, setbacks))
}

describe('Abstinence calendar', () => {
  it('stamps a date only while it is on track', () => {
    const update = renderMonth([], ['2026-08-23'])
    expect(screen.getByText('22')).not.toHaveClass('impression')
    expect(screen.getByText('23')).not.toHaveClass('impression')

    update(['2026-08-23'], [])
    expect(screen.getByText('23')).toHaveClass('impression')

    update([], ['2026-08-23'])
    expect(screen.getByText('23')).not.toHaveClass('impression')
  })

  it('keeps today’s setback unstamped and available to review', async () => {
    const user = userEvent.setup()
    renderMonth([], ['2026-08-24'])
    expect(screen.getByText('24')).not.toHaveClass('impression')
    const today = screen.getByRole('button', { name: /24.*Entry saved/ })
    expect(today).toHaveAttribute('aria-current', 'date')

    await user.click(today)
    expect(
      screen.getByRole('button', { name: /^Setback/, pressed: true }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^On track/ })).toBeDisabled()
  })
})
