import { useLayoutEffect, useRef, type PointerEvent, type ReactNode } from 'react'

/** A finger has to move this far sideways before it drags the lens, so a shaky tap stays a tap. */
const DRAG_START = 8

interface LensRowProps<T extends string> {
  className: string
  label: string
  items: { key: T; content: ReactNode }[]
  value: T
  onChange: (value: T) => void
  /** The tab bar moves between screens. Other rows choose what one screen shows. */
  isNavigation?: boolean
}

/** Choices in a row, where a lens of glass marks the chosen one. It travels to a tap, or follows a finger. */
export function LensRow<T extends string>({ className, label, items, value, onChange, isNavigation }: LensRowProps<T>) {
  const row = useRef<HTMLElement>(null)
  const lens = useRef<HTMLSpanElement>(null)
  const drag = useRef<{ x: number; y: number; moving: boolean }>(null)
  const chosen = items.findIndex(i => i.key === value)

  const buttons = () => [...row.current!.querySelectorAll('button')]
  const rest = () => {
    const at = buttons()[chosen]
    if (!at) return
    Object.assign(lens.current!.style, { width: `${at.offsetWidth}px`, height: `${at.offsetHeight}px`, transform: `translate(${at.offsetLeft}px, ${at.offsetTop}px)` })
  }

  useLayoutEffect(() => {
    rest()
    const { dataset } = row.current!
    if ('ready' in dataset && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      lens.current!.animate({ scale: ['1', '1.08 1.14', '1'] }, { duration: 420, easing: 'ease-out' })
    }
    // The first time, the lens is simply there. It only travels after that.
    const frame = requestAnimationFrame(() => (dataset.ready = ''))
    const watcher = new ResizeObserver(rest)
    watcher.observe(row.current!)
    return () => {
      cancelAnimationFrame(frame)
      watcher.disconnect()
    }
    // The position is measured again whenever another item is chosen.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [chosen])

  const nearest = (event: PointerEvent) => {
    const distance = (b: HTMLElement) => {
      const box = b.getBoundingClientRect()
      return Math.hypot(event.clientX - (box.x + box.width / 2), event.clientY - (box.y + box.height / 2))
    }
    return buttons().reduce((best, b) => (distance(b) < distance(best) ? b : best))
  }

  const move = (event: PointerEvent<HTMLElement>) => {
    // A mouse button can be released outside the row, where nothing tells this row about it.
    if (!event.buttons && !drag.current?.moving) drag.current = null
    const start = drag.current
    if (!start) return
    const [x, y] = [event.clientX - start.x, event.clientY - start.y]
    if (!start.moving) {
      if (Math.abs(x) < DRAG_START || Math.abs(x) < Math.abs(y)) return
      start.moving = true
      row.current!.setPointerCapture(event.pointerId)
      row.current!.dataset.dragging = ''
    }
    const over = nearest(event)
    const box = row.current!.getBoundingClientRect()
    const width = lens.current!.offsetWidth
    const left = Math.min(Math.max(event.clientX - box.x - width / 2, 4), box.width - width - 4)
    lens.current!.style.transform = `translate(${left}px, ${over.offsetTop}px)`
  }

  const end = (event: PointerEvent<HTMLElement>) => {
    const wasMoving = drag.current?.moving
    drag.current = null
    if (!wasMoving) return
    delete row.current!.dataset.dragging
    const next = event.type === 'pointerup' ? items[buttons().indexOf(nearest(event) as HTMLButtonElement)].key : value
    if (next === value) rest()
    else onChange(next)
  }

  const Row = isNavigation ? 'nav' : 'div'
  return (
    <Row
      ref={node => { row.current = node }}
      className={`lens-row ${className}`}
      role={isNavigation ? undefined : 'group'}
      aria-label={label}
      onPointerDown={e => { if (e.isPrimary) drag.current = { x: e.clientX, y: e.clientY, moving: false } }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span ref={lens} className="lens" aria-hidden="true" />
      {items.map(({ key, content }) => (
        <button key={key} {...(isNavigation ? { 'aria-current': key === value ? 'page' as const : undefined } : { 'aria-pressed': key === value })} onClick={() => onChange(key)}>{content}</button>
      ))}
    </Row>
  )
}
