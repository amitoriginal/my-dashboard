import { randomFrom } from '../stats/daily'
import { addDays, isWeekend, toDayKey } from './dates'
import { makePoint } from './parse'
import type { CalendarEvent, Dataset, DayKey, DayRecord, PlacePoint, ScreenRecord } from './types'

const HOME = { city: 'Lisbon', lat: 38.7223, lon: -9.1393 }
const TRIPS = [
  { city: 'Porto', lat: 41.1496, lon: -8.611, startsAgo: 24, days: 4 },
  { city: 'Madrid', lat: 40.4168, lon: -3.7038, startsAgo: 71, days: 5 },
  { city: 'Lagos', lat: 37.1028, lon: -8.6742, startsAgo: 139, days: 12 },
  { city: 'Paris', lat: 48.8566, lon: 2.3522, startsAgo: 236, days: 6 },
  { city: 'Porto', lat: 41.1496, lon: -8.611, startsAgo: 312, days: 3 },
]
/** Four everyday spots near home, as offsets in degrees: home, work, gym, park. */
const SPOTS = [[0, 0], [0.0182, -0.0137], [-0.0105, 0.0061], [0.0074, 0.0163]]
const HOURS = [8, 10, 13, 16, 19, 22]
const WEEKDAY_SPOTS = [0, 1, 1, 1, 2, 0]
const WEEKEND_SPOTS = [0, 2, 3, 2, 0, 0]
const SPOT_NAMES = ['Home', 'Work', 'Gym', 'Park']
const WEATHER = ['Sunny', 'Cloudy', 'Light rain', 'Windy']
const MEETINGS: [string, number, number][] = [['Team check-in', 570, 30], ['Project review', 660, 60], ['Lunch with Ana', 780, 60], ['Planning', 900, 45], ['Dentist', 1020, 40]]
/** How much of a day's screen time falls in each hour from 7:00 on. */
const HOUR_WEIGHTS = [2, 4, 2, 2, 2, 4, 5, 2, 2, 2, 3, 4, 5, 7, 8, 6, 2]
/** App, usual minutes on a weekday, and how much that changes at weekends. */
const APPS: [string, number, number][] = [
  ['Messages', 34, 1.1], ['Safari', 41, 1], ['YouTube', 38, 1.7], ['Instagram', 29, 1.4],
  ['Music', 12, 0.9], ['Maps', 8, 1.5], ['Mail', 17, 0.3], ['Podcasts', 14, 0.8], ['Photos', 6, 1.8],
]

/** Made-up data for a made-up person, so the dashboard can be explored before any real file is loaded. */
export function makeSample(today: DayKey = toDayKey(new Date()), length = 420): Dataset {
  const random = randomFrom(7)
  const wobble = (spread: number) => (random() + random() + random() - 1.5) * spread
  const days: DayRecord[] = []
  const points: PlacePoint[] = []
  const screen: ScreenRecord[] = []
  const events: CalendarEvent[] = []

  for (let ago = length; ago >= 0; ago--) {
    const date = addDays(today, -ago)
    const isToday = ago === 0
    const trip = TRIPS.find(t => ago <= t.startsAgo && ago > t.startsAgo - t.days)
    const place = trip ?? HOME
    const weekend = isWeekend(date)
    const season = Math.sin(((Number(date.slice(5, 7)) - 3) / 12) * 2 * Math.PI)
    const restless = wobble(1)

    const fullDay = Math.max(700, (weekend ? 7900 : 6300) + season * 900 + (trip ? 4700 : 0) + wobble(3600) - restless * 900)
    const steps = fullDay * (isToday ? 0.55 : 1)
    const floors = (trip ? 15 : 8) * (isToday ? 0.55 : 1) + wobble(7)
    const stepMetres = 0.71 + wobble(0.04)
    // A few days stay empty, as they would if a save was missed.
    if (ago % 97 !== 5) {
      days.push({ date, steps: Math.round(steps), distanceKm: Math.round(steps * stepMetres) / 1000, floors: Math.max(0, Math.round(floors)), ...(isToday ? { inProgress: true as const } : {}) })
    }

    const screenFactor = Math.max(0.45, 1 + restless * 0.35 + wobble(0.5))
    for (const [app, minutes, weekendFactor] of APPS) {
      const seconds = Math.round(minutes * 60 * (weekend ? weekendFactor : 1) * screenFactor * (0.7 + random() * 0.6))
      const weights = HOUR_WEIGHTS.map(w => w * random())
      const total = weights.reduce((sum, w) => sum + w, 0)
      const byHour = Array.from({ length: 24 }, (_, h) => Math.round((seconds * (weights[h - 7] ?? 0)) / total))
      if (!isToday && seconds > 30) screen.push({ date, app, seconds, byHour })
    }

    HOURS.slice(0, isToday ? 4 : HOURS.length).forEach((hour, i) => {
      const [dLat, dLon] = trip ? [wobble(0.05), wobble(0.06)] : SPOTS[(weekend ? WEEKEND_SPOTS : WEEKDAY_SPOTS)[i]]
      const time = `${date}T${String(hour).padStart(2, '0')}:00:00Z`
      const near = trip ? 0.003 : 0.0004
      const point = makePoint(time, date, place.lat + dLat + wobble(near), place.lon + dLon + wobble(near), 'log', place.city)
      points.push(i === 2 ? { ...point, weather: `${Math.round(15 + season * 8 + wobble(5))}°C ${WEATHER[Math.floor(random() * WEATHER.length)]}` } : point)
      const photos = trip ? Math.floor(random() * 4) : weekend && i === 2 ? Math.floor(random() * 3) : 0
      for (let n = 0; n < photos; n++) {
        const taken = `${date}T${String(hour).padStart(2, '0')}:${String(10 + n * 9).padStart(2, '0')}:00Z`
        points.push(makePoint(taken, date, point.lat + wobble(0.001), point.lon + wobble(0.001), 'photo', place.city))
      }
    })
    if (!trip && !weekend) {
      for (const [title, from, minutes] of MEETINGS) {
        if (random() > 0.45) continue
        const clock = (m: number) => `${date}T${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:00Z`
        events.push({ key: `${date}-${title}`, day: date, start: clock(from), end: clock(from + minutes), title, allDay: false, savedAt: '' })
      }
    }
    if (trip && ago === trip.startsAgo) events.push({ key: `${date}-trip`, day: date, start: date, end: date, title: `Trip to ${trip.city}`, allDay: true, savedAt: '' })
  }
  const spotNames = SPOTS.map(([dLat, dLon], i) => ({ id: SPOT_NAMES[i], lat: HOME.lat + dLat, lon: HOME.lon + dLon, name: SPOT_NAMES[i] }))
  return { isSample: true, days, points, screen, events, areaNames: [], spotNames, savedAt: `${today}T16:00:00Z` }
}
