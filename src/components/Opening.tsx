import { useLayoutEffect, useRef } from 'react'
import { ChevronsRight } from 'lucide-react'
import { dg } from '../artwork/dg'
import { animateOpening, words } from '../artwork/opening'

// Show on entry, including a deep link, and on every reload of the home route.
// Hash navigation within the app does not mount a new opening.
export function playOnEntry() {
  const nav = performance.getEntriesByType('navigation')[0] as
    PerformanceNavigationTiming | undefined
  return nav?.type !== 'reload' || /^#?\/?(?:\?.*)?$/.test(location.hash)
}

export function Opening({ done }: { done: () => void }) {
  const panel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const screen = panel.current!
    const crest = document.querySelector<HTMLImageElement>('.mast .brand img')!
    const previousOverflow = document.body.style.overflow
    const root = document.documentElement
    const previousGutter = root.style.scrollbarGutter
    if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = 'stable'
    const others = Array.from(screen.parentElement!.children).filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el !== screen && !el.inert,
    )
    others.forEach((el) => {
      el.inert = true
    })
    document.body.style.overflow = 'hidden'
    window.scrollTo(0, 0)
    const stop = animateOpening(screen, crest, done)
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') done()
    }
    window.addEventListener('keydown', escape)
    return () => {
      stop()
      window.removeEventListener('keydown', escape)
      document.body.style.overflow = previousOverflow
      root.style.scrollbarGutter = previousGutter
      others.forEach((el) => {
        el.inert = false
      })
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
      <svg
        className="intro-mark"
        viewBox="0 0 216 144"
        role="img"
        aria-label="DANGSU FC GEUMGOK · DG"
        fillRule="evenodd"
      >
        <g className="intro-frame" opacity="0">
          <g className="intro-ink">
            <path fill="#5A0B18" d={dg.outer} />
            <path fill="#C8102E" d={dg.red} />
            <path fill="#5A0B18" d={dg.core} />
          </g>
          <path className="intro-rim" fill="#fff" d={dg.outer + dg.red} />
        </g>
        {words.map((word) => (
          <g key={word} data-word={word} opacity="0">
            {Array.from(word, (_, i) => (
              <path key={i} />
            ))}
          </g>
        ))}
      </svg>
      <button type="button" className="skip-opening" onClick={done}>
        건너뛰기 <ChevronsRight size={16} />
      </button>
    </div>
  )
}
