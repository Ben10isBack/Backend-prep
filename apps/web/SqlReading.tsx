import { StudyTools } from './StudyTools'
import { logAttempt, putSaved } from './activity'
import { Assessment, FollowUps, done } from './SqlAssessment'
import { Lab } from './SqlLabs'
import { useEffect, useState } from 'react'
import { catalog } from '../../grading/sql/catalog.ts'
import { record, save } from './sqlStore'
import type { Exercise } from '../../content/sql/course.ts'
export function Reading({ l }: { l: Exercise }) {
  const { frames, correct, options } = l.reading!
  const [i, set] = useState(0),
    [pick, choose] = useState(-1)
  const [state, put] = useState(() => record(l.id))
  const [, refresh] = useState(0)
  const idx = catalog.indexOf(l),
    next = catalog[idx + 1]
  useEffect(() => {
    save('last', l.id)
    putSaved('last.SQL', 'sql.1.' + l.id)
  }, [l.id])
  return (
    <main className="sq sqHome">
      <div className="sqHead">
        <a href={'#/sql/' + l.unit.id}>← SQL path</a>
        <span>{l.unit.title}</span>
        {done(l.id) && <small>✓ Completed</small>}
      </div>
      <div className="sqHero">
        <section>
          <small>
            {l.id} · {l.check ? 'MODULE CHECK' : 'CONCEPT LAB'}
          </small>
          <h1>{l.title}</h1>
          <StudyTools id={'sql.1.' + l.id} />
          <p>{l.concept}</p>
          <Lab l={l} />
          <Assessment l={l} changed={() => refresh((x) => x + 1)} />
          <h3>Follow the example</h3>
          <div className="sqTools">
            {frames.map((_, j) => (
              <button key={j} aria-pressed={j === i} onClick={() => set(j)}>
                Step {j + 1}
              </button>
            ))}
          </div>
          <div aria-live="polite" className="sqWalk">
            {frames.slice(0, i + 1).map((f, j) => (
              <p key={j}>
                <b className={j === i ? 'green' : ''}>
                  {j + 1}. {f}
                </b>
              </p>
            ))}
            {i < frames.length - 1 && (
              <button className="chip" onClick={() => set(i + 1)}>
                Next step →
              </button>
            )}
          </div>
        </section>
        <section className="sqStats">
          <small>CHECK YOUR UNDERSTANDING</small>
          <p>{l.task}</p>
          <div className="sqTools">
            {options.map((o, j) => (
              <button
                key={j}
                aria-pressed={pick === j}
                onClick={() => {
                  choose(j)
                  const ok = j === correct
                  const v = {
                    ...state,
                    review: !ok,
                    quiz: ok,
                    pass: ok ? ('independent' as const) : state.pass,
                  }
                  logAttempt('sql.1.' + l.id, ok)
                  save(l.id, v)
                  put(v)
                }}
              >
                {o}
              </button>
            ))}
          </div>
          {pick >= 0 && (
            <p role="status">
              {pick === correct ? 'Correct. ' : 'Try again. '}
              {l.hint}
            </p>
          )}
          <details>
            <summary>Interview corner</summary>
            <p>{l.question}</p>
            <details>
              <summary>Compare reasoning</summary>
              <p>{l.answer}</p>
            </details>
          </details>
          <FollowUps l={l} />
          {l.check && state.pass && (
            <p>
              {!state.quiz
                ? 'Answer the main question correctly.'
                : done(l.id)
                  ? 'Module complete'
                  : 'Answer both review questions correctly.'}
            </p>
          )}
        </section>
      </div>
      <div className="sqHead">
        {idx > 0 && <a href={'#/sql/' + catalog[idx - 1].id}>← Previous</a>}
        <a className="primary" href={'#/sql/' + next.id}>
          Next · {next.title} →
        </a>
      </div>
    </main>
  )
}
