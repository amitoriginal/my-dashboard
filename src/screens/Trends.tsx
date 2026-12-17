import type { DayKey } from '../data/types'
import type { Model } from '../model'
import { Choice, TRENDS_PARTS, type TrendsPart } from '../ui/parts'
import { Cities } from './Cities'
import { Movement } from './Movement'
import { Overview } from './Overview'
import { ScreenTime } from './ScreenTime'

export function Trends({ model, part, onPart, onDay }: { model: Model; part: TrendsPart; onPart: (p: TrendsPart) => void; onDay: (day: DayKey) => void }) {
  return (
    <>
      <Choice label="Trends" options={TRENDS_PARTS} value={part} onChange={onPart} />
      {part === 'overview' && <Overview model={model} onDay={onDay} />}
      {part === 'cities' && <Cities model={model} onDay={onDay} />}
      {part === 'movement' && <Movement model={model} onDay={onDay} />}
      {part === 'screen' && <ScreenTime model={model} onDay={onDay} />}
    </>
  )
}
