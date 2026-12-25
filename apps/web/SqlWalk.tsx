import { useState } from 'react'
import { Table } from './SqlWorkspace'
import type { Exercise, Stage } from '../../content/sql/course.ts'
export function Walk({ steps, lesson }: { steps: Stage[]; lesson: Exercise }) {
  const [i, move] = useState(0)
  const [guess, predict] = useState('')
  const s = steps[i],
    prev = steps[i - 1]
  const changed = s.grid.rows.flatMap((row, j) =>
    prev && !prev.grid.rows.some((r) => JSON.stringify(r) === JSON.stringify(row)) ? [j] : [],
  )
  const names =
    lesson.id === 'S06.3'
      ? ['Technicians', 'Inner join', 'Left join', 'Open only in ON']
      : lesson.id === 'S13.3'
        ? ['Two readers', 'First reservation', 'Second attempt']
        : []
  const labels = steps.map(
    ({ sql }, j) =>
      names[j] ??
      (/EXPLAIN/i.test(sql)
        ? 'Plan'
        : /OVER\s*\(/i.test(sql)
          ? 'Window'
          : /HAVING/i.test(sql)
            ? 'Having'
            : /GROUP BY/i.test(sql)
              ? 'Group'
              : /LEFT JOIN/i.test(sql)
                ? 'Left join'
                : / JOIN /i.test(sql)
                  ? 'Join'
                  : /LIMIT/i.test(sql)
                    ? 'Limit'
                    : /ORDER BY/i.test(sql)
                      ? 'Order'
                      : /WHERE/i.test(sql)
                        ? 'Filter'
                        : j
                          ? 'Select'
                          : 'Source'),
  )
  return (
    <section className="sqWalk">
      <small>
        WORKED EXAMPLE · {i + 1} / {steps.length}
      </small>
      <div className="sqTools">
        {steps.map((step, j) => (
          <button
            key={j}
            aria-pressed={j === i}
            onClick={() => {
              move(j)
              predict('')
            }}
          >
            {j + 1} {labels[j]}
          </button>
        ))}
      </div>
      <pre>{s.sql}</pre>
      {!guess ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            predict(String(new FormData(e.currentTarget).get('rows')))
          }}
        >
          <label>
            Predict the number of rows{' '}
            <input
              required
              type="number"
              name="rows"
              min="0"
              max="999"
              style={{ width: 64, background: '#121817', border: '1px solid #64716b' }}
            />
          </label>
          <div className="sqTools">
            <button>Check prediction</button>
            <button type="button" onClick={() => predict('-')}>
              Show rows
            </button>
          </div>
        </form>
      ) : (
        <>
          {guess !== '-' && (
            <p role="status">
              {+guess === s.grid.rows.length ? 'Correct.' : 'You predicted ' + guess + '.'} This
              step returns {s.grid.rows.length} rows.
            </p>
          )}
          {prev && (
            <p>
              Rows {prev.grid.rows.length} → {s.grid.rows.length}. Green highlights new row values.
            </p>
          )}
          <Table grid={s.grid} marks={changed} />
          {i + 1 < steps.length ? (
            <button
              className="chip"
              onClick={() => {
                move(i + 1)
                predict('')
              }}
            >
              Next step →
            </button>
          ) : (
            <p>{lesson.hint}</p>
          )}
        </>
      )}
    </section>
  )
}
