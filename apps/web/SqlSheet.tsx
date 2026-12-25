import { useState, useEffect } from 'react'
import { sheet } from '../../content/sql/sheet.ts'
import { record, read } from './sqlStore'
import { ArrowRight, CheckCircle2, Circle, CircleDashed } from 'lucide-react'
import './sheet.css'
const levels = ['Easy', 'Medium', 'Hard']
const topics = [...new Set(sheet.map((l) => l.unit.title))].sort()
export function SqlTabs({ practice = false }: { practice?: boolean }) {
  return (
    <div className="sqlTabs">
      <a href="#/sql" aria-current={!practice ? 'page' : undefined}>
        Learn SQL
      </a>
      <a href="#/sql/practice" aria-current={practice ? 'page' : undefined}>
        SQL Practice
      </a>
    </div>
  )
}
const initial = { query: '', level: '', topic: '', status: '' }
export function Sheet() {
  const [filters, set] = useState(() => {
    try {
      return {
        ...initial,
        ...JSON.parse(sessionStorage.getItem('sqlSheet') || '{}'),
      } as typeof initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      sessionStorage.setItem('sqlSheet', JSON.stringify(filters))
    } catch {}
  }, [filters])
  const rows = sheet.map((l) => {
    const s = record(l.id)
    return {
      ...l,
      state: s.pass
        ? 'Solved'
        : s.draft || s.history?.length || s.review
          ? 'In progress'
          : 'Not started',
      guided: s.pass === 'guided',
      level: levels[l.unit.level],
    }
  })
  const results = rows.filter(
    (l) =>
      (!filters.level || l.level === filters.level) &&
      (!filters.topic || l.unit.title === filters.topic) &&
      (!filters.status || l.state === filters.status) &&
      (l.id + ' ' + l.title + ' ' + l.unit.title)
        .toLowerCase()
        .includes(filters.query.trim().toLowerCase().replace(/^#/, '')),
  )
  const solved = rows.filter((l) => l.state === 'Solved')
  const last = read('practiceLast')
  const next =
    results.find((l) => l.id === last && l.state !== 'Solved') ??
    results.find((l) => l.state !== 'Solved')
  return (
    <main className="sq sqHome">
      <SqlTabs practice />
      <section className="sqHero">
        <div>
          <small>INTERVIEW PREP · SQLITE</small>
          <h1>SQL Practice</h1>
          <p>
            50 questions, from simple filters to window functions. Run a sample, then submit against
            four datasets.
          </p>
          {next && (
            <a href={'#/sql/' + next.id} className="primary">
              {next.id === last ? 'Resume' : 'Next unsolved'} · {next.id} <ArrowRight size={15} />
            </a>
          )}
        </div>
        <div className="sqStats">
          <h2>
            {solved.length} <span>/ 50 solved</span>
          </h2>
          <progress value={solved.length} max={50} aria-label="SQL problems solved" />
          {levels.map((t) => (
            <div key={t} className="sheetCount">
              <b className={'sq' + t}>{t}</b>
              {solved.filter((l) => l.level === t).length} /{' '}
              {rows.filter((l) => l.level === t).length}
            </div>
          ))}
        </div>
      </section>
      <div className="sqTools sheetFilters">
        <input
          placeholder="Search questions…"
          aria-label="Search SQL questions"
          type="search"
          value={filters.query}
          onChange={(e) => set({ ...filters, query: e.target.value })}
        />
        {(['level', 'topic', 'status'] as const).map((k, i) => (
          <select
            key={k}
            aria-label={['Difficulty', 'Topic', 'Status'][i]}
            value={filters[k]}
            onChange={(e) => set({ ...filters, [k]: e.target.value })}
          >
            <option value="">{['Difficulty', 'Topic', 'Status'][i]}</option>
            {[levels, topics, ['Not started', 'In progress', 'Solved']][i].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ))}
        <button onClick={() => set(initial)}>Reset</button>
      </div>
      <p className="sqNote" role="status">
        {results.length} of 50 questions
      </p>
      <div className="sqPane sqlRows">
        {results.map((l) => {
          const Icon =
            l.state === 'Solved' ? CheckCircle2 : l.state === 'In progress' ? CircleDashed : Circle
          return (
            <a key={l.id} href={'#/sql/' + l.id}>
              <Icon
                aria-label={l.guided ? 'Solved with help' : l.state}
                size={17}
                className={
                  l.state === 'Solved' ? 'green' : l.state === 'In progress' ? 'accent' : ''
                }
              />
              <span>{l.id}</span>
              <strong>
                {l.title}
                {l.guided ? ' · Guided' : ''}
              </strong>
              <span>{l.unit.title}</span>
              <b className={'sq' + l.level}>{l.level}</b>
            </a>
          )
        })}
        {!results.length && <p>No matching questions. Try resetting the filters.</p>}
      </div>
    </main>
  )
}
