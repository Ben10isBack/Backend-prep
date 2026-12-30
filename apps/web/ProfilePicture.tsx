import { useRef, useState } from 'react'
import { Camera, Check, UserRound } from 'lucide-react'
import { progressStorage, owner } from './learnerStorage'
import { pictureKey, pictureTypes, preparePicture, validPicture } from './pictureData'

export function readPicture() {
  try {
    const data = JSON.parse(progressStorage().getItem(pictureKey) ?? 'null')
    return validPicture(data) ? data : undefined
  } catch {
    return undefined
  }
}
export function ProfilePicture({ current }: { current?: string }) {
  const picker = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<string | null>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const shown = pending === undefined ? current : pending

  async function choose(file: File) {
    setBusy(true)
    setNotice('')
    setError('')
    setPending(undefined)
    try {
      setPending(await preparePicture(file))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Choose another picture.')
    } finally {
      setBusy(false)
    }
  }
  function apply() {
    if (pending === undefined) return
    try {
      // Keep an explicit removal for accounts so concurrent merges respect the deletion.
      if (!owner && pending === null) progressStorage().removeItem(pictureKey)
      else progressStorage().setItem(pictureKey, JSON.stringify(pending))
      setNotice(pending === null ? 'Picture removed.' : 'Picture saved.')
      setPending(undefined)
      setError('')
      window.dispatchEvent(new Event('account-change'))
    } catch {
      setError('Could not save your picture. Free up browser storage and retry.')
    }
  }
  return (
    <section aria-label="Profile picture" className="profilePicture">
      <div className="pictureFrame">
        {shown ? (
          <img src={shown} alt={pending ? 'New profile picture preview' : 'Profile picture'} />
        ) : (
          <UserRound size={34} aria-hidden />
        )}
      </div>
      <div className="pictureInfo">
        <h3>Profile picture</h3>
        <small>
          {pending === null
            ? 'Remove your picture?'
            : pending
              ? owner
                ? 'Square crop · syncs with your account'
                : 'Square crop · saved in this browser only'
              : 'JPG, PNG or WebP · up to 2 MB'}
        </small>
        <input
          hidden
          type="file"
          aria-label="Choose profile picture"
          ref={picker}
          accept={pictureTypes.join(',')}
          disabled={busy}
          onChange={(e) => {
            const file = e.currentTarget.files?.[0]
            e.currentTarget.value = ''
            if (file) void choose(file)
          }}
        />
        <div className="pictureButtons">
          {pending !== undefined ? (
            <>
              <button type="button" className="pictureSave" onClick={apply}>
                <Check size={14} />
                {pending === null ? 'Remove picture' : 'Save picture'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPending(undefined)
                  setError('')
                }}
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="pictureSave"
                disabled={busy}
                onClick={() => picker.current?.click()}
              >
                <Camera size={15} />
                {busy ? 'Preparing…' : current ? 'Change picture' : 'Upload picture'}
              </button>
              {current && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setPending(null)
                    setNotice('')
                    setError('')
                  }}
                >
                  Remove
                </button>
              )}
            </>
          )}
        </div>
      </div>
      {error ? <div role="alert">{error}</div> : notice ? <div role="status">{notice}</div> : null}
    </section>
  )
}
