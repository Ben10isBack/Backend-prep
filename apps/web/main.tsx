import './study.css'
import { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, BookOpenText, Settings2, Check, HardDrive, Minus, Plus } from 'lucide-react'
import type { Catalog } from '../../packages/contracts/index.ts'
import { store, forLevel, visit, type Progress } from './progress'
import { ModulePage, Outline, moduleUrl, url, runtime, home, resolveCourse } from './Course'
import { LessonPage } from './Lesson'
import { PixelText } from './Art'
import { Modal } from './Modal'
import './style.css'
const { progress, save } = store
function App({ courses }: Catalog) {
  const [hash, setHash] = useState(location.hash)
  const [saved, setPrefs] = useState(progress)
  const course = resolveCourse(courses, hash, saved.level)
  const level = course.level!.id
  const prefs = forLevel(saved, level)
  const [problem, setProblem] = useState(false)
  const [modal, setModal] = useState('')
  const index = course.lessons.findIndex((l) => url(l) === hash)
  const module = course.modules.find((m) => moduleUrl(m) === hash)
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
    save('progress', saved)
  }, [saved])
  useEffect(() => {
    setPrefs((p) => visit(p, level, course.lessons[index]))
    document.title =
      (course.lessons[index]?.title || module?.title || 'Backend Development') + ' · ByteTrail'
  }, [index, module, course, level])
  return (
    <>
      <header>
        <nav>
          <a className="logo" href={home(course)} aria-label="ByteTrail home">
            <img src="/icon.svg" alt="" />
            <PixelText text="ByteTrail" />
          </a>
          <a className="learn" href={home(course)}>
            <BookOpen size={17} />
            Learn
          </a>
          <button onClick={() => setModal('guide')} className="guide">
            <BookOpenText size={17} />
            Quick guide
          </button>
          <button className="settings" onClick={() => setModal('settings')} aria-label="Settings">
            <Settings2 size={19} />
          </button>
        </nav>
      </header>
      {problem && (
        <p className="alert" role="alert">
          Local storage unavailable. Copy your draft before leaving this page.
        </p>
      )}
      {module ? (
        <ModulePage course={course} prefs={prefs} module={module} />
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
          <p>
            Choose a level and open any lesson. Change the handler, choose a sample request and
            press Run to inspect the response.
          </p>
          <h3>{runtime(course.live)}</h3>
          {course.live ? (
            <p>The isolated Node worker runs your code.</p>
          ) : (
            <p>
              QuickJS runs your JavaScript inside WebAssembly with a four-second job limit. Node and
              Express handle local requests through a restricted adapter. SQL exercises use SQLite.
              The file reader, dependencies and test helpers are simulated. Only lesson files and
              supplied APIs are available.
            </p>
          )}
          <p>
            Submit checks every case. A passing submission saves completion. Try the sample cases in
            Scratchpad without changing your saved exercise. Only Exercise can be submitted.
          </p>
          <p>
            Explore the step-by-step trace, predict an outcome and explain it in the Interview
            corner. Open a module title to take its check. Missed questions appear in the revision
            planner on the course page.
          </p>
          <p>Drafts and progress are stored in this browser. Clearing site data removes them.</p>
          <button className="primary" onClick={() => setModal('')}>
            Got it <Check size={16} />
          </button>
        </Modal>
      )}
      {modal === 'settings' && (
        <Modal title="Settings" close={() => setModal('')}>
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
          <pre style={{ fontSize: prefs.size }}>res.writeHead(200).end()</pre>
          <h3>Keyboard shortcuts</h3>
          <p>
            Ctrl / Cmd + Enter · Run sample
            <br />
            Escape · Move from the editor to the sample selector
          </p>
          <p>
            <HardDrive size={15} /> Drafts and progress saved on this device.
          </p>
        </Modal>
      )}
    </>
  )
}
const root = createRoot(document.getElementById('root')!)
root.render(<p className="loading">Loading ByteTrail…</p>)
fetch('/api/catalog')
  .then((r) => {
    if (!r.ok) throw Error('Course unavailable')
    return r.json()
  })
  .then((catalog: Catalog) => root.render(<App courses={catalog.courses} />))
  .catch(() =>
    root.render(
      <p className="loading">
        Course unavailable. <button onClick={() => location.reload()}>Retry</button>
      </p>,
    ),
  )
