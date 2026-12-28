import { useState } from 'react'
import { Flame, Target } from 'lucide-react'
import { activityStats, dayKey, daysAgo, getSaved, putSaved, type Entry } from './activity'
export function ActivityPanel({ logs }: { logs: Entry[] }) {
  const [goal, setGoal] = useState(() => {
    const n = getSaved('goal')
    return typeof n === 'number' && [1, 2, 3, 5, 10].includes(n) ? n : 3
  })
  const [selected, pick] = useState('')
  const today = new Date(),
    now = dayKey(today)
  const { current, longest, counts } = activityStats(logs, today)
  const n = counts.get(now) ?? 0
  const end = 6 - today.getDay()
  const days = Array.from({ length: 26 * 7 }, (_, i) => daysAgo(today, 181 - end - i))
  const description = (day: string) =>
    day + ' · ' + (counts.get(day) ?? 0) + (counts.get(day) === 1 ? ' attempt' : ' attempts')
  return (
    <section className="dashBox dashActivity">
      <div className="dashGoal">
        <h2>
          <Target size={20} /> Daily goal
        </h2>
        <div className="bar">
          <strong>
            {n} / {goal} attempts
          </strong>
          <select
            aria-label="Daily goal"
            value={goal}
            onChange={(e) => {
              const value = Number(e.target.value)
              setGoal(value)
              putSaved('goal', value)
            }}
          >
            {[1, 2, 3, 5, 10].map((v) => (
              <option key={v} value={v}>
                {v} / day
              </option>
            ))}
          </select>
        </div>
        <progress aria-label="Daily goal progress" max={goal} value={Math.min(n, goal)} />
        <small>
          {n >= goal ? 'Goal reached today!' : 'Submit a solution or answer a reading quiz.'}
        </small>
        <small>One attempt a day keeps your streak.</small>
      </div>
      <div className="dashCalendar">
        <div className="bar">
          <h2>
            <Flame size={19} /> Activity
          </h2>
          <span>
            Current <b>{current}d</b> · Best <b>{longest}d</b>
          </span>
        </div>
        <div className="dashMonths" aria-hidden="true">
          {days.map((day, index) => {
            if (index % 7 !== 0 || index > 23 * 7) return null
            const sunday = new Date(day + 'T12:00:00')
            if (sunday.getDate() > 7) return null
            return (
              <small key={day} style={{ gridColumn: index / 7 + 1 + ' / span 3' }}>
                {sunday.toLocaleDateString('en', { month: 'short' })}
              </small>
            )
          })}
        </div>
        <div className="dashDays" role="group" aria-label="26 weeks of activity">
          {days.map((day, index) => {
            const value = counts.get(day) ?? 0
            return (
              <button
                type="button"
                key={day}
                disabled={day > now}
                tabIndex={day === (selected || now) ? 0 : -1}
                onKeyDown={(event) => {
                  const steps: Record<string, number> = {
                    ArrowRight: 7,
                    ArrowLeft: -7,
                    ArrowUp: -1,
                    ArrowDown: 1,
                  }
                  const step = steps[event.key]
                  if (!step) return
                  event.preventDefault()
                  const to = Math.min(days.length - 1 - end, Math.max(0, index + step))
                  pick(days[to])
                  event.currentTarget.parentElement?.querySelectorAll('button')[to]?.focus()
                }}
                aria-label={description(day)}
                title={description(day)}
                aria-pressed={day === (selected || now)}
                data-tone={value >= 5 ? 3 : value >= 3 ? 2 : value ? 1 : 0}
                onClick={() => pick(day)}
              />
            )
          })}
        </div>
        <div className="bar">
          <small aria-live="polite">{description(selected || now)}</small>
          <small>
            {counts.size} active {counts.size === 1 ? 'day' : 'days'} · {logs.length} attempts
          </small>
        </div>
      </div>
    </section>
  )
}
