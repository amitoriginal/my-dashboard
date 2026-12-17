import { formatDay } from '../data/dates'
import type { DayKey } from '../data/types'

/**
 * The day chosen in a chart, with a button to open it. Opening is a step of its own, because bars are narrower than
 * a fingertip and the first touch often lands on a neighbor. It keeps its height, so nothing jumps while choosing.
 */
export function DayReadout({ day, value, place, onOpen }: { day?: DayKey; value?: string; place?: string; onOpen: (day: DayKey) => void }) {
  return (
    <div className="readout day-readout">
      {day ? (
        <>
          <p aria-live="polite">
            <b>{value ?? 'No data'}</b>
            <span className="small">{formatDay(day, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}{place ? `, ${place}` : ''}</span>
          </p>
          <button className="button" onClick={() => onOpen(day)}>Open day</button>
        </>
      ) : <p className="small">Tap a bar to see its day.</p>}
    </div>
  )
}
