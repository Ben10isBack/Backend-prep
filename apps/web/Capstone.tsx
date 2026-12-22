import { useState } from 'react'
import type { Lesson, Files } from '../../packages/contracts/index.ts'
import { store } from './progress'
import { carry, projectFiles, replayFiles, archive } from './project'
export function Project({
  items,
  current,
  apply,
}: {
  items: Lesson[]
  current?: Files
  apply?: (files: Files) => void
}) {
  const saved = items.map((l) => store.verified(l))
  const [message, set] = useState('')
  const ready = saved.every((f): f is Files => !!f)
  function download(replay = false) {
    if (!ready) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(archive((replay ? replayFiles : projectFiles)(items, saved)))
    a.download = 'ByteTrail-' + items[0].moduleId + (replay ? '-replay.tar' : '.tar')
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
  const transfer =
    current && apply
      ? carry(
          items[2],
          current,
          saved.slice(0, 2).map((f) => f ?? {}),
        )
      : undefined
  return (
    <details className="study">
      <summary>Capstone workspace · {saved.filter(Boolean).length} / 3 saved</summary>
      <p>
        Submit each stage successfully to save a snapshot. For older passes, submit again to capture
        the code. Later edits stay separate.
      </p>
      {items.map((l, i) => (
        <details key={l.id}>
          <summary>
            {saved[i] ? '✓ ' : ''}
            {l.title}
          </summary>
          <a className="accent" href={'#/lesson/' + l.id}>
            Open stage {i + 1} →
          </a>
          {Object.entries(saved[i] ?? {}).map(([name, text]) => (
            <div key={name}>
              <strong>{name}</strong>
              <pre>{text}</pre>
            </div>
          ))}
        </details>
      ))}
      {transfer && transfer.imported.length > 0 && (
        <>
          <p>
            Copy saved helpers into untouched starter tabs. Your edits and earlier snapshots stay
            intact.
          </p>
          <button
            className="secondary"
            onClick={() => {
              apply?.(transfer.next)
              set('Copied ' + transfer.imported.join(', '))
            }}
          >
            Import {transfer.imported.join(', ')}
          </button>
        </>
      )}
      <p role="status">{message}</p>
      <h3>Run your own API</h3>
      <p>
        Get your passing code, a local SQLite database setup, tests and a demo. Requires Node.js 24+
        with npm. Review your code before running it outside the sandbox.
      </p>
      <button disabled={!ready} className="secondary" onClick={() => download()}>
        Download project (.tar)
      </button>
      <p>
        Extract into an empty folder. Run <code>npm test</code>, then <code>npm start</code>. In a
        second terminal, run <code>npm run demo</code>.
      </p>
      <button disabled={!ready} className="accent" onClick={() => download(true)}>
        Download sandbox replay (.tar)
      </button>
    </details>
  )
}
