import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { chooseHome, db, deleteEverything, loadFiles, readHome } from '../src/data/db'
import { readSetting, setSetting } from '../src/data/settings'

const file = (name: string, text: string) => new File([text], name)

beforeEach(deleteEverything)

it('loads a whole folder, and loading it again changes nothing', async () => {
  const folder = [
    file('health-2026-12-15.txt', 'saved 2026-12-15T22:00:00Z\nsteps\n2026-12-08\n2026-12-15\n8400\n7000'),
    file('health-2026-12-16.txt', 'saved 2026-12-16T22:00:00Z\nsteps\n2026-12-08\n2026-12-16\n1900\n5321'),
    file('location.txt', '2026-12-16T08:00:00Z | 38.72 | -9.14 | Lisbon\n2026-12-16T13:00:00Z | 38.74 | -9.15 | Lisbon'),
    file('screentime-2026-12-15.txt', 'Safari (1h 35m)\nMail (12m)'),
    file('shopping.pdf', 'x'),
    file('.health-2026-12-14.txt.icloud', ''),
  ]
  const first = await loadFiles(folder)
  expect(first).toMatchObject({ filesRead: 4, daysFound: 3, placesAdded: 2, screenDays: 1, ignored: 1, notDownloaded: 1, problems: [] })
  expect((await db.days.get('2026-12-08'))?.steps).toBe(8400)
  expect((await db.meta.get('savedAt'))?.value).toBe('2026-12-16T22:00:00Z')

  const again = await loadFiles(folder)
  expect(again.placesAdded).toBe(0)
  expect([await db.days.count(), await db.points.count(), await db.screen.count()]).toEqual([3, 2, 2])
})

it('replaces a Screen Time day when its file is saved again', async () => {
  await loadFiles([file('screentime-2026-12-15.txt', 'Safari (1h)\nMail (12m)')])
  await loadFiles([file('screentime-2026-12-15.txt', 'Safari (2h)')])
  expect(await db.screen.toArray()).toEqual([{ date: '2026-12-15', app: 'Safari', seconds: 7200 }])
})

it('keeps good files when one cannot be opened', async () => {
  const broken = { name: 'location.txt', size: 10, text: () => Promise.reject(new Error('not available')) }
  const result = await loadFiles([broken, file('health-2026-12-16.txt', 'steps\n2026-12-16\n5321')])
  expect(result.filesRead).toBe(1)
  expect(result.problems[0].text).toContain('syncing')
  expect(await db.days.count()).toBe(1)
})

it('remembers the home city, and forgets it together with the data', async () => {
  expect(await readHome()).toBeUndefined()
  await chooseHome({ lat: 46.2044, lon: -6.1432 })
  await setSetting('solid', true)
  expect(await readHome()).toEqual({ lat: 46.2044, lon: -6.1432 })
  await deleteEverything()
  expect(await readHome()).toBeUndefined()
  // A choice about the app itself says nothing about the person, so it stays.
  expect(await readSetting('solid')).toBe(true)
  await setSetting('solid', false)
})
