import { useState, type ReactNode } from 'react'
import type { Range } from '../stats/daily'
import { formatPercent } from './format'
import { LensRow } from './LensRow'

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
        <div className="table-wrap" role="region" aria-label={`${title}, as a table`} tabIndex={0}>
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

export const RANGES: [Range, string][] = [[30, '30 days'], [90, '90 days'], [365, '1 year'], ['all', 'All time']]

/** A row of choices where one is always selected. */
export function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: Record<T, ReactNode>; value: T; onChange: (v: T) => void }) {
  return <LensRow className="range" label={label} items={(Object.keys(options) as T[]).map(key => ({ key, content: options[key] }))} value={value} onChange={onChange} />
}

/** Points down, for something that opens. `to` turns it sideways, for something that moves. */
export const Chevron = ({ to }: { to?: 'left' | 'right' }) => (
  <svg width={to ? 20 : 12} height={to ? 20 : 12} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={to ? 1.5 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={to === 'left' ? 'M7.500 2.500 4 6l3.500 3.500' : to === 'right' ? 'M4.500 2.500 8 6l-3.500 3.500' : 'M2.500 4.500 6 8l3.500-3.500'} /></svg>
)

/** One value that opens the phone's own menu. For a setting, where a row of tabs would look like more screens. */
export function Select({ label, options, value, onChange, floating }: { label: string; options: [string, string][]; value: string; onChange: (v: string) => void; floating?: boolean }) {
  return (
    <span className={floating ? 'select glass' : 'select'}>
      <select aria-label={label} value={value} onChange={e => onChange(e.target.value)}>
        {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
      <Chevron />
    </span>
  )
}

export function RangePicker({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  const options = RANGES.map(([range, name]): [string, string] => [String(range), name])
  return <Select floating label="Period" options={options} value={String(value)} onChange={v => onChange(RANGES.find(([range]) => String(range) === v)![0])} />
}

/**
 * An iPhone's own switch where the browser has it, with the glass knob and the small tap it gives in the finger.
 * Elsewhere one is drawn that looks alike.
 */
export function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="switch">
      <span>{label}</span>
      <input type="checkbox" role="switch" {...{ switch: '' }} checked={checked} onChange={e => onChange(e.target.checked)} />
    </label>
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

export const TRENDS_PARTS = { overview: 'Overview', movement: 'Movement', screen: 'Screen time' }
export type TrendsPart = keyof typeof TRENDS_PARTS

export function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <LensRow
      isNavigation
      className="tabs glass"
      label="Screens"
      value={tab}
      onChange={onChange}
      items={(Object.keys(ICONS) as Tab[]).map(key => ({
        key,
        content: (
          <>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={tab === key ? 2.2 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={ICONS[key]} />
            </svg>
            {TAB_NAMES[key]}
          </>
        ),
      }))}
    />
  )
}
