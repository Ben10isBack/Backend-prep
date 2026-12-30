import { StudyTools } from './StudyTools'
import { logAttempt, putSaved } from './activity'
import { sheet } from '../../content/sql/sheet.ts'
import { sheetSchema } from '../../grading/sql/sheetData.ts'
import { Assessment, FollowUps, solved } from './SqlAssessment'
import { Dialects, reasoning } from './SqlGuide'
import { Lab } from './SqlLabs'
import { checks } from '../../content/sql/checks.ts'
import { useEffect, useRef, useState } from 'react'
import type { Exercise, Grid, Preview, Result } from '../../content/sql/course.ts'
import { catalog } from '../../grading/sql/catalog.ts'
import { definitions } from '../../grading/sql/data.ts'
import { record, save, type Saved } from './sqlStore'
import Editor from './Editor'
import { Walk } from './SqlWalk'
export function Table({
  grid,
  marks = [],
  bad = false,
}: {
  grid: Grid
  marks?: number[]
  bad?: boolean
}) {
  return (
    <div className="sqScroll">
      <table>
        <thead>
          <tr>
            {grid.columns.map((c, i) => (
              <th key={i}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.rows.map((row, i) => (
            <tr key={i} className={marks.includes(i) ? (bad ? 'sqBad' : 'sqGood') : ''}>
              {row.map((v, j) => (
                <td key={j}>{v === null ? <em>NULL</em> : v === '' ? "''" : v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <small>
        {grid.rows.length} {grid.rows.length === 1 ? 'row' : 'rows'}
      </small>
    </div>
  )
}
export function formatSQL(text: string) {
  if (/--|\/\*|\[|\x60/.test(text)) return text
  return text
    .split(/('(?:''|[^'])*'|"(?:""|[^"])*")/)
    .map((part, i) =>
      i % 2
        ? part
        : part
            .replace(/\s+/g, ' ')
            .replace(
              /\b(left join|inner join|cross join|group by|order by|having|union all|union|limit|where|from|join|select|returning|values|set)\b/gi,
              (m) => '\n' + m.toUpperCase(),
            ),
    )
    .join('')
    .replace(/ +\n/g, '\n')
    .trim()
}
async function request<T>(id: string, mode: string, sql = '', signal?: AbortSignal): Promise<T> {
  const r = await fetch('/api/sql/attempt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, mode, sql }),
    signal,
  })
  const data = await r.json()
  if (!r.ok) throw Error(data.message)
  return data
}
export function Workspace({ lesson: l, size }: { lesson: Exercise; size: number }) {
  const practice = l.id.startsWith('Q')
  const list = practice ? sheet : catalog
  const label = practice ? 'Problem' : 'Lesson'
  const [state, put] = useState(() => record(l.id))
  const [sample, load] = useState<Preview>()
  const [error, fail] = useState('')
  const [busy, run] = useState('')
  const [result, show] = useState<Result & { mode: string }>()
  const [full, expand] = useState(false)
  const [pane, tab] = useState(label)
  const [hint, reveal] = useState(0)
  const [split, resize] = useState(43)
  const [retry, refresh] = useState(0)
  const [epoch, reset] = useState(0)
  const [confirm, ask] = useState('')
  const layout = useRef<HTMLDivElement>(null),
    output = useRef<HTMLDivElement>(null),
    code = useRef<HTMLDivElement>(null),
    reader = useRef<HTMLElement>(null)
  const draft = state.draft ?? ''
  const id = l.id,
    unit = l.unit
  const [question, a, b, correct, why] = checks[unit.id] ?? checks.S01
  const [, recheck] = useState(0)
  const idx = list.indexOf(l),
    next = list[idx + 1]
  const live = useRef(state)
  function update(delta: Saved) {
    const v = { ...live.current, ...delta }
    live.current = v
    put(v)
    save(id, v)
  }
  function change(draft: string) {
    if (busy) return
    update({ draft })
    show(undefined)
    fail('')
  }
  useEffect(() => {
    const ctrl = new AbortController()
    save(practice ? 'practiceLast' : 'last', id)
    putSaved('last.SQL', 'sql.1.' + id)
    request<Preview>(id, 'preview', '', ctrl.signal)
      .then(load)
      .catch((e) => {
        if (!ctrl.signal.aborted) fail(e.message)
      })
    return () => ctrl.abort()
  }, [id, retry])
  function jump(name: string) {
    if (name === label || name === 'Tables') {
      tab(name)
      reader.current?.scrollTo(0, 0)
    }
    if (matchMedia('(max-width:820px)').matches)
      (name === 'Editor' ? code : name === 'Results' ? output : reader).current?.scrollIntoView({
        block: 'start',
      })
  }
  async function attempt(mode: string) {
    if (!sample || busy || confirm || !draft.trim()) return
    run(mode)
    fail('')
    show(undefined)
    const history = [draft, ...(state.history ?? []).filter((s) => s !== draft)].slice(0, 5)
    try {
      const r = await request<Result>(id, mode, draft)
      if (mode === 'submit') logAttempt('sql.1.' + id, r.passed)
      show({ ...r, mode })
      update({
        history,
        ...(mode === 'submit'
          ? {
              review: !r.passed,
              ...(r.passed
                ? { pass: state.pass === 'independent' || !state.help ? 'independent' : 'guided' }
                : {}),
            }
          : {}),
      })
    } catch (e) {
      fail((e as Error).message)
      if (mode === 'submit') update({ review: true, history })
    } finally {
      run('')
      requestAnimationFrame(() => jump('Results'))
    }
  }
  const words = [
    ...new Set([
      ...unit.tables,
      ...Object.values(sample?.tables ?? {}).flatMap((t) => t.columns),
      ...'SELECT FROM WHERE ORDER BY COUNT SUM AS AVG MIN MAX DESC ASC GROUP HAVING JOIN LEFT INNER ON WITH LIMIT INSERT UPDATE DELETE DISTINCT CASE WHEN THEN END PARTITION OVER ROW_NUMBER'.split(
        ' ',
      ),
    ]),
  ]
  function help(n: number) {
    reveal(n)
    update({ help: true })
  }
  return (
    <main
      className={'sq sqLab' + (full ? ' sqFull' : '')}
      onKeyDown={(e) => {
        if (e.key === 'Escape') expand(false)
      }}
    >
      <div className="sqHead">
        <a href={'#/sql/' + (practice ? 'practice' : unit.id)}>
          ← {practice ? 'All SQL questions' : 'SQL path'}
        </a>
        <span>
          {id} · {unit.title}
        </span>
        {state.pass && <small>✓ {state.pass}</small>}
        <button className="chip" onClick={() => expand(!full)}>
          {full ? 'Exit full screen' : 'Full screen'}
        </button>
      </div>
      <div className="sqTools sqJump">
        {[label, 'Tables', 'Editor', 'Results'].map((t) => (
          <button key={t} aria-pressed={pane === t} onClick={() => jump(t)}>
            {t}
          </button>
        ))}
      </div>
      <div
        className="sqLayout"
        ref={layout}
        style={{ gridTemplateColumns: split + '% 14px minmax(0,1fr)' }}
      >
        <section ref={reader} className="sqPane sqReader">
          <div className="sqTools sqTabs">
            {[label, 'Tables'].map((t) => (
              <button key={t} aria-pressed={pane === t} onClick={() => jump(t)}>
                {t}
              </button>
            ))}
            <small>SQLite</small>
          </div>
          {pane === 'Tables' ? (
            <>
              <h2>Database schema</h2>
              {!practice && unit.tables.length > 1 && (
                <pre>
                  {(
                    {
                      I01: 'staff.dept → departments.id · staff.manager → staff.id',
                      S06: 'tech.id ← tickets.tech_id',
                      S07: 'tickets.id ← items.ticket_id\\nparts.id ← items.part_id\\ntickets.id ← work.ticket_id',
                      S15: 'riders.id ← trips.rider_id',
                    } as Record<string, string>
                  )[unit.id]?.replaceAll('\\n', '\n') ?? 'customers.id ← orders.customer_id'}
                </pre>
              )}
              <p>Every run starts with a fresh copy. Click a table to inspect its rows.</p>
              {Object.entries(sample?.tables ?? {}).map(([name, grid]) => (
                <details key={name} open>
                  <summary>{name}</summary>
                  <pre>{practice ? sheetSchema[name] : definitions[name]}</pre>
                  <Table grid={grid} />
                </details>
              ))}
              {practice ? (
                <a href={'#/sql/' + unit.link}>Review related lesson →</a>
              ) : (
                <a href={'#/module/' + unit.link}>Related backend module →</a>
              )}
            </>
          ) : (
            <>
              <small>
                {practice
                  ? ['EASY', 'MEDIUM', 'HARD'][unit.level]
                  : l.check
                    ? 'MODULE CHECK'
                    : 'LESSON'}{' '}
                · {id}
              </small>
              <h1>{l.title}</h1>
              <StudyTools id={'sql.1.' + l.id} />
              <Assessment l={l} changed={() => recheck((x) => x + 1)} />
              {id === 'S01.1' && (
                <p>
                  Open Tables to see the sample records. In the first example, * means every column.
                  Type your own query into query.sql, then use Run and Submit.
                </p>
              )}
              {l.check && (
                <div className="sqWalk">
                  <small>1 / 2 · KNOWLEDGE CHECK</small>
                  <p>{question}</p>
                  <div className="sqTools">
                    {[a, b].map((v, i) => (
                      <button
                        key={v}
                        disabled={!!busy}
                        aria-pressed={state.quiz !== undefined && (i === correct) === state.quiz}
                        onClick={() => update({ quiz: i === correct })}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                  {state.quiz !== undefined && (
                    <p role="status">
                      {state.quiz ? 'Correct. ' : 'Try again. '}
                      {why}
                    </p>
                  )}
                  <small>2 / 2 · {state.pass ? 'SQL PASSED' : 'SUBMIT YOUR SQL'}</small>
                </div>
              )}
              {!practice && !l.check && (
                <>
                  <p>{l.concept}</p>
                  <Lab l={l} />
                  {sample && <Walk steps={sample.steps} lesson={l} />}
                </>
              )}
              {!practice && <h3>{l.check ? 'Your challenge' : 'Your turn'}</h3>}
              <p>{l.task}</p>
              {practice && (
                <>
                  <div className="sqTools">
                    <button onClick={() => jump('Tables')}>View sample tables</button>
                    <a href={'#/sql/' + unit.link}>Review lesson →</a>
                  </div>
                  {unit.tables.map((name) => (
                    <pre key={name}>
                      {name} ({sheetSchema[name]})
                    </pre>
                  ))}
                </>
              )}
              <small>
                {l.inspect
                  ? 'Checked after execution'
                  : l.ordered
                    ? 'Row order matters'
                    : 'Any row order'}{' '}
                · Match column names
              </small>
              {sample && (
                <>
                  <h3>Expected result</h3>
                  <Table grid={sample.expected} marks={result?.missing} />
                </>
              )}
              <div className="sqTools">
                {hint < 2 && (
                  <button disabled={!!busy} onClick={() => help(hint + 1)}>
                    Hint {hint + 1}
                  </button>
                )}
                <button disabled={!!busy} onClick={() => help(3)}>
                  Show solution
                </button>
              </div>
              <p className="sqNote">Opening help marks this attempt guided.</p>
              {hint > 0 && <p>{l.hint}</p>}
              {hint > 1 && (
                <>
                  <h3>Build the query</h3>
                  <p>{reasoning(l)[0]}</p>
                  <p>{l.answer}</p>
                </>
              )}
              {hint > 2 && (
                <>
                  <pre>{l.solution}</pre>
                  <h3>Why this works</h3>
                  <ol>
                    {reasoning(l).map((v) => (
                      <li key={v}>{v}</li>
                    ))}
                  </ol>
                  <p>{l.concept}</p>
                </>
              )}
              {!practice && (
                <>
                  <details>
                    <summary>Interview corner</summary>
                    <p>{l.question}</p>
                    <details>
                      <summary>Compare reasoning</summary>
                      <p>{l.answer}</p>
                    </details>
                  </details>
                  <FollowUps l={l} />
                </>
              )}
              <Dialects />
              {id === 'S04.3' && (
                <details>
                  <summary>PostgreSQL comparison</summary>
                  <p>
                    This SQLite exercise uses date(opened, '+3 days') on ISO text. For a PostgreSQL
                    DATE column, opened + 3 adds three days. Use SQLite syntax here.
                  </p>
                </details>
              )}
              {id === 'S06.3' && (
                <details>
                  <summary>Other outer joins</summary>
                  <p>
                    RIGHT JOIN keeps every row on the right. Swap the tables in a LEFT JOIN for the
                    same preserved side. FULL OUTER JOIN keeps unmatched rows from both sides.
                  </p>
                </details>
              )}
              {state.help && (
                <button
                  className="chip"
                  disabled={!!busy}
                  onClick={() => {
                    ask('Start fresh')
                    jump('Editor')
                  }}
                >
                  Start fresh without hints
                </button>
              )}
              {state.prior && (
                <details
                  key={epoch}
                  onToggle={(e) => {
                    if (e.currentTarget.open) help(1)
                  }}
                >
                  <summary>Previous draft · counts as help</summary>
                  <pre>{state.prior}</pre>
                </details>
              )}
              <div className="sqHead">
                {idx > 0 && <a href={'#/sql/' + list[idx - 1].id}>← Previous</a>}
                <a href={'#/sql/' + (next?.id ?? (practice ? 'practice' : ''))}>
                  {next ? 'Next · ' + next.id : practice ? 'All SQL questions' : 'Finish course'} →
                </a>
              </div>
            </>
          )}
        </section>
        <div
          className="sqDrag"
          role="separator"
          aria-label="Lesson width"
          aria-orientation="vertical"
          tabIndex={0}
          aria-valuenow={split}
          aria-valuemin={30}
          aria-valuemax={60}
          onKeyDown={(e) => {
            if (e.key.startsWith('Arrow'))
              resize(Math.max(30, Math.min(60, split + (e.key === 'ArrowRight' ? 2 : -2))))
          }}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              const rect = layout.current!.getBoundingClientRect()
              resize(Math.min(60, Math.max(30, ((e.clientX - rect.left) * 100) / rect.width)))
            }
          }}
        />
        <div className="sqPane sqCode" ref={code}>
          <div className="sqTools">
            <strong>query.sql</strong>
            <button disabled={!!busy} onClick={() => change(formatSQL(draft))}>
              Format
            </button>
            <button disabled={!!busy} onClick={() => ask('Reset')}>
              Reset
            </button>
            <select
              aria-label="Query history"
              disabled={!!busy}
              value=""
              onChange={(e) => change(e.target.value)}
            >
              <option value="" disabled>
                History
              </option>
              {state.history?.map((s, i) => (
                <option key={i} value={s}>
                  {i + 1}. {s.slice(0, 32)}
                </option>
              ))}
            </select>
          </div>
          {confirm && (
            <div className="sqTools">
              Replace draft?{' '}
              <button
                onClick={() => {
                  update({
                    prior: draft,
                    history: confirm === 'Reset' ? state.history : [],
                    draft: '',
                    help: confirm === 'Reset' ? state.help : false,
                  })
                  if (confirm !== 'Reset') reveal(0)
                  reset(epoch + 1)
                  ask('')
                  show(undefined)
                  fail('')
                }}
              >
                Confirm
              </button>
              <button onClick={() => ask('')}>Cancel</button>
            </div>
          )}
          {sample ? (
            <div className="sqEdit" inert={!!busy}>
              <Editor
                companion={{ report: result, busy: !!busy, error, hint }}
                key={epoch}
                size={size}
                value={draft}
                words={words}
                onChange={change}
                onRun={() => attempt('run')}
                onExit={() => {
                  expand(false)
                  output.current?.focus()
                }}
              />
            </div>
          ) : (
            <p>{error ? 'Unable to load lesson' : 'Preparing tables…'}</p>
          )}
          <div className="sqTools">
            <button disabled={!!busy || !draft.trim() || !!confirm} onClick={() => attempt('run')}>
              ▷ Run
            </button>
            <button
              className="primary"
              disabled={!!busy || !draft.trim() || !!confirm}
              onClick={() => attempt('submit')}
            >
              Submit
            </button>
            <small>{busy ? 'Checking…' : 'Fresh database each run'}</small>
          </div>
          <div className="sqResults" ref={output} tabIndex={-1} aria-live="polite">
            {error ? (
              <>
                <p role="alert">{error}</p>
                {!sample && (
                  <button
                    onClick={() => {
                      fail('')
                      refresh(retry + 1)
                    }}
                  >
                    Retry lesson
                  </button>
                )}
              </>
            ) : result ? (
              <>
                <strong className={result.passed ? 'green' : 'accent'}>
                  {result.count}/{result.total} · {result.message}
                </strong>
                <h3>Your result</h3>
                <Table grid={result.actual} marks={result.extra} bad />
                {!result.passed && (
                  <>
                    <h3>Expected</h3>
                    <Table grid={result.expected} marks={result.missing} />
                  </>
                )}
                {result.passed &&
                  result.total === 4 &&
                  (l.check && (!state.quiz || !solved(l.id)) ? (
                    <button
                      className="chip"
                      onClick={() => {
                        expand(false)
                        jump(label)
                      }}
                    >
                      Complete knowledge check ↑
                    </button>
                  ) : (
                    <a href={'#/sql/' + (next?.id ?? (practice ? 'practice' : ''))}>
                      {next
                        ? 'Continue · ' + next.title
                        : practice
                          ? 'All SQL questions'
                          : 'Finish course'}{' '}
                      →
                    </a>
                  ))}
              </>
            ) : (
              <>
                <small>RESULTS</small>
                <p>Run with Ctrl + Enter. Submit checks four datasets including edge cases.</p>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
