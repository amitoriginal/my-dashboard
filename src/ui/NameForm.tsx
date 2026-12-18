import { useState, type FormEvent } from 'react'
import { KIND_NAMES, KINDS, NAME_LENGTH, NOTE_LENGTH } from '../data/entries'
import type { PlaceKind } from '../data/types'
import { Select } from './parts'

const KIND_OPTIONS: [string, string][] = [['', 'None'], ...KINDS.map((k): [string, string] => [k, KIND_NAMES[k]])]

/**
 * A name, and for a single place also what kind of place it is. An empty name changes nothing, but a kind alone is
 * enough: the place is then called by its kind.
 */
export function NameForm({ current, currentKind, withKind = false, placeholder = 'Home, work, gym…', label = 'Name', onSave, onDone }: {
  current: string
  currentKind?: PlaceKind
  withKind?: boolean
  placeholder?: string
  label?: string
  onSave: (name: string, kind?: PlaceKind) => Promise<void>
  onDone: () => void
}) {
  const [kind, setKind] = useState<PlaceKind | ''>(currentKind ?? '')
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const typed = String(new FormData(event.currentTarget).get('name') ?? '').trim()
    const name = typed || (kind ? KIND_NAMES[kind] : '')
    if (name) await onSave(name, kind || undefined)
    onDone()
  }
  return (
    <form className="name-form" onSubmit={save}>
      <div className="name-row">
        <input name="name" defaultValue={current} placeholder={placeholder} aria-label={label} maxLength={NAME_LENGTH} autoFocus />
        <button className="button">Save</button>
      </div>
      {withKind && (
        <div className="split">
          <span className="small">Kind of place</span>
          <Select label="Kind of place" options={KIND_OPTIONS} value={kind} onChange={v => setKind(v as PlaceKind | '')} />
        </div>
      )}
    </form>
  )
}

/** A few lines about a day. Saving an empty note removes it. */
export function NoteForm({ current, onSave, onDone }: { current: string; onSave: (note: string) => Promise<void>; onDone: () => void }) {
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await onSave(String(new FormData(event.currentTarget).get('note') ?? ''))
    onDone()
  }
  return (
    <form className="note-form" onSubmit={save}>
      <textarea name="note" defaultValue={current} placeholder="What made this day different?" aria-label="Note" maxLength={NOTE_LENGTH} rows={3} autoFocus />
      <div className="note-buttons">
        <button type="button" className="text-button" onClick={onDone}>Cancel</button>
        <button className="button">Save</button>
      </div>
    </form>
  )
}
