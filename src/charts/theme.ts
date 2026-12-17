import { useMemo, useSyncExternalStore } from 'react'

const COLORS = ['surface', 'ink', 'ink-2', 'line', 'axis', 'steps', 'steps-line', 'screen', 'screen-line', 'places', 'photos', 'water', 'land', 'border'] as const

export type Theme = Record<(typeof COLORS)[number], string>

const darkMode = matchMedia('(prefers-color-scheme: dark)')

/** The colors from styles.css, for charts and the map, which cannot read CSS variables themselves. */
export function useTheme(): Theme {
  const dark = useSyncExternalStore(
    notify => {
      darkMode.addEventListener('change', notify)
      return () => darkMode.removeEventListener('change', notify)
    },
    () => darkMode.matches,
  )
  return useMemo(() => {
    void dark
    const styles = getComputedStyle(document.documentElement)
    return Object.fromEntries(COLORS.map(name => [name, styles.getPropertyValue(`--${name}`).trim()])) as Theme
  }, [dark])
}
