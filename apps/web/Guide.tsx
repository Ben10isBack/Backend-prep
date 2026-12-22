import { interviews } from './interviews'
import { useState } from 'react'
import type { Lesson } from '../../packages/contracts/index.ts'
import { guides } from './guides'
import { key, store } from './progress'

export function Prediction({
  lesson,
  onAnswer,
}: {
  lesson: Lesson
  onAnswer?: (ok: boolean) => void
}) {
  const [pick, set] = useState('')
  const [question, answer, other, why] = guides[lesson.id]
  const [options] = useState(() => (Math.random() < 0.5 ? [answer, other] : [other, answer]))
  return (
    <div className="study" role="group" aria-label={question}>
      <strong>{question}</strong>
      <div className="choices">
        {options.map((v) => (
          <button
            key={v}
            aria-pressed={pick === v}
            disabled={!!pick}
            onClick={() => {
              set(v)
              onAnswer?.(v === answer)
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {pick && (
          <>
            <b className={pick === answer ? 'green' : 'accent'}>
              {pick === answer ? 'Correct' : 'Answer · ' + answer}
            </b>
            <p>{why}</p>
          </>
        )}
      </div>
    </div>
  )
}
export function Interview({ lesson: l }: { lesson: Lesson }) {
  const [q, answer, , why] = guides[l.id]
  return (
    <details className="study">
      <summary>Interview corner</summary>
      <p>{interviews[l.id]}</p>
      <details>
        <summary>Compare your reasoning</summary>
        <p>
          {why} {l.insight}
        </p>
        <strong>Follow-up</strong>
        <p>{q}</p>
        <details>
          <summary>Check your answer</summary>
          <p>
            {answer}. {l.mistake}
          </p>
        </details>
        <p>Use the sample “{l.samples.at(-1)}” to explain which observations you would check.</p>
      </details>
    </details>
  )
}
export function Checkpoint({ items }: { items: Lesson[] }) {
  const [answers, set] = useState<Record<string, boolean>>({})
  const [round, reset] = useState(0)
  const score = Object.values(answers).filter(Boolean).length
  const done = Object.keys(answers).length === items.length
  return (
    <details className="study review">
      <summary>
        Module check · {score} correct / {items.length}
      </summary>
      <p>
        Predict each outcome, then explain why. This check records review suggestions separately
        from code submissions.
      </p>
      {items.map((l) => (
        <div key={round + l.id}>
          <Prediction
            lesson={l}
            onAnswer={(ok) => {
              set((a) => ({ ...a, [l.id]: ok }))
              store.save('review.' + key(l), ok ? 'clear' : 'review')
            }}
          />
          {answers[l.id] === false && (
            <a className="accent" href={'#/lesson/' + l.id}>
              Review {l.title} →
            </a>
          )}
        </div>
      ))}
      {done && (
        <button
          className="secondary"
          onClick={() => {
            reset(round + 1)
            set({})
          }}
        >
          Retry module check
        </button>
      )}
    </details>
  )
}
