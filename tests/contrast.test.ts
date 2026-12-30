import { palettes } from '../apps/web/themes.ts'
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
test('declared editor tokens and gutter colors meet 4.5 to 1 for both backgrounds in every theme', () => {
  const source = readFileSync('apps/web/Editor.tsx', 'utf8')
  const palette = Object.fromEntries(
    [...source.matchAll(/'([\w.]+)': '#([\da-f]{6})'/gi)].map(([, k, v]) => [k, v]),
  )
  const tokens = [...source.matchAll(/foreground: '([\da-f]{6})'/gi)].map((m) => m[1])
  assert(tokens.length >= 6)
  for (const { editor, panel } of Object.values(palettes)) {
    for (const bg of [editor, panel]) {
      for (const color of [
        ...tokens,
        palette['editorLineNumber.foreground'],
        palette['editorLineNumber.activeForeground'],
      ])
        check(color, bg.slice(1))
    }
  }
})

function mix(a: string, b: string, amount: number) {
  return [0, 2, 4]
    .map((i) => {
      const first = parseInt(a.slice(i, i + 2), 16)
      const second = parseInt(b.slice(i, i + 2), 16)
      return Math.round(first + (second - first) * amount)
        .toString(16)
        .padStart(2, '0')
    })
    .join('')
}

test('lesson and module text colors meet 4.5 to 1 on core dark surfaces', () => {
  const css = readFileSync('apps/web/style.css', 'utf8')
  const fallback = Object.fromEntries(
    [...css.matchAll(/--(\w+): (?:var\(--[\w-]+, )?#([\da-f]{6})\)?;/gi)].map(([, k, v]) => [k, v]),
  )
  const themeCss = readFileSync('apps/web/themes.css', 'utf8')
  for (const [name, palette] of Object.entries(palettes)) {
    const { accent, tint, page, panel } = palette
    const colors: Record<string, string> = {
      ...fallback,
      orange: accent.slice(1),
      mint: accent.slice(1),
    }
    if (name !== 'grass') {
      for (const [key, token, base] of [
        ['ink', 'bright', 'ffffff'],
        ['muted', 'quiet', 'b8bbc7'],
      ]) {
        const rule = themeCss.split('--theme-' + token + ':')[1].split(';')[0]
        const percent = Number(rule.match(/(\d+)%/)![1])
        colors[key] = mix(base, (key === 'ink' ? accent : tint).slice(1), percent / 100)
      }
    }
    for (const bg of [page.slice(1), panel.slice(1), mix(panel.slice(1), tint.slice(1), 0.06)]) {
      for (const key of ['ink', 'gray', 'muted', 'orange', 'mint']) check(colors[key], bg)
    }
    check('151309', colors.orange)
  }
})
