import { readPicture } from './ProfilePicture'
import { useEffect, useState } from 'react'
import { ArrowUpRight, CodeXml, Database, UserRound } from 'lucide-react'
import type { Catalog } from '../../packages/contracts/index.ts'
import * as account from './accounts'
import { useProblems } from './ProgressSummary'
import { dashboardItems, type Item } from './dashboardItems'
import { ReviewQueue } from './ReviewQueue'
import { Library } from './Library'
import { ActivityPanel } from './ActivityPanel'
import { timeline } from './activity'
import './dashboard.css'

function Track({ name, items, missing }: { name: string; items: Item[]; missing?: string }) {
  const lessons = items.filter((i) => !i.level)
  const problems = items.filter((i) => i.level)
  const solved = (rows: Item[]) => rows.filter((i) => i.done).length
  const backend = name === 'Backend'
  const next =
    items.find((i) => i.recent && !i.done && i.available) ??
    items.find((i) => i.started && !i.done && i.available) ??
    lessons.find((i) => !i.done) ??
    problems.find((i) => !i.done && i.available)
  return (
    <section className="dashBox">
      <div className="bar">
        <h2>
          {backend ? <CodeXml /> : <Database />}
          {name}
        </h2>
        <a href={backend ? '#/practice' : '#/sql/practice'}>
          Practice <ArrowUpRight size={15} />
        </a>
      </div>
      <div className="dashMetric">
        <strong>
          {solved(lessons)}
          <small> / {lessons.length}</small>
        </strong>{' '}
        lessons {backend ? '' : '& checks'}
      </div>
      <progress
        aria-label={name + ' learning progress'}
        value={solved(lessons)}
        max={lessons.length}
      />
      {missing ? (
        <p>{missing}</p>
      ) : (
        <>
          <div className="bar">
            <span>Problems solved</span>
            <b>
              {solved(problems)} / {problems.length}
            </b>
          </div>
          <div className="dashLevels">
            {['Easy', 'Medium', 'Hard'].map((level) => {
              const rows = problems.filter((i) => i.level === level)
              return (
                <div key={level}>
                  <small>{level}</small>
                  <b>
                    {solved(rows)} / {rows.length}
                  </b>
                </div>
              )
            })}
          </div>
        </>
      )}
      {next ? (
        <a className="dashNext" href={next.href}>
          <span>
            {next.recent || next.started ? 'Resume' : 'Up next'} · {next.title}
          </span>
          <ArrowUpRight size={17} />
        </a>
      ) : (
        <small>{missing ? 'Lessons complete' : 'Track complete'}</small>
      )}
    </section>
  )
}

export default function Dashboard({ courses }: Catalog) {
  const { list, failed } = useProblems()
  const [, refresh] = useState(0)
  useEffect(() => {
    const update = () => refresh((n) => n + 1)
    window.addEventListener('account-change', update)
    window.addEventListener('focus', update)
    const timer = window.setInterval(update, 60000)
    return () => {
      clearInterval(timer)
      window.removeEventListener('account-change', update)
      window.removeEventListener('focus', update)
    }
  }, [])
  const items = dashboardItems(courses, list)
  const logs = timeline()
  const picture = readPicture()
  return (
    <main className="dash">
      <div className="dashHead">
        <div className="dashIdentity">
          {picture && <img src={picture} alt="Profile picture" />}
          <div>
            <small>PERSONAL DASHBOARD</small>
            <h1>
              {account.username
                ? '@' + account.username
                : account.user
                  ? 'My dashboard'
                  : 'Guest dashboard'}
            </h1>
            <p>{account.user ? account.status : 'Progress is saved in this browser.'}</p>
          </div>
        </div>
        <button
          className="secondary"
          onClick={() => window.dispatchEvent(new Event('open-account'))}
        >
          <UserRound size={16} />
          {account.user || !account.client ? 'Edit profile' : 'Sign in to sync'}
        </button>
      </div>
      <div className="dashGrid">
        <Track
          name="Backend"
          items={items.filter((i) => i.track === 'Backend')}
          missing={
            list
              ? undefined
              : failed
                ? 'Practice unavailable. Refresh to retry.'
                : 'Loading problems…'
          }
        />
        <Track name="SQL" items={items.filter((i) => i.track === 'SQL')} />
      </div>
      <ActivityPanel logs={logs} />
      <ReviewQueue items={items} logs={logs} />
      <Library items={items} logs={logs} />
    </main>
  )
}
