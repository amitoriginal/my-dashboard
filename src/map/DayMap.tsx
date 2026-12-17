import type { Feature, FeatureCollection } from 'geojson'
import { Marker } from 'maplibre-gl'
import { useEffect, useMemo, useRef } from 'react'
import { placeAt, type DayStory, type RoutePoint } from '../stats/day'
import { MapFrame } from './MapFrame'
import { boundsOf, draw, useBaseMap, type Position } from './useBaseMap'

const CLOSEST = 15
const at = (p: { lat: number; lon: number }) => [p.lon, p.lat]
const collection = (features: Feature[]): FeatureCollection => ({ type: 'FeatureCollection', features })
const line = (route: RoutePoint[]) => collection(route.length > 1 ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: route.map(at) } }] : [])

/** One day's saves in order. The line joins them; it is not the exact way that was taken. */
export default function DayMap({ story, minute, focus }: { story: DayStory; minute: number; focus?: Position }) {
  const { day, route, stops } = story
  const base = useBaseMap(route, { closest: CLOSEST, scrollable: true })
  const { view, theme, fit, flyTo } = base
  const fitted = useRef<string>(undefined)
  const visited = useRef<Position>(undefined)
  const now = useRef<Marker>(null)
  // Places visited twice keep one marker, with the number of the first visit.
  const places = useMemo(() => stops.filter((s, i) => stops.findIndex(other => other.spot.id === s.spot.id) === i), [stops])

  useEffect(() => {
    if (!view) return
    draw(view, 'route', line(route), [{ type: 'line', paint: { 'line-color': theme.axis, 'line-width': 3 }, layout: { 'line-cap': 'round', 'line-join': 'round' } } as never])
    // A light edge keeps the route readable on top of colored streets.
    const round = { 'line-cap': 'round', 'line-join': 'round' }
    draw(view, 'walked', line([]), [
      { type: 'line', paint: { 'line-color': '#ffffff', 'line-width': 8 }, layout: round } as never,
      { type: 'line', paint: { 'line-color': theme.places, 'line-width': 5 }, layout: round } as never,
    ])
    draw(view, 'photos', collection(route.filter(p => p.photo).map((p): Feature => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: at(p) } }))), [
      { type: 'circle', paint: { 'circle-color': theme.photos, 'circle-radius': 6, 'circle-stroke-color': theme.surface, 'circle-stroke-width': 2 } } as never,
    ])
    // The day is read again after any change, such as a new name. Only a different route moves the map.
    const extent = `${day}: ${route.length} places in ${boundsOf(route)}`
    if (fitted.current !== extent) fit(route, 0)
    fitted.current = extent

    const markers = places.map(({ spot, lat, lon }, i) => {
      const element = document.createElement('div')
      element.className = 'stop-marker'
      const number = document.createElement('b')
      number.textContent = String(i + 1)
      const name = document.createElement('span')
      name.textContent = spot.name
      element.append(number, ...(spot.named ? [name] : []))
      return new Marker({ element, anchor: 'left', offset: [-11, 0] }).setLngLat([lon, lat]).addTo(view)
    })
    return () => markers.forEach(m => m.remove())
  }, [view, theme, day, route, places, fit])

  useEffect(() => {
    if (!view) return
    draw(view, 'walked', line(route.filter(p => p.minute <= minute)), [])
    const here = placeAt(route, minute)
    if (!here) {
      now.current?.remove()
      return
    }
    if (!now.current) {
      const element = document.createElement('div')
      element.className = 'now-marker'
      now.current = new Marker({ element })
    }
    now.current.setLngLat([here.lon, here.lat]).addTo(view)
  }, [view, theme, route, minute])

  useEffect(() => {
    // Once for each tap, and not again when the map is replaced.
    if (!view || !focus || visited.current === focus) return
    visited.current = focus
    flyTo(focus, CLOSEST + 0.5)
  }, [view, focus, flyTo])

  return <MapFrame base={base} />
}
