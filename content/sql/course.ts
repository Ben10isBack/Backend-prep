export const levels = ['Beginner', 'Intermediate', 'Advanced']
export const units = [
  ['First queries', 'Read a table, choose columns and filter a queue.', 'tickets', '06'],
  ['Conditions', 'Match text, combine rules and handle missing values.', 'tickets', '06'],
  ['Reliable lists', 'Remove duplicates and page through tied results.', 'tickets', '06'],
  ['Expressions', 'Transform text, label priorities and bound a date range.', 'tickets', '06'],
  ['Summaries', 'Count accurately and compare team workloads.', 'tickets', 'I01D'],
  ['Relationships', 'Follow foreign keys and keep unmatched technicians.', 'tech,tickets', 'I01D'],
  [
    'Correct totals',
    'Trace many-to-many joins and prevent double counting.',
    'tickets,items,parts,work',
    'I01D',
  ],
  [
    'Subqueries & sets',
    'Find missing purchases and combine buyer lists.',
    'customers,orders',
    'I01D',
  ],
  ['Multi-step reports', 'Build and check an order report in stages.', 'customers,orders', 'I01D'],
  ['Schemas & writes', 'Define a table, handle repeat requests and limit changes.', 'stock', 'I02'],
  ['Window functions', 'Rank orders without collapsing rows.', 'orders', 'I01D'],
  ['Time series', 'Measure gaps, running totals and consecutive days.', 'visits', 'I01D'],
  ['Data integrity', 'Model keys, roll back changes and protect stock.', 'stock', 'I02'],
  ['Query performance', 'Read a plan, add an index and page by cursor.', 'orders', 'I02'],
  [
    'Interview review',
    'Repair a report and defend a solution on a new schema.',
    'riders,trips',
    'I01D',
  ],
].map(([title, summary, tables, link], i) => ({
  id: 'S' + String(i + 1).padStart(2, '0'),
  title,
  summary,
  tables: tables.split(','),
  link,
  level: Math.floor(i / 5),
}))
export const extra =
  `B01|Data before code|Discover databases, database software and the SQL language.|tickets|0
B02|Read a database|Follow a request from a browser to a table, cell by cell.|tickets|0
B03|Build a condition|Learn comparisons, Boolean logic and parentheses.|students|0
B04|Sets, patterns and NULL|Filter lists, ranges, names and missing marks.|students|0
B05|Work with values|Clean text, calculate prices and handle dates.|books|0
I01|Join patterns|Match employees, managers, departments and shifts.|staff,departments,shifts|1
I02|Nested questions|Compare, correlate and subtract sets of customers.|customers,orders|1
I03|Constraints in action|Build tables that reject invalid enrollments.|students|1
I04|Views, triggers and routines|Separate reusable reads, automatic writes and named operations.|stock|1
I05|Recursive queries|Build sequences and traverse a reporting tree.|staff|1
A01|Normalization|Find dependencies and redesign tables from 1NF to BCNF.|stock|2
A02|ACID and isolation|Trace reads, commits and changing results across sessions.|stock|2
A03|Locks and recovery|Diagnose blocking, stale writes and deadlocks.|stock|2
A04|Inside an index|Walk a B-tree and reason about execution cost.|orders|2
A05|Interview patterns|Find streaks, cohorts, medians and repeat behavior.|plays|2`
    .split('\n')
    .map((line) => {
      const [id, title, summary, tables, level] = line.split('|')
      return {
        id,
        title,
        summary,
        tables: tables.split(','),
        level: Number(level),
        link: level === '0' ? '06' : level === '1' ? 'I01D' : 'I02',
      }
    })
export const path =
  'B01 B02 S01 B03 B04 S02 S03 B05 S04 S05 S06 I01 S07 I02 S08 S09 I03 S10 I04 I05 S11 S12 A01 A02 A03 S13 A04 S14 A05 S15'
    .split(' ')
    .map((id) => [...units, ...extra].find((u) => u.id === id)!)
export type Cell = string | number | null
export type Grid = { columns: string[]; rows: Cell[][] }
export type Stage = { title: string; sql: string; grid: Grid }
export type Exercise = {
  id: string
  title: string
  concept: string
  example: string
  task: string
  solution: string
  hint: string
  question: string
  answer: string
  check: boolean
  ordered: boolean
  unit: (typeof units)[number]
  inspect?: string
  reading?: { frames: string[]; options: string[]; correct: number }
}
export type Result = {
  actual: Grid
  expected: Grid
  passed: boolean
  count: number
  total: number
  message: string
  missing: number[]
  extra: number[]
}
export type Preview = { tables: Record<string, Grid>; steps: Stage[]; expected: Grid }
export function lessons(raw: string, start: number): Exercise[] {
  return raw
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line, i) => {
      const unit = units[start + Math.floor(i / 4)]
      const [title, concept, example, task, solution, hint, question, answer, inspect] =
        line.split('|')
      if (!answer || !unit) throw Error('Incomplete SQL lesson ' + title)
      const check = i % 4 === 3
      return {
        id: unit.id + '.' + (check ? 'check' : (i % 4) + 1),
        unit,
        title,
        concept,
        example,
        task,
        solution,
        hint,
        question,
        answer,
        inspect,
        check,
        ordered: /order by/i.test(solution.replace(/OVER\s*\([^)]*\)/gi, '')) && !inspect,
      }
    })
}
