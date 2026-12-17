import { useEffect, useRef, useState } from 'react'
import { useSetting } from './data/settings'
import type { DayKey } from './data/types'
import { useDataset, useModel } from './model'
import { DataScreen } from './screens/DataScreen'
import { Day } from './screens/Day'
import { MapScreen } from './screens/MapScreen'
import { Setup } from './screens/Setup'
import { Trends } from './screens/Trends'
import type { Range } from './stats/daily'
import { LoadNotice, useFileLoader } from './ui/loader'
import { RangePicker, TAB_NAMES, TabBar, type Tab, type TrendsPart } from './ui/parts'
import { recallPlace, rememberPlace } from './ui/place'
import { useToday } from './ui/useToday'

export function App() {
  const data = useDataset()
  const [last] = useState(() => recallPlace())
  const [range, setRange] = useState<Range | undefined>(last.range)
  const [tab, setTab] = useState<Tab>(last.tab)
  const [day, setDay] = useState<DayKey | undefined>(last.day)
  const [setup, setSetup] = useState(last.setup)
  const [guides, setGuides] = useState(last.guides)
  // Kept here, so coming back from a day returns to the same part of Trends.
  const [part, setPart] = useState<TrendsPart>(last.part)
  const loader = useFileLoader()
  const today = useToday()
  const solid = useSetting('solid')
  useEffect(() => {
    document.documentElement.classList.toggle('solid', solid === true)
  }, [solid])
  const model = useModel(data, range)

  // Saved on every change and when the app leaves the screen, because an iPhone may close it there without a word.
  // Until the old position is back on screen, it is kept as it was.
  const scrolled = useRef(false)
  useEffect(() => {
    const save = () => rememberPlace({ tab, part, range, day, setup, guides, scroll: scrolled.current ? scrollY : last.scroll })
    save()
    document.addEventListener('visibilitychange', save)
    return () => document.removeEventListener('visibilitychange', save)
  }, [tab, part, range, day, setup, guides, last])

  // Waits for the setting too, so glass never flashes up for someone who switched it off.
  const ready = Boolean(model) && solid !== undefined
  useEffect(() => {
    if (!ready || scrolled.current) return
    scrolled.current = true
    if (last.scroll) scrollTo(0, last.scroll)
  }, [ready, last])

  if (!model || !ready) return null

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
  const latest = days.at(-1)
  const newest = days.findLast(d => d <= model.lastDay) ?? latest ?? model.lastDay
  const shownDay = day && days.length && day >= days[0] && day <= latest! ? day : newest

  return (
    <>
      {/* Text fades out before it reaches the bars, so they stay readable. */}
      <div className="edge top" aria-hidden="true" />
      <div className="edge bottom" aria-hidden="true" />
      <main className="app">
        {loader.inputs}
        {setup ? <Setup guides={guides} onGuides={setGuides} onBack={() => showSetup(false)} /> : (
          <>
            <header className="head">
              <h1>{TAB_NAMES[tab]}</h1>
              <div className="head-tools">
                {(tab === 'map' || tab === 'trends') && <RangePicker value={model.range} onChange={setRange} />}
                {tab === 'day' && latest && shownDay !== latest && <button className="button glass" onClick={() => replay(latest)}>{latest === today ? 'Today' : 'Latest day'}</button>}
              </div>
            </header>
            <LoadNotice loader={loader} />
            {model.data.isSample && loader.state.status !== 'reading' && (
              <div className="notice spaced">
                <span className="tag">Sample</span>
                <div>This is made-up data. Load your own files{tab === 'data' ? '' : ' in the Data tab'} and it disappears.</div>
              </div>
            )}
            {tab === 'day' && <Day key={model.data.isSample ? 'sample' : 'own'} model={model} day={shownDay} onDay={setDay} />}
            {tab === 'map' && <MapScreen model={model} onDay={replay} />}
            {tab === 'trends' && <Trends model={model} part={part} onPart={setPart} onDay={replay} />}
            {tab === 'data' && <DataScreen model={model} loader={loader} onSetup={() => showSetup(true)} />}
          </>
        )}
      </main>
      <TabBar tab={tab} onChange={go} />
    </>
  )
}
