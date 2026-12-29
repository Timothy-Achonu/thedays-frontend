import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Daybook } from './daybook'
import { Logo } from './components/ui/logo'
import { Passage, StampField } from './passage'
import { drawingDays, storyFrame, withFebruary28 } from './drawing-days'

describe('Daybook', () => {
  it('holds on Wednesday, counts Thursday and allows rewinding', () => {
    expect(
      [0.02, 0.11, 0.23, 0.38, 0.6, 1, 0.23].map((p) => storyFrame(p).count),
    ).toEqual([1, 2, 2, 3, 5, 29, 2])
    expect(new Set(drawingDays).size).toBe(29)
    for (let step = 0; step <= 100; step++) {
      const { elapsed, count } = storyFrame(step / 100)
      expect(count).toBe(drawingDays.filter((n) => n <= elapsed).length)
    }
  })
  it('provides the complete record without scroll support', () => {
    const { container } = render(<Passage />)
    expect(
      screen.getByText(/Monday and Tuesday still count/),
    ).toBeInTheDocument()
    expect(container.querySelectorAll('.impression')).toHaveLength(29)
  })
  it('starts the story on short screens and keeps its place on resize', () => {
    vi.stubGlobal('IntersectionObserver', ResizeObserver)
    vi.stubGlobal('CSS', { supports: () => false })
    vi.stubGlobal('innerHeight', 605)
    vi.stubGlobal('scrollY', 400)
    const scrollTo = vi.fn(({ top }) => vi.stubGlobal('scrollY', top))
    vi.stubGlobal('scrollTo', scrollTo)
    const bounds = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        if (this.matches('.passage'))
          return new DOMRect(0, 100 - scrollY, 844, innerHeight * 3)
        if (this.matches('.stage')) return new DOMRect(0, 0, 844, innerHeight)
        return new DOMRect(0, 5000, 844, 100)
      })
    vi.useFakeTimers()
    try {
      const { container, unmount } = render(<Daybook />)
      const caption = () => container.querySelector('.changing-copy .current')
      expect(container.querySelector('.passage')).toHaveClass('playing')
      expect(caption()).toHaveTextContent('Wednesday')
      vi.stubGlobal('innerHeight', 390)
      window.dispatchEvent(new Event('resize'))
      vi.advanceTimersToNextFrame()
      expect(scrollY).toBeCloseTo(100 + (300 / 605) * 390)
      expect(caption()).toHaveTextContent('Wednesday')
      unmount()
    } finally {
      vi.useRealTimers()
      bounds.mockRestore()
      vi.unstubAllGlobals()
    }
  })
  it('adds just the final impression and supports undo', () => {
    const { container, rerender } = render(<StampField reached={false} />)
    const total = () => container.querySelectorAll('.impression').length
    expect(total()).toBe(29)
    rerender(<StampField reached />)
    expect(total()).toBe(30)
    expect(container.querySelector('.reward')).toBeInTheDocument()
    rerender(<StampField reached={false} />)
    expect(total()).toBe(29)
    expect(container.querySelector('.reward')).not.toBeInTheDocument()
  })
  it('keeps each circular logo self contained', () => {
    const { container } = render(
      <>
        <Logo />
        <Logo variant="mark" inverted />
      </>,
    )
    const [standard, inverted] = container.querySelectorAll('svg')
    expect(standard.querySelector('stop')).toHaveAttribute(
      'stop-color',
      'var(--color-graphite)',
    )
    expect(inverted.querySelector('stop')).toHaveAttribute(
      'stop-color',
      'var(--color-soft)',
    )
    expect(standard.querySelector('circle')).toHaveAttribute(
      'fill',
      'var(--color-paper)',
    )
    expect(inverted.querySelector('circle')).toHaveAttribute(
      'fill',
      'var(--color-charcoal)',
    )
    const ids = Array.from(
      container.querySelectorAll('linearGradient'),
      (g) => g.id,
    )
    expect(new Set(ids).size).toBe(4)
    for (const svg of Array.from(container.querySelectorAll('svg'))) {
      expect(svg.querySelector('circle[r="22"]')).toBeTruthy()
      expect(svg.querySelectorAll('path')).toHaveLength(3)
    }
  })
})

it('keeps the captions and both possible totals accurate on rewind', () => {
  for (const days of [drawingDays, withFebruary28]) {
    expect(storyFrame(1, days).count).toBe(days.length)
    for (let i = 100; i >= 0; i--) {
      const frame = storyFrame(i / 100, days)
      if (frame.scene === 5) expect(frame.count).toBe(5)
      if (frame.scene === 3) expect(frame.count).toBe(3)
      if (frame.scene === 2) expect(frame.count).toBe(2)
    }
  }
})
it('shares February 28 while keeping reading and reward choices separate', () => {
  const { container } = render(<Daybook />)
  const click = (label: string) =>
    fireEvent.click(screen.getByRole('button', { name: label }))
  const marks = (selector: string) =>
    container.querySelectorAll(selector + ' .impression').length
  expect(container.querySelectorAll('.print-grid span')).toHaveLength(28)
  expect(container.querySelector('.ringed')).toHaveTextContent('28')
  click('Mark today')
  expect(marks('.six-weeks')).toBe(29)
  click('+ Mark today')
  expect(marks('.six-weeks')).toBe(30)
  expect(marks('.field')).toBe(30)
  expect(container.querySelector('.reward')).toBeNull()
  click('Reveal your pencils')
  expect(container.querySelector('.reward')).toBeTruthy()
  click('Undo February 28')
  expect(marks('.print-grid')).toBe(19)
  expect(container.querySelector('.reward')).toBeNull()
  click('Fill in February 28 →')
  expect(marks('.print-grid')).toBe(20)
  expect(container.querySelectorAll('.afterglow i')).toHaveLength(30)
})
it('uses natural tracker language in the final call to action', () => {
  render(<Daybook session="guest" />)

  expect(
    screen.getByRole('link', { name: 'Create your first tracker ↗' }),
  ).toBeInTheDocument()
})
it('rotates internal logo groups only when explicitly enabled', () => {
  const { container } = render(
    <>
      <Logo />
      <Logo orbit />
    </>,
  )
  expect(container.querySelectorAll('svg.orbit-logo')).toHaveLength(1)
  expect(container.querySelectorAll('.orbit-logo g')).toHaveLength(2)
})
