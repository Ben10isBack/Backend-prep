export const families = {
  grass: ['Bulbasaur', 'Ivysaur', 'Venusaur'],
  water: ['Squirtle', 'Wartortle', 'Blastoise'],
  fire: ['Charmander', 'Charmeleon', 'Charizard'],
  electric: ['Pikachu'],
  ghost: ['Gastly', 'Haunter', 'Gengar'],
  eevee: ['Eevee', 'Espeon', 'Umbreon'],
}
export type Theme = keyof typeof families
type LevelProgress = { done: number; total: number }

// Only the first two backend levels unlock forms, in order.
export function milestone(beginner: LevelProgress, intermediate: LevelProgress) {
  const finished = (p: LevelProgress) => p.total > 0 && p.done >= p.total
  if (!finished(beginner)) return { stage: 0, label: 'Beginner', ...beginner }
  return { stage: finished(intermediate) ? 2 : 1, label: 'Intermediate', ...intermediate }
}
export const themeIds = Object.keys(families) as Theme[]
export const labels: Record<Theme, string> = {
  grass: 'Grass',
  water: 'Water',
  fire: 'Fire',
  electric: 'Electric',
  ghost: 'Ghost',
  eevee: 'Eevee',
}
export const palettes = {
  grass: {
    accent: '#b2f579',
    page: '#091612',
    panel: '#10251e',
    tint: '#6dd38d',
    editor: '#111916',
  },
  water: {
    accent: '#75e1ff',
    page: '#061324',
    panel: '#0d2338',
    tint: '#4ebff4',
    editor: '#0b1726',
  },
  fire: {
    accent: '#ff9b64',
    page: '#1b0e12',
    panel: '#30191c',
    tint: '#ff7550',
    editor: '#1e1418',
  },
  electric: {
    accent: '#ffe15c',
    page: '#101219',
    panel: '#1b1e27',
    tint: '#ffc047',
    editor: '#14161e',
  },
  ghost: {
    accent: '#cd9aff',
    page: '#110d20',
    panel: '#211835',
    tint: '#aa75fc',
    editor: '#171225',
  },
  eevee: {
    accent: '#ffca86',
    page: '#19120f',
    panel: '#2c201a',
    tint: '#efa367',
    editor: '#201914',
  },
  espeon: {
    accent: '#ffa9df',
    page: '#1a1021',
    panel: '#301c37',
    tint: '#f59cde',
    editor: '#211625',
  },
  umbreon: {
    accent: '#ffe07b',
    page: '#080e21',
    panel: '#141f3b',
    tint: '#8098ff',
    editor: '#10172d',
  },
}
export function look(theme: Theme, choice: string | undefined, stage: number) {
  const forms = families[theme]
  const manual = choice && forms.includes(choice) ? choice : 'auto'
  const name = manual === 'auto' ? forms[Math.min(stage, forms.length - 1)] : manual
  const palette = name === 'Espeon' ? 'espeon' : name === 'Umbreon' ? 'umbreon' : theme
  return { name, form: manual, palette, forms } as const
}
export function petPath(name: string) {
  return families.grass.includes(name) ? '/grass/' : '/companions/'
}
export type Preferences = {
  enabled: boolean
  paused: boolean
  size: number
  theme: Theme
  choices: Partial<Record<Theme, string>>
}
export function preferences(input: unknown, reduced: boolean): Preferences {
  const p = (input ?? {}) as Partial<Preferences> & { form?: string }
  const choices: Preferences['choices'] = {}
  for (const theme of themeIds) {
    const choice = p.choices?.[theme] ?? (theme === 'grass' ? p.form : undefined)
    if (choice && families[theme].includes(choice)) choices[theme] = choice
  }
  return {
    theme: p.theme && themeIds.includes(p.theme) ? p.theme : 'grass',
    choices,
    enabled: p.enabled !== false,
    size: typeof p.size === 'number' && [0, 1, 2].includes(p.size) ? p.size : 1,
    paused: typeof p.paused === 'boolean' ? p.paused : reduced,
  }
}
