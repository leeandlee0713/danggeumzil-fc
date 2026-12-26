import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronRight, Trophy } from 'lucide-react'
import type { Entry, Match } from '../data/types'
import { useClub } from '../context/ClubContext'
import { dateLabel, today } from '../lib'
import { Add, Empty, Section } from './UI'
import { EntryForm, Manage } from './Entries'

export function Calendar({
  month,
  list,
  events,
  day,
  pick,
}: {
  month: string
  list: Match[]
  events: Entry[]
  day: string
  pick: (v: string) => void
}) {
  const [year, n] = month.split('-').map(Number)
  const offset = new Date(year, n - 1, 1).getDay()
  const length = new Date(year, n, 0).getDate()
  const now = today()
  return (
    <section className="cal" aria-label="경기 일정 캘린더">
      <div className="cal-grid">
        {'일월화수목금토'.split('').map((d) => (
          <strong key={d}>{d}</strong>
        ))}
        {Array.from({ length: Math.ceil((offset + length) / 7) * 7 }, (_, i) => {
          const num = i - offset + 1
          if (num < 1 || num > length) return <span key={i} />
          const value = month + '-' + String(num).padStart(2, '0')
          const games = list.filter((m) => m.date === value)
          const cups = events.filter((e) => e.date <= value && (e.ending || e.date) >= value)
          const labels = [
            ...games.map((m) => m.time + ' ' + m.opponent),
            ...cups.map((e) => e.title),
          ]
          return (
            <button
              key={i}
              onClick={() => pick(value)}
              aria-label={[dateLabel(value), ...labels].join(' ')}
              aria-pressed={day === value}
              aria-current={now === value ? 'date' : undefined}
            >
              <b>{num}</b>
              <span className="cal-dots">
                {games.length > 0 && <i />}
                {cups.length > 0 && <i className="cup" />}
              </span>
              {labels.length > 0 && (
                <span className="cal-detail">
                  {labels[0]} {labels.length > 1 && '+' + (labels.length - 1)}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div className="cal-key">
        <i /> 경기 <i className="cup" /> 대회
      </div>
    </section>
  )
}

export function Tournaments({
  events,
  choose,
  add,
}: {
  events: Entry[]
  choose: (m: Match) => void
  add: (e: Entry) => void
}) {
  const { data } = useClub()
  const [create, setCreate] = useState(false)
  const [params] = useSearchParams()
  const now = today()
  const list = [...events].sort(
    (a, b) =>
      Number(b.id === params.get('event')) - Number(a.id === params.get('event')) ||
      b.date.localeCompare(a.date),
  )
  return (
    <section className="cups">
      <Section title="대회 일정과 결과">
        <Add label="대회 등록" action={() => setCreate(true)} />
      </Section>
      {!events.length && <Empty icon={Trophy}>등록된 대회가 없습니다.</Empty>}
      {list.map((item) => {
        const end = item.ending || item.date
        const games = data.matches
          .filter((m) => m.tournament === item.id)
          .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
        return (
          <article className="cup-panel" key={item.id}>
            <div className="flex justify-between items-center gap-2">
              <strong className="text-brand text-sm">
                {now < item.date ? '개최 예정' : now > end ? '종료' : '진행 중'}
              </strong>
              <Manage item={item} />
            </div>
            <h3>{item.title}</h3>
            <p className="muted">
              {dateLabel(item.date)} {end !== item.date && ' – ' + dateLabel(end)}{' '}
              {item.venue && ' · ' + item.venue}
            </p>
            {item.body && <p className="entry-prose">{item.body}</p>}
            <div className="day-head">
              <b>대회 경기 · {games.length}</b>
              <button className="text-link" onClick={() => add(item)}>
                경기 추가
              </button>
            </div>
            {games.map((m) => (
              <button className="match-event" key={m.id} onClick={() => choose(m)}>
                {m.date} {m.time} · {m.opponent}{' '}
                {m.result && m.result.scored + ' : ' + m.result.conceded}
                <ChevronRight size={16} />
              </button>
            ))}
          </article>
        )
      })}
      {create && <EntryForm kind="대회" close={() => setCreate(false)} />}
    </section>
  )
}
