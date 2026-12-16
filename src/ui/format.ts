export const formatCount = (n: number) => Math.round(n).toLocaleString()

export function formatDuration(seconds: number) {
  const minutes = Math.round(seconds / 60)
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
}

export const formatPercent = (share: number) => `${Math.abs(Math.round(share * 100))}%`

/** Axis labels for steps: 0, 5K, 10K. */
export const formatThousands = (value: number) => (value === 0 ? '0' : `${value / 1000}K`)
