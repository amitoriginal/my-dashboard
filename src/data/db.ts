import Dexie, { type Table } from 'dexie'
import { AREA_KM } from '../stats/areas'
import { SPOT_KM } from '../stats/spots'
import { mergeDays } from './merge'
import { distanceKm, fileKind, isNotDownloaded, parseFile } from './parse'
import { mergeEvents } from './merge'
import type { AreaName, CalendarEvent, DayRecord, FileNote, PlacePoint, ScreenRecord } from './types'

const MAX_FILE_BYTES = 40_000_000

class DashboardDb extends Dexie {
  days!: Table<DayRecord, string>
  points!: Table<PlacePoint, string>
  screen!: Table<ScreenRecord, [string, string]>
  files!: Table<FileNote, string>
  events!: Table<CalendarEvent, string>
  areaNames!: Table<AreaName, string>
  spotNames!: Table<AreaName, string>
  meta!: Table<{ key: string; value: string }, string>

  constructor() {
    super('my-dashboard')
    this.version(1).stores({
      days: 'date',
      points: 'key, day',
      screen: '[date+app], date',
      files: 'name',
      areaNames: 'id',
      meta: 'key',
    })
    this.version(2).stores({ events: 'key, day', spotNames: 'id' })
  }
}

export const db = new DashboardDb()

export interface LoadResult {
  filesRead: number
  daysFound: number
  placesAdded: number
  screenDays: number
  eventsFound: number
  ignored: number
  notDownloaded: number
  problems: { name: string; text: string }[]
}

type ReadableFile = Pick<File, 'name' | 'size' | 'text'>

/** Compares moments, not text, because the phone's time zone can change between saves. */
const isLater = (a: string, b: string) => !b || Date.parse(a) > Date.parse(b)

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`

/** Reads every file the person picked and adds it to what is already stored. Nothing leaves the phone. */
export async function loadFiles(files: ReadableFile[]): Promise<LoadResult> {
  const result: LoadResult = { filesRead: 0, daysFound: 0, placesAdded: 0, screenDays: 0, eventsFound: 0, ignored: 0, notDownloaded: 0, problems: [] }
  const days: DayRecord[] = []
  const points = new Map<string, PlacePoint>()
  const screenByDay = new Map<string, ScreenRecord[]>()
  const eventFiles: CalendarEvent[][] = []
  const notes: FileNote[] = []
  let savedAt = ''

  for (const file of files) {
    if (isNotDownloaded(file.name)) {
      result.notDownloaded++
      continue
    }
    if (fileKind(file.name) === 'unknown') {
      result.ignored++
      continue
    }
    const note: FileNote = { name: file.name, kind: fileKind(file.name), found: 'Nothing', problems: [], loadedAt: Date.now() }
    notes.push(note)
    if (file.size > MAX_FILE_BYTES) {
      note.problems.push('This file is too large to read here (over 40 MB).')
    } else {
      try {
        const parsed = parseFile(file.name, await file.text())
        result.filesRead++
        days.push(...parsed.days)
        parsed.points.forEach(p => points.set(p.key, p))
        if (parsed.screen.length) screenByDay.set(parsed.screen[0].date, parsed.screen)
        if (parsed.events.length) eventFiles.push(parsed.events)
        if (parsed.kind === 'health' && parsed.savedAt && isLater(parsed.savedAt, savedAt)) savedAt = parsed.savedAt
        note.problems = parsed.problems
        if (parsed.days.length) note.found = plural(parsed.days.length, 'day')
        if (parsed.points.length) note.found = plural(parsed.points.length, 'place')
        if (parsed.screen.length) note.found = plural(parsed.screen.length, 'app')
        if (parsed.events.length) note.found = plural(parsed.events.length, 'event')
      } catch {
        note.problems.push('This file could not be opened. It may still be syncing from iCloud.')
      }
    }
    note.problems.forEach(text => result.problems.push({ name: file.name, text }))
  }

  await db.transaction('rw', [db.days, db.points, db.screen, db.events, db.files, db.meta], async () => {
    const known = await db.days.bulkGet([...new Set(days.map(d => d.date))])
    const merged = mergeDays(known.filter(d => d !== undefined), days)
    await db.days.bulkPut(merged)
    result.daysFound = merged.length

    const before = await db.points.count()
    await db.points.bulkPut([...points.values()])
    result.placesAdded = (await db.points.count()) - before

    // A Screen Time file is the whole day, so a new copy replaces that day instead of adding to it.
    for (const [date, records] of screenByDay) {
      await db.screen.where('date').equals(date).delete()
      await db.screen.bulkPut(records)
    }
    result.screenDays = screenByDay.size

    if (eventFiles.length) {
      const days = eventFiles.flat().flatMap(e => [e.day, e.savedAt.slice(0, 10)]).filter(Boolean).sort()
      const stored = await db.events.where('day').between(days[0], days.at(-1), true, true).toArray()
      const events = mergeEvents(stored, eventFiles)
      await db.events.bulkDelete(stored.map(e => e.key))
      await db.events.bulkPut(events)
      result.eventsFound = events.length
    }

    await db.files.bulkPut(notes)
    const previous = (await db.meta.get('savedAt'))?.value ?? ''
    if (savedAt && isLater(savedAt, previous)) await db.meta.put({ key: 'savedAt', value: savedAt })
    if (result.filesRead) await db.meta.put({ key: 'loadedAt', value: new Date().toISOString() })
  })

  // Asks the browser to keep this data. Home Screen web apps normally get a yes without a prompt.
  if (result.filesRead && typeof navigator !== 'undefined') await navigator.storage?.persist?.().catch(() => false)
  return result
}

/** Saves a name for an area and drops older names for it, whose position may have shifted a little since. */
async function rename(table: Table<AreaName, string>, radiusKm: number, { id, lat, lon }: Omit<AreaName, 'name'>, name: string) {
  await db.transaction('rw', table, async () => {
    await table.filter(old => distanceKm(old.lat, old.lon, lat, lon) <= radiusKm).delete()
    await table.put({ id, lat, lon, name })
  })
}

export const nameArea = (area: Omit<AreaName, 'name'>, name: string) => rename(db.areaNames, AREA_KM, area, name)

/** The same for a single place, such as home or work. */
export const nameSpot = (spot: Omit<AreaName, 'name'>, name: string) => rename(db.spotNames, SPOT_KM, spot, name)

/** Remembers which city is home. */
export const chooseHome = ({ lat, lon }: { lat: number; lon: number }) => db.meta.put({ key: 'home', value: `${lat},${lon}` })

export async function readHome() {
  const [lat, lon] = (await db.meta.get('home'))?.value.split(',').map(Number) ?? []
  return Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : undefined
}

export async function deleteEverything() {
  // Settings are kept, because they are choices and not loaded data. The home city says where someone lives, so it goes too.
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.filter(t => t.name !== 'meta').map(t => t.clear()))
    await db.meta.bulkDelete(['savedAt', 'loadedAt', 'home'])
  })
}
