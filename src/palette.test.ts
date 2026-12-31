import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const theme = readFileSync('src/styles.css', 'utf8')

function luminance(role: string) {
  const hex = theme.match(
    new RegExp('--color-' + role + ': #([a-f0-9]{6});'),
  )?.[1]
  if (!hex) throw new Error('Missing palette colour ' + role)
  const [r, g, b] = [0, 2, 4].map((offset) => {
    const c = parseInt(hex.slice(offset, offset + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

it.each([
  ['ink', 'canvas', 4.5],
  ['muted', 'parchment', 4.5],
  ['danger', 'danger-soft', 4.5],
  ['achievement', 'paper', 4.5],
  ['charcoal', 'parchment', 4.5],
  ['graphite', 'paper', 4.5],
  ['control', 'soft', 3],
  ['charcoal', 'haze', 3],
] as const)('preserves %s contrast against %s', (dark, light, minimum) => {
  expect(
    (luminance(light) + 0.05) / (luminance(dark) + 0.05),
  ).toBeGreaterThanOrEqual(minimum)
})
