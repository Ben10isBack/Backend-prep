import { createPortal } from 'react-dom'
import * as account from './accounts'
import { Modal } from './Modal'
import { completed, store } from './progress'
import { practiceEntries } from '../../content/practice/catalog.ts'
import { practiceStore } from './practiceProgress'
import type { Catalog } from '../../packages/contracts/index.ts'
import {
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  useContext,
  createContext,
  type ReactNode,
} from 'react'
import { Pause, Play, ChevronRight, BookOpen, Swords, PawPrint, Check } from 'lucide-react'

import {
  themeIds,
  type milestone,
  palettes,
  labels,
  preferences,
  look,
  petPath,
  type Theme,
  type Preferences,
} from './themes'
import { Droplet, Flame, Zap, Ghost, PawPrint as Paw, Sprout as Leaf } from 'lucide-react'
const symbols = {
  grass: Leaf,
  water: Droplet,
  fire: Flame,
  electric: Zap,
  ghost: Ghost,
  eevee: Paw,
}
function SymbolIcon({ theme }: { theme: Theme }) {
  const Icon = symbols[theme]
  return <Icon aria-hidden size={17} strokeWidth={2.3} />
}

function frame(name: string, compact: boolean) {
  return `<!doctype html><html lang="en" data-compact="${compact}"><meta charset="utf-8"><style>
  :root{color-scheme:dark;background:transparent} body{margin:0;overflow:hidden;background:transparent}
  #stage,canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}
  #stage{touch-action:pan-y;cursor:grab}#stage:active{cursor:grabbing}canvas{pointer-events:none}
  #stage:focus-visible{outline:2px dashed #fff;outline-offset:-3px}
  </style><body>
  <div id="stage" role="button" tabindex="0" aria-label="Pet ${name}. Drag or use the arrow keys to turn."><canvas id="far"></canvas><canvas id="model"></canvas><canvas id="layer"></canvas></div>
  <div hidden><canvas id="face" width="152" height="152"></canvas><span class="badge"></span>
  ${'replay center full small pause set moves caption loading words who sizes'
    .split(' ')
    .map((id) => '<div id="' + id + '"></div>')
    .join('')}
  </div><script type="module" src="${petPath(name)}${name.toLowerCase()}.js"></script></body></html>`
}
export function Sprout() {
  const { theme } = useEditorPet()
  if (theme !== 'grass') return <SymbolIcon theme={theme} />

  return (
    <svg className="sprout" aria-hidden="true" viewBox="0 0 20 20" shapeRendering="crispEdges">
      <path fill="#64c854" d="M1 4h6v2h2v2h2v5H6v-2H3V9H1zm8 8h2v6H9z" />
      <path fill="#c0f878" d="M1 4h6v2h2v2H5V6H1zm9 6V6h2V4h3V2h5v5h-2v2h-3v2h-5z" />
      <path fill="#81d452" d="M10 10h2V8h3V6h3v3h-3v2h-5z" />
    </svg>
  )
}

const sizes = ['Small', 'Medium', 'Large']

function savedPreferences() {
  return preferences(
    store.readPetSettings(),
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
}
const Family = createContext({
  ...preferences(null, false),
  progress: { stage: 0, done: 0, total: 0, label: 'Beginner' },
  ...look('grass', 'auto', 0),
  preview: (_theme: Theme | null) => {},
  update: (_patch: Partial<Preferences>) => {},
})
export const useEditorPet = () => useContext(Family)
export function ThemeProvider({
  children,
  progress,
}: {
  children: ReactNode
  progress: ReturnType<typeof milestone>
}) {
  const [settings, setSettings] = useState(savedPreferences)
  const latest = useRef(settings)
  const [previewTheme, preview] = useState<Theme | null>(null)
  const theme = previewTheme ?? account.lockedTheme ?? settings.theme
  const active = look(theme, account.user ? 'auto' : settings.choices[theme], progress.stage)
  useLayoutEffect(() => {
    const root = document.documentElement
    const palette = palettes[active.palette]
    root.dataset.theme = theme
    root.dataset.palette = active.palette
    for (const [key, value] of Object.entries(palette))
      root.style.setProperty('--theme-' + key, value)
    root.style.setProperty('--landscape', 'url(/scenes/' + active.palette + '.png)')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', palette.page)
  }, [theme, active.palette])
  function update(patch: Partial<Preferences>) {
    const next = { ...latest.current, ...patch }
    if (account.user) {
      next.theme = account.lockedTheme ?? latest.current.theme
      next.choices = {}
    }
    if (
      Object.keys(patch).every(
        (k) => next[k as keyof Preferences] === latest.current[k as keyof Preferences],
      )
    )
      return
    latest.current = next
    setSettings(next)
    store.save('pet.settings', next)
  }
  return (
    <Family.Provider value={{ ...settings, theme, ...active, progress, update, preview }}>
      {children}
    </Family.Provider>
  )
}
function usePet(compact = false) {
  const { name, paused, update } = useEditorPet()
  const ref = useRef<HTMLIFrameElement>(null)
  const [ready, setReady] = useState('')
  const send = (data: object) => ref.current?.contentWindow?.postMessage(data, location.origin)
  useLayoutEffect(() => {
    const node = ref.current!
    const sync = (e: MessageEvent) => {
      if (
        e.source !== node.contentWindow ||
        e.origin !== location.origin ||
        e.data?.companion !== name
      )
        return
      if (e.data.init) {
        setReady(name)
      } else if (typeof e.data.paused === 'boolean') update({ paused: e.data.paused })
    }
    window.addEventListener('message', sync)
    const observer = new IntersectionObserver(([item]) => send({ visible: item.isIntersecting }))
    observer.observe(node)
    return () => {
      observer.disconnect()
      window.removeEventListener('message', sync)
    }
  }, [name])
  useEffect(() => {
    if (ready === name) send({ pause: paused })
  }, [paused, ready, name])
  const sprite = (
    <>
      {ready !== name && <img className="still" src={petPath(name) + name + '.png'} alt="" />}
      <iframe
        inert={paused}
        key={name}
        ref={ref}
        title={name + ' companion'}
        srcDoc={frame(name, compact)}
      />
    </>
  )
  const toggle = (
    <button
      type="button"
      className="petPause"
      disabled={ready !== name}
      aria-label={paused ? 'Play animation' : 'Pause animation'}
      onClick={() => update({ paused: !paused })}
    >
      {paused ? <Play size={15} /> : <Pause size={15} />}
    </button>
  )
  return { paused, name, ready, send, sprite, toggle }
}

export function PetSettingsLink({ courses, quick = false }: Catalog & { quick?: boolean }) {
  const [open, setOpen] = useState(false)
  const [changing, setChanging] = useState(false)
  const { enabled, theme } = useEditorPet()
  return (
    <>
      <button
        type="button"
        className={quick ? 'quickTheme' : 'openPetSettings'}
        aria-label={quick ? (account.user ? 'Pet settings' : 'Choose theme') : undefined}
        title={quick ? (account.user ? 'Pet settings' : 'Choose theme') : undefined}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
      >
        {quick ? (
          <>
            <SymbolIcon theme={theme} />
            <span>{labels[theme]}</span>
          </>
        ) : (
          <>
            <PawPrint size={18} /> Pet settings <span>{enabled ? 'On' : 'Off'}</span>
            <ChevronRight size={16} />
          </>
        )}
      </button>
      {changing ? (
        <WelcomeTheme returnToSettings={() => setChanging(false)} />
      ) : (
        open &&
        createPortal(
          <Modal title="Pet settings" close={() => setOpen(false)}>
            <PetSettings courses={courses} changeTheme={() => setChanging(true)} />
          </Modal>,
          document.body,
        )
      )}
    </>
  )
}
// Keep the companion grounded even when a narrow preview crops through a river.
function Clearing() {
  return (
    <svg aria-hidden="true" className="clearing" viewBox="0 0 120 24" shapeRendering="crispEdges">
      <path
        fill="#141a31"
        opacity=".7"
        d="M0 10h3V8h6V6h10V4h14V2h54v2h14v2h10v2h6v2h3v6h-4v2h-7v2H98v2H85v2H35v-2H22v-2H11v-2H4v-2H0z"
      />
      <path
        fill="var(--theme-tint)"
        d="M1 9h4V7h6V5h9V3h13V1h54v2h13v2h9v2h6v2h4v5h-5v2h-7v2H97v2H84v2H36v-2H23v-2H13v-2H6v-2H1z"
      />
      <path
        fill="var(--theme-accent)"
        d="M3 9h4V7h6V5h8V3h13V1h52v2h13v2h8v2h6v2h4v3h-5v2h-8v2H94v2H82v1H38v-1H26v-2H16v-2H8v-2H3z"
      />
      <path
        fill="var(--theme-tint)"
        d="M10 10h5v1h-5zM20 7h8v1h-8zM26 14h6v1h-6zM93 8h4v1h-4zM100 11h8v1h-8zM85 14h6v1h-6zM19 11h3v1h-3z"
      />
      <path
        fill="var(--theme-page)"
        opacity=".32"
        d="M1 9h4V7h6V5h9V3h13V1h54v2h13v2h9v2h6v2h4v5h-5v2h-7v2H97v2H84v2H36v-2H23v-2H13v-2H6v-2H1z"
      />
      <path fill="var(--theme-page)" opacity=".45" d="M32 10h8V8h40v2h8v3h-8v2H40v-2h-8z" />
    </svg>
  )
}
function Preview() {
  const { sprite, name } = usePet()
  return (
    <div className="petPreview">
      <Clearing />
      {sprite}
      <span>{name}</span>
    </div>
  )
}
function Switch({ label, on, toggle }: { label: string; on: boolean; toggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={on}
      onClick={toggle}
      className="petSwitch"
    >
      {label}
      <span aria-hidden>{on ? 'On' : 'Off'}</span>
      <i aria-hidden />
    </button>
  )
}
function EvolutionProgress() {
  const {
    progress: { done, total, stage, label },
    forms,
    form,
  } = useEditorPet()
  const next = forms[stage + 1]
  const left = total - done
  if (!total) return null
  return (
    <div className="evolutionProgress">
      <div>
        <strong>{label}</strong>
        <span>
          {done} / {total} lessons
        </span>
      </div>
      <progress aria-label={label + ' evolution progress'} max={total} value={done} />
      <small>
        {!next ? (
          'All evolution milestones reached.'
        ) : (
          <>
            {left} {left === 1 ? 'lesson' : 'lessons'} until {next}
            {form !== 'auto' && ' in Automatic mode'}.
          </>
        )}
        {form !== 'auto' && ' Your chosen form stays selected.'}
      </small>
    </div>
  )
}

export function WelcomeTheme({ returnToSettings }: { returnToSettings?: () => void }) {
  const changing = !!returnToSettings
  const { theme, enabled, update, progress, preview, forms, name } = useEditorPet()
  const [seen, setSeen] = useState(() => new Set<Theme>([theme]))
  const [review, setReview] = useState(false)
  const [showPet, togglePet] = useState(enabled)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [unavailable, setUnavailable] = useState(account.lockedTheme === undefined)
  const [other, setOther] = useState<Theme>()
  const ready = changing ? theme !== account.lockedTheme : themeIds.every((id) => seen.has(id))
  useEffect(() => () => preview(null), [preview])
  async function run(action: 'save' | 'retry' | 'exit') {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      if (action === 'exit') {
        await account.sync()
        const result = await account.client!.auth.signOut({ scope: 'local' })
        if (result.error) throw result.error
        location.reload()
        return
      }
      if (action === 'save' && (!ready || !review)) return
      const confirmed =
        action === 'retry'
          ? await account.readTheme()
          : changing
            ? await account.switchTheme(theme)
            : await account.lockTheme(theme)
      if (!confirmed) {
        setUnavailable(false)
        return
      }
      if (confirmed !== theme && action === 'save') {
        preview(confirmed)
        setOther(confirmed)
        return
      }
      preview(null)
      update({ enabled: showPet, choices: {} })
      returnToSettings?.()
    } catch {
      setError(
        action === 'exit'
          ? 'Sign out failed. Try again.'
          : 'Could not confirm your theme. Check your connection and try again.',
      )
    } finally {
      setBusy(false)
    }
  }
  if (!changing && account.lockedTheme && !other) return null
  return createPortal(
    <Modal
      close={busy || other ? undefined : returnToSettings}
      title={
        unavailable
          ? 'Check your theme'
          : other
            ? 'Theme already chosen'
            : review
              ? 'Confirm your choice'
              : changing
                ? 'Change your theme'
                : 'Choose your theme'
      }
    >
      <div className="welcomeTheme">
        {unavailable ? (
          <p>We couldn't load your account theme. Retry to check your saved choice.</p>
        ) : other ? (
          <p>
            Your account already has {labels[other]} on another device. Your XP and evolution
            progress are safe.
          </p>
        ) : (
          <>
            <p>
              {changing ? (
                review ? (
                  <>
                    Switch to <strong>{labels[theme]}</strong> with <strong>{name}</strong>? This
                    uses your switch for this month. Your next switch opens on the 1st at 00:00 UTC.
                  </>
                ) : (
                  'Preview a new partner at your current evolution stage. Only confirming uses your monthly switch.'
                )
              ) : review ? (
                <>
                  You’re choosing <strong>{labels[theme]}</strong> and the{' '}
                  <strong>{forms[0]}</strong> family. You can switch once per calendar month in Pet
                  settings.
                </>
              ) : (
                'Preview every theme, then pick your first partner. This won’t use your monthly switch.'
              )}
            </p>
            <div className="starterFeature">
              <Preview />
              <div>
                <strong>
                  <SymbolIcon theme={theme} />
                  {labels[theme]}
                </strong>
                <span>{forms.length === 1 ? 'Pikachu stays Pikachu.' : forms.join(' → ')}</span>
                {forms.length > 1 && (
                  <small>
                    {theme === 'eevee'
                      ? 'Eevee changes the scenery as it evolves.'
                      : 'Evolves after Beginner and Intermediate.'}
                  </small>
                )}
              </div>
            </div>
            {review && changing ? (
              <p>All Learning XP, Practice XP and evolution progress carry over.</p>
            ) : review ? (
              <Switch label="Show pet in editor" on={showPet} toggle={() => togglePet(!showPet)} />
            ) : (
              <>
                {changing ? (
                  <div className="visitStatus" role="status">
                    <strong>Current · {labels[account.lockedTheme!]}</strong>
                    <span>All XP carries over</span>
                  </div>
                ) : (
                  <div className="visitStatus" role="status">
                    <strong>
                      {seen.size} / {themeIds.length} previewed
                    </strong>
                    <span>{ready ? 'Ready to choose' : 'Select each card to preview'}</span>
                  </div>
                )}
                <div className="starterGrid" role="group" aria-label="Theme options">
                  {themeIds.map((id) => {
                    const candidate = look(id, undefined, progress.stage)
                    return (
                      <button
                        type="button"
                        key={id}
                        aria-pressed={theme === id}
                        aria-label={labels[id]}
                        aria-description={
                          changing
                            ? account.lockedTheme === id
                              ? 'Current theme'
                              : undefined
                            : seen.has(id)
                              ? 'Previewed'
                              : 'Not previewed'
                        }
                        style={
                          { '--tile': palettes[candidate.palette].accent } as React.CSSProperties
                        }
                        onClick={() => {
                          preview(id)
                          setSeen((old) => new Set([...old, id]))
                        }}
                      >
                        <img
                          className="starterMap"
                          src={'/scenes/' + candidate.palette + '.png'}
                          alt=""
                        />
                        <span>
                          <SymbolIcon theme={id} />
                          {labels[id]}
                          {(changing ? account.lockedTheme === id : seen.has(id)) && (
                            <Check size={16} />
                          )}
                        </span>
                        <small>{candidate.name}</small>
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="welcomeActions">
          {other ? (
            <button
              className="primary"
              onClick={() => {
                setOther(undefined)
                preview(null)
                update({ choices: {} })
                returnToSettings?.()
              }}
            >
              Continue
            </button>
          ) : (
            <>
              {review ? (
                <button
                  disabled={busy}
                  onClick={() => {
                    setError('')
                    setReview(false)
                  }}
                >
                  Back to themes
                </button>
              ) : changing ? (
                <button disabled={busy} onClick={returnToSettings}>
                  Cancel
                </button>
              ) : (
                <button disabled={busy} onClick={() => void run('exit')}>
                  Sign out
                </button>
              )}
              {unavailable ? (
                <button className="primary" disabled={busy} onClick={() => void run('retry')}>
                  Retry
                </button>
              ) : review ? (
                <button className="primary" disabled={busy} onClick={() => void run('save')}>
                  {busy ? 'Saving…' : (changing ? 'Switch to ' : 'Confirm ') + labels[theme]}
                </button>
              ) : (
                <button
                  className="primary"
                  disabled={!ready || busy}
                  onClick={() => setReview(true)}
                >
                  Choose {labels[theme]} <ChevronRight size={16} />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </Modal>,
    document.body,
  )
}

function MonthlyTheme({ changeTheme }: { changeTheme: () => void }) {
  const { theme } = useEditorPet()
  const [now, setNow] = useState(Date.now)
  const remaining = account.nextThemeChange - now
  useEffect(() => {
    if (remaining <= 0) return
    const timer = window.setTimeout(() => setNow(Date.now()), Math.min(remaining, 60000))
    return () => clearTimeout(timer)
  }, [remaining])
  const reset = new Date(account.nextThemeChange)
  return (
    <div className="monthlyTheme">
      <div className="lockedFamily">
        <SymbolIcon theme={theme} />
        <strong>{labels[theme]}</strong>
        <button
          type="button"
          disabled={remaining > 0 || !account.lockedTheme}
          onClick={changeTheme}
        >
          Change theme
        </button>
      </div>
      <small role="status">
        {remaining > 0 ? (
          <>
            Next switch{' '}
            <time dateTime={reset.toISOString()}>
              {reset.toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                timeZone: 'UTC',
              })}{' '}
              at 00:00 UTC
            </time>{' '}
            ·{' '}
            {remaining > 86400000
              ? Math.ceil(remaining / 86400000) + ' days left'
              : remaining > 3600000
                ? Math.ceil(remaining / 3600000) + ' hours left'
                : 'Under an hour left'}
          </>
        ) : (
          'One switch per month. Keep all XP and evolution progress.'
        )}
      </small>
    </div>
  )
}

function PetSettings({ courses, changeTheme }: Catalog & { changeTheme: () => void }) {
  const {
    enabled,
    size,
    form,
    paused,
    update,
    theme,
    choices,
    forms,
    name: selected,
  } = useEditorPet()
  const selectForm = (value: string) => update({ choices: { ...choices, [theme]: value } })

  const prefs = store.progress()
  const lessons = courses.flatMap((c) => c.lessons)
  const done = lessons.filter((l) => completed(prefs, l)).length
  const solved = practiceEntries.filter((p) => practiceStore.progress(p).solved).length
  return (
    <div className="petPrefs">
      {account.user ? (
        <MonthlyTheme changeTheme={changeTheme} />
      ) : (
        <div className="themeTiles" role="group" aria-label="Choose a theme">
          {themeIds.map((id) => (
            <button
              type="button"
              style={{ '--tile': palettes[id].accent } as React.CSSProperties}
              key={id}
              onClick={() => update({ theme: id })}
              aria-pressed={id === theme}
            >
              <SymbolIcon theme={id} />
              {labels[id]}
              {id === theme && <Check size={13} />}
            </button>
          ))}
        </div>
      )}
      <Switch
        label="Show pet in editor"
        on={enabled}
        toggle={() => update({ enabled: !enabled })}
      />
      {enabled ? (
        <>
          <Preview />
          {forms.length === 1 ? (
            <small>Pikachu stays Pikachu at every level.</small>
          ) : (
            <>
              {account.user ? (
                <div className="evolutionLine" aria-label="Automatic evolution">
                  {forms.map((n) => (
                    <span key={n} aria-current={n === selected ? 'step' : undefined}>
                      <img alt="" src={petPath(n) + n + '.png'} />
                      {n}
                    </span>
                  ))}
                </div>
              ) : (
                <>
                  <div className="petChoiceTitle">
                    <b>Evolution</b>
                    <button
                      type="button"
                      aria-pressed={form === 'auto'}
                      onClick={() => selectForm('auto')}
                    >
                      {form === 'auto' && <Check size={14} />}Automatic
                    </button>
                  </div>
                  <div className="petChoices" role="group" aria-label="Choose a form">
                    {forms.map((n) => (
                      <button
                        type="button"
                        key={n}
                        aria-pressed={n === selected}
                        onClick={() => selectForm(n)}
                      >
                        <img alt="" src={petPath(n) + n + '.png'} />
                        {n}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <EvolutionProgress />
            </>
          )}
          <div className="petSize">
            <b>Pet size</b>
            <div role="group" aria-label="Editor pet size">
              {sizes.map((label, i) => (
                <button
                  type="button"
                  key={label}
                  aria-pressed={size === i}
                  onClick={() => update({ size: i })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <Switch label="Animations" on={!paused} toggle={() => update({ paused: !paused })} />
        </>
      ) : (
        <p className="petOff">
          Your pet is hidden in lessons and practice. Your preferences and XP are saved.
        </p>
      )}
      <div className="petXP">
        <span>
          <BookOpen size={16} />
          Learning XP <b>{done * 10}</b>
        </span>
        <span>
          <Swords size={16} />
          Practice XP <b>{solved * 25}</b>
        </span>
      </div>
      <a className="petCredits" href="/companions/credits.txt" target="_blank" rel="noreferrer">
        Model credits
      </a>
    </div>
  )
}
type Feedback = { passed: boolean; mode?: string; results?: { ok: boolean }[] }
export function EditorCompanion({
  report,
  busy,
  error,
  hint = 0,
}: {
  report?: Feedback
  busy: boolean
  error: string
  hint?: number
}) {
  const { name, ready, sprite, toggle, send, paused } = usePet(true)
  // A sample run never earns completion credit. Use its case results for the reaction.
  const casesPass =
    report?.results && report.results.length > 0 && report.results.every((r) => r.ok)
  const passed = report?.results
    ? casesPass && (report.mode === 'run' || report.passed)
    : report?.passed
  const [retry, setRetry] = useState(false)
  useEffect(() => {
    if (report) setRetry(!passed)
  }, [report])
  const mood = busy
    ? 'checking'
    : error
      ? 'error'
      : report
        ? passed
          ? 'success'
          : 'miss'
        : retry
          ? 'retry'
          : 'idle'
  const text = {
    checking: 'Checking your code…',
    error: 'Check the message below.',
    success: report?.mode === 'run' ? 'Sample passed!' : 'All checks passed!',
    miss: 'Let’s check the result.',
    retry: 'You’ve got this. Try again!',
    idle: 'Ready when you are.',
  }[mood]
  const lastHint = useRef(hint)
  const lastReport = useRef<Feedback | undefined>(undefined)
  const lastMood = useRef('')
  useEffect(() => {
    if (ready !== name) return
    const act =
      hint > lastHint.current
        ? 3
        : report && report !== lastReport.current
          ? passed
            ? 0
            : 1
          : mood === 'retry' && lastMood.current !== 'retry'
            ? 2
            : undefined
    lastHint.current = hint
    lastReport.current = report
    lastMood.current = mood
    if (act !== undefined && !paused) send({ act })
  }, [ready, name, mood, report, paused, hint])
  return (
    <div className="editorCompanion" data-mood={mood}>
      {sprite}
      <span className="petStatus" role="status">
        {name} · {text}
      </span>
      {toggle}
    </div>
  )
}
