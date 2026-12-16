import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { addDays, formatDay, weekStart } from '../data/dates'
import type { DayKey } from '../data/types'
import { formatCount } from '../ui/format'

const LEVELS = [2500, 5000, 7500, 10000]
const LEVEL_NAMES = ['under 2,500', 'to 5,000', 'to 7,500', 'to 10,000', 'more']
const levelOf = (steps: number) => 1 + LEVELS.filter(limit => steps >= limit).length

/** One square per day for the last year, darker (or brighter, in dark mode) for more steps. */
export function YearGrid({ steps, lastDay, placeOf }: { steps: Map<DayKey, number>; lastDay: DayKey; placeOf: (day: DayKey) => string | undefined }) {
  const [picked, setPicked] = useState<DayKey>()
  const scroller = useRef<HTMLDivElement>(null)
  const first = weekStart(addDays(lastDay, -364))
  // Falls back to the newest day, also when loading new files moves the picked one out of view.
  const chosen = picked && picked >= first && picked <= lastDay ? picked : lastDay

  // Starts at the newest week. Older ones are a swipe away.
  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth
  }, [lastDay])

  const weeks: DayKey[] = []
  for (let d = first; d <= lastDay; d = addDays(d, 7)) weeks.push(d)

  const choose = (event: MouseEvent) => {
    const day = (event.target as HTMLElement).dataset.day
    if (day) setPicked(day)
  }

  const value = steps.get(chosen)
  const place = placeOf(chosen)
  return (
    <>
      <div className="heat-scroll" ref={scroller}>
        <div className="heat" onClick={choose} role="group" aria-label="Steps for each day of the last year">
          {weeks.map((week, i) => {
            const startsMonth = i === 0 || week.slice(0, 7) !== weeks[i - 1].slice(0, 7)
            return [
              <span key={`month-${week}`} className="heat-month">{startsMonth && i < weeks.length - 1 ? formatDay(week, { month: 'short' }) : ''}</span>,
              ...Array.from({ length: 7 }, (_, k) => {
                const day = addDays(week, k)
                if (day > lastDay) return <span key={day} />
                const count = steps.get(day)
                return (
                  <button
                    key={day}
                    data-day={day}
                    tabIndex={-1}
                    className={`${count === undefined ? 'none' : `level-${levelOf(count)}`}${day === chosen ? ' chosen' : ''}`}
                    aria-label={`${formatDay(day)}: ${count === undefined ? 'no data' : `${formatCount(count)} steps`}`}
                  />
                )
              }),
            ]
          })}
        </div>
      </div>
      <div className="heat-key" aria-hidden="true">
        {LEVEL_NAMES.map((name, i) => <span key={name}><i className={`level-${i + 1}`} />{name}</span>)}
      </div>
      <p className="readout" aria-live="polite">
        <b>{value === undefined ? 'No data' : `${formatCount(value)} steps`}</b>
        {' '}on {formatDay(chosen, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}{place ? `, in ${place}` : ''}
      </p>
    </>
  )
}
