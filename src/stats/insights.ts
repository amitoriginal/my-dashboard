import { addDays, isWeekend } from '../data/dates'
import { compare, mean, median, weekendSplit, within, type Comparison, type DayValue } from './daily'

export interface Insight {
  id: string
  title: string
  detail: string
  verdict: Comparison['verdict']
}

const count = (value: number) => Math.round(value).toLocaleString()
const tens = (value: number) => Math.abs(Math.round(value / 10) * 10)

interface Wording {
  more: string
  fewer: string
  unclear: string
  basedOn: string
  note?: string
}

function describe(id: string, c: Comparison | undefined, text: Wording): Insight | undefined {
  if (!c) return undefined
  const { verdict } = c
  if (verdict === 'too few days') {
    return { id, verdict, title: text.unclear, detail: `Not enough days yet: ${text.basedOn}. This needs at least 10 of each.` }
  }
  if (verdict === 'unclear') {
    return { id, verdict, title: text.unclear, detail: `Any difference is too small to tell apart from normal ups and downs. Based on ${text.basedOn}.` }
  }
  const [small, large] = [tens(c.low), tens(c.high)].sort((a, b) => a - b)
  return {
    id, verdict,
    title: c.difference > 0 ? text.more : text.fewer,
    detail: `Likely between ${count(small)} and ${count(large)}. Based on ${text.basedOn}.${text.note ? ` ${text.note}` : ''}`,
  }
}

interface InsightInput {
  steps: DayValue[]
  screen: DayValue[]
  lastDay: string
  home?: { id: string; name: string }
  areaOfDay: Map<string, string>
}

function thisWeek({ steps, lastDay }: InsightInput): Insight | undefined {
  const weekAverage = (weeksAgo: number) => {
    const to = addDays(lastDay, -7 * weeksAgo)
    const days = within(steps, { from: addDays(to, -6), to, days: 7 })
    return days.length >= 5 ? mean(days.map(d => d.value)) : undefined
  }
  const now = weekAverage(0)
  const earlier = Array.from({ length: 8 }, (_, i) => weekAverage(i + 1)).filter(v => v !== undefined)
  if (now === undefined || earlier.length < 4) return undefined
  const usual = median(earlier)
  const percent = Math.round((now / usual - 1) * 100)
  const unusual = now > Math.max(...earlier) ? 'most active' : now < Math.min(...earlier) ? 'quietest' : undefined
  return {
    id: 'week',
    verdict: unusual ? 'clear' : 'unclear',
    title: unusual ? `Your ${unusual} week in the last ${earlier.length + 1}` : 'A normal week for you',
    detail: `${count(now)} steps a day in the last 7 days, ${percent === 0 ? 'the same as' : `${Math.abs(percent)}% ${percent > 0 ? 'above' : 'below'}`} your usual ${count(usual)}.`,
  }
}

/** A short, fixed list of questions. Checking everything against everything would mostly find coincidences. */
export function findInsights(input: InsightInput): Insight[] {
  const { steps, screen, lastDay, home, areaOfDay } = input
  const year = within(steps, { from: addDays(lastDay, -364), to: lastDay, days: 365 })
  const found = [thisWeek(input)]

  const { weekend, weekdays } = weekendSplit(year)
  const w = compare(weekend, weekdays)
  const atWeekends = count(tens(w?.difference ?? 0))
  found.push(describe('weekend', w, {
    more: `${atWeekends} more steps a day at weekends`,
    fewer: `${atWeekends} fewer steps a day at weekends`,
    unclear: 'Weekends and weekdays look alike',
    basedOn: `${weekend.length} weekend days and ${weekdays.length} weekdays`,
  }))

  if (home) {
    const away = year.filter(d => areaOfDay.has(d.date) && areaOfDay.get(d.date) !== home.id)
    const atHome = year.filter(d => areaOfDay.get(d.date) === home.id)
    const c = compare(away, atHome)
    const whenAway = count(tens(c?.difference ?? 0))
    found.push(describe('away', c, {
      more: `${whenAway} more steps a day away from ${home.name}`,
      fewer: `${whenAway} fewer steps a day away from ${home.name}`,
      unclear: `Days away and days in ${home.name} look alike`,
      basedOn: `${away.length} days away and ${atHome.length} in ${home.name}`,
    }))
  }

  // Only weekdays, because weekends change both screen time and steps by themselves.
  const screenOn = new Map(screen.map(d => [d.date, d.value]))
  const both = year.filter(d => !isWeekend(d.date) && screenOn.has(d.date))
  if (both.length) {
    const middle = median(both.map(d => screenOn.get(d.date)!))
    const c = compare(both.filter(d => screenOn.get(d.date)! > middle), both.filter(d => screenOn.get(d.date)! <= middle))
    const onScreen = count(tens(c?.difference ?? 0))
    found.push(describe('screen', c, {
      more: `${onScreen} more steps on weekdays with more screen time`,
      fewer: `${onScreen} fewer steps on weekdays with more screen time`,
      unclear: 'Screen time and steps show no clear link',
      basedOn: `${both.length} weekdays`,
      note: 'This is a pattern, not proof of a cause.',
    }))
  }
  return found.filter(i => i !== undefined)
}
