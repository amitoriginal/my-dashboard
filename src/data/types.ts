/** A calendar day in the phone's local time, written YYYY-MM-DD. */
export type DayKey = string

export interface DayRecord {
  date: DayKey
  steps?: number
  distanceKm?: number
  floors?: number
  /** Every save so far was made on this day itself, so its totals are not final. */
  inProgress?: true
}

export type PointSource = 'log' | 'photo' | 'track'

export interface PlacePoint {
  /** Unique per moment and position, so loading the same file twice adds nothing. */
  key: string
  time: string
  day: DayKey
  lat: number
  lon: number
  city?: string
  source: PointSource
  /** Extras that a save can carry at the end of its line. */
  weather?: string
  battery?: string
  song?: string
}

export interface CalendarEvent {
  key: string
  day: DayKey
  start: string
  end: string
  title: string
  allDay: boolean
  /** When the file it came from was written, so an older file never replaces a newer one. */
  savedAt: string
}

export interface ScreenRecord {
  date: DayKey
  app: string
  seconds: number
  /** Seconds for each hour of the day, when the shortcut saves hour by hour. */
  byHour?: number[]
}

export type FileKind = 'health' | 'location' | 'photos' | 'screentime' | 'calendar' | 'track' | 'unknown'

/** What one file contained, in the form the rest of the app uses. */
export interface ParsedFile {
  kind: FileKind
  days: DayRecord[]
  points: PlacePoint[]
  screen: ScreenRecord[]
  events: CalendarEvent[]
  savedAt?: string
  problems: string[]
}

/** A short record of each loaded file, shown on the Data screen. */
export interface FileNote {
  name: string
  kind: FileKind
  found: string
  problems: string[]
  loadedAt: number
}

/** A name the person gave to an area or to a single place. */
export interface AreaName {
  id: string
  lat: number
  lon: number
  name: string
}

export interface Dataset {
  isSample: boolean
  days: DayRecord[]
  points: PlacePoint[]
  screen: ScreenRecord[]
  events: CalendarEvent[]
  areaNames: AreaName[]
  spotNames: AreaName[]
  /** The city the person chose as home. */
  home?: { lat: number; lon: number }
  /** When the newest Health file was written on the phone. */
  savedAt?: string
}
