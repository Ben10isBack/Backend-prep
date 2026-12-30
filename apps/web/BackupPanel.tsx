import { progressStorage } from './learnerStorage.ts'
import { useState } from 'react'
import { exportProgress, parseProgress, restoreProgress } from './backup'
export function BackupPanel() {
  const [selected, set] = useState<{ raw: string; count: number }>()
  const [status, notify] = useState('')
  return (
    <details className="backupPanel">
      <summary>Progress backup</summary>
      <p>
        Save Learn, Practice and SQL progress, notes, code, bookmarks and history as a private JSON
        file. Profile pictures, timed sessions and unsaved changes are excluded.
      </p>
      <button
        className="secondary"
        onClick={() => {
          try {
            const link = document.createElement('a')
            const raw = exportProgress(progressStorage())
            if (!Object.keys(JSON.parse(raw).records).length) {
              notify('No saved progress yet.')
              return
            }
            const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
            link.href = url
            link.download = 'ByteTrail-' + new Date().toISOString().slice(0, 10) + '.json'
            link.click()
            setTimeout(() => URL.revokeObjectURL(url), 30000)
          } catch {
            notify('Cannot read browser storage.')
          }
        }}
      >
        Export progress
      </button>
      <label>
        Import backup
        <input
          aria-label="Import backup"
          type="file"
          accept=".json"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            set(undefined)
            notify('')
            if (!f) return
            try {
              if (f.size > 32 * 1024 * 1024) throw Error()
              const raw = await f.text()
              set({ raw, count: Object.keys(parseProgress(raw)).length })
            } catch {
              notify('Choose a valid, nonempty ByteTrail backup under 32 MB.')
            }
          }}
        />
      </label>
      {selected && (
        <>
          <p>
            Restore {selected.count} records? Matching records will be overwritten, including newer
            work. Other records stay unchanged. Export first if you want a copy.
          </p>
          <button
            className="primary"
            onClick={() => {
              try {
                restoreProgress(progressStorage(), selected.raw)
                location.reload()
              } catch {
                notify('Restore failed. Check available browser storage.')
              }
            }}
          >
            Restore and reload
          </button>
        </>
      )}
      <span role="status">{status}</span>
    </details>
  )
}
