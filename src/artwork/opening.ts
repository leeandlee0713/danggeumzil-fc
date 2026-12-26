import { alphabet } from './lettering'

const mix = (start: number, end: number, t: number) => start + (end - start) * t
const clamp = (t: number) => Math.min(1, Math.max(0, t))
function smooth(t: number, start: number, end: number) {
  const x = clamp((t - start) / (end - start))
  return x * x * (3 - 2 * x)
}
const out = (t: number) => 1 - (1 - clamp(t)) ** 4
const opacity = (node: SVGElement | HTMLElement, value: number) => {
  node.style.opacity = String(value)
}

export const words = ['DANGSU', 'GEUMGOK'] as const

// All lettering stays inside a single SVG scene. The leading paths never fade
// out or get replaced. Their final coordinates are those of the coloured badge.
function line(group: SVGGElement, row: number) {
  const word = words[row]
  const nodes = group.querySelectorAll('path')
  const letters = Array.from(word, (key, i) => ({
    ...alphabet[key as keyof typeof alphabet],
    path: nodes[i],
  }))
  const width = letters.reduce((total, glyph) => total + glyph.width, 0)
  const upper = row === 0
  const side = upper ? -1 : 1
  const anchor = upper ? 63.5 : 152.5
  const start = upper ? 30 : 330
  // Grow away from the shared seam, keeping the lines close through each accent.
  const pulse = (ms: number, i: number) => {
    const t = ms - (upper ? i : letters.length - i - 1) * 32
    return smooth(t, 1120, 1300) - smooth(t, 1300, 1490)
  }
  let finished = false
  return (ms: number, travel: number) => {
    if (finished || ms < start) return
    const enter = out((ms - start) / 700)
    opacity(group, smooth(ms, start, start + 180))

    const cut = smooth(ms, 1230 + 40 * row, 1610 + 40 * row)
    const spacing = mix(6, 10, cut)
    const span = mix(304, 330, cut)
    const height = mix(0.71, 0.74, cut)
    // Include the D's left spur so the outside edges of the two lines align.
    const spur = upper ? 4 * cut : 0
    const widthScale = span / (width + spacing * (letters.length - 1) + spur)
    const initialX = 108 - span / 2 + widthScale * (30 + spur)
    const slide = side * (1 - enter) * travel

    // The lower G travels farther. Separate the initials horizontally first.
    const shift = smooth(ms, upper ? 1680 : 1670, upper ? 2030 : 1990)
    const join = smooth(ms, 1980, 2290)
    const scaleX = mix(widthScale, 1, join)
    const scaleY = mix(height, 1, join)
    const centerX = mix(30, anchor, join)
    const centerY = mix(50, 67, join)
    const x = mix(initialX, anchor, shift) + slide
    const y = mix(72 + side * (height * 50 + 2), 67, smooth(ms, 1870, 2290))
    group.setAttribute(
      'transform',
      `translate(${x - centerX * scaleX} ${y - centerY * scaleY}) scale(${scaleX} ${scaleY})`,
    )

    // Fold back toward the initials, outermost letters first.
    let cursor = 0
    for (let i = 0; i < letters.length; i++) {
      const glyph = letters[i]
      const delay = (letters.length - i - 1) * 16
      const collapse = i === 0 ? 0 : smooth(ms, 1650 + delay, 1900 + delay)
      const remaining = 1 - collapse
      if (i > 0) {
        opacity(glyph.path, 1 - smooth(collapse, 0.52, 1))
        if (!remaining) continue
        cursor += spacing * remaining
      }
      const lift = pulse(ms, i) * 0.32
      const rise = 44 * collapse - (upper ? 100 * lift : 0)
      glyph.path.setAttribute('d', join && glyph.join ? glyph.join(join) : glyph.cut(cut))
      glyph.path.setAttribute(
        'transform',
        `translate(${cursor} ${rise}) scale(${remaining} ${1 + lift - 0.88 * collapse})`,
      )
      cursor += glyph.width * remaining
    }
    if (join === 1) {
      group.removeAttribute('transform')
      finished = true
    }
  }
}

export function animateOpening(screen: HTMLDivElement, crest: HTMLImageElement, done: () => void) {
  const mark = screen.querySelector<SVGSVGElement>('.intro-mark')!
  const background = screen.querySelector<HTMLElement>('.intro-red')!
  const skip = screen.querySelector<HTMLElement>('.skip-opening')!
  const frame = mark.querySelector<SVGGElement>('.intro-frame')!
  const ink = mark.querySelector<SVGGElement>('.intro-ink')!
  const rim = mark.querySelector<SVGPathElement>('.intro-rim')!
  const draw = Array.from(mark.querySelectorAll<SVGGElement>('[data-word]'), line)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const badgeReady = 2430
  const duration = reduced ? 1250 : 3900
  let travel = 0,
    endX = 0,
    endY = 0,
    endScale = 1
  function measure() {
    // CSS transforms affect getBoundingClientRect, so use the unscaled width.
    const width = parseFloat(getComputedStyle(mark).width)
    const to = crest.getBoundingClientRect()
    travel = 270 + (screen.clientWidth * 108) / width
    endX = to.left + to.width / 2 - screen.clientWidth / 2
    endY = to.top + to.height / 2 - screen.clientHeight / 2
    endScale = to.width / width
  }
  measure()
  const resize = new ResizeObserver(measure)
  resize.observe(screen)
  resize.observe(crest)
  const started = performance.now()
  let request = 0
  function paint(now: number) {
    const elapsed = now - started
    const ms = reduced ? badgeReady : elapsed
    if (elapsed >= duration) {
      done()
      return
    }
    draw.forEach((render) => render(ms, travel))
    const stamp = smooth(ms, 2150, badgeReady)
    opacity(frame, stamp)
    frame.setAttribute(
      'transform',
      `translate(108 72) scale(${1.09 - 0.09 * stamp}) translate(-108 -72)`,
    )
    const color = smooth(ms, 2860, 3400)
    opacity(ink, color)
    opacity(rim, 1 - color)
    mark.setAttribute(
      'fill',
      `rgb(${Math.round(255 - 5 * color)},${Math.round(255 - 9 * color)},${Math.round(255 - 17 * color)})`,
    )

    // A shallow arc settles precisely on the live masthead even after rotation.
    const fly = smooth(ms, 2710, 3780)
    const arc = Math.sin(Math.PI * fly)
    const x = endX * (fly + arc * 0.048)
    const y = endY * (fly - arc * 0.063)
    const scale = mix(1, endScale, fly + arc * 0.132)
    mark.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
    opacity(background, 1 - smooth(ms, 3260, 3840))
    opacity(skip, 1 - smooth(ms, 2800, 3090))
    if (reduced) opacity(screen, 1 - smooth(elapsed, 1050, duration))
    request = requestAnimationFrame(paint)
  }
  paint(started)
  const timeout = window.setTimeout(done, duration)
  return () => {
    clearTimeout(timeout)
    cancelAnimationFrame(request)
    resize.disconnect()
  }
}
