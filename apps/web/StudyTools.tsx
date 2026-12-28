import { useState } from 'react'
import { Bookmark, NotebookPen } from 'lucide-react'
import { progressStorage } from './learnerStorage'

function read(id: string, name: string) {
  try {
    return JSON.parse(progressStorage().getItem('bytetrail.' + id + '.' + name) ?? 'null')
  } catch {
    return null
  }
}
export function savedWork(id: string) {
  const note = read(id, 'note')
  return { star: read(id, 'star') === true, note: typeof note === 'string' ? note : '' }
}
export function StudyTools({ id }: { id: string }) {
  const [saved, set] = useState(() => savedWork(id))
  const [open, toggle] = useState(false)
  function update(name: 'note' | 'star', value: string | boolean) {
    set({ ...saved, [name]: value })
    try {
      progressStorage().setItem('bytetrail.' + id + '.' + name, JSON.stringify(value))
    } catch {
      window.dispatchEvent(new Event('storage-error'))
    }
  }
  return (
    <div className="studyTools">
      <button aria-pressed={saved.star} onClick={() => update('star', !saved.star)}>
        <Bookmark size={15} fill={saved.star ? 'currentColor' : 'none'} />
        {saved.star ? 'Bookmarked' : 'Bookmark'}
      </button>
      <button aria-expanded={open} onClick={() => toggle(!open)}>
        <NotebookPen size={15} />
        {saved.note ? 'My notes' : 'Add note'}
      </button>
      {open && (
        <textarea
          aria-label="My notes"
          rows={4}
          maxLength={8000}
          placeholder="What do you want to remember?"
          value={saved.note}
          onChange={(e) => update('note', e.target.value)}
        />
      )}
    </div>
  )
}
