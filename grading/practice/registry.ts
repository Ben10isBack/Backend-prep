import type { Files, Scenario } from '../../packages/contracts/index.ts'
import {
  checkAttempt,
  type Listing,
  type PracticeEntry,
  type Problem,
  type Starter,
} from '../../packages/contracts/practice.ts'

export type Suite = {
  id: string
  revision: number
  starter: Starter
  adapt?: (files: Files) => Files
  reference: Files
  cases: Scenario[]
}

export function createRegistry(entries: PracticeEntry[], modules: Set<string>, suites: Suite[]) {
  const catalog: Listing[] = []
  const index = new Map<string, Listing>()
  const ready = new Map<string, { problem: Problem; cases: Scenario[]; adapt?: Suite['adapt'] }>()
  const titles = new Set<string>()
  for (const entry of entries) {
    const {
      id,
      title,
      revision,
      difficulty,
      topic,
      tags,
      format,
      focus,
      layout,
      moduleId,
      summary,
    } = entry
    const name = title.trim().toLowerCase()
    if (
      !/^[0-9]{3,}$/.test(id) ||
      String(Number(id)).padStart(3, '0') !== id ||
      Number(id) < 1 ||
      index.has(id) ||
      !name ||
      titles.has(name) ||
      !Number.isSafeInteger(revision) ||
      revision < 1 ||
      !modules.has(moduleId) ||
      !topic.trim() ||
      !summary.trim() ||
      !tags.length ||
      tags.some((t) => !t.trim()) ||
      new Set(tags).size !== tags.length
    )
      throw Error('Invalid or duplicate practice entry ' + id)
    titles.add(name)
    const item = {
      id,
      title,
      revision,
      difficulty,
      topic,
      tags,
      format,
      focus,
      layout,
      moduleId,
      summary,
      available: false,
    }
    index.set(id, item)
    catalog.push(item)
  }
  for (const { id, revision, starter, reference, cases, adapt } of suites) {
    const entry = index.get(id)
    if (!entry || entry.revision !== revision || ready.has(id))
      throw Error('Unknown, duplicate or outdated suite ' + id)
    const { instructions, constraints, files, hints, examples } = starter
    const names = Object.keys(files)
    const samples = cases.filter((c) => c.sample)
    if (
      !instructions.trim() ||
      !constraints.length ||
      !names.length ||
      (names.length === 1) !== (entry.layout === 'Single') ||
      names.some((n) => !/^([a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.js$/.test(n)) ||
      !examples.length ||
      samples.length !== examples.length ||
      samples.length === cases.length ||
      samples.some((s, i) => s.label !== examples[i].label) ||
      cases.some((c) => !c.steps.length || !c.expected.length)
    )
      throw Error('Incomplete practice suite ' + id)
    entry.available = true
    const problem: Problem = {
      ...entry,
      instructions,
      constraints,
      files,
      hints,
      examples: examples.map(({ label, input, output }) => ({ label, input, output })),
    }
    for (const draft of [files, reference])
      checkAttempt({ id, revision, files: draft, mode: 'submit', sample: 0 }, problem)
    ready.set(id, { problem, cases, adapt })
  }
  return {
    catalog,
    problem: (id: string) => ready.get(id)?.problem,
    prepare(id: string, value: unknown) {
      const record = ready.get(id)
      if (!record) throw Error('Problem unavailable.')
      const attempt = checkAttempt(value, record.problem)
      const cases =
        attempt.mode === 'run'
          ? [record.cases.filter((c) => c.sample)[attempt.sample]]
          : record.cases
      return { attempt, cases, adapt: record.adapt }
    },
  }
}
