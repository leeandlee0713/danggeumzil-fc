import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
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
import { LOGO } from '../brand'
import { Add, Empty, Head, Modal, MonthPicker, Save, Section, Video } from '../components/UI'
import { useAuth } from '../context/AuthContext'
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
import { Tactics } from '../components/Tactics'

function MatchEditor({
  existing,
  done,
  close,
}: {
  existing?: Match
  done: (m: Match) => void
  close: () => void
}) {
  const { saveMatch } = useClub()
  const [error, setError] = useState('')
  const [report, setReport] = useState(Boolean(existing?.result))
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const field = (name: string) => getText(form, name)
    if (!field('opponent') || !field('venue')) return setError('상대팀과 구장을 확인해 주세요.')
    if (report && field('date') > today())
      return setError('예정 경기에는 결과를 등록할 수 없습니다.')
    if (report && field('video') && !videoId(field('video')))
      return setError('YouTube 영상 주소를 확인해 주세요.')
    const match: Match = {
      id: existing?.id ?? uid(),
      date: field('date'),
      time: field('time'),
      opponent: field('opponent'),
      venue: field('venue'),
      parking: field('parking'),
      kit: field('kit') as Match['kit'],
      votes: existing?.votes ?? {},
      lineups: existing?.lineups ?? {},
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
    if (saveMatch(match)) done(match)
    else setError('저장 공간을 확인해 주세요.')
  }
  return (
    <Modal title={existing ? '경기 수정 및 결과 등록' : '경기 등록'} close={close} wide>
      <form className="fields two" onSubmit={submit}>
        <label>
          경기일
          <input name="date" type="date" required defaultValue={existing?.date} />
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
              <textarea rows={3} name="goals" defaultValue={existing?.result?.goals} />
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
        <Save error={error} />
      </form>
    </Modal>
  )
}

function Voting({ match }: { match: Match }) {
  const { voterId } = useAuth()
  const { saveMatch } = useClub()
  const selected = match.votes[voterId]
  function vote(v: Vote) {
    saveMatch({ ...match, votes: { ...match.votes, [voterId]: v } }, '참석 투표를 저장했습니다.')
  }
  return (
    <div>
      <div className="flex justify-between items-center mb-3">
        <h3 className="font-bold">참석 투표</h3>
        <small aria-live="polite" className="font-semibold text-brand">
          {selected ? '내 응답 · ' + selected : '미응답'}
        </small>
      </div>
      <div className="votes">
        {options.map((v) => (
          <button key={v} aria-pressed={v === selected} onClick={() => vote(v)}>
            <span>
              {v === selected && <Check size={15} />}
              {v}
            </span>
            <b>{count(match.votes, v)}</b>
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
        <Link className="more-line" to="/matches">
          참석 현황과 전술판 <ArrowRight size={17} />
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
        <Link className="text-link" to="/squad">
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

export function Dashboard() {
  const { data } = useClub()
  const [editing, setEditing] = useState(false)
  const next = upcoming(data.matches)[0]
  return (
    <>
      {data.club.notice && (
        <div className="bg-brand text-white">
          <div className="wrap flex gap-3 items-center py-3 text-sm font-semibold">
            <Megaphone size={17} />
            {data.club.notice}
          </div>
        </div>
      )}
      <div className="wrap space-end">
        <Head en="LOCKER ROOM" title="다음 경기">
          <Link className="text-link" to="/matches">
            전체 일정 <ArrowRight size={17} />
          </Link>
        </Head>
        {next ? (
          <MatchCard match={next} home />
        ) : (
          <div className="welcome">
            <div>
              <h2>예정된 경기가 없습니다.</h2>
              <p>경기를 등록하면 이곳에서 참석 여부를 투표할 수 있습니다.</p>
              <Add label="경기 등록" action={() => setEditing(true)} />
            </div>
            <img alt="DGZ" src={LOGO.color} />
          </div>
        )}
        <div className="shortcuts">
          {[
            ['/squad', '스쿼드'],
            ['/club-ops', '팀 운영 및 회비'],
            ['/media', '미디어 및 라운지'],
          ].map(([path, label]) => (
            <Link key={path} to={path}>
              {label}
              <ChevronRight size={18} />
            </Link>
          ))}
        </div>
        <Leaders />
        <p className="muted mt-7">데모 라커룸 · 기록은 현재 브라우저에만 저장됩니다.</p>
        {editing && <MatchEditor close={() => setEditing(false)} done={() => setEditing(false)} />}
      </div>
    </>
  )
}

export function Matches() {
  const { data } = useClub()
  const next = upcoming(data.matches)[0]
  const [month, setMonth] = useState(next?.date.slice(0, 7) ?? thisMonth())
  const [selectedId, setSelected] = useState(next?.id)
  const [editing, setEditing] = useState<'add' | 'edit' | null>(null)
  const list = data.matches
    .filter((m) => m.date.startsWith(month))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const selected = list.find((m) => m.id === selectedId) ?? list[0]
  function done(match: Match) {
    setMonth(match.date.slice(0, 7))
    setSelected(match.id)
    setEditing(null)
  }
  return (
    <>
      <div className="wrap space-end">
        <Head en="MATCH CENTER" title="매치 & 전술">
          <Add label="경기 등록" action={() => setEditing('add')} />
        </Head>
        <div className="flex justify-between items-center flex-wrap border-t border-ink py-3">
          <MonthPicker value={month} set={setMonth} />
          {selected && (
            <button className="text-link" onClick={() => setEditing('edit')}>
              <Pencil size={15} />
              수정 및 결과 등록
            </button>
          )}
        </div>
        {selected ? (
          <>
            <div className="match-list">
              {list.map((m) => (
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
                      : options.map((v) => v + ' ' + count(m.votes, v)).join('  ·  ')}
                  </span>
                </button>
              ))}
            </div>
            <MatchCard match={selected} />
          </>
        ) : (
          <Empty icon={CalendarDays}>이달에 등록된 경기가 없습니다.</Empty>
        )}
        {editing && (
          <MatchEditor
            close={() => setEditing(null)}
            existing={editing === 'edit' ? selected : undefined}
            done={done}
          />
        )}
      </div>
      {selected && <Tactics key={selected.id} match={selected} />}
    </>
  )
}
