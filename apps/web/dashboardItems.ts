import type { Catalog } from '../../packages/contracts/index.ts'
import type { Listing } from '../../packages/contracts/practice.ts'
import { catalog } from '../../grading/sql/catalog.ts'
import { sheet } from '../../content/sql/sheet.ts'
import { completed, forLevel, key, store } from './progress'
import { practiceStore } from './practiceProgress'
import { done, needsReview } from './SqlAssessment'
import { read, record } from './sqlStore'
import { getSaved } from './activity'

export type Item = {
  id: string
  title: string
  href: string
  track: 'SQL' | 'Backend'
  topic: string
  level?: string
  done: boolean
  started: boolean
  recent: boolean
  review: boolean
  available: boolean
}
export function dashboardItems(courses: Catalog['courses'], problems: Listing[] = []): Item[] {
  const prefs = store.progress()
  const rows: Item[] = []
  for (const course of courses) {
    const level = course.level?.id ?? 'node-js/beginner'
    for (const lesson of course.lessons) {
      const history = store.history(lesson)
      rows.push({
        id: 'node.1.' + key(lesson),
        href: '#/lesson/' + lesson.id,
        title: lesson.title,
        track: 'Backend',
        topic: course.modules.find((m) => m.id === lesson.moduleId)?.title ?? 'Backend',
        done: completed(prefs, lesson),
        started: history.started,
        recent:
          (!prefs.level || prefs.level === level) && forLevel(prefs, level).last === lesson.id,
        review: history.review === 'review',
        available: true,
      })
    }
  }
  for (const p of problems) {
    const state = practiceStore.progress(p)
    rows.push({
      id: 'practice.1.' + p.id + '@' + p.revision,
      title: p.title,
      track: 'Backend',
      topic: p.topic,
      level: p.difficulty,
      href: '#/practice/' + p.id,
      done: state.solved,
      started: state.started,
      recent: false,
      review: state.submissions > 0 && !state.solved,
      available: p.available,
    })
  }
  for (const l of [...catalog, ...sheet]) {
    const state = record(l.id),
      practice = l.id.startsWith('Q')
    rows.push({
      id: 'sql.1.' + l.id,
      href: '#/sql/' + l.id,
      title: l.title,
      track: 'SQL',
      topic: l.unit.title,
      level: practice ? ['Easy', 'Medium', 'Hard'][l.unit.level] : undefined,
      done: done(l.id),
      started: !!(state.pass || state.draft || state.history?.length || state.review),
      recent: read(practice ? 'practiceLast' : 'last') === l.id,
      review: !!state.review || needsReview(l.id),
      available: true,
    })
  }
  for (const track of ['Backend', 'SQL']) {
    const last = getSaved('last.' + track)
    const current = rows.find((i) => i.track === track && i.id === last)
    if (current) for (const i of rows) if (i.track === track) i.recent = i === current
  }
  return rows
}
