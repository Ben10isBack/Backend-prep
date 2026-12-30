import { logAttempt, putSaved } from './activity'
import { owner } from './learnerStorage'
import { PracticeStudy, Journal } from './PracticeStudy'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowLeft, BookOpen, Play, RotateCcw, Send, SquareTerminal } from 'lucide-react'
import type { Files, Mode, Module, Report } from '../../packages/contracts/index.ts'
import {
  checkAttempt,
  matchesFiles,
  minutes,
  type Listing,
  type Problem,
} from '../../packages/contracts/practice.ts'
import { practiceStore } from './practiceProgress'
import { preview } from './practicePreviews'
import { Modal } from './Modal'
import './workspace.css'
function grouped(report: Report, interview: boolean) {
  const rows = new Map<string, Report['results'][number] & { count: number }>()
  for (const r of report.results) {
    const key =
      r.actual === undefined
        ? r.ok
          ? 'Passed private checks'
          : interview
            ? 'Failed private checks'
            : r.detail
        : r.label
    const existing = rows.get(key)
    if (existing) existing.count++
    else
      rows.set(key, {
        ...r,
        count: 1,
        label:
          r.actual === undefined
            ? r.ok
              ? 'Private checks'
              : interview
                ? 'Private checks'
                : r.detail.split(' · ')[0]
            : r.label,
      })
  }
  return [...rows.values()].sort((a, b) => Number(a.ok) - Number(b.ok))
}
function present(encoded: string, id: string) {
  try {
    const data = JSON.parse(encoded)
    if (Array.isArray(data) && data.length === 1) {
      const row = data[0]
      if (row?.error) return String(row.error)
      if (row && Object.hasOwn(row, 'body'))
        return ['003', '028', '034', '039'].includes(id)
          ? JSON.stringify(row, null, 2)
          : id === '001'
            ? row.status + '  ' + JSON.stringify(row.body)
            : JSON.stringify(row.body)
    }
  } catch {
    return encoded
  }
  return encoded
}
const Editor = lazy(() => import('./Editor'))
type Props = {
  related: Listing[]
  entry: Listing
  module?: Module
  hide: boolean
  fontSize: number
}
export function PracticeWorkspace(props: Props) {
  const { entry } = props
  const [problem, setProblem] = useState(() => (entry.available ? undefined : preview(entry)))
  const [error, fail] = useState(false)
  useEffect(() => {
    if (!entry.available) return
    const ctrl = new AbortController()
    fetch('/api/practice/' + entry.id, { signal: ctrl.signal })
      .then(async (response) => {
        if (!response.ok) throw Error()
        const data: Problem = await response.json()
        if (data.id !== entry.id || data.revision !== entry.revision) throw Error()
        setProblem(data)
      })
      .catch(() => {
        if (!ctrl.signal.aborted) fail(true)
      })
    return () => ctrl.abort()
  }, [entry])
  if (!problem)
    return (
      <main className="outline">
        {error ? (
          <p role="alert">
            Problem unavailable. <button onClick={() => location.reload()}>Retry</button> ·{' '}
            <a href="#/practice">All problems</a>
          </p>
        ) : (
          'Loading workspace…'
        )}
      </main>
    )
  return <Session {...props} p={problem} />
}

type Round = {
  start: number
  end: number
  files: Files
  runs: number
  submits: number
  best: number
  total: number
  passed: boolean
  pending?: boolean
  ungraded?: boolean
  finished?: number
}
function clock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
function Session(props: Props & { p: Problem }) {
  const { p } = props
  const key = owner + 'bytetrail.interview.' + p.id + '@' + p.revision
  const [round, setRound] = useState<Round | null>(() => {
    try {
      const v = JSON.parse(sessionStorage.getItem(key) ?? 'null')
      if (Number.isFinite(v?.start) && Number.isFinite(v.end) && matchesFiles(v.files, p.files))
        return v.pending ? { ...v, pending: false, ungraded: true } : v
    } catch {}
    return null
  })
  const [dialog, show] = useState(false)
  const [duration, setDuration] = useState<number>(minutes[p.difficulty][1])
  const [now, tick] = useState(Date.now)
  const running = !!round && !round.finished && now < round.end
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => tick(Date.now()), 500)
    return () => clearInterval(t)
  }, [running])
  useEffect(() => {
    try {
      if (round) sessionStorage.setItem(key, JSON.stringify(round))
      else sessionStorage.removeItem(key)
    } catch {
      window.dispatchEvent(new Event('storage-error'))
    }
  }, [round, key])
  const exit = () => setRound(null)
  return (
    <>
      <Workspace
        {...props}
        key={round?.start ?? 'practice'}
        round={round}
        updateRound={setRound}
        ended={!!round && !running}
        controls={
          round ? (
            <>
              <strong className="accent" role="timer">
                {clock(round.end - now)}
              </strong>
              <button onClick={() => setRound({ ...round, finished: Date.now() })}>
                Finish interview
              </button>
            </>
          ) : props.entry.available ? (
            <button className="green" onClick={() => show(true)}>
              Interview mode
            </button>
          ) : null
        }
      />
      {dialog && (
        <Modal title="Interview mode" close={() => show(false)}>
          <p>
            Start with fresh files and a countdown. Tags, hints, notes and solutions stay hidden.
            Your regular draft stays separate. This tab keeps the timer running across reloads.
          </p>
          <p>
            Run checks a sample. Submit to record a score before time expires. Nothing is submitted
            automatically.
          </p>
          <label>
            Time limit{' '}
            <select value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
              {[10, 20, 30, 40, 45, 60, 75, 90].map((n) => (
                <option key={n} value={n}>
                  {n} min
                </option>
              ))}
            </select>
          </label>
          <button
            className="primary"
            onClick={() => {
              const start = Date.now()
              tick(start)
              setRound({
                start,
                end: start + duration * 60000,
                files: p.files,
                runs: 0,
                submits: 0,
                best: 0,
                total: 0,
                passed: false,
              })
              show(false)
            }}
          >
            Start interview
          </button>
        </Modal>
      )}
      {round?.pending && !running && (
        <Modal title="Grading final submission" close={() => {}}>
          <p role="status">Your submission arrived on time. Waiting for the result…</p>
        </Modal>
      )}
      {round && !running && !round.pending && (
        <Modal title="Interview summary" close={exit}>
          <h3>{round.passed ? 'Solved' : round.finished ? 'Session ended' : 'Time expired'}</h3>
          <p>
            Elapsed {clock(Math.min(round.finished ?? now, round.end) - round.start)} · {round.runs}{' '}
            {round.runs === 1 ? 'run' : 'runs'} · {round.submits}{' '}
            {round.submits === 1 ? 'submission' : 'submissions'}
          </p>
          <p>
            {round.total
              ? 'Best result ' + round.best + ' / ' + round.total + ' checks passed'
              : 'No graded submission.'}
          </p>
          {round.ungraded && (
            <p role="alert">
              Last submission ungraded. Review or copy your timed files below before leaving.
            </p>
          )}
          <details>
            <summary>Review timed draft</summary>
            {Object.entries(round.files).map(([name, code]) => (
              <div key={name}>
                <small>{name}</small>
                <pre>{code}</pre>
              </div>
            ))}
          </details>
          <p>Closing discards the timed draft. Submitted files remain in history.</p>
          <button className="primary" onClick={exit}>
            Return to practice
          </button>
        </Modal>
      )}
    </>
  )
}
function Workspace({
  related,
  entry,
  module,
  hide,
  fontSize,
  p,
  round,
  updateRound,
  controls,
  ended,
}: Props & {
  p: Problem
  round: Round | null
  updateRound: React.Dispatch<React.SetStateAction<Round | null>>
  controls: React.ReactNode
  ended: boolean
}) {
  const activityId = 'practice.1.' + p.id + '@' + p.revision
  useEffect(() => putSaved('last.Backend', activityId), [activityId])
  const [star, bookmark] = useState(() => practiceStore.bookmarked(p))
  const scratch = !entry.available
  const [saved] = useState(
    () => practiceStore.draft(p, scratch) ?? (!scratch ? practiceStore.draft(p, true) : null),
  )
  const [files, setFiles] = useState(round?.files ?? saved ?? p.files)
  const [file, choose] = useState(Object.keys(p.files)[0])
  const [reset, confirm] = useState(false)
  const [sample, select] = useState(0)
  const [message, setMessage] = useState(
    round
      ? 'Timed draft'
      : saved
        ? 'Draft restored'
        : scratch && !p.examples.length
          ? 'Scratch files'
          : 'Starter files',
  )
  const [report, setReport] = useState<Report>()
  const [error, fail] = useState('')
  const [busy, setBusy] = useState(false)
  const [split, resize] = useState(40)
  const [focus, expand] = useState(false)
  const prompt = useRef<HTMLElement>(null)
  const layout = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) expand(false)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])
  function jump(el: HTMLElement | null) {
    el?.focus({ preventScroll: true })
    el?.scrollIntoView({ block: 'start' })
  }
  function change(percent: number) {
    resize(Math.max(28, Math.min(62, Math.round(percent))))
  }
  const codePane = useRef<HTMLElement>(null)
  const active = useRef<AbortController | null>(null)
  const picker = useRef<HTMLSelectElement>(null)
  const output = useRef<HTMLDivElement>(null)
  const example = p.examples[sample]
  useEffect(() => () => active.current?.abort(), [])
  useEffect(() => {
    if (ended) {
      if (!round?.pending) active.current?.abort()
      confirm(false)
    }
  }, [ended])
  function clear() {
    active.current?.abort()
    active.current = null
    setBusy(false)
    setReport(undefined)
    fail('')
  }
  function edit(next: Files) {
    if (round?.pending || ended) return
    clear()
    setFiles(next)
    if (round) {
      updateRound({ ...round, files: next })
      return
    }
    setMessage(practiceStore.saveDraft(p, next, scratch) ? 'Saved locally' : 'In memory only')
  }
  async function attempt(mode: Mode) {
    if (ended || scratch || active.current || (round && Date.now() >= round.end)) return
    clear()
    const ctrl = new AbortController()
    active.current = ctrl
    const timed = !!round && mode === 'submit'
    if (timed) updateRound({ ...round, pending: true, ungraded: false })
    setBusy(true)
    if (!scratch && !round)
      setMessage(practiceStore.saveDraft(p, files) ? 'Saved locally' : 'In memory only')
    if (output.current) {
      output.current.scrollTop = 0
      output.current.scrollIntoView({ block: 'nearest' })
    }
    try {
      const data = checkAttempt({ id: p.id, revision: p.revision, files, sample, mode }, p)
      const response = await fetch('/api/practice/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // The hosted worker alone can take 18 seconds. Allow for transport and startup too.
        signal: AbortSignal.any([ctrl.signal, AbortSignal.timeout(45000)]),
        body: JSON.stringify(data),
      })
      const result: Report = await response.json()
      if (ctrl.signal.aborted) return
      if (
        !response.ok ||
        result.mode !== mode ||
        !Array.isArray(result.results) ||
        !result.results.length
      )
        throw Error(result.message || 'No test results received.')
      if (round) {
        if (!timed && Date.now() >= round.end) return
        const count = result.results.filter((r) => r.ok).length
        updateRound((prev) =>
          !prev
            ? prev
            : mode === 'run'
              ? { ...prev, runs: prev.runs + 1 }
              : {
                  ...prev,
                  pending: false,
                  submits: prev.submits + 1,
                  total: result.results.length,
                  best: Math.max(count, prev.best),
                  passed: prev.passed || result.passed,
                },
        )
      }
      setReport(result)
      const at = Date.now()
      if (result.mode === 'submit' && result.results.length)
        logAttempt(activityId, result.passed && result.results.every((r) => r.ok), at)
      practiceStore.record(p, result)
      practiceStore.snapshot(p, result, files, at)
    } catch (e) {
      if (timed && !ctrl.signal.aborted)
        updateRound((prev) => (prev ? { ...prev, pending: false, ungraded: true } : prev))
      if (!ctrl.signal.aborted)
        fail(
          e instanceof Error && e.name === 'TimeoutError'
            ? 'The server took too long to respond. Your code is still in the editor. Try again.'
            : e instanceof Error
              ? e.message
              : 'Could not run the code.',
        )
    } finally {
      if (active.current === ctrl) {
        active.current = null
        setBusy(false)
      }
    }
  }
  return (
    <main className={focus ? 'practice ws wsFocus' : 'practice ws'}>
      <div className="wsTop">
        <a href="#/practice">
          <ArrowLeft size={16} />
          All problems
        </a>
        {controls}
        {!round && (
          <button
            aria-pressed={star}
            onClick={() => {
              practiceStore.bookmark(p, !star)
              bookmark(!star)
            }}
          >
            {star ? '★ Bookmarked' : '☆ Bookmark'}
          </button>
        )}
        <button className="wsExpand" aria-pressed={focus} onClick={() => expand(!focus)}>
          {focus ? 'Exit full screen' : 'Full screen'}
        </button>
      </div>
      <div className="wsJump">
        <button onClick={() => jump(prompt.current)}>Problem</button>
        <button onClick={() => jump(codePane.current)}>Editor</button>
        <button onClick={() => jump(output.current)}>Results</button>
      </div>
      <div
        ref={layout}
        style={{ '--split': split + '%' } as React.CSSProperties}
        className="wsLayout"
        inert={!!round?.pending || ended}
      >
        <section ref={prompt} tabIndex={-1} className="wsPrompt">
          <div className="wsMeta">
            <b className={p.difficulty}>{p.difficulty}</b> · {minutes[p.difficulty].join('–')} min ·{' '}
            {p.format}
          </div>
          <h1>
            <span>#{p.id}</span> {p.title}
          </h1>
          {!round && !hide && (
            <small>
              {p.topic} · {p.tags.join(' · ')}
            </small>
          )}
          <p>{p.summary}</p>
          <p>{p.instructions}</p>
          {!!p.examples.length && (
            <>
              <h2>Examples</h2>
              {p.examples.map((ex, i) => (
                <details key={i} open={i === sample}>
                  <summary
                    onClick={(e) => {
                      if (i !== sample) {
                        e.preventDefault()
                        clear()
                        select(i)
                      }
                    }}
                  >
                    {i + 1}. {ex.label}
                  </summary>
                  <small>Input</small>
                  <pre>{ex.input}</pre>
                  <small>Expected</small>
                  <pre>{ex.output}</pre>
                </details>
              ))}
            </>
          )}
          {!!p.constraints.length && (
            <>
              <h2>Constraints</h2>
              <ul>
                {p.constraints.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </>
          )}
          {!round && (
            <>
              {!scratch && <PracticeStudy p={p} />}
              <Journal p={p} restore={edit} />
              {module && (
                <a className="wsLearn" href={'#/module/' + module.id}>
                  <BookOpen size={16} /> Learn · {module.title}
                </a>
              )}
              {!!related.length && (
                <details>
                  <summary>Related problems</summary>
                  {related.map((r) => (
                    <a key={r.id} className="wsLearn" href={'#/practice/' + r.id}>
                      #{r.id} · {r.title} · {r.difficulty}
                    </a>
                  ))}
                </details>
              )}
            </>
          )}
        </section>
        <div
          className="wsDivider"
          role="separator"
          aria-label="Problem pane width"
          aria-orientation="vertical"
          aria-valuemin={28}
          aria-valuemax={62}
          aria-valuenow={split}
          tabIndex={0}
          onKeyDown={(e) => {
            if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
              e.preventDefault()
              change(
                e.key === 'Home'
                  ? 28
                  : e.key === 'End'
                    ? 62
                    : split + (e.key === 'ArrowLeft' ? -2 : 2),
              )
            }
          }}
          onDoubleClick={() => resize(40)}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => {
            const rect = layout.current?.getBoundingClientRect()
            if (rect && e.currentTarget.hasPointerCapture(e.pointerId))
              change(((e.clientX - rect.left) * 100) / rect.width)
          }}
        />
        <section ref={codePane} tabIndex={-1} className="wsCode" aria-label="Coding workspace">
          <div className="wsFiles">
            <div>
              {Object.keys(files).map((name) => (
                <button key={name} aria-pressed={file === name} onClick={() => choose(name)}>
                  {name}
                </button>
              ))}
            </div>
            <button title="Reset all files" aria-label="Reset code" onClick={() => confirm(true)}>
              <RotateCcw size={16} />
            </button>
          </div>
          <div className="wsEditor">
            <Suspense fallback={<p className="note">Loading editor…</p>}>
              <Editor
                companion={{ report, busy, error }}
                key={file}
                value={files[file]}
                size={fontSize}
                onChange={(code) => edit({ ...files, [file]: code })}
                onExit={() => picker.current?.focus()}
                onRun={() => attempt('run')}
              />
            </Suspense>
          </div>
          <div className="wsControls">
            <select
              aria-label="Sample"
              ref={picker}
              value={sample}
              onChange={(e) => {
                clear()
                select(Number(e.target.value))
              }}
            >
              {!example && <option value={0}>No examples yet</option>}
              {p.examples.map((ex, i) => (
                <option key={i} value={i}>
                  {i + 1}. {ex.label}
                </option>
              ))}
            </select>
            <button className="secondary" disabled={scratch || busy} onClick={() => attempt('run')}>
              <Play size={15} /> Run
            </button>
            <button
              className="primary"
              disabled={scratch || busy}
              onClick={() => attempt('submit')}
            >
              <Send size={15} /> Submit
            </button>
          </div>
          <div tabIndex={-1} className="wsOutput" ref={output} aria-live="polite">
            <div className="bar">
              <h3>
                <SquareTerminal size={17} />
                Test results
              </h3>
              <small>{message}</small>
            </div>
            {busy ? (
              <p>
                Checking…{' '}
                <button className="accent" onClick={clear}>
                  Cancel
                </button>
              </p>
            ) : error ? (
              <p role="alert">{error}</p>
            ) : report ? (
              <>
                <p>
                  {report.message} · {report.ms} ms
                </p>
                {grouped(report, !!round).map((r, i) => (
                  <details key={report.ms + '-' + i} open={i === 0 && !r.ok}>
                    <summary>
                      {r.ok ? 'Passed' : 'Failed'} · {r.label}
                      {r.count > 1 ? ' × ' + r.count : ''}
                    </summary>
                    {round && !r.ok
                      ? r.actual === undefined
                        ? 'Private case failed.'
                        : 'Compare the output with the example.'
                      : r.detail.includes(' · ')
                        ? r.detail.split(' · ').slice(1).join(' · ')
                        : r.detail}
                    {r.expected !== undefined && (
                      <pre>
                        Expected{'\n'}
                        {present(r.expected, p.id)}
                      </pre>
                    )}
                    {r.actual !== undefined && (
                      <pre>
                        Actual{'\n'}
                        {present(r.actual, p.id)}
                      </pre>
                    )}
                  </details>
                ))}
              </>
            ) : (
              <p>
                {scratch
                  ? 'Preview only. Run and Submit will be available when grading is ready.'
                  : 'Run checks one example in QuickJS. Submit checks all cases.'}
              </p>
            )}
            {example && !report && <small>Expected · {example.output}</small>}
          </div>
        </section>
      </div>
      {reset && (
        <Modal title="Reset all files?" close={() => confirm(false)}>
          <p>
            Replace all edits for this problem with the original files. Your solved status stays
            unchanged.
          </p>
          <div className="inline">
            <button className="secondary" onClick={() => confirm(false)}>
              Cancel
            </button>
            <button
              className="primary"
              onClick={() => {
                edit(p.files)
                confirm(false)
              }}
            >
              Reset all files
            </button>
          </div>
        </Modal>
      )}
    </main>
  )
}
