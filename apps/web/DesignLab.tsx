import { useState } from 'react'
import { defaults, model, type Settings } from './design'

const presets: Record<string, Partial<Settings>> = {
  'Steady traffic': { traffic: 100 },
  'Server outage': { servers: 2, failed: true },
  'Cold cache': { hit: 0 },
  'Queue burst': { workers: 1 },
}
const controls = [
  ['traffic', 'Requests / s', 0, 400, 10],
  ['servers', 'API servers', 1, 5, 1],
  ['hit', 'Cache hits %', 0, 100, 5],
  ['shards', 'Shards', 1, 5, 1],
  ['copies', 'Copies per shard', 1, 3, 1],
  ['workers', 'Workers', 0, 6, 1],
  ['seconds', 'Burst seconds', 1, 60, 1],
] as const
export function DesignLab({ expanded = false }: { expanded?: boolean }) {
  const [s, set] = useState<Settings>(defaults)
  const m = model(s)
  return (
    <details className="study designLab" open={expanded}>
      <summary>Interactive lab · dispatch under load</summary>
      <p>
        Each dispatch reads a catalog entry and queues one label. Try an outage or cold cache, then
        change one setting to recover. Can you serve 160 requests per second with no backlog?
      </p>
      <div className="choices">
        {Object.entries(presets).map(([name, patch]) => (
          <button key={name} onClick={() => set({ ...defaults, ...patch })}>
            {name}
          </button>
        ))}
        <button onClick={() => set(defaults)}>Reset lab</button>
      </div>
      <div className="designLayout">
        <div className="designControls">
          {controls.map(([key, label, min, max, step]) => (
            <label key={key}>
              <span>
                {label}
                <b>{s[key]}</b>
              </span>
              <input
                type="range"
                aria-label={label}
                min={min}
                max={max}
                step={step}
                value={s[key]}
                onChange={(e) => set({ ...s, [key]: Number(e.target.value) })}
              />
            </label>
          ))}
          <label className="outage">
            <input
              type="checkbox"
              checked={s.failed}
              onChange={() => set({ ...s, failed: !s.failed })}
            />{' '}
            Take one API server offline
          </label>
        </div>
        <div className="network" aria-label="Dispatch request flow">
          <div className="designNode">
            <strong>Load balancer</strong>
            <span>{s.traffic} requests/s</span>
          </div>
          <div className="branch">
            {m.loads.map((n, i) => (
              <div key={i} className="designNode">
                <strong>API {i + 1}</strong>
                {n}/80
              </div>
            ))}
            {s.failed && (
              <div className="designNode down">
                API {s.servers}
                <br />
                Offline
              </div>
            )}
          </div>
          <div className="flowNote">{m.rejected} rejected/s</div>
          <div className="designNode">
            <strong>Cache</strong>
            <span>
              {m.hits} hits/s · {m.reads} misses/s
            </span>
          </div>
          <div className="branch">
            {Array.from({ length: s.shards }, (_, i) => {
              const load = Math.floor(m.reads / s.shards) + Number(i < m.reads % s.shards)
              return (
                <div className={'designNode ' + (load > 40 ? 'down' : '')} key={i}>
                  <strong>DB {i + 1}</strong>
                  {load}/40<span>{s.copies === 1 ? '1 copy' : s.copies + ' copies'}</span>
                </div>
              )
            })}
          </div>
          <div className="flowNote">{m.over} database reads/s over capacity</div>
          <div className="designNode">
            <strong>Label queue</strong>
            <span>
              {m.served} in/s · {s.workers * 50} capacity/s
            </span>
          </div>
          <div className="designNode">
            <strong>{s.workers} workers</strong>
            <span>
              {m.done} labels completed in {s.seconds}s
            </span>
          </div>
        </div>
      </div>
      <div className="designResult" role="status">
        <strong>
          {m.served} served/s · {m.backlog} labels waiting
        </strong>
        <p>
          {m.rejected > 0 ? 'API capacity is short. Restore a server or add capacity. ' : ''}
          {m.over > 0
            ? 'Cache misses exceed database capacity. Add shards or raise the hit rate. '
            : ''}
          {m.backlog > 0
            ? 'Workers cannot drain the incoming labels. Add workers or shorten the burst. '
            : ''}
          {m.served === s.traffic && !m.backlog
            ? 'All requests fit and workers finish every label. Try taking a server offline. '
            : ''}
        </p>
        <small>
          {s.shards * s.copies} stored shard copies ·{' '}
          {s.copies === 1
            ? 'No redundant copy.'
            : 'Extra copies provide redundancy. Only primaries serve reads in this model.'}
        </small>
      </div>
      <details>
        <summary>How the model works</summary>
        <p>
          This is a constant-rate estimate starting with an empty queue. API instances each accept
          80 requests/s. Cache hits bypass the database. Misses spread evenly over primaries at 40
          reads/s each. Requests above either limit fail immediately. Each successful request adds
          one job. A worker handles 50 jobs/s. Each setting change starts a fresh burst.
        </p>
        <p>
          Real workloads can have hot keys, network delays and replica lag. This simulation assumes
          uniform keys and excludes retries, failover delays and storage overhead.
        </p>
      </details>
    </details>
  )
}
