import { useLayoutEffect, useRef, type ReactNode } from 'react'

/**
 * A map over the full width, with glass controls floating on it. This is where glass looks like glass, because there is
 * something behind it. Without a map, the same parts simply stand below each other.
 */
export function Stage({ map, top, children }: { map?: ReactNode; top: ReactNode; children?: ReactNode }) {
  const stage = useRef<HTMLElement>(null)
  const controls = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)

  const [hasMap, hasPanel] = [Boolean(map), Boolean(children)]
  useLayoutEffect(() => {
    // The map's own buttons, scale and credits stay between the controls on top and the panel, however tall those are.
    const measure = () => {
      stage.current!.style.setProperty('--controls', `${controls.current!.offsetTop + controls.current!.offsetHeight}px`)
      stage.current!.style.setProperty('--panel', `${panel.current?.offsetHeight ?? 0}px`)
    }
    const watcher = new ResizeObserver(measure)
    watcher.observe(controls.current!)
    if (panel.current) watcher.observe(panel.current)
    measure()
    return () => watcher.disconnect()
  }, [hasMap, hasPanel])

  return (
    <div ref={node => { stage.current = node }} className={hasMap ? 'stage' : 'stage plain'}>
      {map}
      <div ref={controls} className="stage-top">{top}</div>
      {hasPanel && <section ref={panel} className={hasMap ? 'stage-panel glass panel' : 'card'}>{children}</section>}
    </div>
  )
}
