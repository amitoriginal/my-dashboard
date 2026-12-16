import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { addDays, toDayKey } from '../src/data/dates'
import { db, deleteEverything, loadFiles } from '../src/data/db'
import { readSetting, setSetting } from '../src/data/settings'
import { parsePlaces } from '../src/data/parse'
import type { AreaName, Dataset } from '../src/data/types'
import { buildModel } from '../src/model'
import { tellDay } from '../src/stats/day'
import { mapBubbles } from '../src/stats/mapData'

const today = toDayKey(new Date())
const yesterday = addDays(today, -1)
const model = (lines: string[], areaNames: AreaName[] = []) => {
  const { points } = parsePlaces(lines.join('\n'), 'log')
  const data: Dataset = { isSample: false, days: [], points, screen: [], events: [], areaNames, spotNames: [] }
  return buildModel(data, 'all' as never)!
}

beforeEach(async () => {
  await deleteEverything()
  await db.meta.clear()
})

it('keeps the street map off until someone turns it on, and keeps that choice when data is deleted', async () => {
  expect(await readSetting('streets')).toBe(false)
  await loadFiles([new File([`${yesterday}T08:00:00Z | 47.38 | 8.54 | Zurich`], 'location.txt')])
  expect(await readSetting('streets')).toBe(false)
  await setSetting('streets', true)
  await deleteEverything()
  expect(await db.points.count()).toBe(0)
  expect(await readSetting('streets')).toBe(true)
  await setSetting('streets', false)
  expect(await readSetting('streets')).toBe(false)
})

it('knows which area names the person chose', () => {
  const lines = [`${yesterday}T08:00:00Z | 47.38 | 8.54 | Zurich`, `${yesterday}T18:00:00Z | 46.95 | 7.45 | Bern`]
  const bubbles = mapBubbles(model(lines, [{ id: 'x', lat: 46.95, lon: 7.45, name: 'Parents' }]), 'time', false)
  expect(Object.fromEntries(bubbles.map(b => [b.name, b.ownName]))).toEqual({ Zurich: false, Parents: true })
})

it('puts a stop where it was saved that day, not where the place was first seen', () => {
  const m = model([`${addDays(yesterday, -1)}T08:00:00Z | 47.3800 | 8.5400 | Zurich`, `${yesterday}T08:00:00Z | 47.3812 | 8.5400 | Zurich`])
  const story = tellDay(m.data, yesterday, m.spots, m.spotOf)
  expect(m.spots.size).toBe(1)
  expect(story.stops[0]).toMatchObject({ lat: 47.3812, lon: 8.54 })
  expect(story.entries[0].at).toEqual({ lat: story.route[0].lat, lon: story.route[0].lon })
})
