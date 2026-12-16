import { useState } from 'react'
import type { DayKey } from './data/types'
import { useDataset, useModel } from './model'
import { DataScreen } from './screens/DataScreen'
import { Day } from './screens/Day'
import { MapScreen } from './screens/MapScreen'
import { Setup } from './screens/Setup'
import { Trends } from './screens/Trends'
import type { Range } from './stats/daily'
import { LoadNotice, useFileLoader } from './ui/loader'
import { RangePicker, TAB_NAMES, TabBar, type Tab } from './ui/parts'

export function App() {
  const data = useDataset()
  const [range, setRange] = useState<Range>()
  const [tab, setTab] = useState<Tab>('day')
  const [day, setDay] = useState<DayKey>()
  const [setup, setSetup] = useState(false)
  const loader = useFileLoader()
  const model = useModel(data, range)
  if (!model) return null

  const go = (next: Tab) => {
    setTab(next)
    setSetup(false)
    if (loader.state.status === 'done') loader.dismiss()
    scrollTo(0, 0)
  }
  const showSetup = (open: boolean) => {
    setSetup(open)
    scrollTo(0, 0)
  }
  const replay = (chosen: DayKey) => {
    setDay(chosen)
    go('day')
  }

  // Opens on the newest finished day. A chosen day is dropped when newly loaded files do not cover it.
  const days = model.daysWithData
  const newest = days.findLast(d => d <= model.lastDay) ?? days.at(-1) ?? model.lastDay
  const shownDay = day && days.length && day >= days[0] && day <= days.at(-1)! ? day : newest

  return (
    <>
      <main className="app">
        {loader.inputs}
        {setup ? <Setup onBack={() => showSetup(false)} /> : (
          <>
            <header className="head">
              <h1>{TAB_NAMES[tab]}</h1>
              <button className="button main" onClick={loader.pickFolder} disabled={loader.state.status === 'reading'}>Load</button>
            </header>
            {tab === 'map' && <RangePicker value={model.range} onChange={setRange} />}
            <LoadNotice loader={loader} />
            {model.data.isSample && loader.state.status !== 'reading' && (
              <div className="notice spaced">
                <span className="tag">Sample</span>
                <div>This is made-up data. Load your own files and it disappears.</div>
              </div>
            )}
            {tab === 'day' && <Day key={model.data.isSample ? 'sample' : 'own'} model={model} day={shownDay} onDay={setDay} />}
            {tab === 'map' && <MapScreen model={model} onDay={replay} />}
            {tab === 'trends' && <Trends model={model} onRange={setRange} />}
            {tab === 'data' && <DataScreen model={model} loader={loader} onSetup={() => showSetup(true)} />}
          </>
        )}
      </main>
      <TabBar tab={tab} onChange={go} />
    </>
  )
}
