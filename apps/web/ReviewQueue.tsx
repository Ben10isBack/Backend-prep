import { ArrowUpRight, ListRestart } from 'lucide-react'
import type { Item } from './dashboardItems'
import type { Entry } from './activity'
export function ReviewQueue({ items, logs }: { items: Item[]; logs: Entry[] }) {
  const latest = new Map<string, Entry>()
  for (const entry of logs) if (!latest.has(entry.id)) latest.set(entry.id, entry)
  const groups = new Map<string, Item[]>()
  for (const item of items) {
    if (!item.available || !(item.review || latest.get(item.id)?.passed === false)) continue
    const label = item.track + ' · ' + item.topic
    groups.set(label, [...(groups.get(label) ?? []), item])
  }
  const queue = [...groups.entries()].sort((a, b) => b[1].length - a[1].length)
  const suggested = items.filter((item) => item.level && item.available && !item.done)
  const next =
    suggested.find((item) => item.started) ||
    suggested.find((item) => item.level === 'Easy') ||
    suggested[0]
  return (
    <section className="dashBox">
      <div className="bar">
        <h2>
          <ListRestart size={20} /> Topic review
        </h2>
        <small>{queue.length} topics to revisit</small>
      </div>
      {queue.length === 0 ? (
        <div className="bar">
          <p>No open review items. Missed attempts will appear here.</p>
          {next && (
            <a href={next.href}>
              {next.started ? 'Continue' : 'Try'} {next.track} · {next.title}
              <ArrowUpRight size={15} />
            </a>
          )}
        </div>
      ) : (
        queue.map(([label, rows]) => (
          <details className="dashRow" key={label}>
            <summary>
              {label} · {rows.length} to review
            </summary>
            {rows.map((item) => (
              <div key={item.id} className="bar">
                <a href={item.href}>
                  {item.title}
                  <ArrowUpRight size={15} />
                </a>
                <small>
                  {latest.get(item.id)?.passed === false ? 'Last attempt missed' : 'Review flagged'}
                </small>
              </div>
            ))}
          </details>
        ))
      )}
    </section>
  )
}
