import { BarChart, LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { init, use as registerParts, type ECharts, type EChartsCoreOption } from 'echarts/core'
import { SVGRenderer } from 'echarts/renderers'
import { useEffect, useMemo, useRef } from 'react'
import { addDays, formatDay } from '../data/dates'
import type { Bucket, BucketSize } from '../stats/daily'
import type { TableData } from '../ui/parts'
import { useTheme } from './theme'

registerParts([BarChart, LineChart, GridComponent, TooltipComponent, SVGRenderer])

const monthYear: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' }

/** No two-digit years, because "Feb 26" reads like a day. */
const AXIS_DATES: Record<BucketSize, Intl.DateTimeFormatOptions> = {
  day: { day: 'numeric', month: 'short' },
  week: { month: 'short' },
  month: { month: 'short', year: 'numeric' },
}

export const bucketName = (start: string, size: BucketSize) =>
  size === 'day' ? formatDay(start) : size === 'month' ? formatDay(start, monthYear) : `${formatDay(start, { day: 'numeric', month: 'short' })} to ${formatDay(addDays(start, 6), { day: 'numeric', month: 'short' })}`

/** Built from text nodes, because app and place names come from files and must never be treated as HTML. */
function tooltip(title: string, rows: { value: string; label: string; color: string }[]) {
  const box = document.createElement('div')
  box.className = 'tip'
  const head = document.createElement('div')
  head.className = 'tip-title'
  head.textContent = title
  box.append(head)
  for (const row of rows) {
    const line = document.createElement('div')
    line.className = 'tip-row'
    const key = document.createElement('i')
    key.style.background = row.color
    const value = document.createElement('b')
    value.textContent = row.value
    const label = document.createElement('span')
    label.textContent = row.label
    line.append(key, value, label)
    box.append(line)
  }
  return box
}

interface DailyBarsProps {
  buckets: Bucket[]
  size: BucketSize
  kind: 'steps' | 'screen'
  /** How a value reads in the tooltip, such as "8,012" or "3h 10m". */
  format: (value: number) => string
  /** How a value reads on the axis. */
  axisFormat: (value: number) => string
  /** Round numbers for the axis, in the units of the data. */
  axisStep: number
  unit: string
  label: string
}

export function DailyBars({ buckets, size, kind, format, axisFormat, axisStep, unit, label }: DailyBarsProps) {
  const box = useRef<HTMLDivElement>(null)
  const chart = useRef<ECharts>(null)
  const theme = useTheme()
  const strong = theme[kind]
  const hasAverage = size === 'day'

  const option = useMemo((): EChartsCoreOption => {
    const top = Math.max(...buckets.map(b => b.value ?? 0), axisStep)
    const step = [1, 2, 5, 10, 20].map(m => m * axisStep).find(s => top / s <= 4) ?? axisStep * 50
    const thin = buckets.length > 40
    // Counts back from the newest bar, so the latest date always has a label.
    const labelEvery = Math.max(1, Math.ceil(buckets.length / 4))
    return {
      animationDuration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 250,
      grid: { left: 0, right: 4, top: 10, bottom: 6, containLabel: true },
      tooltip: {
        trigger: 'axis',
        confine: true,
        padding: 0,
        borderWidth: 0,
        backgroundColor: 'transparent',
        extraCssText: 'box-shadow:none',
        transitionDuration: 0,
        axisPointer: { type: 'line', lineStyle: { color: theme.axis, width: 1 } },
        formatter: (params: unknown) => {
          const bucket = buckets[(params as { dataIndex: number }[])[0]?.dataIndex ?? 0]
          const rows = [{ value: bucket.value === null ? 'No data' : format(bucket.value), label: bucket.value === null ? '' : hasAverage ? unit : `${unit} a day`, color: hasAverage ? theme[`${kind}-soft`] : strong }]
          if (bucket.average !== null) rows.push({ value: format(bucket.average), label: '7-day average', color: strong })
          return tooltip(bucketName(bucket.start, size), rows)
        },
      },
      xAxis: {
        type: 'category',
        data: buckets.map(b => b.start),
        axisLine: { lineStyle: { color: theme.axis } },
        axisTick: { show: false },
        axisLabel: {
          color: theme['ink-2'],
          fontSize: 12,
          hideOverlap: true,
          showMaxLabel: true,
          alignMaxLabel: 'right',
          interval: (index: number) => (buckets.length - 1 - index) % labelEvery === 0,
          formatter: (day: string) => formatDay(day, AXIS_DATES[size]),
        },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: Math.ceil(top / step) * step,
        interval: step,
        axisLabel: { color: theme['ink-2'], fontSize: 12, formatter: axisFormat },
        splitLine: { lineStyle: { color: theme.line, width: 1 } },
      },
      series: [
        {
          type: 'bar',
          data: buckets.map(b => b.value),
          barMaxWidth: 24,
          barCategoryGap: thin ? '22%' : '28%',
          itemStyle: { color: hasAverage ? theme[`${kind}-soft`] : strong, borderRadius: thin ? [2, 2, 0, 0] : [4, 4, 0, 0] },
          emphasis: { itemStyle: { color: strong } },
        },
        ...(hasAverage
          ? [{ type: 'line', data: buckets.map(b => b.average), showSymbol: false, lineStyle: { color: strong, width: 2, cap: 'round', join: 'round' }, itemStyle: { color: strong }, emphasis: { disabled: true }, z: 3 }]
          : []),
      ],
    }
  }, [buckets, size, kind, format, axisFormat, axisStep, unit, theme, strong, hasAverage])

  useEffect(() => {
    const instance = init(box.current!, null, { renderer: 'svg' })
    chart.current = instance
    const watcher = new ResizeObserver(() => instance.resize())
    watcher.observe(box.current!)
    return () => {
      watcher.disconnect()
      instance.dispose()
    }
  }, [])

  useEffect(() => chart.current?.setOption(option, { notMerge: true }), [option])

  return (
    <>
      <div ref={box} className="chart" style={{ height: 220 }} role="img" aria-label={label} />
      {hasAverage && (
        <div className="legend">
          <span><i style={{ background: theme[`${kind}-soft`] }} />Each day</span>
          <span><i className="stroke" style={{ background: strong }} />7-day average</span>
        </div>
      )}
    </>
  )
}

export function bucketTable(buckets: Bucket[], size: BucketSize, valueName: string, format: (v: number) => string): TableData {
  const head = size === 'day' ? ['Day', valueName, '7-day average'] : [size === 'week' ? 'Week' : 'Month', `${valueName} a day`, 'Days with data']
  const rows = [...buckets].reverse().map(b => [
    bucketName(b.start, size),
    b.value === null ? 'No data' : format(b.value),
    size === 'day' ? (b.average === null ? '' : format(b.average)) : String(b.days),
  ])
  return { head, rows }
}
