import { useLayoutEffect, useRef } from 'react'
import { ChevronsRight } from 'lucide-react'
import { LOGO } from '../brand'

// Show on entry, including a deep link, and on every reload of the home route.
// Hash navigation within the app does not mount a new opening.
export function playOnEntry() {
  const nav = performance.getEntriesByType('navigation')[0] as
    PerformanceNavigationTiming | undefined
  return nav?.type !== 'reload' || /^#?\/?(?:\?.*)?$/.test(location.hash)
}

export function Opening({ done }: { done: () => void }) {
  const panel = useRef<HTMLDivElement>(null)
  const symbol = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const screen = panel.current!
    const mark = symbol.current!
    const crest = document.querySelector<HTMLImageElement>('.mast .brand img')!
    const previousOverflow = document.body.style.overflow
    const others = Array.from(screen.parentElement!.children).filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el !== screen && !el.inert,
    )
    others.forEach((el) => {
      el.inert = true
    })
    document.body.style.overflow = 'hidden'
    window.scrollTo(0, 0)
    function measure() {
      const to = crest.getBoundingClientRect()
      mark.style.setProperty('--end-x', to.left + to.width / 2 - screen.clientWidth / 2 + 'px')
      mark.style.setProperty('--end-y', to.top + to.height / 2 - screen.clientHeight / 2 + 'px')
      mark.style.setProperty('--end-scale', String(to.width / mark.offsetWidth))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(screen)
    observer.observe(crest)
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') done()
    }
    window.addEventListener('keydown', escape)
    const timeout = window.setTimeout(
      done,
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 1250 : 5400,
    )
    return () => {
      clearTimeout(timeout)
      window.removeEventListener('keydown', escape)
      document.body.style.overflow = previousOverflow
      others.forEach((el) => {
        el.inert = false
      })
      observer.disconnect()
    }
  }, [done])

  return (
    <div
      ref={panel}
      className="dgz-opening"
      role="dialog"
      aria-modal="true"
      aria-label="당금질FC 오프닝"
    >
      <div className="intro-red" aria-hidden="true">
        <div className="intro-stripe" />
      </div>
      <div className="intro-script" aria-label="DANGSU FC GEUMGOK">
        <div className="intro-top">
          <span>DANGSU</span>
        </div>
        <div className="intro-fc">
          <span>FC</span>
        </div>
        <div className="intro-bottom">
          <span>GEUMGOK</span>
        </div>
      </div>
      <div ref={symbol} className="intro-mark" aria-hidden="true">
        <img src={LOGO.white} alt="" />
        <img src={LOGO.color} alt="" />
      </div>
      <button type="button" className="skip-opening" onClick={done}>
        건너뛰기 <ChevronsRight size={16} />
      </button>
    </div>
  )
}
