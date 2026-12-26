// The first seven dates reappear as the first row of the six-week record.
export const drawingDays = [
  1, 2, 4, 5, 7, 8, 10, 11, 12, 14, 16, 17, 18, 20, 21, 23, 24, 25, 26, 29, 30,
  32, 33, 34, 35, 37, 38, 39, 41,
]
export const storyDates = Array.from({ length: 42 }, (_, i) => i + 1)
export const withFebruary28 = [...drawingDays, 28].sort((a, b) => a - b)
export const captions = [
  ['Monday,', 'you began.'],
  ['Tuesday,', 'you came back.'],
  ['Wednesday', 'got away from you.'],
  ['Thursday', 'still counts.'],
  ['The week goes on.', 'Another page.'],
  ['Five days of drawing.', 'Two days away.'],
  ['A few minutes here.', 'An evening there.'],
  ['Six weeks later,', 'twenty-nine days.'],
]
export function storyFrame(p: number, days = drawingDays) {
  const scene = [0.09, 0.18, 0.33, 0.47, 0.55, 0.64, 0.91].filter(
    (t) => p >= t,
  ).length
  const elapsed = [
    1,
    2,
    3,
    4,
    p < 0.51 ? 5 : 6,
    7,
    7 + Math.floor(((p - 0.64) / 0.27) * 35),
    42,
  ][scene]
  return {
    scene,
    elapsed,
    count: days.filter((n) => n <= elapsed).length,
  }
}
