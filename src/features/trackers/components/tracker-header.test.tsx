import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TrackerHeader } from './tracker-header'
import type { ReactNode } from 'react'
import type { Tracker } from '@/types/trackers'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}))

const tracker: Tracker = {
  id: 'tracker_1',
  title: 'Reading',
  description: null,
  startDate: '2026-08-03',
  completionMode: 'practice',
  createdAt: '2026-08-03T00:00:00.000Z',
  updatedAt: '2026-08-03T00:00:00.000Z',
  daysCount: 1,
}

describe('TrackerHeader completed-day count', () => {
  it.each([
    { daysCount: 1, label: 'completed day' },
    { daysCount: 30, label: 'completed days' },
  ])('labels $daysCount as $label', ({ daysCount, label }) => {
    render(
      <TrackerHeader
        tracker={{ ...tracker, daysCount }}
        onDelete={() => undefined}
      />,
    )

    expect(screen.getByText(label)).toBeInTheDocument()
    expect(screen.getByText(`${daysCount} ${label}`)).toHaveClass('sr-only')
  })
})
