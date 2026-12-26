import type { Player, Lineup, Match, Votes, Vote, RecordKey } from './data/types'

export const today = () =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
export const thisMonth = () => today().slice(0, 7)
export const dateLabel = (value: string) =>
  new Date(value + 'T00:00:00+09:00').toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
    timeZone: 'Asia/Seoul',
  })
export function shiftMonth(value: string, delta: number) {
  const [year, month] = value.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1 + delta, 1)).toISOString().slice(0, 7)
}
export const won = (n: number) => n.toLocaleString('ko-KR') + '원'
export const uid = () => crypto.randomUUID()
export const getText = (data: FormData, key: string) => String(data.get(key) ?? '').trim()
export function stat(player: Player, key: RecordKey | 'points') {
  const { goals, assists } = player.stats
  return key === 'points'
    ? goals !== undefined && assists !== undefined
      ? goals + assists
      : undefined
    : player.stats[key]
}

export function upcoming(list: Match[]) {
  return list
    .filter((m) => !m.result && m.date >= today())
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
}
export const options: Vote[] = ['참석', '불참', '미정']
export const count = (votes: Votes, value: Vote) =>
  Object.values(votes).filter((v) => v === value).length
export function lineupSizes(lineup: Lineup) {
  return [1, ...lineup.formation.split('-').map(Number)]
}
export function videoId(value: string) {
  try {
    const u = new URL(value)
    const host = u.hostname.replace(/^(www\.|m\.)/, '')
    const path = u.pathname.split('/')
    const id =
      host === 'youtu.be'
        ? path[1]
        : ['youtube.com', 'youtube-nocookie.com'].includes(host)
          ? ['shorts', 'embed', 'live'].includes(path[1])
            ? path[2]
            : u.searchParams.get('v')
          : null
    return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null
  } catch {
    return null
  }
}
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = text
    area.style.position = 'fixed'
    area.style.opacity = '0'
    const target = document.querySelector('dialog[open]') ?? document.body
    target.append(area)
    area.select()
    try {
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      area.remove()
    }
  }
}
