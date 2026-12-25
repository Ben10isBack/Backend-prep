import { useState } from 'react'
import type { Exercise, Grid } from '../../content/sql/course.ts'
function Switch({ items, index, on }: { items: string[]; index: number; on: (i: number) => void }) {
  return (
    <div className="sqTools">
      {items.map((v, j) => (
        <button key={v} aria-pressed={j === index} onClick={() => on(j)}>
          {v}
        </button>
      ))}
    </div>
  )
}
function Rows({ grid, lit = [], on }: { grid: Grid; lit?: number[]; on?: (i: number) => void }) {
  return (
    <div className="sqScroll">
      <table>
        <thead>
          <tr>
            {grid.columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.rows.map((r, i) => (
            <tr key={i} className={lit.includes(i) ? 'sqGood' : ''}>
              {r.map((v, j) => (
                <td key={j}>
                  {j === 0 && on ? (
                    <button
                      className="sqKey"
                      aria-label={'Trace ' + grid.columns[0] + ' ' + v}
                      onClick={() => on(i)}
                    >
                      {v}
                    </button>
                  ) : v === null ? (
                    <em>NULL</em>
                  ) : (
                    v
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
function Join() {
  const [kind, set] = useState(1),
    [idx, pick] = useState(0)
  const left = [
      [1, 'Ana'],
      [2, 'Raj'],
      [3, 'Mo'],
    ],
    right = [
      [11, 1],
      [12, 1],
      [13, 2],
      [14, 4],
    ]
  const joins = ['INNER', 'LEFT', 'RIGHT', 'FULL', 'CROSS']
  const pairs: number[][] = []
  left.forEach(([key], a) => {
    const matches = right.flatMap(([, v], b) => (v === key || kind === 4 ? [[a, b]] : []))
    pairs.push(...matches)
    if (!matches.length && (kind === 1 || kind === 3)) pairs.push([a, -1])
  })
  if (kind === 2 || kind === 3)
    right.forEach(([, key], b) => {
      if (!left.some(([v]) => v === key)) pairs.push([-1, b])
    })
  const [a, b] = pairs[idx]
  return (
    <>
      <p>
        Two sample lists. Person 3 has no task. Task 14 refers to a person outside the list. Change
        the join, then step through its output.
      </p>
      <Switch
        items={joins}
        index={kind}
        on={(v) => {
          pick(0)
          set(v)
        }}
      />
      <pre>
        people {joins[kind]} JOIN tasks {kind !== 4 && 'ON people.id = tasks.owner'}
      </pre>
      <div className="sqPair">
        <Rows grid={{ columns: ['id', 'name'], rows: left }} lit={[a]} />
        <Rows grid={{ columns: ['task', 'owner'], rows: right }} lit={[b]} />
      </div>
      <div className="sqTools">
        <button onClick={() => pick((idx + pairs.length - 1) % pairs.length)}>← Back</button>
        <button onClick={() => pick((idx + 1) % pairs.length)}>Next pair →</button>
        {idx + 1} / {pairs.length}
      </div>
      <p aria-live="polite">
        {a === -1
          ? 'No person matched. The preserved task gets NULL person fields.'
          : b === -1
            ? 'No task matched. The preserved person gets a NULL task.'
            : kind === 4
              ? 'Every person pairs with every task, regardless of owner.'
              : 'Person ' +
                left[a][0] +
                ' matches owner ' +
                right[b][1] +
                '. Each matching task creates a row.'}
      </p>
      <Rows
        grid={{
          columns: ['id', 'name', 'task'],
          rows: pairs.map(([a, b]) => [
            left[a]?.[0] ?? null,
            left[a]?.[1] ?? null,
            right[b]?.[0] ?? null,
          ]),
        }}
        lit={[idx]}
      />
    </>
  )
}
function Pipeline({ initial }: { initial: number }) {
  const [stage, step] = useState(initial),
    [extra, add] = useState(false)
  const all = [
    ['East', 4],
    ['West', 1],
    ['West', 3],
    ['East', 6],
    ['North', 7],
    ['West', 5],
    ...(extra ? [['North', 4]] : []),
  ] as [string, number][]
  const rows = stage ? all.filter((r) => r[1] > 1) : all
  const groups = Array.from(new Set(rows.map((r) => r[0]))).map((team) => ({
    team,
    vals: rows.filter((r) => r[0] === team).map((r) => r[1]),
  }))
  const kept = groups.filter((g) => stage < 3 || g.vals.length >= 2)
  const out = kept.map((g) => ({ team: g.team, sum: g.vals.reduce((a, b) => a + b, 0) }))
  if (stage >= 5) out.sort((a, b) => b.sum - a.sum || a.team.localeCompare(b.team))
  return (
    <>
      <p>
        Trace a team report in logical order. Toggle an extra North row to see when that team
        qualifies. SQLite may execute a different physical plan.
      </p>
      <button className="chip" aria-pressed={extra} onClick={() => add(!extra)}>
        Add North · 4
      </button>
      <pre>
        {
          'SELECT team, SUM(hours) AS total\nFROM shifts_log WHERE hours > 1\nGROUP BY team HAVING COUNT(*) >= 2\nORDER BY total DESC, team LIMIT 1'
        }
      </pre>
      <Switch
        items={['FROM', 'WHERE', 'GROUP BY', 'HAVING', 'SELECT', 'ORDER BY', 'LIMIT']}
        index={stage}
        on={step}
      />
      <div aria-live="polite">
        <p>
          {
            [
              'Start with every shift.',
              'Remove shifts of one hour.',
              'Make one bucket per team.',
              'Remove buckets with fewer than two shifts.',
              'Sum the hours within each bucket.',
              'Sort the totals, highest first.',
              'Keep just the top team.',
            ][stage]
          }
        </p>
        {stage < 2 ? (
          <Rows grid={{ columns: ['team', 'hours'], rows }} />
        ) : stage < 4 ? (
          kept.map((g) => (
            <div key={g.team} className="sqBucket">
              {g.team}{' '}
              {g.vals.map((v, i) => (
                <b key={i}>{v}</b>
              ))}{' '}
              · {g.vals.length} shifts
            </div>
          ))
        ) : (
          <Rows
            grid={{
              columns: ['team', 'total'],
              rows: out.slice(0, stage === 6 ? 1 : undefined).map((o) => [o.team, o.sum]),
            }}
          />
        )}
      </div>
    </>
  )
}
function WindowLab() {
  const [mode, set] = useState(1),
    [partition, split] = useState(true)
  const values: [string, number][] = [
    ['A', 8],
    ['A', 8],
    ['A', 3],
    ['B', 7],
    ['B', 5],
  ]
  const sorted = [...values].sort(([x, a], [y, b]) => (partition ? x.localeCompare(y) : 0) || b - a)
  const names = ['ROW_NUMBER', 'RANK', 'DENSE_RANK', 'Running sum']
  return (
    <>
      <p>
        Scores 8 and 8 tie. Switch the calculation and inspect the next position. Equal scores use
        input order for row numbering and the running sum.
      </p>
      <Switch items={names} index={mode} on={set} />
      <button className="chip" aria-pressed={partition} onClick={() => split(!partition)}>
        PARTITION BY team
      </button>
      <Rows
        grid={{
          columns: ['team', 'score', names[mode]],
          rows: sorted.map(([t, v], i) => {
            const prior = sorted
              .slice(0, i)
              .filter(([team]) => !partition || team === t)
              .map(([, s]) => s)
            const higher = prior.filter((s) => s > v)
            return [
              t,
              v,
              [
                prior.length + 1,
                higher.length + 1,
                new Set(higher).size + 1,
                prior.reduce((a, b) => a + b, v),
              ][mode],
            ]
          }),
        }}
      />
    </>
  )
}
function Nested() {
  const [index, set] = useState(0)
  const data = [
    ['A', 5],
    ['A', 9],
    ['B', 11],
    ['B', 7],
  ] as [string, number][]
  const team = data[index][0],
    matches = data.flatMap(([t], i) => (t === team ? [i] : []))
  const avg = matches.reduce((n, i) => n + data[i][1], 0) / matches.length
  return (
    <>
      <p>Choose an outer row. The inner query calculates an average for just that team.</p>
      <Switch items={data.map(([t, n]) => t + ' · ' + n)} index={index} on={set} />
      <Rows grid={{ columns: ['team', 'amount'], rows: data }} lit={matches} />
      <p aria-live="polite">
        Inner AVG = {avg}. The test {data[index][1]} &gt; {avg} is{' '}
        {data[index][1] > avg ? 'true. Keep this row.' : 'false. Drop this row.'}
      </p>
    </>
  )
}
function Tree() {
  const [key, seek] = useState(61)
  const values = [4, 12, 18, 23, 32, 37, 40, 48, 61, 72, 77, 91]
  const root = key < 40 ? 0 : 1,
    leaf = root * 2 + Number(key >= (root ? 72 : 23))
  return (
    <>
      <label>
        Find key <b>{key}</b>
        <input
          aria-label="Search key"
          type="range"
          min="1"
          max="95"
          value={key}
          onChange={(e) => seek(+e.target.value)}
        />
      </label>
      <p>Start at 40. A smaller key goes left. At the next separator, follow the same rule.</p>
      <div className="sqTree">
        <div>
          <b>40</b>
        </div>
        <div>
          {[23, 72].map((v, i) => (
            <b key={i} className={root === i ? 'sqGood' : ''}>
              {v}
            </b>
          ))}
        </div>
        <div>
          {[0, 1, 2, 3].map((i) => (
            <b key={i} className={leaf === i ? 'sqGood' : ''}>
              {values.slice(i * 3, i * 3 + 3).join(' ')}
            </b>
          ))}
        </div>
      </div>
      <p aria-live="polite">
        Three pages visited.{' '}
        {values.includes(key) ? 'Key found.' : 'This leaf has no matching key.'} This simplified
        tree illustrates routing, not a measured SQLite plan.
      </p>
    </>
  )
}
function Scheduling({ locks }: { locks: boolean }) {
  const [mode, change] = useState(0),
    [step, advance] = useState(0)
  const timeline = locks
    ? [
        [
          'A locks X.',
          'B locks Y.',
          'A requests Y and waits for B.',
          'B requests X and waits for A. Cycle detected. One transaction must release its locks.',
        ],
        [
          'A locks X.',
          'B requests X and waits.',
          'A locks Y, finishes and releases both.',
          'B can now lock X followed by Y. No cycle.',
        ],
      ]
    : [
        [
          'A reads 5.',
          'B writes 2 without committing.',
          'A sees 2 before commit.',
          'B rolls back. A used a value that never committed.',
        ],
        [
          'A reads 5.',
          'B writes 2 without committing.',
          'B commits.',
          'A starts a new statement and sees 2.',
        ],
        [
          'A reads 5.',
          'B writes 2 without committing.',
          'B commits.',
          'A still reads 5 in its original snapshot.',
        ],
      ]
  return (
    <>
      <p>Two-session simulation. Compare the outcomes of the same competing operations.</p>
      <Switch
        items={
          locks
            ? ['Opposite order', 'Same order']
            : ['Dirty read', 'Read committed', 'Stable snapshot']
        }
        index={mode}
        on={(v) => {
          advance(0)
          change(v)
        }}
      />
      <ol aria-live="polite">
        {timeline[mode].slice(0, step + 1).map((v) => (
          <li key={v}>{v}</li>
        ))}
      </ol>
      <button className="chip" onClick={() => advance((step + 1) % 4)}>
        {step === 3 ? 'Restart' : 'Advance time →'}
      </button>
    </>
  )
}
function GridLab() {
  const [cell, set] = useState([0, 0])
  const names = ['id', 'title', 'status'],
    data = [
      [17, 'Fan', 'Open'],
      [18, 'Pump', 'Closed'],
    ]
  return (
    <>
      <p>Select any cell to see its row and column.</p>
      <div className="sqScroll">
        <table>
          <thead>
            <tr>
              {names.map((n) => (
                <th key={n}>{n}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, i) => (
              <tr key={i}>
                {row.map((v, j) => (
                  <td key={j} className={cell[0] === i || cell[1] === j ? 'sqGood' : ''}>
                    <button
                      aria-pressed={cell[0] === i && cell[1] === j}
                      onClick={() => set([i, j])}
                    >
                      {v}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p aria-live="polite">
        Ticket {data[cell[0]][0]} · {names[cell[1]]} = {data[cell[0]][cell[1]]}
      </p>
    </>
  )
}
export function Lab({ l }: { l: Exercise }) {
  if (l.check) return null
  const id = l.unit.id
  const demo = ['S06', 'I01', 'S07'].includes(id) ? (
    <Join />
  ) : ['S05', 'S09', 'S02'].includes(id) ? (
    <Pipeline initial={id === 'S05' ? 2 : 0} />
  ) : ['I02', 'S08'].includes(id) ? (
    <Nested />
  ) : ['S11', 'S12', 'A05'].includes(id) ? (
    <WindowLab />
  ) : ['S14', 'A04'].includes(id) ? (
    <Tree />
  ) : ['S13', 'A02', 'A03'].includes(id) ? (
    <Scheduling locks={id === 'A03'} />
  ) : ['B01', 'B02'].includes(id) ? (
    <GridLab />
  ) : null
  if (!demo) return null
  return (
    <details className="sqLabDemo" open={l.id === 'B02.1'}>
      <summary>Interactive lab · {l.unit.title}</summary>
      {demo}
    </details>
  )
}
