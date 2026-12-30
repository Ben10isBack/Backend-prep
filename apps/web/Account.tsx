import { ProfilePicture, readPicture } from './ProfilePicture'
import { PetSettingsLink, WelcomeTheme } from './Grass'
import { lazy, Suspense, useEffect, useState } from 'react'
import { CircleUserRound, Cloud, CloudOff } from 'lucide-react'
import { Modal } from './Modal'
import * as account from './accounts'
import { combine } from './learnerStorage'
import { BackupPanel } from './BackupPanel'
import './account.css'

import type { Catalog } from '../../packages/contracts/index.ts'
const ProgressSummary = lazy(() => import('./ProgressSummary'))

function Username() {
  const [feedback, say] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, edit] = useState(false)
  async function save(value?: string) {
    setBusy(true)
    say('')
    try {
      if (value === undefined) await account.loadProfile()
      else await account.rename(value)
      edit(false)
      say(value === undefined ? 'Profile refreshed.' : 'Username saved.')
    } catch (error) {
      say(error instanceof Error ? error.message : 'Please retry.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="username">
      {account.username && (
        <div className="authRow">
          <strong>@{account.username}</strong>
          {!editing && (
            <button
              onClick={() => {
                say('')
                edit(true)
              }}
            >
              Edit username
            </button>
          )}
        </div>
      )}
      {editing && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void save(String(new FormData(e.currentTarget).get('username')))
          }}
        >
          <label>
            Username
            <input
              name="username"
              required
              maxLength={24}
              autoCapitalize="none"
              spellCheck={false}
              defaultValue={account.username}
            />
          </label>
          <p>
            Start with a letter. Use 3–24 letters (a–z), digits or underscores. Names are saved in
            lowercase. Changing yours frees the old name.
          </p>
          <div className="authRow">
            <button disabled={busy} className="primary">
              Save username
            </button>
            <button
              disabled={busy}
              type="button"
              onClick={() => {
                edit(false)
                say('')
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      {feedback && <div role="status">{feedback}</div>}
      {account.loadingProfile && !account.username && (
        <small role="status">Loading username…</small>
      )}
      {!account.loadingProfile && (!account.username || (editing && feedback)) && (
        <button disabled={busy} onClick={() => void save()}>
          Reload profile
        </button>
      )}
    </div>
  )
}
export function Account({ courses }: Catalog) {
  const [summary, expand] = useState(false)
  const [open, show] = useState(!!account.notice)
  const [, refresh] = useState(0)
  useEffect(() => {
    const update = () => refresh((n) => n + 1)
    const showAccount = () => show(true)
    window.addEventListener('account-change', update)
    window.addEventListener('open-account', showAccount)
    return () => {
      window.removeEventListener('account-change', update)
      window.removeEventListener('open-account', showAccount)
    }
  }, [])
  const picture = readPicture()
  const guestLabel = account.client ? 'Sign in' : 'Account'
  const warning = account.pending || account.status.includes('unavailable')
  return (
    <>
      <button
        className="accountButton"
        aria-label={account.user ? 'Account and sync' : guestLabel}
        onClick={() => show(true)}
      >
        {picture ? (
          <img className="navPicture" alt="" src={picture} />
        ) : account.user ? (
          warning ? (
            <CloudOff size={18} />
          ) : (
            <Cloud size={18} />
          )
        ) : (
          <CircleUserRound size={18} />
        )}
        <span>{account.user ? (warning ? 'Review sync' : 'Account') : guestLabel}</span>
      </button>
      {!open && account.user && !account.recovery && !account.pending && account.progressLoaded && (
        <WelcomeTheme />
      )}
      {open && (
        <Modal
          title={account.user ? 'Your account' : 'ByteTrail account'}
          close={() => {
            account.dismissNotice()
            show(false)
          }}
        >
          {!account.recovery && <ProfilePicture current={picture} />}
          {!account.recovery && (
            <div className="summaryToggle">
              <button aria-expanded={summary} onClick={() => expand(!summary)}>
                {account.user ? 'My progress' : 'Guest progress'} {summary ? '−' : '+'}
              </button>
              {summary && (
                <Suspense fallback={<p>Loading progress…</p>}>
                  <ProgressSummary courses={courses} />
                </Suspense>
              )}
            </div>
          )}
          {!account.recovery && <PetSettingsLink courses={courses} />}
          <Panel close={() => show(false)} />
        </Modal>
      )}
    </>
  )
}
function Panel({ close }: { close: () => void }) {
  const { client, user, pending } = account
  const [mode, setMode] = useState(account.recovery ? 'reset' : 'login')
  const [message, say] = useState(account.notice)
  const [busy, setBusy] = useState(false)
  const [preview, review] = useState(false)
  async function run(fn: () => Promise<void>) {
    setBusy(true)
    say('')
    try {
      await fn()
    } catch (e) {
      say(e instanceof Error ? e.message : 'Could not complete this action. Please retry.')
    } finally {
      setBusy(false)
    }
  }
  if (!client)
    return (
      <div className="auth">
        <p>
          Sign-in is unavailable on this installation. You can learn and practice as a guest. Your
          work stays in this browser.
        </p>
        <BackupPanel />
        <button className="primary" onClick={close}>
          Continue as guest
        </button>
      </div>
    )
  const auth = client.auth
  const reset = mode === 'reset',
    register = mode === 'register',
    forgot = mode === 'forgot'
  const guest = user && preview ? account.guestRecords() : {}
  const merged = combine(account.localRecords(), pending?.records ?? guest)
  const action = reset
    ? 'Update password'
    : forgot
      ? 'Send reset link'
      : register
        ? 'Create account'
        : 'Sign in'
  return (
    <div className="auth">
      {user && !reset ? (
        <>
          <small>PROFILE</small>
          <Username />
          <strong>{user.email}</strong>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const name = String(new FormData(e.currentTarget).get('name')).trim()
              void run(async () => {
                if (!name) throw Error('Enter a display name.')
                const { error } = await auth.updateUser({ data: { display_name: name } })
                if (error) throw error
                say('Profile saved.')
              })
            }}
          >
            <label>
              Display name
              <input
                name="name"
                maxLength={60}
                required
                defaultValue={user.user_metadata.display_name || user.user_metadata.full_name || ''}
              />
            </label>
            <button disabled={busy} className="secondary">
              Save profile
            </button>
          </form>
          <small>CLOUD PROGRESS</small>
          <strong role="status">{account.status}</strong>
          {pending || preview ? (
            <div className="merge">
              <p>
                {pending ? 'Newer cloud copy' : 'Guest work in this browser'} · {merged.added}{' '}
                additional records and {merged.conflicts} differences. Backend lesson completions
                are combined. Choose which copy wins for matching records. Export a backup first.
                This will reload the page.
              </p>
              {pending ? (
                <button
                  className="secondary"
                  onClick={() => {
                    const a = document.createElement('a')
                    a.href = URL.createObjectURL(
                      new Blob(
                        [JSON.stringify({ format: 'ByteTrail-1', records: pending.records })],
                        { type: 'application/json' },
                      ),
                    )
                    a.download = 'ByteTrail-cloud.json'
                    a.click()
                    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
                  }}
                >
                  Download cloud copy
                </button>
              ) : (
                <p>Guest records stay on this device. Only import your own work.</p>
              )}
              <button
                className="primary"
                onClick={() =>
                  void run(async () =>
                    pending ? account.resolveConflict(false) : account.importGuest(false),
                  )
                }
              >
                {pending ? 'Prefer cloud' : 'Import · prefer account'}
              </button>
              <button
                className="secondary"
                onClick={() =>
                  void run(async () =>
                    pending ? account.resolveConflict(true) : account.importGuest(true),
                  )
                }
              >
                {pending ? 'Prefer this device' : 'Import · prefer guest'}
              </button>
              {!pending && <button onClick={() => review(false)}>Cancel</button>}
            </div>
          ) : (
            <div className="authRow">
              <button
                className="secondary"
                disabled={busy}
                onClick={() => void run(() => account.sync())}
              >
                Sync now
              </button>
              <button className="secondary" onClick={() => review(true)}>
                Review guest progress
              </button>
            </div>
          )}
          <BackupPanel />
          <p>
            Sign out to return to guest mode. A separate copy of this account’s work stays in this
            browser, including any pending changes.
          </p>
          <button
            className="secondary"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await account.sync()
                const { error } = await auth.signOut({ scope: 'local' })
                if (error) throw error
                location.reload()
              })
            }
          >
            Sign out
          </button>
        </>
      ) : (
        <>
          {mode === 'login' && (
            <>
              <p>
                Save your learning progress, drafts and practice notes across devices. Guest work
                stays separate until you import it.
              </p>
              {(['google', 'github'] as const).map((provider) => (
                <button
                  key={provider}
                  className="secondary"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      const { error } = await auth.signInWithOAuth({
                        provider,
                        options: { redirectTo: account.redirect() },
                      })
                      if (error) throw error
                    })
                  }
                >
                  Continue with {provider === 'github' ? 'GitHub' : 'Google'}
                </button>
              ))}
              <small>OR USE EMAIL</small>
            </>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const fields = new FormData(e.currentTarget),
                email = String(fields.get('email') ?? '').trim(),
                password = String(fields.get('password') ?? '')
              void run(async () => {
                if (reset) {
                  const { error } = await auth.updateUser({ password })
                  if (error) throw error
                  account.finishRecovery()
                  setMode('login')
                  say('Password updated.')
                  return
                }
                if (forgot) {
                  const { error } = await auth.resetPasswordForEmail(email, {
                    redirectTo: account.redirect(true),
                  })
                  if (error) throw error
                  say('If this account exists, open the reset link in this browser.')
                  return
                }
                const result = register
                  ? await auth.signUp({
                      email,
                      password,
                      options: { emailRedirectTo: account.redirect() },
                    })
                  : await auth.signInWithPassword({ email, password })
                if (result.error) throw result.error
                if (result.data.session) location.reload()
                else say('Check your email and open the confirmation link in this browser.')
              })
            }}
          >
            {!reset && (
              <label>
                Email
                <input name="email" type="email" autoComplete="email" required />
              </label>
            )}
            {!forgot && (
              <label>
                {reset ? 'New password' : 'Password'}
                <input
                  type="password"
                  name="password"
                  minLength={register || reset ? 8 : 1}
                  autoComplete={register || reset ? 'new-password' : 'current-password'}
                  required
                />
              </label>
            )}
            <button disabled={busy} className="primary">
              {busy ? 'Please wait…' : action}
            </button>
          </form>
          {!reset && (
            <div className="authRow">
              <button
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login')
                  say('')
                }}
              >
                {mode === 'login' ? 'Create account' : 'Back to sign in'}
              </button>
              {mode === 'login' && (
                <button
                  onClick={() => {
                    setMode('forgot')
                    say('')
                  }}
                >
                  Forgot password?
                </button>
              )}
            </div>
          )}
        </>
      )}
      {message && <div role="status">{message}</div>}
    </div>
  )
}
