import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Validate declared colors only. Gradients, user themes and rendered states need a browser.
function luminance(hex: string) {
  assert.match(hex, /^[a-f0-9]{6}$/i)
  const [r, g, b] = hex
    .match(/../g)!
    .map((s) => parseInt(s, 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function check(a: string, b: string) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  const ratio = (high + 0.05) / (low + 0.05)
  assert(ratio >= 4.5, a + ' on ' + b + ' has contrast ' + ratio.toFixed(2))
}
test('declared editor tokens and gutter colors meet 4.5 to 1 for both backgrounds', () => {
  const source = readFileSync('apps/web/Editor.tsx', 'utf8')
  const palette = Object.fromEntries(
    [...source.matchAll(/'([\w.]+)': '#([\da-f]{6})'/gi)].map(([, k, v]) => [k, v]),
  )
  const tokens = [...source.matchAll(/foreground: '([\da-f]{6})'/gi)].map((m) => m[1])
  assert(tokens.length >= 6)
  for (const bg of ['editor.background', 'editor.lineHighlightBackground']) {
    for (const color of [
      ...tokens,
      palette['editorLineNumber.foreground'],
      palette['editorLineNumber.activeForeground'],
    ])
      check(color, palette[bg])
  }
})
test('lesson and module text colors meet 4.5 to 1 on core dark surfaces', () => {
  const css = readFileSync('apps/web/style.css', 'utf8')
  const palette = Object.fromEntries(
    [...css.matchAll(/--(\w+): #([\da-f]{6});/gi)].map(([, k, v]) => [k, v]),
  )
  for (const key of ['ink', 'gray', 'muted', 'orange', 'mint']) {
    for (const bg of ['0b0d0d', '141818', '191f1e', '111515', '171b1c']) check(palette[key], bg)
  }
  check('151309', palette.orange)
})
