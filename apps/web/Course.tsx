import { VisualLab } from './VisualLab'
import { DesignLab } from './DesignLab'
import { Project } from './Capstone'
import { capstones } from './project'
import { Trace } from './Trace'
import { Checkpoint } from './Guide'
import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  CircleDashed,
  Clock3,
  Globe,
  HardDrive,
  Layers3,
  SquareTerminal,
} from 'lucide-react'
import type { Course, Lesson, Module } from '../../packages/contracts/index.ts'
import { studyState, completed, type Progress } from './progress'
import { Workshop, PixelText } from './Art'

export const url = (l: Lesson) => '#/lesson/' + l.id
export const moduleUrl = (m: Module) => '#/module/' + m.id
export const home = (course: Course) => '#/' + (course.level?.id ?? '')
export function resolveCourse(courses: Course[], hash: string, preferred?: string) {
  return (
    courses.find(
      (c) =>
        home(c) === hash ||
        c.lessons.some((l) => url(l) === hash) ||
        c.modules.some((m) => moduleUrl(m) === hash),
    ) ??
    courses.find((c) => c.level?.id === preferred) ??
    courses[0]
  )
}
export function LevelNav({ courses, course, prefs }: Props & { courses: Course[] }) {
  return (
    <div className="levels" role="navigation" aria-label="Learning levels">
      {courses.map((c) => (
        <a key={home(c)} href={home(c)} aria-current={course === c ? 'page' : undefined}>
          <span>
            {c.level?.stack} · {c.level?.title}
          </span>
          <small>
            {c.lessons.filter((l) => completed(prefs, l)).length}/{c.lessons.length}
          </small>
        </a>
      ))}
    </div>
  )
}
export const runtime = (live: boolean) => (live ? 'Node.js sandbox' : 'JS sandbox')
type Props = { course: Course; prefs: Progress }

function destination(items: Lesson[], prefs: Progress) {
  const visited = items.find((l) => l.id === prefs.last)
  const target =
    visited && !completed(prefs, visited)
      ? visited
      : items.find((l) => !completed(prefs, l)) || items[0]
  const count = items.filter((l) => completed(prefs, l)).length
  return {
    target,
    count,
    label:
      count === items.length
        ? 'Review lessons'
        : visited || count
          ? 'Resume learning'
          : 'Start learning',
  }
}
function Meter({ items, prefs }: { items: Lesson[]; prefs: Progress }) {
  const { count } = destination(items, prefs)
  return (
    <div className="progress">
      <span>{count === items.length ? 'All lessons complete' : 'Your progress'}</span>
      <div className="ticks" aria-hidden>
        {items.map((l) => (
          <i key={l.id} className={completed(prefs, l) ? 'lit' : ''} />
        ))}
      </div>
      <small>
        <strong>{count}</strong> / {items.length} lessons
      </small>
      <em>{Math.round((count / items.length) * 100)}%</em>
    </div>
  )
}
function LessonList({ items, prefs }: { items: Lesson[]; prefs: Progress }) {
  const { target } = destination(items, prefs)
  return (
    <div className="lessons">
      {items.map((l) => (
        <a className={target === l ? 'target' : ''} key={l.id} href={url(l)}>
          {completed(prefs, l) ? (
            <CheckCircle2 className="green" aria-label="Completed" />
          ) : target === l ? (
            <CircleDashed className="accent" />
          ) : (
            <Circle />
          )}
          <span>{l.id}</span>
          <strong>{l.title}</strong>
          {target === l && (
            <b>{completed(prefs, l) ? 'Review' : prefs.last === l.id ? 'Resume' : 'Start'}</b>
          )}
          <small>
            <Clock3 size={13} />
            {l.minutes} min
          </small>
          <ChevronRight size={15} />
        </a>
      ))}
    </div>
  )
}
function ModulePanel({
  module,
  course,
  prefs,
  initial,
}: { module: Module; initial: boolean } & Props) {
  const [expanded, setExpanded] = useState(initial)
  const items = course.lessons.filter((l) => l.moduleId === module.id)
  const { count } = destination(items, prefs)
  return (
    <section className={'module ' + (expanded ? 'expanded' : '')}>
      <div className="moduleRow">
        <a className="toggle" href={moduleUrl(module)}>
          <span className="icon green">
            <Globe size={21} />
          </span>
          <span className="num">{module.id}</span>
          <strong>{module.title}</strong>
          <small>
            {count} / {items.length}
          </small>
        </a>
        <button
          className="disclose"
          aria-expanded={expanded}
          aria-label={(expanded ? 'Collapse ' : 'Expand ') + module.title}
          onClick={() => setExpanded(!expanded)}
        >
          <ChevronDown size={18} />
        </button>
      </div>
      {expanded && <LessonList items={items} prefs={prefs} />}
    </section>
  )
}
function Footer({ live }: { live: boolean }) {
  return (
    <footer>
      <HardDrive size={15} /> Saved in this browser <span>·</span>
      {runtime(live)}
    </footer>
  )
}
export function Outline({ course, prefs, courses }: Props & { courses?: Course[] }) {
  const { modules, lessons, live } = course
  const { target, label } = destination(lessons, prefs)
  return (
    <main className="outline">
      {courses && <LevelNav courses={courses} course={course} prefs={prefs} />}
      <section className="hero">
        <div className="grid" />
        <Workshop />
        <div className="intro">
          <div className="kicker">
            <span>$</span> learn --nodejs
          </div>
          <h1>
            <PixelText text="Backend Development" />
            <i />
          </h1>
          <p>
            {course.level?.summary ??
              'Build a repair API from your first HTTP response to a tested SQLite workflow.'}
          </p>
          <div className="meta">
            <b>
              <i />
              {course.level?.title ?? 'Beginner'}
            </b>
            <span>
              <Layers3 />
              {modules.length} module{modules.length !== 1 ? 's' : ''}
            </span>
            <span>
              <BookOpen />
              {lessons.length} lessons
            </span>
          </div>
          <a className="primary" href={url(target)}>
            {label}
            <ArrowRight size={18} />
          </a>
        </div>
      </section>
      <Meter items={lessons} prefs={prefs} />
      <StudyLog items={lessons} prefs={prefs} />
      <div className="bar heading">
        <h2>
          <span>$</span> Course modules
        </h2>
        <a
          className="overviewLink"
          href={moduleUrl(modules.find((m) => m.id === target.moduleId)!)}
        >
          Module overview <ArrowRight size={15} />
        </a>
      </div>
      {modules.map((m) => (
        <ModulePanel
          key={m.id}
          module={m}
          initial={m.id === target.moduleId}
          course={course}
          prefs={prefs}
        />
      ))}
      <Footer live={live} />
    </main>
  )
}
export function ModulePage({ module, course, prefs }: Props & { module: Module }) {
  const items = course.lessons.filter((l) => l.moduleId === module.id)
  const { count, target, label } = destination(items, prefs)
  return (
    <main className="outline modulePage">
      <a className="back" href={home(course)}>
        <ArrowLeft size={16} /> Course modules
      </a>
      <section className="hero">
        <div className="grid" />
        <div className="intro">
          <div className="kicker">
            <span>$</span> module {module.id} / {course.level?.title.toLowerCase() ?? 'beginner'}
          </div>
          <h1>{module.title}</h1>
          <p>{module.intro}</p>
          <div className="meta">
            <span>
              <Clock3 />
              {items.reduce((sum, l) => sum + l.minutes, 0)} min
            </span>
            <span>
              <SquareTerminal />
              {runtime(course.live)}
            </span>
          </div>
          <a className="primary" href={url(target)}>
            {label}
            <ArrowRight size={17} />
          </a>
        </div>
      </section>
      <Meter items={items} prefs={prefs} />
      <div className="heading">
        <h2>
          <span>$</span> {count === items.length ? 'Module complete' : 'Lessons'}
        </h2>
      </div>
      <p className="goal">{module.outcome}</p>
      <section className="module">
        <LessonList items={items} prefs={prefs} />
      </section>
      {capstones.includes(module.id) && <Project key={'project' + module.id} items={items} />}
      {module.id === 'A00' && <DesignLab expanded />}
      <VisualLab id={module.id} />
      <Trace key={'trace' + module.id} id={module.id} />
      <Checkpoint key={module.id} items={items} />
      <Footer live={course.live} />
    </main>
  )
}
function StudyLog({ items, prefs }: { items: Lesson[]; prefs: Progress }) {
  const rows = items.map((l) => ({ l, state: studyState(l, prefs) }))
  const flagged = rows.filter(
    (r) => r.state === 'Needs revision' || r.state === 'Passed with hints',
  )
  return (
    <details className="study log">
      <summary>Revision planner · {flagged.length} suggested</summary>
      <p>
        Review missed module questions and lessons passed with hints. Pass again without opening
        hints to update your record. A correct module answer clears a missed question.
      </p>
      {[...flagged, ...rows.filter((r) => !flagged.includes(r))].map(({ l, state }) => (
        <a key={l.id} href={url(l)}>
          <span>
            {l.id} · {l.title}
          </span>
          <small className={state === 'Needs revision' ? 'accent' : ''}>{state}</small>
        </a>
      ))}
    </details>
  )
}
