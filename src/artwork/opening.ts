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

export const words = ['DANGSU', 'GEUMGOK', 'FC'] as const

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
  const fc = row === 2
  const upper = row === 0
  const side = upper ? -1 : 1
  const anchor = upper ? 63.5 : 152.5
  const start = [60, 710, 1390][row]
  let finished = false
  return (ms: number, travel: number) => {
    if (finished) return
    const enter = out((ms - start) / (fc ? 630 : 990))
    const cut = smooth(ms, 1870 + 45 * row, 2370 + 45 * row)
    const vanish = fc ? smooth(ms, 2530, 2900) : 0
    opacity(group, smooth(ms, start, start + 270) * (1 - vanish))
    if (ms < start || vanish === 1) {
      if (vanish === 1) finished = true
      return
    }
    const spacing = mix(6, 11, cut)
    const size = fc ? 0.405 * (0.48 + 0.52 * enter) * (1 - 0.75 * vanish) : 0.65
    const initialX = 108 - ((width + spacing * (letters.length - 1)) * size) / 2
    const join = fc ? 0 : smooth(ms, 2720, 3690)
    const scale = mix(size, 1, join)
    const centerX = mix(30, anchor, join)
    const centerY = mix(50, 67, join)
    // The lower G travels farther. Let it clear the D before both rows converge.
    const x = mix(
      initialX + size * 30,
      anchor,
      fc ? 0 : smooth(ms, upper ? 2600 : 2570, upper ? 3510 : 3400),
    )
    const y = fc ? 72 : mix(72 + side * 76, 67, smooth(ms, upper ? 2770 : 2900, 3690))
    const slide = fc ? 0 : side * (1 - enter) * travel
    group.setAttribute(
      'transform',
      `translate(${x + slide - centerX * scale} ${y - centerY * scale}) scale(${scale})`,
    )

    const head = letters[0]
    head.path.setAttribute('d', join && head.join ? head.join(join) : head.cut(cut))

    // Fold the last letter first and close each gap in proportion to its width.
    let cursor = mix(head.width, anchor + 40.5, join)
    for (let i = 1; i < letters.length; i++) {
      const glyph = letters[i]
      const delay = (letters.length - i - 1) * 33 + row * 18
      const collapse = fc ? 0 : smooth(ms, 2550 + delay, 3080 + delay)
      const remaining = 1 - collapse
      opacity(glyph.path, 1 - smooth(collapse, 0.52, 1))
      if (!remaining) continue
      const height = 1 - 0.88 * collapse
      cursor += spacing * remaining
      glyph.path.setAttribute('d', glyph.cut(cut))
      glyph.path.setAttribute(
        'transform',
        `translate(${cursor} ${centerY - height * 50}) scale(${remaining} ${height})`,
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
  const duration = reduced ? 1250 : 5400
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
    const ms = reduced ? 3950 : elapsed
    if (elapsed >= duration) {
      done()
      return
    }
    draw.forEach((render) => render(ms, travel))
    const stamp = smooth(ms, 3420, 3850)
    opacity(frame, stamp)
    frame.setAttribute(
      'transform',
      `translate(108 72) scale(${1.09 - 0.09 * stamp}) translate(-108 -72)`,
    )
    const color = smooth(ms, 4190, 4750)
    opacity(ink, color)
    opacity(rim, 1 - color)
    mark.setAttribute(
      'fill',
      `rgb(${Math.round(255 - 5 * color)},${Math.round(255 - 9 * color)},${Math.round(255 - 17 * color)})`,
    )

    // A shallow arc settles precisely on the live masthead even after rotation.
    const fly = smooth(ms, 4000, 5240)
    const arc = Math.sin(Math.PI * fly)
    const x = endX * (fly + arc * 0.048)
    const y = endY * (fly - arc * 0.063)
    const scale = mix(1, endScale, fly + arc * 0.132)
    mark.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
    opacity(background, 1 - smooth(ms, 4530, 5330))
    opacity(skip, 1 - smooth(ms, 4130, 4520))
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
