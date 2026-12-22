import { useState } from 'react'

// This teaching model illustrates two ordinary SELECTs, without row locks.
export function Isolation() {
  const [snapshot, setSnapshot] = useState(false)
  const [step, setStep] = useState(0)
  const [amount, change] = useState(80)
  const committed = step >= 2 ? amount : 50
  const visible = snapshot ? 50 : committed
  return (
    <details className="study">
      <summary>Isolation lab · two readers and writers</summary>
      <p>
        Simulate two connections. A reads an estimate twice in one transaction. B changes the amount
        between reads. This model compares PostgreSQL Read Committed with a stable snapshot like
        SQLite in WAL mode. It uses ordinary reads.
      </p>
      <div className="choices">
        {['Read committed', 'Snapshot'].map((name, i) => (
          <button key={name} aria-pressed={snapshot === !!i} onClick={() => setSnapshot(!!i)}>
            {name}
          </button>
        ))}
      </div>
      <label>
        Estimate from B · {amount} cents
        <br />
        <input
          type="range"
          min="60"
          max="120"
          step="10"
          value={amount}
          disabled={step > 0}
          onChange={(e) => change(Number(e.target.value))}
        />
      </label>
      <div aria-live="polite">
        <p>
          Committed estimate · <strong>{committed} cents</strong>
        </p>
        <ol>
          <li>A reads 50 cents at version 2.</li>
          {step >= 1 && <li>B writes {amount} cents. B has not committed. A still reads 50.</li>}
          {step >= 2 && <li>B commits version 3.</li>}
          {step >= 3 && (
            <li>
              A reads again · <strong>{visible} cents</strong>
            </li>
          )}
        </ol>
        {step === 3 && (
          <>
            <p>
              {snapshot
                ? 'A keeps the view from its first read until this transaction ends. A new transaction can see version 3.'
                : 'Each statement gets a fresh view of committed data. The second read sees version 3.'}
            </p>
            <p>
              Switch modes to compare the same timeline. If A later saves an edit based on version 2
              in a fresh transaction, a version guard prevents it from overwriting version 3.
            </p>
          </>
        )}
      </div>
      <button className="secondary" onClick={() => setStep((step + 1) % 4)}>
        {['B writes', 'B commits', 'A reads again', 'Reset timeline'][step]}
      </button>
      <details>
        <summary>What about locks and retries?</summary>
        <p>
          In a database with row locks, two transactions can deadlock if each holds a row the other
          needs. Acquire locks in a consistent order. If the database aborts a transaction, roll
          back and retry the entire operation when safe, with a bounded retry budget. SQLite allows
          only one writer at a time. A stale WAL snapshot may need to restart before writing.
        </p>
      </details>
    </details>
  )
}
