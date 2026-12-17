import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'

/**
 * `streets`: load the online street map. `flat`: look straight down instead of in 3D.
 * `solid`: plain bars and buttons instead of glass. All start off.
 */
export type Setting = 'streets' | 'flat' | 'solid'

export const readSetting = async (name: Setting) => (await db.meta.get(name).catch(() => undefined))?.value === 'on'

/** Undefined until it is known, so nothing is requested from the map service before the choice has been read. */
export const useSetting = (name: Setting): boolean | undefined => useLiveQuery(() => readSetting(name), [name])

export const setSetting = (name: Setting, on: boolean) => db.meta.put({ key: name, value: on ? 'on' : 'off' })
