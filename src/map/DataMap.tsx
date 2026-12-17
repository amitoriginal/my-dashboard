import { Marker } from 'maplibre-gl'
import { useEffect, useRef } from 'react'
import type { Bubble } from '../stats/mapData'
import { MapFrame } from './MapFrame'
import { useBaseMap, type Position } from './useBaseMap'

/** From this zoom on, a city no longer fits on the screen, so single places are more useful than whole areas. */
const CLOSE_ZOOM = 8.5
const CLOSEST = 11
const [SMALLEST, LARGEST] = [18, 64]

/** The part of the world on screen, and whether it is close enough for single places. */
export interface MapWindow { close: boolean; west: number; south: number; east: number; north: number }

interface DataMapProps {
  bubbles: Bubble[]
  /** All areas of the chosen period. The map moves to show them when they change. */
  areas: (Position & { id: string })[]
  color: string
  chosen?: string
  focus?: { lat: number; lon: number }
  onChoose: (bubble: Bubble) => void
  onMove: (window: MapWindow) => void
}

/** Circles whose area shows the value, so twice the value looks twice as large. */
export default function DataMap({ bubbles, areas, color, chosen, focus, onChoose, onMove }: DataMapProps) {
  const base = useBaseMap(areas, { closest: CLOSEST })
  const { view, streets, fit, flyTo, reveal } = base
  const moved = useRef(onMove)
  const choose = useRef(onChoose)
  const fitted = useRef<string>(undefined)
  const visited = useRef<Position>(undefined)
  const revealed = useRef<string>(undefined)
  useEffect(() => {
    moved.current = onMove
    choose.current = onChoose
  })

  useEffect(() => {
    if (!view) return
    const report = () => {
      const b = view.getBounds()
      moved.current({ close: view.getZoom() >= CLOSE_ZOOM, west: b.getWest(), south: b.getSouth(), east: b.getEast(), north: b.getNorth() })
    }
    report()
    view.on('moveend', report)
    return () => void view.off('moveend', report)
  }, [view])

  useEffect(() => {
    const extent = areas.map(a => a.id).sort().join()
    if (!view || !areas.length || fitted.current === extent) return
    // The first time too, because the period can change while the map is still opening.
    fit(areas, fitted.current === undefined ? 0 : 400)
    fitted.current = extent
  }, [view, areas, fit])

  useEffect(() => {
    if (!view) return
    const top = Math.max(...bubbles.map(b => b.value), 1)
    const elements: HTMLElement[] = []
    // Touch areas are larger than small circles and can cover a neighbor. The circle seen under the finger wins, and
    // the topmost of several.
    const under = ({ clientX, clientY }: MouseEvent) => {
      const at = elements.findLastIndex(e => {
        const box = e.getBoundingClientRect()
        return Math.hypot(clientX - (box.x + box.width / 2), clientY - (box.y + box.height / 2)) <= box.width / 2
      })
      return at < 0 ? undefined : at
    }
    // Largest first, so small circles lie on top and can always be tapped.
    const markers = bubbles.map((bubble, i) => {
      const size = Math.max(SMALLEST, LARGEST * Math.sqrt(bubble.value / top))
      const element = document.createElement('button')
      element.className = `bubble${bubble.id === chosen ? ' chosen' : ''}`
      element.style.cssText = `width:${size}px;height:${size}px;--bubble:${color};z-index:${i + 1}`
      element.setAttribute('aria-label', `${bubble.name}: ${bubble.shown}`)
      // The street map already writes the names of cities, but it does not know the person's own names.
      if (i < 8 && (bubble.ownName || (bubble.kind === 'area' && !streets))) {
        const name = document.createElement('span')
        name.textContent = bubble.name
        element.append(name)
      }
      element.addEventListener('click', event => {
        event.stopPropagation()
        choose.current(bubbles[under(event) ?? i])
      })
      elements.push(element)
      return new Marker({ element }).setLngLat([bubble.lon, bubble.lat]).addTo(view)
    })
    return () => markers.forEach(m => m.remove())
  }, [view, streets, bubbles, color, chosen])

  useEffect(() => {
    // The panel grows with the details of a place, and must not cover the circle they belong to.
    const place = bubbles.find(b => b.id === chosen)
    if (!view || !place || revealed.current === chosen) return
    revealed.current = chosen
    reveal(place)
  }, [view, bubbles, chosen, reveal])

  useEffect(() => {
    // Once for each tap, and not again when the map is replaced.
    if (!view || !focus || visited.current === focus) return
    visited.current = focus
    flyTo(focus, CLOSEST)
  }, [view, focus, flyTo])

  return <MapFrame base={base} />
}
