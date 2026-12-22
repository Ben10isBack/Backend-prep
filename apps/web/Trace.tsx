import { useState } from 'react'
import { traces } from './traces'
export function Trace({ id, expanded = false }: { id: string; expanded?: boolean }) {
  const { title, body, paths, code } = traces[id]
  const [path, choose] = useState(0)
  const [step, advance] = useState(0)
  const steps = paths[path].steps
  const end = step === steps.length - 1
  return (
    <details className="study trace" open={expanded}>
      <summary>{title}</summary>
      <p>{body}</p>
      <div className="choices">
        {paths.map(({ label }, i) => (
          <button
            key={label}
            aria-pressed={path === i}
            onClick={() => {
              choose(i)
              advance(0)
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <ol aria-live="polite">
        {steps.slice(0, step + 1).map((value, index) => (
          <li key={index} aria-current={index === step ? 'step' : undefined}>
            {value}
          </li>
        ))}
      </ol>
      <div className="bar">
        <button className="secondary" onClick={() => advance(end ? 0 : step + 1)}>
          {end ? 'Replay' : 'Next step →'}
        </button>
        <small>
          {step + 1} / {steps.length}
        </small>
        {!end && <button onClick={() => advance(steps.length - 1)}>Show all</button>}
      </div>
      <details>
        <summary>Inspect example</summary>
        <pre>{code}</pre>
      </details>
    </details>
  )
}
