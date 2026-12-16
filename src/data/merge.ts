import type { CalendarEvent, DayRecord } from './types'

const FIELDS = ['steps', 'distanceKm', 'floors'] as const

/**
 * Combines day totals from many saves. The newest file is not always the most complete one for a day,
 * because a save can be cut off partway. Daily totals only ever grow, so the highest value is the full one.
 * A day stays in progress until a save made on a later day includes it.
 */
export function mergeDays(...lists: DayRecord[][]): DayRecord[] {
  const byDay = new Map<string, DayRecord>()
  for (const record of lists.flat()) {
    const earlier = byDay.get(record.date)
    const merged: DayRecord = { ...earlier, date: record.date }
    if (record.inProgress && (!earlier || earlier.inProgress)) merged.inProgress = true
    else delete merged.inProgress
    for (const field of FIELDS) {
      const value = record[field]
      if (value !== undefined) merged[field] = Math.max(merged[field] ?? 0, value)
    }
    byDay.set(record.date, merged)
  }
  return [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date))
}

/**
 * Combines calendar files that overlap. For each day the newest file decides, so a meeting that was moved or
 * deleted disappears, also when nothing else is left on that day. The oldest day in a file is cut off at the time of saving, so it can only add events.
 */
export function mergeEvents(stored: CalendarEvent[], files: CalendarEvent[][]): CalendarEvent[] {
  const byDay = new Map<string, { savedAt: string; events: Map<string, CalendarEvent> }>()
  const addAll = (day: string, savedAt: string, events: CalendarEvent[]) => {
    const known = byDay.get(day) ?? { savedAt, events: new Map<string, CalendarEvent>() }
    events.forEach(e => known.events.set(e.key, e))
    byDay.set(day, known)
  }
  for (const e of stored) addAll(e.day, e.savedAt, [e])

  const moment = (savedAt: string) => Date.parse(savedAt) || 0
  for (const file of [...files].sort((a, b) => moment(a[0].savedAt) - moment(b[0].savedAt))) {
    const { savedAt } = file[0]
    const days = Map.groupBy(file, e => e.day)
    const firstDay = [...days.keys()].sort()[0]
    const oldest = days.size >= 3 ? firstDay : undefined
    for (const [day, known] of byDay) {
      const covered = day > firstDay && day <= savedAt.slice(0, 10)
      if (covered && !days.has(day) && moment(savedAt) >= moment(known.savedAt)) byDay.delete(day)
    }
    for (const [day, events] of days) {
      const known = byDay.get(day)
      if (known && moment(savedAt) < moment(known.savedAt)) continue
      if (day !== oldest) byDay.delete(day)
      addAll(day, savedAt, events)
      byDay.get(day)!.savedAt = savedAt
    }
  }
  return [...byDay.values()].flatMap(d => [...d.events.values()])
}
