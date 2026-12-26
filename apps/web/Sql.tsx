import { SqlTabs, Sheet } from './SqlSheet'
import { sheet } from '../../content/sql/sheet.ts'
import { needsReview, done } from './SqlAssessment'
import { Reading } from './SqlReading'
import { useState } from 'react'
import { Database, ArrowRight, Check, ChevronDown } from 'lucide-react'
import { path as units, levels } from '../../content/sql/course.ts'
import { catalog } from '../../grading/sql/catalog.ts'
import { record, read } from './sqlStore'
import { Workspace } from './SqlWorkspace'
import './sql.css'
const url = (id: string) => '#/sql/' + id
export default function Sql({ hash, size }: { hash: string; size: number }) {
  const id = hash.split('/')[2] || ''
  if (id === 'practice') return <Sheet />
  const lesson = (id.startsWith('Q') ? sheet : catalog).find((l) => l.id === id)
  if (lesson?.reading) return <Reading key={id} l={lesson} />
  if (lesson) return <Workspace key={id} lesson={lesson} size={size} />
  return <Outline key={id} id={id} />
}
function Outline({ id }: { id: string }) {
  const last = catalog.find((l) => l.id === read('last'))
  const target = units.find((u) => u.id === id) ?? last?.unit ?? units[0]
  const [level, set] = useState(target.level)
  const [search, find] = useState('')
  const [review, filter] = useState(false)
  const [fast, focus] = useState(false)
  const count = catalog.filter((l) => !l.check && done(l.id)).length
  const checks = catalog.filter((l) => l.check && done(l.id)).length
  const list = catalog.filter(
    (l) =>
      (!fast ||
        [
          'S05.check',
          'S06.3',
          'S07.3',
          'S08.2',
          'S09.3',
          'S11.3',
          'S12.3',
          'S13.3',
          'S14.3',
          'S15.check',
        ].includes(l.id)) &&
      (fast || search || review || l.unit.level === level) &&
      [l.title, l.unit.title, l.id, l.concept, l.task]
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (!review ||
        needsReview(l.id) ||
        record(l.id).quiz === false ||
        record(l.id).review ||
        record(l.id).pass === 'guided'),
  )
  const next =
    last && !done(last.id)
      ? last
      : (catalog.slice(last ? catalog.indexOf(last) + 1 : 0).find((l) => !done(l.id)) ??
        catalog.find((l) => !done(l.id)))
  return (
    <main className="sq sqHome">
      <SqlTabs />
      <section className="sqHero">
        <div>
          <small>
            <Database size={16} /> SQL LEARNING PATH
          </small>
          <h1>Learn SQL</h1>
          <p>
            Start with data, rows and tables. No coding experience needed. Follow worked examples
            and write queries in SQLite.
          </p>
          {next ? (
            <a className="primary" href={url(next.id)}>
              {last ? 'Resume' : 'Start learning'} · {next.id}
              <ArrowRight size={16} />
            </a>
          ) : (
            <a className="primary" href="#/sql/practice">
              Course complete · Practice SQL <ArrowRight size={16} />
            </a>
          )}
        </div>
        <div className="sqStats">
          <small>YOUR PROGRESS</small>
          <h2>
            {count} <span>/ {catalog.length - units.length} lessons</span>
          </h2>
          <progress value={count} max={catalog.length - units.length} />
          <p>
            {checks} / {units.length} module checks
          </p>
          <button
            onClick={() => {
              filter(!review)
              find('')
              focus(false)
            }}
          >
            {review ? 'Show all' : 'Review mistakes & guided passes'} →
          </button>
        </div>
      </section>
      <div className="sqBar">
        {levels.map((name, i) => (
          <button
            key={name}
            aria-pressed={!fast && !review && !search && level === i}
            onClick={() => {
              set(i)
              find('')
              filter(false)
              focus(false)
            }}
          >
            {name}
          </button>
        ))}
        <button
          aria-pressed={fast}
          onClick={() => {
            focus(!fast)
            filter(false)
            find('')
          }}
        >
          Interview review
        </button>
        <input
          type="search"
          aria-label="Search SQL"
          placeholder="Find a topic…"
          value={search}
          onChange={(e) => find(e.target.value)}
        />
      </div>
      {fast && (
        <p>
          Ten activities for interview revision. Explain the output and one edge case before
          submitting.
        </p>
      )}
      {!fast && !review && !search && (
        <details className="sqPlace">
          <summary>Already know SQL? Choose your starting point</summary>
          <p>
            Can you filter a queue and count rows per team? Try{' '}
            <a href={url('S05.check')}>the Beginner checkpoint</a>. Comfortable joining tables,
            grouping and writing changes? Try{' '}
            <a href={url('S10.check')}>the Intermediate checkpoint</a>. All modules are open.
          </p>
        </details>
      )}
      {!review && !search && !fast && (
        <p className="sqNote">
          Module checks include two extra review questions. Earlier SQL passes and drafts stay
          saved. Answer the new questions to complete the expanded check.
        </p>
      )}
      {review && <h2>Revision queue</h2>}
      {!list.length && (
        <p>{review ? 'No matches in your revision queue.' : 'No matching lessons.'}</p>
      )}
      {units.map((u) => {
        const items = list.filter((l) => l.unit === u)
        if (!items.length) return null
        const all = catalog.filter((l) => l.unit === u)
        return (
          <details
            className="sqModule"
            key={u.id + String(!!search) + review}
            open={
              fast ||
              !!search ||
              review ||
              u.id === target.id ||
              (level !== target.level && units.find((t) => t.level === level) === u)
            }
          >
            <summary>
              <b>{u.id}</b>
              <div>
                <strong>{u.title}</strong>
                <p>{u.summary}</p>
              </div>
              <span>
                {all.filter((l) => done(l.id)).length}/{all.length}
              </span>
              <ChevronDown size={17} />
            </summary>
            {items.map((l) => (
              <a key={l.id} href={url(l.id)}>
                <span>{l.check ? 'Check' : l.id}</span>
                {l.title}
                <small>
                  {needsReview(l.id) || record(l.id).quiz === false || record(l.id).review ? (
                    'Retry'
                  ) : l.check && record(l.id).pass && !done(l.id) ? (
                    'Quiz'
                  ) : record(l.id).pass === 'guided' ? (
                    'Guided'
                  ) : done(l.id) ? (
                    <Check size={17} />
                  ) : l.check ? (
                    '10 min'
                  ) : (
                    (l.reading ? 5 : 10 + l.unit.level * 5) + ' min'
                  )}
                </small>
              </a>
            ))}
          </details>
        )
      })}
    </main>
  )
}
