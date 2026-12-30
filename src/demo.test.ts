import axios from 'axios'
import { describe, expect, it } from 'vitest'
import { createDemo } from './demo'
import { getCalendarDateInTimezone } from './lib/utils/timezone'
import { addDaysToDate } from './lib/utils/dates'

const client = () => axios.create({ adapter: createDemo() })
const today = getCalendarDateInTimezone(
  Intl.DateTimeFormat().resolvedOptions().timeZone,
)
const drawing = '/api/trackers/drawing'
const soda = '/api/trackers/soda'

describe('Disposable sample daybook', () => {
  it('isolates edits, crosses a landmark and clears its celebration on undo', async () => {
    const demo = client()
    await demo.post(drawing + '/completed-days', { date: today })
    expect((await demo.get(drawing)).data.tracker.daysCount).toBe(30)
    expect((await client().get(drawing)).data.tracker.daysCount).toBe(29)
    const path = drawing + '/landmarks/drawing30'
    const saved = await demo.patch(path, { celebrated: true })
    expect(saved.data.landmark.celebrated).toBe(true)
    await demo.delete(drawing + '/completed-days/' + today)
    expect(
      (await demo.get(drawing + '/landmarks')).data.landmarks[1],
    ).toMatchObject({
      reached: false,
      celebrated: false,
      celebratedAt: null,
    })
  })
  it('rejects stale celebrations and edits after landmark deletion', async () => {
    const demo = client()
    const collection = drawing + '/landmarks'
    const path = collection + '/drawing10'
    await demo.delete(path)
    const before = await demo.get(collection)

    for (const input of [{ celebrated: true }, { title: 'Updated' }]) {
      await expect(demo.patch(path, input)).rejects.toMatchObject({
        response: {
          status: 404,
          data: { error: { code: 'LANDMARK_NOT_FOUND' } },
        },
      })
    }
    expect((await demo.get(collection)).data).toEqual(before.data)
  })

  it('protects current and setback days', async () => {
    const demo = client()
    const days = soda + '/completed-days'
    await expect(demo.post(days, { date: today })).rejects.toThrow()
    await demo.post(soda + '/bad-days', { date: today })
    const date = addDaysToDate(today, -5)
    await expect(demo.post(days, { date })).rejects.toThrow()
    await demo.post(days, { date, replaceBad: true })
    expect((await demo.get(days)).data.badDates).toEqual([today])
    await demo.delete(days)
    expect((await demo.get(days)).data).toMatchObject({
      total: 0,
      badDates: [today],
    })
  })
  it('rejects account actions instead of forwarding them', async () => {
    await expect(client().post('/api/auth/logout')).rejects.toThrow()
  })
})
