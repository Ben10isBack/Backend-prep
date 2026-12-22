import { useState } from 'react'
import {
  loopFrames,
  pipeline,
  requests,
  joinRows,
  machines,
  initialCache,
  cacheStep,
  products,
  type RequestName,
  type Product,
  type Join,
  type Action,
} from './visualModels'

function Options<T extends string>({
  label,
  items,
  value,
  onPick,
}: {
  label: string
  items: readonly T[]
  value: T
  onPick: (v: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="choices">
      {items.map((item) => (
        <button key={item} aria-pressed={value === item} onClick={() => onPick(item)}>
          {item}
        </button>
      ))}
    </div>
  )
}
function Steps({ i, n, set }: { i: number; n: number; set: (v: number) => void }) {
  return (
    <div className="choices labSteps">
      <button onClick={() => set(i - 1)} disabled={!i}>
        Back
      </button>
      <span>
        {i + 1} / {n}
      </span>
      <button onClick={() => set(i + 1)} disabled={i === n - 1}>
        Step →
      </button>
      <button onClick={() => set(i === n - 1 ? 0 : n - 1)}>
        {i === n - 1 ? 'Replay' : 'Finish'}
      </button>
    </div>
  )
}
function Loop() {
  const [mode, choose] = useState('Async read')
  const [delay, time] = useState(40)
  const [i, set] = useState(0)
  const sync = mode === 'Sync read'
  const frames = loopFrames(sync, delay)
  const f = frames[i]
  return (
    <>
      <p>
        A reads a file. B arrives at 5 ms with a fast request. Which client receives a response
        first?
      </p>
      <Options
        label="File access"
        items={['Async read', 'Sync read']}
        value={mode}
        onPick={(v) => {
          choose(v)
          set(0)
        }}
      />
      <label>
        File delay · {delay} ms
        <input
          aria-label="File delay"
          type="range"
          min={10}
          max={100}
          step={5}
          value={delay}
          onChange={(e) => time(+e.target.value)}
        />
      </label>
      <div className="labCode">
        {sync ? 'readFileSync(file, "utf8")' : 'await readFile(file, "utf8")'}
      </div>
      <div className="labClock">
        t = {f.ms} ms
        <progress max={delay} value={f.ms} />
      </div>
      <dl className="labRails">
        {[
          ['Call stack', f.stack],
          ['Pending I/O', f.io],
          ['Ready work', f.ready],
          ['Microtasks', f.micro],
          ['Sent', f.sent],
        ].map(([key, value]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd className={value ? 'occupied' : ''}>{value || '—'}</dd>
          </div>
        ))}
      </dl>
      <Steps i={i} set={set} n={frames.length} />
      <div className="labResult" role="status">
        {f.why}
      </div>
      <small>
        Simulated timeline. Handler work takes negligible time. Steps at the same timestamp show
        execution order.
      </small>
    </>
  )
}
function Middleware() {
  const [name, pick] = useState<RequestName>('Valid JSON')
  const [limit, size] = useState(1024)
  const [stalled, stall] = useState(false)
  const [i, set] = useState(0)
  const { stages, path, bytes } = pipeline(name, limit, stalled)
  const req = requests[name]
  return (
    <>
      <p>
        Follow POST /tickets. Change the body or break the handoff to see which middleware runs.
      </p>
      <Options
        label="Request body"
        items={Object.keys(requests) as RequestName[]}
        value={name}
        onPick={(v) => {
          pick(v)
          set(0)
        }}
      />
      <div className="labCode">
        {req.type} · {bytes} bytes
        <br />
        {req.body.length > 38 ? req.body.slice(0, 32) + '…' : req.body}
      </div>
      <label>
        Parser limit{' '}
        <select
          value={limit}
          onChange={(e) => {
            size(+e.target.value)
            set(0)
          }}
        >
          <option value={1024}>1 KiB</option>
          <option value={2048}>2 KiB</option>
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          checked={stalled}
          onChange={(e) => {
            stall(e.target.checked)
            set(0)
          }}
        />{' '}
        Omit next() on valid type
      </label>
      <ol className="labChain">
        {stages.map((stage, j) => {
          const visited = path.slice(0, i + 1).find((step) => step.index === j)
          const active = path[i].index === j
          return (
            <li key={stage} aria-current={active ? 'step' : undefined}>
              <span>
                {j + 1} · {stage}
              </span>
              <b>
                {visited?.action ?? (i === path.length - 1 || j < path[i].index ? 'Skipped' : '—')}
              </b>
            </li>
          )
        })}
      </ol>
      {path.length > 1 && <Steps i={i} n={path.length} set={set} />}
      <div className="labResult" role="status">
        <strong>{path[i].action}</strong> · {path[i].explain}
      </div>
      <small>Simulated Express pipeline. Change one option to restart at the guard.</small>
    </>
  )
}
function Tables() {
  const [keys, change] = useState([2, 2, 1])
  const [mode, choose] = useState<Join>('Left join')
  const [focus, select] = useState(2)
  const rows = joinRows(keys, mode)
  const matched = rows.filter((r) => r.machine === focus)
  return (
    <>
      <p>
        Reassign a ticket using its equipment ID. Select an equipment name to highlight matching
        rows.
      </p>
      <div className="labTables">
        <table>
          <caption>Equipment</caption>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
            </tr>
          </thead>
          <tbody>
            {machines.map((name, i) => (
              <tr key={name} data-lit={focus === i + 1}>
                <td>{i + 1}</td>
                <td>
                  <button aria-pressed={focus === i + 1} onClick={() => select(i + 1)}>
                    {name}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <table>
          <caption>Tickets</caption>
          <thead>
            <tr>
              <th>ID</th>
              <th>Equip. ID</th>
            </tr>
          </thead>
          <tbody>
            {keys.map((key, j) => (
              <tr key={j} data-lit={key === focus || mode === 'ON 1=1'}>
                <td>{j + 1}</td>
                <td>
                  <select
                    aria-label={'Ticket ' + (j + 1) + ' equipment'}
                    value={key}
                    onChange={(e) => {
                      const id = +e.target.value
                      change(keys.map((x, i) => (j === i ? id : x)))
                      select(id)
                    }}
                  >
                    {machines.map((name, i) => (
                      <option key={name}>{i + 1}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Options
        label="Join condition"
        items={['Inner join', 'Left join', 'ON 1=1'] as const}
        value={mode}
        onPick={choose}
      />
      <div className="labCode">
        SELECT e.name, t.id FROM equipment e<br />
        {mode === 'Left join' ? 'LEFT JOIN' : 'JOIN'} tickets t ON{' '}
        {mode === 'ON 1=1' ? '1=1' : 'e.id = t.equipment_id'}
        <br />
        ORDER BY e.id, t.id
      </div>
      <table>
        <caption>Joined rows · {rows.length}</caption>
        <thead>
          <tr>
            <th>Equipment</th>
            <th>Ticket ID</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.machine + '-' + r.ticket} data-lit={focus === r.machine}>
              <td>{r.name}</td>
              <td>{r.ticket ?? 'NULL'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="labResult" role="status">
        {machines[focus - 1]} · COUNT(*) = {matched.length} · COUNT(t.id) ={' '}
        {matched.filter((r) => r.ticket !== null).length}
        <br />
        {mode === 'ON 1=1'
          ? 'Every pair matches, even when the keys differ.'
          : mode === 'Left join'
            ? 'Equipment without tickets keeps a row with NULL.'
            : 'Equipment without tickets disappears.'}
      </div>
      <button
        className="labReset"
        onClick={() => {
          change([2, 2, 1])
          choose('Left join')
          select(2)
        }}
      >
        Reset tables
      </button>
      <small>In-memory example. The graded exercise runs separately in SQLite.</small>
    </>
  )
}
function Cache() {
  const [s, set] = useState(initialCache)
  const [key, pick] = useState<Product>('Belt')
  const [ttl, life] = useState(10)
  const act = (action: Action) => set((prev) => cacheStep(prev, key, ttl, action))
  return (
    <>
      <p>
        Read the belt stock, update the database and read again. How long can the cache return the
        old value?
      </p>
      <Options label="Stock item" items={products} value={key} onPick={pick} />
      <label>
        TTL for new entries · {ttl}s
        <input
          aria-label="Cache lifetime"
          type="range"
          min={1}
          max={30}
          value={ttl}
          onChange={(e) => life(+e.target.value)}
        />
      </label>
      <div className="labClock">
        t = {s.now}s · {s.hits} hits · {s.reads} database reads
      </div>
      <table>
        <caption>Stock and cached copies</caption>
        <thead>
          <tr>
            <th>Item</th>
            <th>DB</th>
            <th>Cache</th>
            <th>Lifetime</th>
          </tr>
        </thead>
        <tbody>
          {products.map((k) => {
            const entry = s.entries[k]
            const left = entry ? entry.until - s.now : 0
            return (
              <tr key={k} data-lit={k === key}>
                <td>{k}</td>
                <td>{s.stock[k]}</td>
                <td>{entry?.value ?? '—'}</td>
                <td>
                  {!entry
                    ? 'Empty'
                    : left <= 0
                      ? 'Expired'
                      : left + 's' + (entry.value !== s.stock[k] ? ' stale' : '')}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="choices">
        {(['Read', 'Update stock', 'Invalidate'] as const).map((a) => (
          <button key={a} onClick={() => act(a)}>
            {a}
          </button>
        ))}
      </div>
      <div className="choices">
        {[1, 5, 10].map((n) => (
          <button key={n} onClick={() => act(n)}>
            +{n}s
          </button>
        ))}
        <button
          onClick={() => {
            set(initialCache)
            life(10)
            pick('Belt')
          }}
        >
          Reset cache
        </button>
      </div>
      <div className="labResult" role="status">
        {s.log[0] ?? 'Choose Read to fetch the first value.'}
      </div>
      {s.log.length > 1 && (
        <ol className="labLog">
          {s.log.slice(1).map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ol>
      )}
      <small>
        Only clock buttons advance time. Reads leave the original expiry unchanged. The exercise
        uses a fixed 10-second TTL.
      </small>
    </>
  )
}
const labs = [
  { module: '02', lesson: '02.2', title: 'Event loop simulator', Body: Loop },
  { module: '05', lesson: '05.1', title: 'Middleware debugger', Body: Middleware },
  { module: '06', lesson: '06.2', title: 'Explore joined tables', Body: Tables },
  { module: 'I06', lesson: 'I06.1', title: 'Cache simulator', Body: Cache },
]
export function VisualLab({ id }: { id: string }) {
  const lab = labs.find((l) => l.lesson === id || l.module === id)
  if (!lab) return null
  const { Body } = lab
  return (
    <details key={id} className="study visualLab" open={lab.module === id}>
      <summary>{lab.title}</summary>
      <Body />
    </details>
  )
}
