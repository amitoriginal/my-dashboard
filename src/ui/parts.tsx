import { useState, type ReactNode } from 'react'
import type { Range } from '../stats/daily'
import { formatPercent } from './format'

export interface TableData { head: string[]; rows: string[][] }

/** A card with a chart. Every chart can also be read as a table. */
export function Card({ title, table, note, children }: { title: string; table?: TableData; note?: ReactNode; children: ReactNode }) {
  const [asTable, setAsTable] = useState(false)
  return (
    <section className="card">
      <div className="card-head">
        <h2>{title}</h2>
        {table && (
          <button className="text-button" onClick={() => setAsTable(v => !v)}>{asTable ? 'Show chart' : 'Show table'}</button>
        )}
      </div>
      {asTable && table ? (
        <div className="table-wrap">
          <table>
            <thead><tr>{table.head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{table.rows.map((row, i) => <tr key={i}>{row.map((cell, k) => <td key={k}>{cell}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : children}
      {note && <p className="card-note">{note}</p>}
    </section>
  )
}

const RANGES: [Range, string][] = [[30, '30 days'], [90, '90 days'], [365, '1 year'], ['all', 'All']]

/** A row of choices where one is always selected. */
export function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: Record<T, string>; value: T; onChange: (v: T) => void }) {
  return (
    <div className="range" role="group" aria-label={label}>
      {(Object.keys(options) as T[]).map(o => <button key={o} aria-pressed={value === o} onClick={() => onChange(o)}>{options[o]}</button>)}
    </div>
  )
}

export function RangePicker({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  return (
    <div className="range" role="group" aria-label="Period">
      {RANGES.map(([range, label]) => (
        <button key={label} aria-pressed={value === range} onClick={() => onChange(range)}>{label}</button>
      ))}
    </div>
  )
}

/** The change against the period before. Only marked as good where more is clearly better. */
export function Delta({ share, days, moreIsGood = false }: { share?: number; days: number; moreIsGood?: boolean }) {
  if (share === undefined) return <p className="delta">No full {days} days before this to compare with</p>
  const flat = Math.round(share * 100) === 0
  return (
    <p className="delta">
      <b className={share > 0 && !flat && moreIsGood ? 'good' : undefined}>{flat ? 'No change' : `${share > 0 ? '▲' : '▼'} ${formatPercent(share)}`}</b>
      {' '}from the {days} days before
    </p>
  )
}

export function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <dl className="tile">
      <dt>{label}</dt>
      <dd>{value}</dd>
      {note && <dd>{note}</dd>}
    </dl>
  )
}

export interface NamedBar { id: string; name: string; value: number; shown: string; note?: string }

export function NamedBars({ bars, color }: { bars: NamedBar[]; color: string }) {
  const max = Math.max(...bars.map(b => b.value), 1)
  return (
    <ul className="bars">
      {bars.map(bar => (
        <li key={bar.id}>
          <div className="row"><span>{bar.name}</span><b>{bar.shown}</b></div>
          <div className="track" aria-hidden="true"><i style={{ width: `${(bar.value / max) * 100}%`, background: color }} /></div>
          {bar.note && <p className="small">{bar.note}</p>}
        </li>
      ))}
    </ul>
  )
}

export function Empty({ what }: { what: string }) {
  return <p className="small">No {what} in this period. Choose a longer period, or load more files.</p>
}

const ICONS = {
  day: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  map: 'M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.800 7 11 7 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  trends: 'M4 20V10M10 20V4M16 20v-7M22 20V8',
  data: 'M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z',
} as const

export type Tab = keyof typeof ICONS

export const TAB_NAMES: Record<Tab, string> = { day: 'Day', map: 'Map', trends: 'Trends', data: 'Data' }

export function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className="tabs" aria-label="Screens">
      {(Object.keys(ICONS) as Tab[]).map(id => (
        <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => onChange(id)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={tab === id ? 2.2 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={ICONS[id]} />
          </svg>
          {TAB_NAMES[id]}
        </button>
      ))}
    </nav>
  )
}
