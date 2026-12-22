import type { Course, Files, Job, Level, Scenario } from '../../packages/contracts/index.ts'
import { modules } from '../../content/node-js/beginner/catalog.ts'
import { lessons, job as basicJob } from './beginner/grade.ts'
import { scenarios, solutions } from './beginner/scenarios.ts'
import { modules as intermediateModules } from '../../content/node-js/intermediate/catalog.ts'
import { lessons as labs, scenarios as checks, solutions as answers } from './intermediate/index.ts'
import { modules as advancedModules } from '../../content/node-js/advanced/catalog.ts'
import {
  lessons as advancedLessons,
  scenarios as advancedCases,
  solutions as advancedSolutions,
} from './advanced/index.ts'
const advanced: Level = {
  id: 'node-js/advanced',
  title: 'Advanced',
  stack: 'Node.js',
  summary:
    'Scale dispatch across regions. Manage overload, recover lost work and keep deliveries consistent during failures.',
}
const beginner: Level = {
  id: 'node-js/beginner',
  title: 'Beginner',
  stack: 'Node.js',
  summary: 'Build a repair API from your first HTTP response to a tested SQLite workflow.',
}
const intermediate: Level = {
  id: 'node-js/intermediate',
  title: 'Intermediate',
  stack: 'Node.js',
  summary:
    'Run a multi-workshop service. Protect data, handle failures and ship a reliable parts reservation API.',
}
export function courses(live: boolean): Course[] {
  return [
    { level: beginner, modules, lessons, live },
    { level: intermediate, modules: intermediateModules, lessons: labs, live },
    { level: advanced, modules: advancedModules, lessons: advancedLessons, live },
  ]
}
export const allLessons = [...lessons, ...labs, ...advancedLessons]
export const allScenarios: Scenario[][] = [...scenarios, ...checks, ...advancedCases]
export const allSolutions = [...solutions, ...answers, ...advancedSolutions]
export function job(index: number, files: Files, cases: Scenario[]): Job {
  if (index < lessons.length) return basicJob(index, files, cases)
  return {
    id: allLessons[index].id,
    files,
    cases: cases.map(({ steps, schema }) => ({ steps, schema })),
  }
}
