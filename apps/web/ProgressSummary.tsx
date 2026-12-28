import { useEffect, useState } from 'react'
import type { Catalog } from '../../packages/contracts/index.ts'
import type { Listing } from '../../packages/contracts/practice.ts'
import { catalog } from '../../grading/sql/catalog.ts'
import { sheet } from '../../content/sql/sheet.ts'
import { completed, store } from './progress'
import { practiceStore } from './practiceProgress'
import { done } from './SqlAssessment'
import { record } from './sqlStore'

function tally<T>(items: T[], passed: (item: T) => boolean) {
  return { completed: items.filter(passed).length, total: items.length }
}

// Read the active guest or account store. Never sync a second copy of derived totals.
export function dashboardData(courses: Catalog['courses'], problems?: Listing[]) {
  const prefs = store.progress()
  return {
    backend: tally(
      courses.flatMap((c) => c.lessons),
      (l) => completed(prefs, l),
    ),
    sql: tally(
      catalog.filter((l) => !l.check),
      (l) => done(l.id),
    ),
    checks: tally(
      catalog.filter((l) => l.check),
      (l) => done(l.id),
    ),
    backendPractice: problems && tally(problems, (p) => practiceStore.progress(p).solved),
    sqlPractice: tally(sheet, (l) => !!record(l.id).pass),
  }
}
export function useProblems() {
  const [list, set] = useState<Listing[]>()
  const [failed, fail] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/practice', { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok || !Array.isArray(data.problems)) throw Error()
        set(data.problems)
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true)
      })
    return () => controller.abort()
  }, [])
  return { list, failed }
}
export default function ProgressSummary({ courses }: Catalog) {
  const { list, failed } = useProblems()
  const stats = dashboardData(courses, list)
  const labels = {
    backend: 'Backend lessons',
    sql: 'SQL lessons',
    checks: 'SQL module checks',
    backendPractice: 'Backend problems',
    sqlPractice: 'SQL problems',
  }
  return (
    <div className="accountStats">
      {Object.entries(stats).map(([key, item]) => (
        <div key={key}>
          <span>{labels[key as keyof typeof labels]}</span>
          <strong>
            {item ? item.completed + ' / ' + item.total : failed ? 'Unavailable' : 'Loading…'}
          </strong>
        </div>
      ))}
    </div>
  )
}
