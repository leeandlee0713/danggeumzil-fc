import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  MapPin,
  Megaphone,
  ParkingCircle,
  Pencil,
  Shirt,
  Trophy,
} from 'lucide-react'
import { Calendar, Tournaments } from '../components/Calendar'
import { Add, Empty, Head, Modal, MonthPicker, Save, Section, Tabs, Video } from '../components/UI'
import { reason } from '../server'
import { useClub } from '../context/ClubContext'
import { type Match, type Vote, positions, type RecordKey } from '../data/types'
import {
  count,
  dateLabel,
  getText,
  options,
  thisMonth,
  today,
  uid,
  upcoming,
  videoId,
} from '../lib'

function MatchEditor({
  existing,
  initialDate,
  tournament,
  done,
  close,
}: {
  initialDate?: string
  tournament?: string
  existing?: Match
  done: (m: Match) => void
  close: () => void
}) {
  const { team, data } = useClub()
  const [original] = useState(existing)
  const [error, setError] = useState('')
  const [report, setReport] = useState(Boolean(existing?.result))
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const field = (name: string) => getText(form, name)
    if (!field('opponent') || !field('venue')) return setError('상대팀과 구장을 확인해 주세요.')
    if (report && field('date') > today())
      return setError('예정 경기에는 결과를 등록할 수 없습니다.')
    if (report && field('video') && !videoId(field('video')))
      return setError('YouTube 영상 주소를 확인해 주세요.')
    const match: Match = {
      id: original?.id ?? uid(),
      version: original?.version,
      date: field('date'),
      time: field('time'),
      opponent: field('opponent'),
      tournament: field('tournament'),
      venue: field('venue'),
      parking: field('parking'),
      kit: field('kit') as Match['kit'],
      votes: existing?.votes ?? {},
      lineups: original?.lineups ?? {},
      result: report
        ? {
            scored: Number(field('scored')),
            conceded: Number(field('conceded')),
            goals: field('goals'),
            mom: field('mom'),
            video: field('video'),
          }
        : undefined,
    }
    try {
      await team.saveMatch(match)
      done(match)
    } catch (e) {
      setError(reason(e))
    }
  }
  return (
    <Modal title={existing ? '경기 수정 및 결과 등록' : '경기 등록'} close={close} wide>
      <form className="fields two" onSubmit={submit}>
        <label>
          경기일
          <input name="date" type="date" required defaultValue={existing?.date ?? initialDate} />
        </label>
        <label>
          시작 시간
          <input name="time" type="time" required defaultValue={existing?.time} />
        </label>
        <label>
          상대팀
          <input name="opponent" required maxLength={32} defaultValue={existing?.opponent} />
        </label>
        <label>
          구장명
          <input name="venue" required maxLength={80} defaultValue={existing?.venue} />
        </label>
        <label className="full">
          대회
          <select name="tournament" defaultValue={existing?.tournament || tournament || ''}>
            <option value="">일반 경기</option>
            {data.entries
              .filter((e) => e.kind === '대회')
              .map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))}
          </select>
        </label>
        <label>
          주차 안내
          <input name="parking" maxLength={180} defaultValue={existing?.parking} />
        </label>
        <label>
          착용 유니폼
          <select name="kit" defaultValue={existing?.kit ?? ''}>
            <option value="">미정</option>
            <option value="홈">홈 (레드/화이트 스트라이프)</option>
            <option>어웨이</option>
          </select>
        </label>
        <label className="full check">
          <input type="checkbox" checked={report} onChange={(e) => setReport(e.target.checked)} />
          종료한 경기 결과 등록
        </label>
        {report && (
          <>
            <label>
              당금질FC 득점
              <input
                type="number"
                min="0"
                max="99"
                name="scored"
                required
                defaultValue={existing?.result?.scored}
              />
            </label>
            <label>
              상대팀 득점
              <input
                type="number"
                min="0"
                max="99"
                name="conceded"
                required
                defaultValue={existing?.result?.conceded}
              />
            </label>
            <label className="full">
              득점 및 어시스트 기록
              <textarea
                rows={3}
                maxLength={2000}
                name="goals"
                defaultValue={existing?.result?.goals}
              />
            </label>
            <label>
              경기 MOM
              <input name="mom" maxLength={30} defaultValue={existing?.result?.mom} />
            </label>
            <label>
              YouTube 하이라이트 URL
              <input type="url" name="video" defaultValue={existing?.result?.video} />
            </label>
          </>
        )}
        <Save error={error} busy={team.pending} />
        {original && team.snapshot?.staffRoom && (
          <button
            type="button"
            className="full text-sm text-brand"
            disabled={team.pending}
            onClick={async () => {
              if (!confirm('이 경기와 참석 투표, 라인업을 삭제할까요?')) return
              try {
                await team.write('delete_match', { id: original.id }, '경기를 삭제했습니다.')
                close()
              } catch (e) {
                setError(reason(e))
              }
            }}
          >
            경기 삭제
          </button>
        )}
      </form>
    </Modal>
  )
}

function Voting({ match }: { match: Match }) {
  const { team, toast } = useClub()
  const [pending, setPending] = useState<Vote | null>(null)
  const selected = pending ?? match.myVote
  async function vote(v: Vote) {
    if (pending || v === selected) return
    setPending(v)
    try {
      await team.vote(match.id, v)
    } catch (error) {
      toast(reason(error))
    } finally {
      setPending(null)
    }
  }
  return (
    <div>
      <div className="flex justify-between items-center mb-3">
        <h3 className="font-bold">참석 투표</h3>
        <small aria-live="polite" className="font-semibold text-brand">
          {pending ? '저장 중…' : selected ? '내 응답 · ' + selected : '미응답'}
        </small>
      </div>
      <div className="votes">
        {options.map((v) => (
          <button
            key={v}
            aria-pressed={v === selected}
            disabled={team.pending}
            onClick={() => void vote(v)}
          >
            <span>
              {v === selected && <Check size={15} />}
              {v}
            </span>
            <b>
              {count(match.votes, v) +
                (pending ? Number(v === pending) - Number(v === match.myVote) : 0)}
            </b>
          </button>
        ))}
      </div>
    </div>
  )
}

function MatchCard({ match, home = false }: { match: Match; home?: boolean }) {
  const { data } = useClub()
  const { result } = match
  const canVote = !result && match.date >= today()
  const present = data.players.filter((p) => match.votes[p.id] === '참석')
  const total = count(match.votes, '참석')
  return (
    <article className="match-card">
      <div className="match-info">
        <div>
          <p className="match-time">
            <CalendarDays size={17} />
            {dateLabel(match.date)} <Clock3 size={17} />
            {match.time}
          </p>
          <h2 className="versus">
            당금질FC <span>{result ? result.scored + ' : ' + result.conceded : 'VS'}</span>{' '}
            {match.opponent}
          </h2>
          <div className="match-meta">
            <p>
              <MapPin size={17} />
              {match.venue}{' '}
              <a
                target="_blank"
                rel="noreferrer"
                href={'https://map.kakao.com/link/search/' + encodeURIComponent(match.venue)}
              >
                카카오맵
              </a>
              <a
                target="_blank"
                rel="noreferrer"
                href={'https://map.naver.com/p/search/' + encodeURIComponent(match.venue)}
              >
                네이버지도
              </a>
            </p>
            {match.parking && (
              <p>
                <ParkingCircle size={17} />
                {match.parking}
              </p>
            )}
            {match.kit && (
              <p>
                <Shirt size={17} />
                착용 유니폼{' '}
                <b className="kit-badge">
                  {match.kit === '홈' ? '홈 · 레드/화이트 스트라이프' : '어웨이'}
                </b>
              </p>
            )}
          </div>
        </div>
        {canVote ? (
          <Voting match={match} />
        ) : (
          <div>
            <h3 className="font-extrabold text-xl mb-3">경기 리포트</h3>
            {result ? (
              <div className="space-y-2">
                {result.mom && (
                  <p>
                    <b className="text-brand mr-2">MOM</b>
                    {result.mom}
                  </p>
                )}
                {result.goals && <p className="whitespace-pre-line">{result.goals}</p>}
                {result.video && (
                  <Video url={result.video} title={match.opponent + '전 하이라이트'} />
                )}
              </div>
            ) : (
              <p className="muted">등록된 경기 결과가 없습니다.</p>
            )}
          </div>
        )}
      </div>
      {home ? (
        <Link className="more-line" to={'/matches?id=' + match.id}>
          경기 상세와 참석 현황 <ArrowRight size={17} />
        </Link>
      ) : (
        <div className="balance">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h3 className="font-bold">포지션별 참석 현황</h3>
            <p className="muted">
              {options.map((v) => v + ' ' + count(match.votes, v) + '명').join(' · ')}
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mt-5">
            {[...positions].reverse().map((pos) => {
              const group = present.filter((p) => p.position === pos)
              return (
                <div key={pos}>
                  <div className="flex justify-between items-center">
                    <b className="display text-xl">{pos}</b>
                    <b className="text-sm">{group.length}명</b>
                  </div>
                  <div className="h-1.5 bg-gray-200 my-2">
                    <div
                      className="h-full bg-brand"
                      style={{ width: (total ? (group.length / total) * 100 : 0) + '%' }}
                    />
                  </div>
                  <p className="muted">{group.map((p) => p.name).join(', ')}</p>
                </div>
              )
            })}
          </div>
          {total > present.length && (
            <p className="muted mt-2">포지션 미연결 {total - present.length}명</p>
          )}
        </div>
      )}
    </article>
  )
}

function Leaders() {
  const { data } = useClub()
  const last = data.matches
    .filter((m) => m.result)
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))[0]
  const columns: [RecordKey, string, string][] = [
    ['goals', '시즌 득점', '골'],
    ['assists', '시즌 어시스트', '회'],
    ['attendance', '시즌 출석률', '%'],
  ]
  const haveStats = columns.some(([key]) => data.players.some((p) => p.stats[key] !== undefined))
  return (
    <section>
      <Section title="이달의 리더보드">
        <Link className="text-link" to="/records">
          기록실 <ArrowRight size={16} />
        </Link>
      </Section>
      {!last && !haveStats ? (
        <Empty icon={Trophy}>아직 등록된 경기 결과나 시즌 기록이 없습니다.</Empty>
      ) : (
        <div className="leader-grid">
          {last?.result && (
            <div>
              <p>직전 경기 · {last.date}</p>
              <strong>
                {last.result.scored} : {last.result.conceded}
              </strong>
              <b>vs {last.opponent}</b>
              {last.result.mom && <span>MOM · {last.result.mom}</span>}
            </div>
          )}
          {columns.map(([key, label, unit]) => {
            const high = Math.max(...data.players.map((p) => p.stats[key] ?? -1))
            const leaders = data.players.filter((p) => p.stats[key] === high)
            return (
              high >= 0 && (
                <div key={key}>
                  <p>{label} 1위</p>
                  <strong>
                    {high}
                    <small>{unit}</small>
                  </strong>
                  <b>{leaders.map((p) => p.name).join(', ')}</b>
                </div>
              )
            )
          })}
        </div>
      )}
    </section>
  )
}

function Connection() {
  const { team } = useClub()
  return (
    <p className="sync-line" data-live={team.online && !team.failure}>
      <i />
      {team.failure ? '연결 확인 필요' : team.online ? '실시간 연결됨' : '동기화 중'}
      <span>경기 기록 · 참석 투표</span>
    </p>
  )
}
export function Dashboard() {
  const { data } = useClub()
  const [editing, setEditing] = useState(false)
  const [detail, showDetail] = useState(false)
  const next = upcoming(data.matches)[0]
  const notice = data.entries.find((e) => e.category === '공지')
  return (
    <div className="home-feed">
      <section className={'cloth member-cloth' + (next ? ' has-fixture' : '')}>
        <div className="cloth-top">
          <div className="dashboard-panel">
            <div className="section-head">
              <h1>다음 경기</h1>
              <Link className="text-link" to="/matches">
                전체 일정 <ArrowRight size={16} />
              </Link>
            </div>
            {next ? (
              <>
                <button type="button" className="fixture-button" onClick={() => showDetail(true)}>
                  <b>
                    당금질FC <i>VS</i> {next.opponent}
                  </b>
                  <ChevronRight size={18} />
                  <span>
                    {dateLabel(next.date)} · {next.time} · {next.venue}
                  </span>
                </button>
                <Voting match={next} />
              </>
            ) : (
              <div className="no-next">
                <span>예정된 경기가 없습니다.</span>
                <Add label="경기 등록" action={() => setEditing(true)} />
              </div>
            )}
          </div>
        </div>
        <div className="cloth-space" role="img" aria-label="붉은 원단에 수놓은 DG 엠블럼" />
        <div className="cloth-bottom">
          <div className="dashboard-panel">
            {(notice || data.club.notice) && (
              <Link to={notice ? '/media?tab=notice' : '/club-ops'} className="notice-link">
                <Megaphone size={16} />
                <b>공지</b>
                <span>{notice?.title || data.club.notice}</span>
                <ChevronRight size={15} />
              </Link>
            )}
            <Leaders />
            <Connection />
          </div>
        </div>
      </section>
      <div className="wrap shortcuts">
        {[
          ['/squad?tab=tactics', '전술'],
          ['/club-ops', '팀 운영 및 회비'],
          ['/media', '미디어 및 라운지'],
        ].map(([path, label]) => (
          <Link key={path} to={path}>
            {label}
            <ChevronRight size={18} />
          </Link>
        ))}
      </div>
      {detail && next && (
        <Modal title="다음 경기" close={() => showDetail(false)} wide>
          <MatchCard match={next} home />
        </Modal>
      )}
      {editing && <MatchEditor close={() => setEditing(false)} done={() => setEditing(false)} />}
    </div>
  )
}

export function Matches() {
  const { data } = useClub()
  const [search, update] = useSearchParams()
  const target = data.matches.find((m) => m.id === search.get('id')) ?? upcoming(data.matches)[0]
  const events = data.entries.filter((e) => e.kind === '대회')
  const [tournament, setTournament] = useState('')
  const tab = search.get('tab') === 'events' ? '대회' : '경기 일정'
  const [month, setMonth] = useState(target?.date.slice(0, 7) ?? thisMonth())
  const [day, setDay] = useState('')
  const [selectedId, setSelected] = useState<string | undefined>(target?.id)
  const [editing, setEditing] = useState<'add' | 'edit' | null>(null)
  const list = data.matches
    .filter((m) => m.date.startsWith(month))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const dayList = day ? list.filter((m) => m.date === day) : list
  const selected = dayList.find((m) => m.id === selectedId) ?? dayList[0]
  function changeMonth(value: string) {
    setMonth(value)
    setDay('')
    setSelected(undefined)
  }
  function choose(match: Match) {
    setMonth(match.date.slice(0, 7))
    setDay('')
    setSelected(match.id)
    setTournament('')
    setEditing(null)
    update({ id: match.id }, { replace: true })
  }
  return (
    <div className="wrap space-end">
      <Head en="MATCH CENTER" title="매치 & 대회">
        {tab === '경기 일정' && <Add label="경기 등록" action={() => setEditing('add')} />}
      </Head>
      <Tabs
        label="매치 & 대회"
        items={['경기 일정', '대회']}
        current={tab}
        change={(v) => update(v === '대회' ? { tab: 'events' } : {})}
      />
      {tab === '대회' ? (
        <Tournaments
          events={events}
          choose={choose}
          add={(item) => {
            setDay(item.date)
            setMonth(item.date.slice(0, 7))
            setTournament(item.id)
            setEditing('add')
          }}
        />
      ) : (
        <>
          <div className="cal-head">
            <MonthPicker value={month} set={changeMonth} />
            <button className="text-link" onClick={() => changeMonth(thisMonth())}>
              이번 달
            </button>
          </div>
          <Calendar
            month={month}
            events={events}
            list={list}
            day={day || selected?.date || ''}
            pick={(d) => {
              setDay(d)
              setSelected(undefined)
            }}
          />
          <div className="day-head">
            <b>{day ? dateLabel(day) : '이달의 경기'}</b>
            {day && (
              <button className="text-link" onClick={() => setDay('')}>
                월 전체 보기
              </button>
            )}
          </div>
          {day &&
            events
              .filter((e) => e.date <= day && (e.ending || e.date) >= day)
              .map((e) => (
                <button
                  className="match-event"
                  key={e.id}
                  onClick={() => update({ tab: 'events', event: e.id })}
                >
                  <Trophy size={17} />
                  {e.title}
                  <ChevronRight size={15} />
                </button>
              ))}
          {selected ? (
            <>
              <div className="match-list">
                {dayList.map((m) => (
                  <button
                    key={m.id}
                    aria-pressed={m.id === selected.id}
                    onClick={() => setSelected(m.id)}
                  >
                    <b>
                      {m.date.slice(5).replace('-', '.')} · {m.time}
                    </b>
                    <strong>{m.opponent}</strong>
                    <span>
                      {m.result
                        ? m.result.scored + ' : ' + m.result.conceded
                        : options.map((v) => v + ' ' + count(m.votes, v)).join(' · ')}
                    </span>
                  </button>
                ))}
              </div>
              <div className="day-head">
                <Link className="text-link" to={'/squad?tab=tactics&match=' + selected.id}>
                  쿼터별 전술판 <ArrowRight size={15} />
                </Link>
                {selected.canEdit && (
                  <button className="text-link" onClick={() => setEditing('edit')}>
                    <Pencil size={15} />
                    수정 및 결과 등록
                  </button>
                )}
              </div>
              {selected.tournament && (
                <p className="mb-3 font-bold text-brand">
                  {events.find((e) => e.id === selected.tournament)?.title}
                </p>
              )}
              <MatchCard match={selected} />
            </>
          ) : (
            <Empty icon={CalendarDays}>
              {day ? '선택한 날짜에 등록된 경기가 없습니다.' : '이달에 등록된 경기가 없습니다.'}
            </Empty>
          )}
          <div className="mt-7">
            <Connection />
          </div>
        </>
      )}
      {editing && (
        <MatchEditor
          existing={editing === 'edit' ? selected : undefined}
          tournament={tournament}
          initialDate={day || undefined}
          close={() => {
            setTournament('')
            setEditing(null)
          }}
          done={choose}
        />
      )}
    </div>
  )
}
