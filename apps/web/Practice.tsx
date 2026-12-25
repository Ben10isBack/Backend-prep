import { useEffect, useState, useRef } from 'react'
import {
  Circle,
  CircleDashed,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Search,
  Shuffle,
  X,
} from 'lucide-react'
import type { Catalog } from '../../packages/contracts/index.ts'
import { minutes, type Listing } from '../../packages/contracts/practice.ts'
import { practiceStore } from './practiceProgress'
import { PixelText } from './Art'
import { PracticeWorkspace } from './PracticeWorkspace'
import './practice.css'

const levels = Object.keys(minutes) as Listing['difficulty'][]
const initial = {
  query: '',
  difficulty: '',
  format: '',
  status: '',
  topics: [] as string[],
  sort: 'ID',
}
const size = 10
function status(p: Listing) {
  const state = practiceStore.progress(p)
  return state.solved ? 'Solved' : state.started ? 'In progress' : 'Not started'
}

export function Practice({ courses, id, fontSize }: Catalog & { id?: string; fontSize: number }) {
  const [list, setList] = useState<Listing[]>()
  const [error, setError] = useState(false)
  const [retry, refresh] = useState(0)
  const selected = list?.find((p) => p.id === id)
  function open(p: Listing) {
    location.hash = '#/practice/' + p.id
  }
  useEffect(() => {
    document.title = selected ? selected.title + ' · Practice · ByteTrail' : 'Practice · ByteTrail'
  }, [selected])
  const [params] = useState(() => {
    let previous = ''
    try {
      previous = sessionStorage.getItem('bytetrail.filters') || ''
    } catch {}
    return new URLSearchParams(location.hash.split('?')[1] ?? previous)
  })
  const [page, setPage] = useState(Math.max(0, parseInt(params.get('page') || '1', 10) - 1 || 0))
  const [filters, set] = useState({
    ...initial,
    query: params.get('q') || '',
    topics: params.getAll('topic'),
    difficulty: params.get('level') || '',
    format: params.get('format') || '',
    status: params.get('status') || '',
    sort: params.get('sort') || 'ID',
  })
  const [stars, onlyStars] = useState(params.has('stars'))
  const [ready, onlyReady] = useState(false)
  const [hide, toggle] = useState(params.has('hide'))
  useEffect(() => {
    if (id || !list) return
    const next = new URLSearchParams()
    for (const [k, v] of Object.entries({
      q: filters.query,
      level: filters.difficulty,
      format: filters.format,
      status: filters.status,
      sort: filters.sort === 'ID' ? '' : filters.sort,
      page: page ? String(page + 1) : '',
      stars: stars ? '1' : '',
      hide: hide ? '1' : '',
    }))
      if (v) next.set(k, v)
    filters.topics.forEach((t) => next.append('topic', t))
    const query = next.toString()
    try {
      sessionStorage.setItem('bytetrail.filters', query)
    } catch {}
    history.replaceState(null, '', '#/practice' + (query ? '?' + query : ''))
  }, [list, id, page, filters, stars, hide])
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/practice', { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw Error()
        const data = await r.json()
        if (!Array.isArray(data.problems)) throw Error()
        setList(data.problems)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true)
      })
    return () => controller.abort()
  }, [retry])
  if (error)
    return (
      <main className="outline" role="alert">
        Practice unavailable.{' '}
        <button
          className="secondary"
          onClick={() => {
            setError(false)
            refresh(retry + 1)
          }}
        >
          Retry
        </button>
      </main>
    )
  if (!list)
    return (
      <main className="outline" role="status">
        Loading problems…
      </main>
    )

  if (id && !selected)
    return (
      <main className="outline">
        Unknown problem.{' '}
        <a className="accent" href="#/practice">
          Back to problems
        </a>
      </main>
    )
  if (selected)
    return (
      <PracticeWorkspace
        key={selected.id}
        entry={selected}
        related={list
          .filter(
            (p) =>
              p.id !== selected.id &&
              p.available &&
              (p.moduleId === selected.moduleId || p.topic === selected.topic),
          )
          .sort(
            (a, b) =>
              Number(practiceStore.progress(a).solved) - Number(practiceStore.progress(b).solved) ||
              Number(a.moduleId !== selected.moduleId) - Number(b.moduleId !== selected.moduleId),
          )
          .slice(0, 2)}
        fontSize={fontSize}
        hide={hide}
        module={courses.flatMap((c) => c.modules).find((m) => m.id === selected.moduleId)}
      />
    )
  const update = (next: Partial<typeof initial>) => {
    set({ ...filters, ...next })
    setPage(0)
  }
  const rows = list.map((p) => ({ ...p, status: status(p) }))
  const solved = rows.filter((p) => p.status === 'Solved').length
  const q = filters.query.trim().toLowerCase().replace(/^#/, '')
  const topics = Array.from(new Set(rows.map((p) => p.topic))).sort()
  const results = rows
    .filter(
      (p) =>
        (!q || p.title.toLowerCase().includes(q) || p.id.includes(q)) &&
        (!stars || practiceStore.bookmarked(p)) &&
        (!ready || p.available) &&
        (!filters.difficulty || filters.difficulty === p.difficulty) &&
        (!filters.format || filters.format === p.format) &&
        (!filters.status || filters.status === p.status) &&
        (!filters.topics.length || filters.topics.includes(p.topic)),
    )
    .sort(
      (a, b) =>
        (filters.sort === 'Difficulty'
          ? levels.indexOf(a.difficulty) - levels.indexOf(b.difficulty)
          : filters.sort === 'Title'
            ? a.title.localeCompare(b.title)
            : 0) || Number(a.id) - Number(b.id),
    )
  const pool = results.filter((p) => p.status !== 'Solved')
  const currentPage = Math.min(page, Math.max(0, Math.ceil(results.length / size) - 1))
  const start = currentPage * size
  function move(n: number) {
    setPage(n)
    heading.current?.focus({ preventScroll: true })
    heading.current?.scrollIntoView({ block: 'start' })
  }
  return (
    <main className="outline practice">
      <div className="prHero hero">
        <div className="grid" />
        <div>
          <small>NODE.JS / JAVASCRIPT</small>
          <h1 aria-label="Practice">
            <PixelText text="Practice" />
          </h1>
          <span>
            <strong>{solved}</strong> / {rows.length} problems solved
          </span>
        </div>
        <div className="prMeters">
          {levels.map((d) => {
            const items = rows.filter((p) => p.difficulty === d)
            const n = items.filter((p) => p.status === 'Solved').length
            return (
              <div key={d} className={d}>
                <b>{d}</b>
                <div aria-hidden>
                  {items.map((p, i) => (
                    <i key={p.id} className={i < n ? 'filled' : ''} />
                  ))}
                </div>
                <span>
                  {n} / {items.length}
                </span>
              </div>
            )
          })}
        </div>
      </div>
      <div className="prHeading">
        <h2 ref={heading} tabIndex={-1}>
          Problems <small aria-live="polite">({results.length})</small>
        </h2>
        <button
          className="primary"
          disabled={!pool.length}
          onClick={() => open(pool[Math.floor(Math.random() * pool.length)])}
        >
          <Shuffle size={16} />
          Random unsolved
        </button>
      </div>
      <div className="prTools">
        <label>
          <Search size={16} />
          <input
            type="search"
            aria-label="Search problems"
            placeholder="Search title or ID"
            value={filters.query}
            onChange={(e) => update({ query: e.target.value })}
          />
        </label>
        <select
          aria-label="Difficulty"
          value={filters.difficulty}
          onChange={(e) => update({ difficulty: e.target.value })}
        >
          <option value="">Difficulty</option>
          {levels.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <select
          aria-label="Add topic"
          value=""
          onChange={(e) => {
            if (e.target.value) update({ topics: [...filters.topics, e.target.value] })
          }}
        >
          <option value="">
            Topics{filters.topics.length ? ' (' + filters.topics.length + ')' : ''}
          </option>
          {topics.map((t) => (
            <option key={t} disabled={filters.topics.includes(t)}>
              {t}
            </option>
          ))}
        </select>
        <select
          aria-label="Format"
          value={filters.format}
          onChange={(e) => update({ format: e.target.value })}
        >
          <option value="">Format</option>
          {Array.from(new Set(rows.map((p) => p.format))).map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
        <select
          aria-label="Status"
          value={filters.status}
          onChange={(e) => update({ status: e.target.value })}
        >
          <option value="">Status</option>
          <option>Not started</option>
          <option>In progress</option>
          <option>Solved</option>
        </select>
      </div>
      <div className="prOptions">
        {filters.topics.map((t) => (
          <button key={t} onClick={() => update({ topics: filters.topics.filter((v) => v !== t) })}>
            {t}
            <X size={14} />
          </button>
        ))}
        <label>
          <input
            type="checkbox"
            checked={stars}
            onChange={(e) => {
              onlyStars(e.target.checked)
              setPage(0)
            }}
          />
          Bookmarks
        </label>
        {list.some((p) => !p.available) && (
          <label>
            <input
              type="checkbox"
              checked={ready}
              onChange={(e) => {
                onlyReady(e.target.checked)
                setPage(0)
              }}
            />{' '}
            Runnable only
          </label>
        )}
        <label>
          <input type="checkbox" checked={hide} onChange={(e) => toggle(e.target.checked)} /> Hide
          tags
        </label>
        <label>
          Sort by{' '}
          <select
            aria-label="Sort by"
            value={filters.sort}
            onChange={(e) => update({ sort: e.target.value })}
          >
            <option>ID</option>
            <option>Difficulty</option>
            <option>Title</option>
          </select>
        </label>
        <button
          onClick={() => {
            update(initial)
            toggle(false)
            onlyReady(false)
            onlyStars(false)
          }}
        >
          Reset
        </button>
      </div>
      <p className="prNote">
        {rows.filter((p) => p.available).length} of {rows.length} ready to run. Drafts and progress
        are saved in this browser.
      </p>
      <div className="prList">
        <div className="prRow prLabels" aria-hidden>
          <span>State</span>
          <span>ID</span>
          <span>Problem</span>
          <span>Format</span>
          <span>Difficulty</span>
        </div>
        {results.slice(start, start + size).map((p) => {
          const Icon =
            p.status === 'Solved'
              ? CheckCircle2
              : p.status === 'In progress'
                ? CircleDashed
                : Circle
          return (
            <button key={p.id} className="prRow" onClick={() => open(p)}>
              <Icon
                size={16}
                aria-label={p.status}
                className={
                  p.status === 'Solved' ? 'green' : p.status === 'In progress' ? 'accent' : ''
                }
              />
              <small>#{p.id}</small>
              <span className="prName">
                {practiceStore.bookmarked(p) && (
                  <span aria-label="Bookmarked" className="accent">
                    ★{' '}
                  </span>
                )}
                {p.title}
                {!hide && (
                  <small>
                    {p.topic} · {p.tags.join(' · ')}
                  </small>
                )}
              </span>
              <span className="prFormat">{p.format}</span>
              <b className={p.difficulty}>{p.difficulty}</b>
              <ChevronRight size={16} />
            </button>
          )
        })}
        {!results.length && (
          <div className="prEmpty">
            No matching problems.{' '}
            <button
              className="accent"
              onClick={() => {
                onlyReady(false)
                onlyStars(false)
                update(initial)
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </div>
      {!!results.length && (
        <div className="prPager">
          <small>
            {start + 1}–{Math.min(start + size, results.length)} of {results.length}
          </small>
          <button
            aria-label="Previous page"
            disabled={!currentPage}
            onClick={() => move(currentPage - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          {Array.from({ length: Math.ceil(results.length / size) }, (_, i) => (
            <button
              key={i}
              aria-current={i === currentPage ? 'page' : undefined}
              onClick={() => move(i)}
            >
              {i + 1}
            </button>
          ))}
          <button
            aria-label="Next page"
            disabled={start + size >= results.length}
            onClick={() => move(currentPage + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </main>
  )
}
