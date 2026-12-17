import { useLiveQuery } from 'dexie-react-hooks'
import { addDays, formatDay } from '../data/dates'
import { db, deleteEverything } from '../data/db'
import { setSetting, useSetting } from '../data/settings'
import { STREETS_NOTE } from '../map/MapFrame'
import type { Model } from '../model'
import type { FileLoader } from '../ui/loader'
import { Card, Switch } from '../ui/parts'

const DAYS = 30

function Coverage({ model }: { model: Model }) {
  const { lastDay, steps, screen, data } = model
  const days = Array.from({ length: DAYS }, (_, i) => addDays(lastDay, i - DAYS + 1))
  const rows = [
    { name: 'Steps', color: 'var(--steps)', has: new Set(steps.map(d => d.date)) },
    { name: 'Places', color: 'var(--places)', has: new Set(data.points.map(p => p.day)) },
    { name: 'Screen time', color: 'var(--screen)', has: new Set(screen.map(d => d.date)) },
  ]
  return (
    <div className="coverage">
      {rows.map(row => {
        const count = days.filter(d => row.has.has(d)).length
        return (
          <div key={row.name}>
            <div className="split"><span>{row.name}</span><span className="small">{count === DAYS ? 'complete' : `${DAYS - count} ${DAYS - count === 1 ? 'day' : 'days'} missing`}</span></div>
            <div className="cells" role="img" aria-label={`${row.name}: ${count} of ${DAYS} days`}>
              {days.map(d => <i key={d} title={formatDay(d)} className={row.has.has(d) ? 'has' : undefined} style={row.has.has(d) ? { background: row.color } : undefined} />)}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function DataScreen({ model, loader, onSetup }: { model: Model; loader: FileLoader; onSetup: () => void }) {
  const files = useLiveQuery(() => db.files.orderBy('name').reverse().toArray(), [])
  const withProblems = files?.filter(f => f.problems.length) ?? []
  const reading = loader.state.status === 'reading'
  const streets = useSetting('streets')
  const solid = useSetting('solid')

  const remove = async () => {
    if (confirm('Delete all loaded data from this device? Your files in iCloud Drive stay as they are.')) await deleteEverything()
  }

  return (
    <>
      <Card title="Load your files" note="Files are read on this device and never uploaded. Loading again only adds what is new.">
        <div className="stack">
          <button className="button main" onClick={loader.pickFolder} disabled={reading}>Load Dashboard folder</button>
          <button className="button" onClick={loader.pickFiles} disabled={reading}>Choose files instead</button>
        </div>
      </Card>

      <Card title="Save data from your iPhone">
        <p className="small">Five shortcuts save your places, steps, screen time, photo locations and calendar to iCloud Drive by themselves.</p>
        <div className="stack"><button className="button" onClick={onSetup}>Show me how</button></div>
      </Card>

      <Card title="Last 30 days" note={`Up to ${formatDay(model.lastDay, { weekday: 'long', day: 'numeric', month: 'long' })}, the last full day.`}>
        <Coverage model={model} />
      </Card>

      {withProblems.length > 0 && (
        <Card title="Files with a problem">
          <ul className="list">
            {withProblems.map(f => <li key={f.name}><h3>{f.name}</h3>{f.problems.map(text => <p key={text} className="small">{text}</p>)}</li>)}
          </ul>
        </Card>
      )}

      {files && files.length > 0 && (
        <section className="card">
          <details>
            <summary>{files.length} loaded {files.length === 1 ? 'file' : 'files'}</summary>
            <div className="table-wrap">
              <table>
                <thead><tr><th scope="col">File</th><th scope="col">Found</th></tr></thead>
                <tbody>{files.map(f => <tr key={f.name}><td>{f.name}</td><td>{f.found}</td></tr>)}</tbody>
              </table>
            </div>
          </details>
        </section>
      )}

      <Card title="Street map">
        <Switch label="Show streets on maps" checked={streets ?? false} onChange={on => setSetting('streets', on)} />
        <p className="card-note">{STREETS_NOTE} While this is off, nothing is sent.</p>
      </Card>

      <Card title="Look" note="For anyone who uses Reduce Transparency. Safari does not tell this app about that setting.">
        <Switch label="Solid bars instead of glass" checked={solid ?? false} onChange={on => setSetting('solid', on)} />
      </Card>

      <Card title="Privacy" note="Country outlines: Natural Earth.">
        <p className="small">Your data is stored only in this browser. The published app also carries a rule that blocks connections to every other website except the street map, which is only used while its switch is on.</p>
        {!model.data.isSample && <div className="stack"><button className="button danger" onClick={remove}>Delete all loaded data</button></div>}
      </Card>
    </>
  )
}
