import { useState } from 'react'
import { drawingDays, withFebruary28 } from './drawing-days'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const dates = Array.from({ length: 28 }, (_, i) => i + 1)
export function PrintMonth() {
  const [today, setToday] = useState(false)
  return (
    <DrawingCalendar
      days={today ? withFebruary28 : drawingDays}
      onMark={() => setToday(!today)}
      stagger={false}
    />
  )
}
export function DrawingCalendar({
  days,
  onMark,
  stagger = true,
}: {
  days: Array<number>
  onMark: () => void
  stagger?: boolean
}) {
  const recorded = days.filter((day) => day <= 28)
  const today = recorded.includes(28)
  return (
    <div className="print-wrap">
      <div className="paper">
        <div className="bindings" aria-hidden="true">
          {dates.slice(0, 10).map((n) => (
            <i key={n} />
          ))}
        </div>
        <div className="month-head">
          <strong>February</strong>
          <span>Sample</span>
        </div>
        <div className="print-grid" aria-hidden="true">
          {weekdays.map((w) => (
            <small key={w}>{w}</small>
          ))}
          {dates.map((n) => (
            <span
              key={n}
              style={{
                animationDelay: !stagger || n === 28 ? '0s' : n * 22 + 'ms',
              }}
              className={
                recorded.includes(n) ? 'impression' : n === 28 ? 'ringed' : ''
              }
            >
              {n}
            </span>
          ))}
        </div>
        <div className="month-foot">
          <span aria-live="polite">
            Drawing · <b>{recorded.length} days</b>
          </span>
          <button aria-pressed={today} onClick={onMark}>
            {today ? '✓ Done · Undo' : '+ Mark today'}
          </button>
        </div>
      </div>
      <svg className="pencil" viewBox="0 0 300 22" aria-hidden="true">
        <path fill="var(--color-parchment)" d="M0 11 37 1h250v20H37Z" />
        <path fill="var(--color-ink)" d="M0 11 13 7v8Z" />
        <path fill="var(--color-graphite)" d="M36 1H270v20H36l4-6-5-5 5-5Z" />
        <path fill="var(--color-ink)" d="M40 15h230v6H36Z" />
        <path fill="var(--color-control)" d="M36 1h234v4H40Z" />
        <path
          fill="var(--color-charcoal)"
          d="M270 1h25q5 0 5 5v10q0 5-5 5h-25Z"
        />
        <path
          stroke="var(--color-haze)"
          strokeWidth="4"
          d="M270 1v20m6-20v20"
        />
      </svg>
    </div>
  )
}
