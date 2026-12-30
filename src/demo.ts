import { AxiosError } from 'axios'
import { addDaysToDate, inclusiveDayCount } from './lib/utils/dates'
import { getCalendarDateInTimezone } from './lib/utils/timezone'
import type { AxiosAdapter } from 'axios'
import type { CompletionMode, Landmark, Tracker } from './types/trackers'

interface RecordBook {
  tracker: Tracker
  dates: Set<string>
  bad: Set<string>
  landmarks: Array<Landmark>
}

// One disposable workspace per document. No transport fallback.
export function createDemo(): AxiosAdapter {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const user = {
    id: 'sample',
    username: 'Alex',
    email: 'alex@example.com',
    timezone,
    canChangeUsername: false,
  }
  const now = () => new Date().toISOString()
  const today = () => getCalendarDateInTimezone(timezone)
  const ago = (n: number) => addDaysToDate(today(), -n)
  const books = new Map<string, RecordBook>()
  function seed(
    id: string,
    title: string,
    completionMode: CompletionMode,
    count: number,
    celebration: string,
  ) {
    const dates = new Set<string>()
    for (let i = 2; dates.size < count; i++) if (i % 5 !== 0) dates.add(ago(i))
    const tracker = {
      id,
      title,
      completionMode,
      startDate: ago(count * 2),
      description: null,
      daysCount: count,
      createdAt: now(),
      updatedAt: now(),
    }
    const landmarks = [10, 30, 100].map((targetCount) => ({
      id: id + targetCount,
      trackerId: id,
      title: targetCount === 30 ? 'Thirty days' : null,
      targetCount,
      celebrationDescription:
        targetCount === 30 ? celebration : 'An afternoon to myself',
      currentCount: count,
      remaining: Math.max(0, targetCount - count),
      reached: count >= targetCount,
      celebrated: false,
      celebratedAt: null,
      createdAt: now(),
      updatedAt: now(),
    }))
    books.set(id, {
      tracker,
      dates,
      bad: new Set(completionMode === 'abstinence' ? [ago(5)] : []),
      landmarks,
    })
  }
  seed(
    'drawing',
    'Days I drew something',
    'practice',
    29,
    'A new set of pencils',
  )
  seed('soda', 'Days without soda', 'abstinence', 12, 'A picnic with friends')
  seed('walking', 'Morning walks', 'practice', 83, 'A new trail map')
  function sync(book: RecordBook) {
    const count = book.dates.size
    book.tracker.daysCount = count
    book.landmarks.sort((a, b) => a.targetCount - b.targetCount)
    for (const l of book.landmarks) {
      l.currentCount = count
      l.remaining = Math.max(0, l.targetCount - count)
      l.reached = !l.remaining
      if (!l.reached) l.celebratedAt = null
      l.celebrated = !!l.celebratedAt
    }
  }
  return async (config) => {
    await Promise.resolve()
    const response = (data: unknown, status = 200) => ({
      data: structuredClone(data),
      config,
      status,
      statusText: String(status),
      headers: {},
    })
    function fail(
      message: string,
      field?: string,
      code = 'VALIDATION_ERROR',
    ): never {
      const error = {
        message,
        code,
        details: {
          fieldErrors: field ? { [field]: [message] } : {},
          formErrors: field ? [] : [message],
        },
      }
      throw new AxiosError(
        message,
        'ERR_BAD_REQUEST',
        config,
        undefined,
        response(
          { error },
          code === 'TRACKER_NOT_FOUND' || code === 'LANDMARK_NOT_FOUND'
            ? 404
            : code === 'DUPLICATE_LANDMARK_TARGET'
              ? 409
              : 400,
        ),
      )
    }
    const [, , resource, id, kind, key] = (config.url ?? '').split('/')
    const data =
      typeof config.data === 'string'
        ? JSON.parse(config.data)
        : (config.data ?? {})
    const method = config.method
    const all = Array.from(books.values())
    if (resource === 'auth' && id === 'me' && method === 'get')
      return response({ user })
    if (resource === 'dashboard') {
      const highest = all
        .map((b) => b.tracker)
        .sort((a, b) => b.daysCount - a.daysCount)
      const closest = all
        .flatMap((b) =>
          b.landmarks
            .filter((l) => !l.reached)
            .map((l) => ({ ...l, tracker: b.tracker })),
        )
        .sort((a, b) => a.remaining - b.remaining)
      return response({
        stats: {
          trackerCount: all.length,
          totalCompletedDays: highest.reduce((s, t) => s + t.daysCount, 0),
          highestTracker: highest[0]?.daysCount
            ? {
                ...highest[0],
                tiedWithCount:
                  highest.filter((t) => t.daysCount === highest[0].daysCount)
                    .length - 1,
              }
            : null,
          closestLandmark: closest.length
            ? {
                ...closest[0],
                tiedWithCount:
                  closest.filter((l) => l.remaining === closest[0].remaining)
                    .length - 1,
              }
            : null,
        },
      })
    }
    if (resource !== 'trackers')
      return fail('Unavailable in the sample workspace.')
    if (!id) {
      if (method === 'get')
        return response({
          trackers: all
            .map((b) => b.tracker)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        })
      const tracker = {
        description: null,
        ...data,
        id: crypto.randomUUID(),
        daysCount: 0,
        createdAt: now(),
        updatedAt: now(),
      }
      books.set(tracker.id, {
        tracker,
        dates: new Set(),
        bad: new Set(),
        landmarks: [],
      })
      return response({ tracker })
    }
    const book = books.get(id)
    if (!book)
      return fail('Tracker unavailable', undefined, 'TRACKER_NOT_FOUND')
    const { tracker, dates, bad, landmarks } = book
    if (!kind) {
      if (method === 'delete') books.delete(id)
      if (method === 'patch') {
        if (
          data.startDate &&
          [...dates, ...bad].some((d) => d < data.startDate)
        )
          return fail(
            'Choose a date before or on your first entry.',
            'startDate',
          )
        Object.assign(tracker, data)
      }
      return response({ tracker })
    }
    if (kind === 'landmarks') {
      if (method === 'get') return response({ landmarks })
      const l = landmarks.find((item) => item.id === key)
      if (method === 'delete') {
        book.landmarks = landmarks.filter((item) => item !== l)
        return response({})
      }
      if (method !== 'post' && !l)
        return fail('Landmark unavailable', undefined, 'LANDMARK_NOT_FOUND')
      if (
        data.targetCount &&
        landmarks.some(
          (item) => item !== l && item.targetCount === data.targetCount,
        )
      )
        return fail(
          'This target already has a landmark.',
          'targetCount',
          'DUPLICATE_LANDMARK_TARGET',
        )
      const landmark: Landmark = l ?? {
        ...data,
        id: crypto.randomUUID(),
        trackerId: id,
        title: null,
        createdAt: now(),
        celebratedAt: null,
      }
      if (
        data.celebrated &&
        tracker.daysCount < (data.targetCount ?? landmark.targetCount)
      )
        return fail('Reach this landmark first.')
      Object.assign(landmark, data, { updatedAt: now() })
      if (data.celebrated !== undefined)
        landmark.celebratedAt = data.celebrated
          ? (landmark.celebratedAt ?? now())
          : null
      if (!l) landmarks.push(landmark)
      sync(book)
      return response({ landmark })
    }
    if (kind !== 'completed-days' && kind !== 'bad-days')
      return fail('Unsupported action')
    if (method === 'get')
      return response({
        dates: [...dates].sort(),
        total: dates.size,
        badDates: [...bad].sort(),
        badTotal: bad.size,
      })
    const before = dates.size
    const end = tracker.completionMode === 'practice' ? today() : ago(1)
    if (key === 'check-all') {
      if (inclusiveDayCount(tracker.startDate, end) > 1826)
        return fail(
          'Backfill is limited to five years.',
          undefined,
          'BACKFILL_RANGE_TOO_LARGE',
        )
      for (let d = tracker.startDate; d <= end; d = addDaysToDate(d, 1))
        if (!bad.has(d)) dates.add(d)
    } else if (method === 'delete' && !key) dates.clear()
    else {
      const date = method === 'delete' ? key : data.date
      const setback = kind === 'bad-days'
      if (
        date < tracker.startDate ||
        date > today() ||
        (setback && tracker.completionMode !== 'abstinence')
      )
        return fail('Invalid date')
      if (method === 'delete') (setback ? bad : dates).delete(date)
      else if (setback) {
        dates.delete(date)
        bad.add(date)
      } else {
        if (date > end || (bad.has(date) && !data.replaceBad))
          return fail('Review this date first.')
        bad.delete(date)
        dates.add(date)
      }
    }
    sync(book)
    return response({
      added: dates.size - before,
      cleared: before - dates.size,
      total: dates.size,
      preservedBad: bad.size,
    })
  }
}
