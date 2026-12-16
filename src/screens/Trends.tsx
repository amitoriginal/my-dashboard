import { useState } from 'react'
import type { Model } from '../model'
import type { Range } from '../stats/daily'
import { Choice, RangePicker } from '../ui/parts'
import { Movement } from './Movement'
import { Overview } from './Overview'
import { ScreenTime } from './ScreenTime'

const PARTS = { overview: 'Overview', movement: 'Movement', screen: 'Screen time' }

export function Trends({ model, onRange }: { model: Model; onRange: (r: Range) => void }) {
  const [part, setPart] = useState<keyof typeof PARTS>('overview')
  return (
    <>
      <Choice label="Trends" options={PARTS} value={part} onChange={setPart} />
      <div className="second-row"><RangePicker value={model.range} onChange={onRange} /></div>
      {part === 'overview' && <Overview model={model} />}
      {part === 'movement' && <Movement model={model} />}
      {part === 'screen' && <ScreenTime model={model} />}
    </>
  )
}
