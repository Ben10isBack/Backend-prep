import { ThemeProvider, PetSettingsLink } from './Grass'
import { milestone } from './themes'
import { completed } from './progress'
import { Account } from './Account'
import { setup } from './accounts'
import { lazy, Suspense } from 'react'
import { LayoutDashboard, Database } from 'lucide-react'
import { BackupPanel } from './BackupPanel'
import './study.css'
import './studyTools.css'
import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  CodeXml,
  BookOpen,
  BookOpenText,
  Settings2,
  Check,
  HardDrive,
  Minus,
  Plus,
} from 'lucide-react'
import type { Catalog } from '../../packages/contracts/index.ts'
import { store, forLevel, visit, type Progress } from './progress'
import {
  ModulePage,
  Outline,
  checkUrl,
  moduleUrl,
  url,
  runtime,
  home,
  resolveCourse,
} from './Course'
import { LessonPage } from './Lesson'

import { Modal } from './Modal'
import './style.css'
import { Practice } from './Practice'
import './grass.css'
import './themes.css'
const Dashboard = lazy(() => import('./Dashboard'))
const SQL = lazy(() => import('./Sql'))
const { progress, save } = store
function App({ courses }: Catalog) {
  const [hash, setHash] = useState(location.hash)
  const dashboard = hash === '#/dashboard'
  const sql = hash === '#/sql' || hash.startsWith('#/sql/')
  const practice = hash.split('?')[0] === '#/practice' || hash.startsWith('#/practice/')
  const [saved, setPrefs] = useState(progress)
  // Reading a cloud copy normalizes its fields. A reload alone is not a local edit.
  const lastProgress = useRef(JSON.stringify(saved))
  const course = resolveCourse(courses, hash, saved.level)
  const level = course.level!.id
  const prefs = forLevel(saved, level)
  const [problem, setProblem] = useState(false)
  const [modal, setModal] = useState('')
  const index = course.lessons.findIndex((l) => url(l) === hash)
  const module = course.modules.find((m) => moduleUrl(m) === hash || checkUrl(m) === hash)
  const update = (delta: Partial<Progress>) => setPrefs((p) => ({ ...p, ...delta }))
  useEffect(() => {
    const hashChange = () => {
      setHash(location.hash)
      setModal('')
      scrollTo(0, 0)
    }
    window.addEventListener('hashchange', hashChange)
    const failed = () => setProblem(true)
    window.addEventListener('storage-error', failed)
    return () => {
      window.removeEventListener('hashchange', hashChange)
      window.removeEventListener('storage-error', failed)
    }
  }, [])
  useEffect(() => {
    const next = JSON.stringify(saved)
    if (next === lastProgress.current) return
    lastProgress.current = next
    save('progress', saved)
  }, [saved])
  useEffect(() => {
    if (dashboard) {
      document.title = 'Dashboard · ByteTrail'
      return
    }
    if (sql) {
      document.title = 'SQL · ByteTrail'
      return
    }
    if (practice) {
      document.title = 'Practice · ByteTrail'
      return
    }
    setPrefs((p) => visit(p, level, course.lessons[index]))
    document.title =
      (course.lessons[index]?.title || module?.title || 'Backend Development') + ' · ByteTrail'
  }, [index, module, course, level, practice, sql, dashboard])
  function progressFor(i: number) {
    const lessons = courses[i]?.lessons ?? []
    return { done: lessons.filter((l) => completed(prefs, l)).length, total: lessons.length }
  }
  return (
    <ThemeProvider progress={milestone(progressFor(0), progressFor(1))}>
      <header>
        <nav>
          <a className="logo" href={home(course)} aria-label="ByteTrail home">
            <span className="pixelBrand" aria-hidden="true" />
            <span>
              Byte<b>Trail</b>
            </span>
          </a>
          <a
            className="learn"
            aria-current={!dashboard && !sql && !practice ? 'page' : undefined}
            href={home(course)}
          >
            <BookOpen size={17} />
            Learn
          </a>
          <a className="learn" href="#/practice" aria-current={practice ? 'page' : undefined}>
            <CodeXml size={18} /> Practice
          </a>
          <a className="learn" href="#/sql" aria-current={sql ? 'page' : undefined}>
            <Database size={17} />
            SQL
          </a>
          <a
            className="learn dashLink"
            href="#/dashboard"
            aria-label="Dashboard"
            title="Dashboard"
            aria-current={dashboard ? 'page' : undefined}
          >
            <LayoutDashboard size={17} />
            <span>Dashboard</span>
          </a>
          <button aria-label="Quick guide" onClick={() => setModal('guide')} className="guide">
            <BookOpenText size={17} />
            <span>Quick guide</span>
          </button>
          <PetSettingsLink quick courses={courses} />
          <button className="settings" onClick={() => setModal('settings')} aria-label="Settings">
            <Settings2 size={19} />
          </button>
          <Account courses={courses} />
        </nav>
      </header>
      {problem && (
        <p className="alert" role="alert">
          Local storage unavailable. Copy your draft before leaving this page.
        </p>
      )}
      {dashboard ? (
        <Suspense fallback={<p className="loading">Opening dashboard…</p>}>
          <Dashboard courses={courses} />
        </Suspense>
      ) : sql ? (
        <Suspense fallback={<p className="loading">Opening SQL…</p>}>
          <SQL hash={hash} size={prefs.size} />
        </Suspense>
      ) : practice ? (
        <Practice courses={courses} id={hash.split('?')[0].split('/')[2]} fontSize={prefs.size} />
      ) : module ? (
        <ModulePage
          course={course}
          prefs={prefs}
          module={module}
          courses={courses}
          focusCheck={hash === checkUrl(module)}
        />
      ) : index < 0 ? (
        <Outline courses={courses} course={course} prefs={prefs} />
      ) : (
        <LessonPage
          key={course.lessons[index].id}
          course={course}
          index={index}
          prefs={prefs}
          update={update}
        />
      )}
      {modal === 'guide' && (
        <Modal title="Quick guide" close={() => setModal('')}>
          {dashboard ? (
            <p>
              Resume a lesson from a track card. Submit an answer or try a reading quiz to record
              activity. Use the arrow keys to explore the calendar. Find notes, bookmarks and recent
              attempts in My library.
            </p>
          ) : sql ? (
            <p>
              Choose a lesson and explore Tables. Try the example, then write your query. Run checks
              the sample. Submit grades four fresh databases. Open hints for a guided attempt. Use
              Settings to back up drafts.
            </p>
          ) : practice ? (
            <p>
              Search by title or number. Select multiple topics to include problems from any of
              them. Random unsolved picks from the filtered list. Open a workspace to draft a
              solution and visit its Learn module. Run checks one example. Submit checks the entire
              suite. Use Interview mode for a fresh timed attempt or open submission history to
              review earlier work.
            </p>
          ) : (
            <>
              <p>
                Choose a level or use Find a lesson to search all levels. Edit the code, select a
                sample and press Run to inspect the response.
              </p>
              <h3>{runtime(course.live)}</h3>
              {course.live ? (
                <p>The isolated Node worker runs your code.</p>
              ) : (
                <p>
                  QuickJS runs your JavaScript inside WebAssembly with a four-second job limit. Node
                  and Express handle local requests through a restricted adapter. SQL exercises use
                  SQLite. The file reader, dependencies and test helpers are simulated. Only lesson
                  files and supplied APIs are available.
                </p>
              )}
              <p>
                Submit checks every case. A passing submission saves completion. Try the sample
                cases in Scratchpad without changing your saved exercise. Only Exercise can be
                submitted.
              </p>
              <p>
                Explore the step-by-step trace, predict an outcome and explain it in the Interview
                corner. Open a module title to take its check. Missed questions appear in the
                revision planner on the course page.
              </p>
            </>
          )}
          <p>
            Drafts and progress are stored in this browser. Sign in to sync account progress. Export
            a backup before clearing site data.
          </p>
          <button className="primary" onClick={() => setModal('')}>
            Got it <Check size={16} />
          </button>
        </Modal>
      )}
      {modal === 'settings' && (
        <Modal title="Settings" close={() => setModal('')}>
          <PetSettingsLink courses={courses} />
          <div className="bar">
            <span>Editor font size</span>
            <div className="inline">
              <button
                aria-label="Decrease size"
                disabled={prefs.size <= 13}
                onClick={() => update({ size: prefs.size - 1 })}
              >
                <Minus />
              </button>
              {prefs.size}px
              <button
                aria-label="Increase size"
                disabled={prefs.size >= 20}
                onClick={() => update({ size: prefs.size + 1 })}
              >
                <Plus />
              </button>
            </div>
          </div>
          <pre style={{ fontSize: prefs.size }}>
            {sql ? 'SELECT * FROM tickets' : 'res.writeHead(200).end()'}
          </pre>
          <BackupPanel />
          <h3>Keyboard shortcuts</h3>
          <p>
            Ctrl / Cmd + Enter · Run sample
            <br />
            Escape ·{' '}
            {sql
              ? 'Exit full screen or focus results'
              : 'Move from the editor to the sample selector'}
          </p>
          <p>
            <HardDrive size={15} /> Drafts and progress saved on this device.
          </p>
        </Modal>
      )}
    </ThemeProvider>
  )
}
const root = createRoot(document.getElementById('root')!)
root.render(<p className="loading">Loading ByteTrail…</p>)
fetch('/api/catalog')
  .then((r) => {
    if (!r.ok) throw Error('Course unavailable')
    return r.json()
  })
  .then(async (catalog: Catalog & { account?: Parameters<typeof setup>[0] }) => {
    await setup(catalog.account)
    root.render(<App courses={catalog.courses} />)
  })
  .catch(() =>
    root.render(
      <p className="loading">
        Course unavailable. <button onClick={() => location.reload()}>Retry</button>
      </p>,
    ),
  )
