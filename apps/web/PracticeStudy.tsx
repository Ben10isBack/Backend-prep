import { practiceStore as store } from './practiceProgress'
import { Modal } from './Modal'
import { useState } from 'react'
import type { Problem } from '../../packages/contracts/practice.ts'
import type { Files } from '../../packages/contracts/index.ts'
type Answer = { reason: string; follow: string; files: Files }
export function PracticeStudy({ p }: { p: Problem }) {
  const [answer, set] = useState<Answer>()
  const [status, update] = useState('')
  const previous = store.earlier(p)
  async function reveal() {
    update('Loading…')
    try {
      const r = await fetch('/api/practice/' + p.id + '/solution')
      if (!r.ok) throw Error()
      set(await r.json())
      update('')
    } catch {
      update('Could not load the solution. Try again.')
    }
  }
  return (
    <div className="wsStudy">
      {previous && (
        <details>
          <summary>Previous version · draft and notes</summary>
          <p>This problem changed. Copy any work you want to reuse in the new starter.</p>
          {previous.note && <pre>{previous.note}</pre>}
          {previous.entries.map(([name, text]) => (
            <div key={name}>
              <small>{name}</small>
              <pre>{text}</pre>
            </div>
          ))}
        </details>
      )}
      {p.hints.map((hint, i) => (
        <details key={hint}>
          <summary>Hint {i + 1}</summary>
          <p>{hint}</p>
        </details>
      ))}
      <details>
        <summary>Solution & interview follow-up</summary>
        {!answer ? (
          <>
            <p>This reveals a complete working solution. Your draft stays unchanged.</p>
            <button disabled={status === 'Loading…'} className="secondary" onClick={reveal}>
              Reveal solution
            </button>
            <p role="status">{status}</p>
          </>
        ) : (
          <>
            <p>{answer.reason}</p>
            {Object.entries(answer.files).map(([name, src]) => (
              <div key={name}>
                <small>{name}</small>
                <pre>{src}</pre>
              </div>
            ))}
            <h3>Interview follow-up</h3>
            <p>{answer.follow}</p>
            <button className="secondary" onClick={() => set(undefined)}>
              Hide solution
            </button>
          </>
        )}
      </details>
    </div>
  )
}
export function Journal({ p, restore }: { p: Problem; restore: (files: Files) => void }) {
  const [note, setNote] = useState(() => store.note(p))
  const [pending, ask] = useState<Files>()
  const rows = store.history(p)
  return (
    <>
      <details>
        <summary>My notes</summary>
        <textarea
          aria-label="My notes"
          rows={5}
          placeholder="Record an edge case or a better approach…"
          value={note}
          maxLength={8000}
          onChange={(e) => {
            setNote(e.target.value)
            store.saveNote(p, e.target.value)
          }}
        />
        <small>Stored in this browser · {note.length}/8000</small>
      </details>
      <details>
        <summary>Submission history ({rows.length})</summary>
        <p>Your five latest submissions for this revision appear here.</p>
        {rows.map((r, i) => (
          <details key={r.at + '-' + i}>
            <summary>
              {r.passed ? 'Passed' : 'Failed'} · {r.count}/{r.total} ·{' '}
              {new Date(r.at).toLocaleString()}
            </summary>
            {Object.entries(r.files).map(([file, code]) => (
              <div key={file}>
                <small>{file}</small>
                <pre>{code}</pre>
              </div>
            ))}
            <button className="secondary" onClick={() => ask(r.files)}>
              Restore submission
            </button>
          </details>
        ))}
      </details>
      {pending && (
        <Modal title="Restore submission?" close={() => ask(undefined)}>
          <p>
            This replaces every file in the current draft. Your progress and history stay unchanged.
          </p>
          <div className="inline">
            <button onClick={() => ask(undefined)}>Cancel</button>
            <button
              className="primary"
              onClick={() => {
                restore(pending)
                ask(undefined)
              }}
            >
              Replace draft
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
