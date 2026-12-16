import type { FormEvent } from 'react'

export function NameForm({ current, onSave, onDone }: { current: string; onSave: (name: string) => Promise<void>; onDone: () => void }) {
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name') ?? '').trim()
    if (name) await onSave(name)
    onDone()
  }
  return (
    <form className="name-form" onSubmit={save}>
      <input name="name" defaultValue={current} placeholder="Home, work, gym…" aria-label="Name" maxLength={60} autoFocus />
      <button className="button">Save</button>
    </form>
  )
}
