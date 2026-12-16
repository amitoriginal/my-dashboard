import type { Feature, FeatureCollection, Geometry, Position } from 'geojson'

/**
 * The outlines are drawn for a globe, so Russia, Fiji and Antarctica step from longitude 180 to -180.
 * On a flat map that step becomes a band across the whole world. This lets longitudes run past 180
 * instead, which the map library wraps around correctly.
 */
export function unrollRing(ring: Position[]): Position[] {
  let turn = 0
  const unrolled = ring.map(([lon, lat], i): Position => {
    const step = i ? lon - ring[i - 1][0] : 0
    if (step > 180) turn -= 360
    else if (step < -180) turn += 360
    return [lon + turn, lat]
  })
  const first = unrolled[0]
  const last = unrolled[unrolled.length - 1]
  // Antarctica goes all the way around, so it is closed along the pole.
  if (Math.abs(last[0] - first[0]) > 180) {
    const pole = first[1] < 0 ? -90 : 90
    unrolled.push([last[0], pole], [first[0], pole], first)
  }
  return unrolled
}

function unrollGeometry(geometry: Geometry): Geometry {
  if (geometry.type === 'Polygon') return { ...geometry, coordinates: geometry.coordinates.map(unrollRing) }
  if (geometry.type === 'MultiPolygon') return { ...geometry, coordinates: geometry.coordinates.map(polygon => polygon.map(unrollRing)) }
  return geometry
}

export const forFlatMap = (world: FeatureCollection): FeatureCollection => ({
  ...world,
  features: world.features.map((f): Feature => ({ ...f, geometry: f.geometry && unrollGeometry(f.geometry) })),
})
