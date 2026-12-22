import type { Lesson } from '../../packages/contracts/index.ts'
import { describe } from './beginner/grade.ts'
import { suites } from './intermediate/spec.ts'

export function serviceLessons(units: Omit<Lesson, 'samples' | 'requests'>[]) {
  const solutions = units.map((l) => {
    const suite = suites.get(l.id)
    if (!suite) throw Error('No suite for ' + l.id)
    return suite
  })
  const scenarios = solutions.map((s) => s.cases)
  const lessons = units.map((l, i) => {
    const samples = scenarios[i].filter((s) => s.sample)
    return { ...l, samples: samples.map((s) => s.label), requests: samples.map(describe) }
  })
  return { solutions, scenarios, lessons }
}
