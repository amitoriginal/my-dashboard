import { useSyncExternalStore } from 'react'
import { toDayKey } from '../data/dates'

/** Today's date, checked again whenever the app comes back to the screen, because it can stay open past midnight. */
export const useToday = () => useSyncExternalStore(
  notify => {
    document.addEventListener('visibilitychange', notify)
    return () => document.removeEventListener('visibilitychange', notify)
  },
  () => toDayKey(new Date()),
)
