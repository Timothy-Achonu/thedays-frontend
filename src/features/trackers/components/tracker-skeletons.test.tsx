import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TrackerListSkeleton } from './tracker-skeletons'

it('announces loading once and renders six non-interactive tracker rows', () => {
  render(<TrackerListSkeleton />)

  const list = screen.getByRole('status', { name: 'Loading your trackers' })
  const rows = list.querySelectorAll('.collection-row')
  expect(rows).toHaveLength(6)
  for (const row of rows) {
    expect(row).toHaveAttribute('aria-hidden', 'true')
    expect(row.querySelectorAll('i')).toHaveLength(7)
  }
  expect(list.querySelector('a, button, [tabindex]')).toBeNull()
})
