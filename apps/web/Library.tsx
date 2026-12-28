import { useState } from 'react'
import { LibraryBig, ArrowUpRight } from 'lucide-react'
import type { Entry } from './activity'
import { savedWork } from './StudyTools'
import type { Item } from './dashboardItems'

export function Library({ items, logs }: { items: Item[]; logs: Entry[] }) {
  const [tab, show] = useState('History')
  const [filter, change] = useState('All tracks')
  const [query, search] = useState('')
  const [limit, more] = useState(6)
  const rows = items
    .filter((i) => filter === 'All tracks' || i.track === filter)
    .map((i) => ({ ...i, ...savedWork(i.id) }))
    .filter((i) =>
      [i.title, i.topic, i.note].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
    )
  const lookup = new Map(rows.map((i) => [i.id, i]))
  const attempts = logs.flatMap((entry) => {
    const item = lookup.get(entry.id)
    return item ? [{ item, entry }] : []
  })
  const bookmarks = rows.filter((i) => i.star),
    notes = rows.filter((i) => i.note.trim())
  const tabs = { History: attempts.length, Bookmarks: bookmarks.length, Notes: notes.length }
  const visible: { item: (typeof rows)[number]; entry?: Entry }[] =
    tab === 'History'
      ? attempts
      : (tab === 'Bookmarks' ? bookmarks : notes).map((item) => ({ item }))
  return (
    <section className="dashBox">
      <div className="bar">
        <h2>
          <LibraryBig size={20} /> My library
        </h2>
        <div className="dashFilters">
          <input
            type="search"
            aria-label="Search library"
            placeholder="Search your work"
            value={query}
            onChange={(e) => {
              search(e.target.value)
              more(6)
            }}
          />
          <select
            aria-label="Filter library"
            value={filter}
            onChange={(e) => {
              change(e.target.value)
              more(6)
            }}
          >
            {['All tracks', 'Backend', 'SQL'].map((track) => (
              <option key={track}>{track}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="dashTabs">
        {Object.entries(tabs).map(([name, count]) => (
          <button
            key={name}
            aria-pressed={name === tab}
            onClick={() => {
              show(name)
              more(6)
            }}
          >
            {name} ({count})
          </button>
        ))}
      </div>
      {!visible.length && (
        <p>
          {query || filter !== 'All tracks'
            ? 'No matching items.'
            : tab === 'History'
              ? 'Graded submissions and reading quiz attempts will appear here.'
              : tab === 'Notes'
                ? 'Add a note inside any lesson or problem.'
                : 'Bookmark a lesson or problem to find it here.'}
        </p>
      )}
      {visible.slice(0, limit).map(({ item, entry }, index) => (
        <div className="dashRow" key={item.id + index}>
          <div className="bar">
            <a href={item.href}>
              {item.title}
              <ArrowUpRight size={15} />
            </a>
            {entry && (
              <b className={entry.passed ? 'ok' : 'retry'}>
                {entry.passed ? 'Passed' : 'Try again'}
              </b>
            )}
          </div>
          <small>
            {item.track} · {item.topic}
            {entry ? ' · ' + new Date(entry.at).toLocaleString() : ''}
          </small>
          {tab === 'Notes' && <p>{item.note}</p>}
        </div>
      ))}
      {limit < visible.length && (
        <button className="secondary" onClick={() => more(limit + 10)}>
          Show more
        </button>
      )}
    </section>
  )
}
