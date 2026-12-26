import { useState } from 'react'
import { useIsMutating } from '@tanstack/react-query'
import { useAbstinenceDayEditor } from './day-status-actions'
import type { Tracker } from '@/types/trackers'
import {
  COMPLETED_DAY_MUTATION_KEY,
  useMarkCompletedDayMutation,
  useUnmarkCompletedDayMutation,
} from '@/lib/app/trackers'
import {
  addDaysToDate,
  dateStringToSafeDate,
  formatDateString,
} from '@/lib/utils/dates'

export function Month({
  tracker,
  dates,
  bad,
  today,
}: {
  tracker: Tracker
  dates: Set<string>
  bad: Set<string>
  today: string
}) {
  const [selected, setSelected] = useState('')
  const [error, setError] = useState(false)
  const current = today.slice(0, 7)
  const month = selected || current
  const first = month + '-01'
  const start = dateStringToSafeDate(first)
  const previous = addDaysToDate(first, -1).slice(0, 7)
  const next = addDaysToDate(first, 32).slice(0, 7)
  const mark = useMarkCompletedDayMutation()
  const undo = useUnmarkCompletedDayMutation()
  const busy = useIsMutating({ mutationKey: COMPLETED_DAY_MUTATION_KEY }) > 0
  const editor = useAbstinenceDayEditor(tracker.id)
  const practice = tracker.completionMode === 'practice'
  return (
    <section className="journal" aria-label="Calendar">
      <header>
        <h2 aria-live="polite">
          {start.toLocaleDateString('en', { month: 'long', year: 'numeric' })}
        </h2>
        <button
          disabled={previous < tracker.startDate.slice(0, 7)}
          onClick={() => setSelected(previous)}
          aria-label="Previous month"
        >
          ←
        </button>
        <button
          disabled={next > current}
          onClick={() => setSelected(next)}
          aria-label="Next month"
        >
          →
        </button>
      </header>
      <div className="journal-grid">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((w) => (
          <small key={w}>{w}</small>
        ))}
        {Array.from({ length: (start.getDay() + 6) % 7 }, (_, i) => (
          <i key={i} />
        ))}
        {Array.from({ length: 31 }, (_, i) => {
          const date = addDaysToDate(first, i)
          if (date > today || !date.startsWith(month)) return null
          if (date < tracker.startDate) return <i key={date} />
          const done = dates.has(date)
          const saved = done || bad.has(date)
          const status = practice
            ? done
              ? 'Completed'
              : 'Mark complete'
            : date === today
              ? saved
                ? 'Entry saved'
                : 'In progress'
              : saved
                ? 'Reviewed'
                : 'Ready to review'
          return (
            <button
              key={date}
              disabled={busy}
              aria-label={formatDateString(date, 'long') + ', ' + status}
              aria-pressed={practice ? done : undefined}
              aria-current={date === today ? 'date' : undefined}
              onClick={() => {
                if (!practice)
                  return editor.openDay({
                    date,
                    isOnTrack: done,
                    isSetback: bad.has(date),
                    canMarkOnTrack: date < today,
                  })
                setError(false)
                const action = done ? undo : mark
                action.mutate(
                  { trackerId: tracker.id, date },
                  { onError: () => setError(true) },
                )
              }}
            >
              <span className={saved ? 'impression' : ''}>{i + 1}</span>
            </button>
          )
        })}
      </div>
      <p className="text-sm text-graphite mt-4">
        {practice
          ? 'Stamped days count toward your total. Select a date to change it.'
          : 'A stamp means an entry was saved. Select a date to review it.'}
      </p>
      {error && <p role="alert">Couldn’t save that day. Please try again.</p>}
      {editor.editor}
    </section>
  )
}
