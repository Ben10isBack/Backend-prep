import { ChevronsDownUp, SquareTerminal, UnfoldVertical } from 'lucide-react'
import type { Report } from '../../packages/contracts/index.ts'

function inspect(encoded: string) {
  const items = JSON.parse(encoded)
  return items
    .map((item: Record<string, unknown>) => {
      if (item == null || typeof item !== 'object' || Array.isArray(item))
        return JSON.stringify(item, null, 2)
      if (item.error) return item.error
      if (!('status' in item) && !('body' in item)) return JSON.stringify(item, null, 2)
      const body =
        item.body === ''
          ? '(empty body)'
          : typeof item.body === 'string'
            ? item.body
            : JSON.stringify(item.body, null, 2)
      return [
        item.status ? 'HTTP ' + item.status : null,
        item.location ? 'Location: ' + item.location : null,
        item.contentType || item.json
          ? 'Content-Type: ' + (item.contentType || 'application/json')
          : null,
        ...Object.entries(item.headers ?? {}).map(([k, v]) => k + ': ' + v),
        item.allow ? 'Allow: ' + item.allow : null,
        body === undefined ? null : '\n' + body,
        item.calls ? 'Provider calls ' + JSON.stringify(item.calls) : null,
        item.rows ? 'Stored rows ' + JSON.stringify(item.rows, null, 2) : null,
        'indexed' in item ? 'Indexed without a temporary sort ' + (item.indexed ? '✓' : '×') : null,
        item.log ? 'Log: ' + item.log : null,
      ]
        .filter((x) => x !== null)
        .join('\n')
    })
    .join('\n\n')
}
type Props = {
  report?: Report
  status: string
  error: string
  request: string
  wide: boolean
  expand: () => void
  cancel: () => void
  editExercise: () => void
  back: () => void
  check: string
  next: string
  last: boolean
  pitfall: string
  observation: string
  insight: string
  live: boolean
  demo: boolean
}
export function Results({
  report,
  status,
  error,
  request,
  wide,
  expand,
  cancel,
  editExercise,
  back,
  next,
  check,
  last,
  pitfall,
  observation,
  insight,
  live,
  demo,
}: Props) {
  return (
    <section className="results" aria-live="polite">
      <div className="bar outputTitle">
        <SquareTerminal />
        Output
        <small>
          {demo ? 'Scratchpad' : live ? 'Node.js' : 'JS sandbox'}
          {report && ' · ' + report.ms + ' ms'}
        </small>
        <button aria-label={wide ? 'Reduce output' : 'Expand output'} onClick={expand}>
          {wide ? <ChevronsDownUp /> : <UnfoldVertical />}
        </button>
      </div>
      <div className="resultBody" key={status + error + (report?.ms ?? '')}>
        {status && (
          <div className="inline">
            <p role="status">{status}</p>
            <button className="mobile-only secondary" onClick={cancel}>
              Cancel run
            </button>
          </div>
        )}
        {demo && !status && (
          <div className="demoReturn">
            <p>Scratchpad runs leave your saved exercise and progress unchanged.</p>
            <button className="secondary" onClick={editExercise}>
              Return to exercise
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="warning">
            {error}
          </p>
        )}
        {!status && !error && !report && (
          <>
            <pre className="request">{request}</pre>
            <p className="note">
              {demo
                ? 'Run experiments here. Return to Exercise to submit your saved code.'
                : 'Run executes this sample. Submit checks every case.'}
            </p>
          </>
        )}
        {report &&
          demo &&
          report.results.map((r, i) => {
            const failed =
              !r.actual || JSON.parse(r.actual).some((v: { error?: string } | null) => v?.error)
            return (
              <div key={i} className="case">
                <h3 className={failed ? 'warning' : 'accent'}>
                  {failed ? 'Experiment error' : 'Experiment output'}
                </h3>
                <p>{failed ? r.detail : observation}</p>
                <strong>{r.label}</strong>
                <pre className="request">{r.request}</pre>
                {r.actual && <pre>{inspect(r.actual)}</pre>}
                <p className="note">
                  Only the exercise checks the full task. Change one thing and run again to compare.
                </p>
              </div>
            )
          })}
        {report && !demo && (
          <>
            <h3 className={report.results.every((r) => r.ok) ? 'green' : 'accent'}>
              {report.message}
            </h3>
            {!demo && report.mode === 'run' && report.results.every((r) => r.ok) && (
              <p className="note">Choose Submit to check every case and complete this lesson.</p>
            )}
            {report.results.some((r) => !r.ok) && (
              <details className="study">
                <summary>What to check</summary>
                <p>{pitfall}</p>
              </details>
            )}
            {report.passed && (
              <>
                <p>{insight}</p>
                <div className="resultNav">
                  <a className="accent resultLink" href={next}>
                    {last ? 'Module overview' : 'Next lesson'} →
                  </a>
                  <a className="resultLink" href={check}>
                    Take the module check →
                  </a>
                </div>
              </>
            )}
            {report.results.map((r, i) => (
              <div key={i} className="case">
                <p>
                  <strong className={r.ok ? 'green' : 'warning'}>
                    {r.ok ? '✓' : '×'} {r.label}
                  </strong>{' '}
                  · {r.detail}
                </p>
                {r.actual && (
                  <details open={!r.ok || report.mode === 'run'}>
                    <summary>Input and output</summary>
                    <pre className="request">{r.request}</pre>
                    <div className="preview">
                      <pre>
                        Actual{'\n'}
                        {inspect(r.actual)}
                      </pre>
                      {!r.ok && r.expected && (
                        <pre>
                          Expected{'\n'}
                          {inspect(r.expected)}
                        </pre>
                      )}
                    </div>
                  </details>
                )}
              </div>
            ))}
          </>
        )}
        <button className="mobile-only secondary" onClick={back}>
          Back to code
        </button>
      </div>
    </section>
  )
}
