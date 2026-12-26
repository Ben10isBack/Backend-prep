import { useState } from 'react'
import { exams } from '../../content/sql/exams.ts'
import { read, record, save } from './sqlStore'
import type { Exercise } from '../../content/sql/course.ts'
function scores(id: string): number[] {
  const a = read(id + '.exam')
  return Array.isArray(a) && a.length === 2 ? a : [-1, -1]
}
export function solved(id: string) {
  return exams[id.split('.')[0]].quiz.every((q, i) => scores(id)[i] === q.correct)
}
export function done(id: string) {
  const state = record(id)
  return !!state.pass && (!id.endsWith('.check') || (state.quiz === true && solved(id)))
}
export function needsReview(id: string) {
  return (
    id.endsWith('.check') &&
    exams[id.split('.')[0]].quiz.some((q, i) => scores(id)[i] !== -1 && scores(id)[i] !== q.correct)
  )
}
export function Assessment({ l, changed }: { l: Exercise; changed: () => void }) {
  const [items, set] = useState(() => scores(l.id))
  if (!l.check) return null
  return (
    <section className="sqWalk">
      <small>MODULE REVIEW · {solved(l.id) ? '2 / 2' : 'ANSWER BOTH'}</small>
      {exams[l.unit.id].quiz.map((q, i) => (
        <div key={i}>
          <h3>{i ? 'Find the mistake' : 'Predict & explain'}</h3>
          <p>{q.prompt}</p>
          <div className="sqTools">
            {q.choices.map((v, j) => (
              <button
                key={j}
                aria-pressed={items[i] === j}
                onClick={() => {
                  const next = [...items]
                  next[i] = j
                  save(l.id + '.exam', next)
                  set(next)
                  changed()
                }}
              >
                {v}
              </button>
            ))}
          </div>
          {items[i] >= 0 && (
            <p role="status">
              {items[i] === q.correct ? 'Correct. ' : 'Review this. '}
              {q.why}
            </p>
          )}
        </div>
      ))}
    </section>
  )
}
export function FollowUps({ l }: { l: Exercise }) {
  return (
    <details>
      <summary>Two more interview questions</summary>
      {exams[l.unit.id].interview.map(([q, v]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{v}</p>
        </details>
      ))}
    </details>
  )
}
