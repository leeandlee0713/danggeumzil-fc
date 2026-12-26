import { dg } from './dg'

// Each pair shares the same pen order. The rounded turns flatten into mitred
// corners before the two initials take the exact vertices of the master badge.
const number = /-?\d+(?:\.\d+)?/g
function interpolate(from: string, to: string) {
  const a = from.match(number)!.map(Number)
  const b = to.match(number)!.map(Number)
  if (a.length !== b.length) throw new Error('Mismatched DG letter outlines')
  const commands = from.split(number)
  return (progress: number) => {
    if (progress <= 0) return from
    if (progress >= 1) return to
    let path = commands[0]
    for (let i = 0; i < a.length; i++) {
      path += Math.round((a[i] + (b[i] - a[i]) * progress) * 100) / 100 + commands[i + 1]
    }
    return path
  }
}

function glyph(width: number, round: string, block: string, badge?: string) {
  const cut = interpolate(round, block)
  // A quadratic with its control on the chord can now be drawn as a straight line.
  const join = badge ? interpolate(block.replace(/Q-?\d+ -?\d+ /g, 'L'), badge) : null
  return { width, cut, join }
}

// Bespoke condensed lettering on a 100-unit cap height. D and G keep their
// counters and the G crossbar throughout the transition.
export const alphabet = {
  D: glyph(
    60,
    'M0 0L30 0Q60 0 60 30L60 70Q60 100 30 100L18 100 0 100 0 86 0 14ZM22 20L30 20Q38 20 38 29L38 71Q38 80 30 80L22 80Z',
    'M-4 0L48 0Q54 6 60 12L60 88Q54 94 48 100L18 100 -4 100 0 94 0 6ZM21 20L35 20Q37 22 39 24L39 76Q37 78 35 80L21 80Z',
    dg.d,
  ),
  G: glyph(
    60,
    'M0 30Q0 0 30 0L30 0Q60 0 60 30L60 35 38 35 38 28Q38 20 30 20Q22 20 22 29L22 71Q22 80 30 80Q38 80 38 71L38 62 29 62 29 44 60 44 60 70Q60 100 30 100L30 100 30 100Q0 100 0 70Z',
    'M0 12Q6 6 12 0L64 0Q62 3 60 6L60 35 39 35 39 20Q32 20 25 20Q23 22 21 24L21 76Q23 78 25 80Q32 80 39 80L39 62 28 62 28 44 60 44 60 94Q62 97 64 100L32 100 12 100Q6 94 0 88Z',
    dg.g,
  ),
  A: glyph(
    64,
    'M0 100L19 0 45 0 64 100 42 100 40 85 24 85 22 100ZM26 66L38 66 32 29Z',
    'M0 100L16 0 48 0 64 100 43 100 41 84 23 84 21 100ZM25 65L39 65 32 20Z',
  ),
  N: glyph(
    62,
    'M0 100L0 0 21 0 42 51 42 0 62 0 62 100 41 100 20 49 20 100Z',
    'M0 100L0 0 20 0 42 54 42 0 62 0 62 100 42 100 20 46 20 100Z',
  ),
  S: glyph(
    58,
    'M58 32L37 32 37 27Q37 19 29 19Q21 19 21 26Q21 32 30 38L43 47Q58 57 58 74L58 74Q58 100 29 100L29 100Q0 100 0 74L0 68 21 68 21 73Q21 81 29 81Q37 81 37 74Q37 68 28 62L15 53Q0 43 0 26L0 26Q0 0 29 0L29 0Q58 0 58 26Z',
    'M58 32L37 32 37 20Q33 20 29 20Q25 20 21 20Q21 27 21 34L48 48Q53 53 58 58L58 88Q52 94 46 100L12 100Q6 94 0 88L0 68 21 68 21 80Q25 80 29 80Q33 80 37 80Q37 73 37 66L10 52Q5 47 0 42L0 12Q6 6 12 0L46 0Q52 6 58 12Z',
  ),
  U: glyph(
    60,
    'M0 0L22 0 22 71Q22 80 30 80Q38 80 38 71L38 0 60 0 60 70Q60 100 30 100L30 100Q0 100 0 70Z',
    'M0 0L21 0 21 80Q25 80 30 80Q35 80 39 80L39 0 60 0 60 88Q54 94 48 100L12 100Q6 94 0 88Z',
  ),
  E: glyph(
    51,
    'M0 0L51 0 51 20 22 20 22 40 46 40 46 60 22 60 22 80 51 80 51 100 0 100Z',
    'M0 0L51 0 51 20 21 20 21 40 47 40 47 60 21 60 21 80 51 80 51 100 0 100Z',
  ),
  M: glyph(
    78,
    'M0 100L0 0 22 0 39 37 56 0 78 0 78 100 57 100 57 44 40 77 38 77 21 44 21 100Z',
    'M0 100L0 0 23 0 39 40 55 0 78 0 78 100 57 100 57 43 43 76 35 76 21 43 21 100Z',
  ),
  O: glyph(
    60,
    'M0 30Q0 0 30 0L30 0Q60 0 60 30L60 70Q60 100 30 100L30 100Q0 100 0 70ZM22 29Q22 20 30 20Q38 20 38 29L38 71Q38 80 30 80Q22 80 22 71Z',
    'M0 12Q6 6 12 0L48 0Q54 6 60 12L60 88Q54 94 48 100L12 100Q6 94 0 88ZM21 20Q25 20 30 20Q35 20 39 20L39 80Q35 80 30 80Q25 80 21 80Z',
  ),
  K: glyph(
    64,
    'M0 0L22 0 22 37 41 0 64 0 40 44 64 100 41 100 27 65 22 73 22 100 0 100Z',
    'M0 0L21 0 21 40 41 0 64 0 39 46 64 100 40 100 26 65 21 72 21 100 0 100Z',
  ),
  F: glyph(
    51,
    'M0 0L51 0 51 20 22 20 22 41 46 41 46 61 22 61 22 100 0 100Z',
    'M0 0L51 0 51 20 21 20 21 41 46 41 46 61 21 61 21 100 0 100Z',
  ),
  C: glyph(
    60,
    'M60 38L38 38 38 29Q38 20 30 20Q22 20 22 29L22 71Q22 80 30 80Q38 80 38 71L38 62 60 62 60 70Q60 100 30 100L30 100Q0 100 0 70L0 30Q0 0 30 0L30 0Q60 0 60 30Z',
    'M60 38L39 38 39 20Q35 20 30 20Q25 20 21 20L21 80Q25 80 30 80Q35 80 39 80L39 62 60 62 60 88Q54 94 48 100L12 100Q6 94 0 88L0 12Q6 6 12 0L48 0Q54 6 60 12Z',
  ),
}
