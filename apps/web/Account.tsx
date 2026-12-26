import { useEffect, useState } from 'react'
import { CircleUserRound, Cloud, CloudOff } from 'lucide-react'
import { Modal } from './Modal'
import * as account from './accounts'
import { combine } from './learnerStorage'
import { BackupPanel } from './BackupPanel'
import './account.css'

export function Account() {
  const [open, show] = useState(!!account.notice)
  const [, refresh] = useState(0)
  useEffect(() => {
    const update = () => refresh((n) => n + 1)
    window.addEventListener('account-change', update)
    return () => window.removeEventListener('account-change', update)
  }, [])
  const warning = account.pending || account.status.includes('unavailable')
  return (
    <>
      <button
        className="accountButton"
        aria-label={account.user ? 'Account and sync' : 'Sign in'}
        onClick={() => show(true)}
      >
        {account.user ? (
          warning ? (
            <CloudOff size={18} />
          ) : (
            <Cloud size={18} />
          )
        ) : (
          <CircleUserRound size={18} />
        )}
        <span>{account.user ? (warning ? 'Review sync' : 'Account') : 'Sign in'}</span>
      </button>
      {open && (
        <Modal
          title={account.user ? 'Your account' : 'ByteTrail account'}
          close={() => {
            account.dismissNotice()
            show(false)
          }}
        >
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
