import { StudyTools } from './StudyTools'
import { logAttempt, putSaved } from './activity'
import { VisualLab } from './VisualLab'
import { DesignLab } from './DesignLab'
import { Isolation } from './Isolation'
import { observations } from './observations'
import { Project } from './Capstone'
import { capstones } from './project'
import { Trace } from './Trace'
import { Prediction, Interview } from './Guide'
import { guides } from './guides'
import { lazy, Suspense, useState, useEffect, useRef } from 'react'
import {
  AlignLeft,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Check,
  CheckCircle2,
  Code2,
  FileCode2,
  Lightbulb,
  Play,
  RotateCcw,
  SquareTerminal,
} from 'lucide-react'
import { type Course, type Files, type Mode, type Report } from '../../packages/contracts/index.ts'
import { Modal } from './Modal'
import { RelatedProblems, url, moduleUrl, checkUrl, runtime, home } from './Course'
import { Results } from './Results'
import { type Progress, credit, key, store } from './progress'
const { previous, readDraft, save } = store
const Editor = lazy(() => import('./Editor'))
export function LessonPage({
  course,
  index,
  prefs,
  update,
}: {
  course: Course
  index: number
  prefs: Progress
  update: (p: Partial<Progress>) => void
}) {
  const { lessons, modules, live } = course
  const service = Boolean(course.level && course.level.id !== 'node-js/beginner')
  const l = lessons[index]
  const module = modules.find((m) => m.id === l.moduleId)!
  const last = index === lessons.length - 1
  const next = last ? moduleUrl(module) : url(lessons[index + 1])
  const [oldDraft] = useState(() => previous(l))
  const [files, setFiles] = useState(() => readDraft(l))
  const [file, setFile] = useState(Object.keys(l.files)[0])
  const [fresh, restart] = useState(0)
  const [hint, setHint] = useState(0)
  const [sample, setSample] = useState(0)
  const [report, setReport] = useState<Report>()
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [pane, setPane] = useState('Lesson')
  const [reset, setReset] = useState(false)

  const [wide, setWide] = useState(false)
  const [demo, setDemo] = useState(false)
  const [draft, setDraft] = useState(l.demo)
  const active = useRef<AbortController | null>(null)
  const samplePicker = useRef<HTMLSelectElement>(null)
  const runId = useRef(0)
  const source = demo ? draft : files
  const wasPassed = prefs.passed.includes(key(l))
  function clear() {
    active.current?.abort()
    runId.current++
    setReport(undefined)
    setError('')
    setStatus('')
  }
  useEffect(() => {
    save('visit.' + key(l), true)
    putSaved('last.Backend', 'node.1.' + key(l))
    if (window.matchMedia('(max-width: 760px)').matches) window.scrollTo(0, 0)
  }, [pane])
  useEffect(
    () => () => {
      active.current?.abort()
      runId.current++
    },
    [],
  )
  function edit(next: Files) {
    clear()
    if (demo) setDraft(next)
    else {
      setFiles(next)
      save(key(l), next)
    }
  }
  function cancelRun() {
    clear()
    setPane('Code')
  }
  function editExercise() {
    cancelRun()
    setDemo(false)
  }
  async function format() {
    clear()
    const id = runId.current
    try {
      const [prettier, babel, estree] = await Promise.all([
        import('prettier/standalone'),
        import('prettier/plugins/babel'),
        import('prettier/plugins/estree'),
      ])
      const value = await prettier.format(source[file], {
        parser: 'babel',
        plugins: [babel, estree],
        printWidth: 66,
      })
      if (id === runId.current) edit({ ...source, [file]: value })
    } catch {
      if (id === runId.current) {
        setPane('Results')
        setError('Formatting failed. Check your syntax. Your draft is unchanged.')
      }
    }
  }
  async function attempt(mode: Mode, n = sample, scratch = demo) {
    if (scratch && mode === 'submit') return
    clear()
    const id = runId.current
    const abort = new AbortController()
    active.current = abort
    setStatus(mode === 'run' ? 'Running sample…' : 'Checking all cases…')
    setPane('Results')
    try {
      const response = await fetch('/api/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abort.signal,
        body: JSON.stringify({
          mode,
          id: l.id,
          revision: l.revision,
          sample: n,
          files: scratch ? draft : files,
        }),
      })
      const data: Report = await response.json()
      if (id !== runId.current) return
      if (!response.ok) {
        setError(data.message)
        return
      }
      setReport(data)
      if (!scratch && data.mode === 'submit' && data.results.length)
        logAttempt('node.1.' + key(l), data.passed && data.results.every((r) => r.ok))
      if (
        !scratch &&
        data.mode === 'submit' &&
        data.passed &&
        data.results.length &&
        data.results.every((r) => r.ok)
      )
        store.recordPass(l, files)
      update(credit(l, prefs, data, scratch))
    } catch {
      if (id === runId.current)
        setError(
          'Connection failed. Your code is still in the editor. Try again when the app is online.',
        )
    } finally {
      if (id === runId.current) setStatus('')
    }
  }

  return (
    <main className="workspace">
      <div className="bar crumbs">
        <a href={home(course)}>
          <ArrowLeft size={16} />
          Course modules
        </a>
        <span>/</span>
        <a className="moduleCrumb" href={moduleUrl(module)}>
          {module.title}
        </a>
        <small>
          {index + 1} / {lessons.length}
        </small>
        {index > 0 && (
          <a aria-label="Previous lesson" href={url(lessons[index - 1])}>
            <ChevronLeft />
          </a>
        )}
        {index < lessons.length - 1 && (
          <a aria-label="Next lesson" href={url(lessons[index + 1])}>
            <ChevronRight />
          </a>
        )}
      </div>
      <div className="mobile">
        {['Lesson', 'Code', 'Results'].map((t) => (
          <button
            key={t}
            aria-pressed={pane === t}
            className={pane === t ? 'active' : ''}
            onClick={() => setPane(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className={'panes' + (wide ? ' more-output' : '')} data-pane={pane}>
        <section className="reader">
          <div className="bar">
            <label>LESSON {l.id}</label>
            <small>{wasPassed ? '✓ Passed' : l.minutes + ' min'}</small>
          </div>
          <h1>{l.title}</h1>
          <StudyTools id={'node.1.' + key(l)} />
          {oldDraft && (
            <details>
              <summary>New lesson revision · view your previous draft</summary>
              {Object.entries(oldDraft).map(([name, value]) => (
                <pre key={name}>
                  {name}
                  {'\n'}
                  {value}
                </pre>
              ))}
            </details>
          )}
          <a className="mobile-only moduleBack" href={moduleUrl(module)}>
            {module.title} →
          </a>
          <p>{l.intro}</p>
          <p className="concept">{l.concept}</p>
          {capstones.includes(module.id) && (
            <Project
              items={lessons.filter((t) => t.moduleId === module.id)}
              current={l.id.endsWith('.3') && !demo ? files : undefined}
              apply={edit}
            />
          )}
          {(l.id === 'I02.6' || l.id === 'I02.3') && <Isolation />}
          {module.id === 'A00' && <DesignLab />}
          <VisualLab id={l.id} />
          <Trace id={module.id} expanded={l.id === '01.1'} />
          <details className="study">
            <summary>Worked example · predict the outcome</summary>
            <Prediction lesson={l} />
          </details>
          {service && (
            <details className="pitfall" open>
              <summary>Service contract</summary>
              <p>
                POST /service passes the sample JSON to the default export in handler.js. Return a
                status, a JSON body and optional string headers.
              </p>
              <pre>{'handler(input, {db, state, call})\n→ {status, body, headers?}'}</pre>
              <p>
                Each case starts fresh. Requests in a case share state. When supplied, db is SQLite.
                A restart reopens the database. Each await call(payload) consumes one simulated
                reply in order. A timeout rejects the promise.
              </p>
            </details>
          )}
          {l.context && <pre>{l.context}</pre>}
          <h3>
            <SquareTerminal /> Your task
          </h3>
          <p>{l.task}</p>
          <h3>
            <Play /> Try a sample
          </h3>
          <p className="experiment">
            {service && <b>Exercise goal · </b>}
            {l.example}
          </p>
          {service && (
            <p>
              <b>Scratchpad · </b>
              {observations[l.id]}
            </p>
          )}
          {service && (
            <details className="pitfall">
              <summary>View sample code</summary>
              <pre>{l.demo['handler.js']}</pre>
              <p>This experiment illustrates one step. The full exercise has additional checks.</p>
            </details>
          )}
          <button
            className="secondary tryDemo"
            onClick={() => {
              setDemo(true)
              attempt('run', sample, true)
            }}
          >
            <Play size={14} /> Run in scratchpad
          </button>
          <div className="examples">
            {l.samples.map((s, i) => (
              <button
                key={i}
                aria-pressed={sample === i}
                className={sample === i ? 'selected' : ''}
                onClick={() => {
                  setSample(i)
                  attempt('run', i)
                }}
              >
                {s}
                <ChevronRight size={14} />
              </button>
            ))}
          </div>
          <p className="note">
            {demo ? 'Scratchpad · temporary changes' : 'Exercise · your draft'} ·{' '}
            {live ? 'Node.js' : 'QuickJS with Node and Express adapters'}
          </p>
          {!live && !service && (
            <p className="note">
              Simulated helpers include file reads, dependency outages and the test client.
            </p>
          )}
          <details className="pitfall">
            <summary>Common mistake</summary>
            <p>{l.mistake}</p>
          </details>
          <div className="hintbox">
            {!demo && store.history(l).help && (
              <button
                onClick={() => {
                  clear()
                  store.startFresh(l, files)
                  restart(fresh + 1)
                  setFiles(l.files)
                  setHint(0)
                  setFile(Object.keys(l.files)[0])
                  setPane('Code')
                }}
              >
                Start fresh without hints
              </button>
            )}
            {!demo && store.prior(l) && (
              <details
                key={fresh}
                onToggle={(event) => {
                  if (event.currentTarget.open) save('hint.' + key(l), true)
                }}
              >
                <summary>Previous draft · opening counts as a hint</summary>
                {Object.entries(store.prior(l)!).map(([name, code]) => (
                  <pre key={name}>
                    {name}
                    {'\n'}
                    {code}
                  </pre>
                ))}
              </details>
            )}
            {l.hints.slice(0, hint).map((text, j) => (
              <p key={j}>
                <b>Hint {j + 1}</b> {text}
              </p>
            ))}
            <button
              aria-expanded={hint > 0}
              onClick={() => {
                if (hint < l.hints.length) save('hint.' + key(l), true)
                setHint((hint + 1) % (l.hints.length + 1))
              }}
            >
              <Lightbulb size={16} />
              {hint < l.hints.length ? 'Show hint ' + (hint + 1) : 'Hide hints'}
            </button>
          </div>
          {hint === l.hints.length && (
            <details className="study">
              <summary>Hint 3 · implementation steps</summary>
              <p>{guides[l.id][4]}</p>
            </details>
          )}
          <Interview lesson={l} />
          {wasPassed && (
            <>
              <h3>
                <CheckCircle2 /> Why it works
              </h3>
              <p>{guides[l.id][4]}</p>
              <p>{l.insight}</p>
              <RelatedProblems id={module.id} />
            </>
          )}
          {(wasPassed ||
            store.history(l).review === 'review' ||
            lessons[index + 1]?.moduleId !== module.id) && (
            <a className="accent checkLink" href={checkUrl(module)}>
              Take the module check →
            </a>
          )}
          <div className="bar bottom">
            <button className="mobile-only primary" onClick={() => setPane('Code')}>
              Open editor <Code2 />
            </button>
            <a href={next}>
              {last ? 'Module overview' : 'Next lesson'}
              <ArrowRight size={15} />
            </a>
          </div>
        </section>
        <section className="code">
          <div className="toolbar bar">
            {Object.keys(source).map((k) => (
              <button
                aria-pressed={file === k}
                className={file === k ? 'active' : ''}
                key={k}
                onClick={() => {
                  clear()
                  setFile(k)
                }}
              >
                <FileCode2 />
                {k}
              </button>
            ))}
            <div className="spacer" />
            <button aria-label="Format code" title="Format code" onClick={format}>
              <AlignLeft />
            </button>
            <button aria-label="Reset code" title="Reset code" onClick={() => setReset(true)}>
              <RotateCcw />
            </button>
          </div>
          <div className="modebar bar">
            <button aria-pressed={!demo} className={!demo ? 'active' : ''} onClick={editExercise}>
              Exercise
            </button>
            <button
              aria-pressed={demo}
              title="Explore without changing your exercise"
              className={demo ? 'active' : ''}
              onClick={() => {
                clear()
                setDemo(true)
              }}
            >
              Scratchpad
            </button>
            <small>{runtime(live)}</small>
          </div>
          <Suspense fallback={<p className="editor note">Loading editor…</p>}>
            <Editor
              companion={{ report, busy: !!status, error, hint }}
              key={file + demo + fresh}
              value={source[file]}
              size={prefs.size}
              onChange={(s) => edit({ ...source, [file]: s })}
              onRun={() => attempt('run')}
              onExit={() => samplePicker.current?.focus()}
            />
          </Suspense>
          <div className="actions bar">
            <select
              ref={samplePicker}
              aria-label="Sample case"
              value={sample}
              onChange={(e) => {
                clear()
                setSample(Number(e.target.value))
              }}
            >
              {l.samples.map((label, i) => (
                <option key={i} value={i}>
                  {label}
                </option>
              ))}
            </select>
            {status ? (
              <button className="secondary" onClick={cancelRun}>
                Cancel
              </button>
            ) : (
              <>
                <button className="secondary" onClick={() => attempt('run')}>
                  <Play size={15} />
                  Run
                </button>
                <button
                  className="primary"
                  onClick={() => attempt('submit')}
                  disabled={demo}
                  title={demo ? 'Return to Exercise to submit' : 'Test all cases'}
                >
                  <Check size={17} />
                  Submit
                </button>
              </>
            )}
          </div>
        </section>
        <Results
          report={report}
          status={status}
          error={error}
          live={live}
          demo={demo}
          wide={wide}
          request={l.requests[sample]}
          expand={() => setWide(!wide)}
          cancel={cancelRun}
          editExercise={editExercise}
          back={() => setPane('Code')}
          next={next}
          check={checkUrl(module)}
          last={last}
          observation={observations[l.id] ?? l.example}
          pitfall={l.mistake}
          insight={guides[l.id][4] + ' ' + l.insight}
        />
      </div>
      {reset && (
        <Modal title="Reset this draft?" close={() => setReset(false)}>
          <p>
            Restore all starter files for this {demo ? 'scratchpad' : 'exercise'}. Your saved
            progress stays unchanged.
          </p>
          <div className="inline">
            <button className="secondary" onClick={() => setReset(false)}>
              Cancel
            </button>
            <button
              className="primary"
              onClick={() => {
                edit(demo ? l.demo : l.files)
                setReset(false)
              }}
            >
              Reset files
            </button>
          </div>
        </Modal>
      )}
    </main>
  )
}
