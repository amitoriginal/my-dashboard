import { useState } from 'react'
import { setSetting, useSetting } from '../data/settings'
import type { BaseMap } from './useBaseMap'

/** What the map service learns. Shown before it is ever contacted. */
export const STREETS_NOTE = 'Streets come from OpenFreeMap, a free map service. It receives the areas you look at, your IP address and the address of this app. Your steps, photos, calendar and exact places are never sent.'

export function MapFrame({ base, tall }: { base: BaseMap; tall?: boolean }) {
  const { box, message, streets, unavailable, retry } = base
  const wanted = useSetting('streets')
  const flat = useSetting('flat')
  const [asking, setAsking] = useState(false)
  return (
    <>
      <div className={`map${tall ? ' tall' : ''}${streets ? ' streets' : ''}`}>
        <div ref={box} className="map-canvas" />
        {message && <p className="map-message">{message}</p>}
        <div className="map-buttons">
          {wanted === false && !asking && <button className="glass" onClick={() => setAsking(true)}>Show streets</button>}
          {streets && <button className="glass" onClick={() => setSetting('flat', !flat)} aria-label={flat ? 'Switch to 3D' : 'Switch to 2D'}>{flat ? '3D' : '2D'}</button>}
        </div>
        {asking && (
          <div className="map-question glass panel" role="dialog" aria-label="Show streets">
            <p>{STREETS_NOTE}</p>
            <div>
              <button className="button main" onClick={() => { setAsking(false); void setSetting('streets', true) }}>Turn on</button>
              <button className="button" onClick={() => setAsking(false)}>Not now</button>
            </div>
          </div>
        )}
      </div>
      {/* Below the map, so it never hides a place. */}
      {unavailable && <p className="map-notice"><span>No connection to the street map, so only outlines are shown.</span><button className="text-button" onClick={retry}>Try again</button></p>}
    </>
  )
}
