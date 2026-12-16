import { lazy, Suspense, useMemo, useState } from 'react'
import { formatDay } from '../data/dates'
import { nameArea, nameSpot } from '../data/db'
import type { DayKey } from '../data/types'
import type { MapWindow } from '../map/DataMap'
import type { Model } from '../model'
import { mapBubbles, type Bubble, type Layer } from '../stats/mapData'
import { NameForm } from '../ui/NameForm'
import { Card } from '../ui/parts'

const DataMap = lazy(() => import('../map/DataMap'))
const MOST_CIRCLES = 40
const MOST_ROWS = 12

const LAYERS: Record<Layer, { name: string; title: string; color: string; note: string; empty: string }> = {
  time: { name: 'Time', title: 'Where you spent days', color: 'var(--places)', note: 'Days with at least one save there.', empty: 'No places in this period.' },
  steps: { name: 'Steps', title: 'Where you walk most', color: 'var(--steps)', note: 'The middle value for days spent mostly there. Steps are known per day, so this always shows whole areas.', empty: 'No days with both steps and places in this period.' },
  screen: { name: 'Screen', title: 'Where you use your phone', color: 'var(--screen)', note: 'The average for days you were there.', empty: 'No screen time with places in this period. For single places, save screen time hour by hour.' },
  photos: { name: 'Photos', title: 'Where you took photos', color: 'var(--photos)', note: 'Photos that have a location.', empty: 'No photo locations in this period.' },
}

const dayCount = (b: Bubble) => `${b.days} ${b.days === 1 ? 'day' : 'days'}`

export function MapScreen({ model, onDay }: { model: Model; onDay: (day: DayKey) => void }) {
  const [layer, setLayer] = useState<Layer>('time')
  const [seen, setSeen] = useState<MapWindow>()
  const [pick, setPick] = useState<Pick<Bubble, 'id' | 'kind'>>()
  const [focus, setFocus] = useState<{ lat: number; lon: number }>()
  const [naming, setNaming] = useState(false)

  const close = seen?.close ?? false
  const areas = useMemo(() => mapBubbles(model, 'time', false), [model])
  const all = useMemo(() => mapBubbles(model, layer, close), [model, layer, close])
  // Single places are limited to what is on screen, so a city's own places are never crowded out by others.
  const bubbles = useMemo(() => all.filter(b => b.kind === 'area' || !seen || (b.lon >= seen.west && b.lon <= seen.east && b.lat >= seen.south && b.lat <= seen.north)).slice(0, MOST_CIRCLES), [all, seen])
  // Looked up apart from the circles, because a chosen area stays open while the map zooms in to single places.
  const chosen = useMemo(() => pick && mapBubbles(model, layer, pick.kind === 'spot').find(b => b.id === pick.id), [model, layer, pick])
  const about = LAYERS[layer]

  const choose = (bubble: Bubble) => {
    setPick({ id: bubble.id, kind: bubble.kind })
    setNaming(false)
  }

  return (
    <>
      <div className="range layers" role="group" aria-label="Show on the map">
        {(Object.keys(LAYERS) as Layer[]).map(l => (
          <button key={l} aria-pressed={layer === l} onClick={() => setLayer(l)}><i style={{ background: LAYERS[l].color }} />{LAYERS[l].name}</button>
        ))}
      </div>

      <section className="card" aria-label="Map">
        <Suspense fallback={<div className="map tall"><p className="map-message">Opening the map…</p></div>}>
          <DataMap bubbles={bubbles} areas={areas} color={about.color} chosen={chosen?.id} focus={focus} onChoose={choose} onMove={setSeen} />
        </Suspense>
        {chosen ? (
          <div className="place-card">
            <div className="split">
              <div>
                <h2>{chosen.name}</h2>
                <p className="small">{chosen.shown}{layer !== 'time' && `, over ${dayCount(chosen)}`}{chosen.few && ', too few to rely on'}</p>
              </div>
              {!model.data.isSample && !naming && <button className="text-button" onClick={() => setNaming(true)}>{chosen.named ? 'Rename' : 'Name it'}</button>}
            </div>
            {naming && <NameForm current={chosen.named ? chosen.name : ''} onSave={name => (chosen.kind === 'area' ? nameArea : nameSpot)(chosen, name)} onDone={() => setNaming(false)} />}
            <button className="button wide" onClick={() => onDay(chosen.lastDay)}>Replay {formatDay(chosen.lastDay, { day: 'numeric', month: 'long', year: 'numeric' })}</button>
          </div>
        ) : (
          <p className="card-note">{bubbles.length ? `${close || layer === 'steps' ? 'Tap a circle for details.' : 'Tap a circle for details, or zoom in on a city for single places.'}` : all.length ? 'Nothing here. Move the map or zoom out.' : about.empty}</p>
        )}
      </section>

      {bubbles.length > 0 && (
        <Card title={about.title} note={about.note}>
          <ul className="list">
            {bubbles.slice(0, MOST_ROWS).map(b => (
              <li key={b.id}>
                <button className="plain-row split" onClick={() => { choose(b); setFocus({ lat: b.lat, lon: b.lon }); scrollTo({ top: 0, behavior: 'smooth' }) }}>
                  <span>{b.name}{b.few && <small className="small">{dayCount(b)}, too few to rely on</small>}</span><b>{b.shown}</b>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  )
}
