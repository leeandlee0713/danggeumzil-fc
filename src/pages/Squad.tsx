import { reason } from '../server'
import { useState, type FormEvent } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, UsersRound } from 'lucide-react'
import { useClub } from '../context/ClubContext'
import { useAuth } from '../context/AuthContext'
import { type Player, type RecordKey, type Stats, positions } from '../data/types'
import { matchesPosition, roleCodes, roleGroup, roleName, type Role } from '../data/positions'
import { getText, stat, uid } from '../lib'
import { Add, Empty, Head, Modal, Save, Section, Tabs } from '../components/UI'
import { Link, useSearchParams } from 'react-router-dom'
import { TacticalGuide } from '../components/TacticalGuide'
import { Kit } from '../components/Kit'

type Metric = RecordKey | 'points'
const labels: [Metric, string][] = [
  ['attendance', '출석률'],
  ['goals', '득점'],
  ['assists', '어시스트'],
  ['points', '공격포인트'],
  ['clean', '클린시트'],
  ['mom', 'MOM'],
]

function PlayerForm({ existing, close }: { existing?: Player; close: () => void }) {
  const { data, team } = useClub()
  const { player, connect } = useAuth()
  const [error, setError] = useState('')
  const [roles, setRoles] = useState<Role[]>(existing?.roles ?? [])
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const field = (name: string) => getText(form, name)
    if (!field('name') || !roles.length) return setError('이름과 포지션을 확인해 주세요.')
    const number = field('number') === '' ? undefined : Number(field('number'))
    if (
      number !== undefined &&
      data.players.some((p) => p.number === number && p.id !== existing?.id)
    )
      return setError('다른 선수가 사용 중인 등번호입니다.')
    const stats: Stats = {}
    for (const [key] of labels)
      if (key !== 'points' && field(key) !== '') stats[key] = Number(field(key))
    const id = existing?.id ?? uid()
    try {
      await team.savePlayer({
        id,
        version: existing?.version,
        name: field('name'),
        number,
        position: roleGroup[roles[0]],
        roles,
        nickname: field('nickname'),
        foot: field('foot'),
        bio: field('bio'),
        stats,
      })
      const issue = form.has('own') ? await connect(id) : player?.id === id ? await connect('') : ''
      if (issue) {
        setError(issue)
        return
      }
      close()
    } catch (e) {
      setError(reason(e))
    }
  }
  return (
    <Modal title={existing ? '프로필 및 기록 수정' : '선수 등록'} close={close} wide>
      <form className="fields two" onSubmit={submit}>
        <label>
          이름
          <input required maxLength={20} name="name" defaultValue={existing?.name} />
        </label>
        <label>
          등번호 (선택)
          <input
            placeholder="미정"
            type="number"
            min="0"
            max="99"
            name="number"
            defaultValue={existing?.number}
          />
        </label>
        <fieldset className="full">
          <legend className="text-sm font-bold">포지션</legend>
          <p className="muted mt-1">
            여러 개를 선택할 수 있습니다. 경기 참석 현황에는 첫 번째 포지션만 집계됩니다.
          </p>
          <div className="role-options">
            {roleCodes.map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={roles.includes(code)}
                onClick={() =>
                  setRoles(
                    roles.includes(code) ? roles.filter((v) => v !== code) : [...roles, code],
                  )
                }
              >
                <b>{code}</b> {roleName[code]}
              </button>
            ))}
          </div>
          <p className="text-sm font-semibold" aria-live="polite">
            {roles.length ? roles.join(' · ') : '포지션을 선택해 주세요.'}
          </p>
        </fieldset>
        <label>
          주발
          <select name="foot" defaultValue={existing?.foot}>
            <option value="">선택 안 함</option>
            {['오른발', '왼발', '양발'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          별명
          <input maxLength={18} name="nickname" defaultValue={existing?.nickname} />
        </label>
        <label className="full">
          한 줄 소개
          <input maxLength={90} name="bio" defaultValue={existing?.bio} />
        </label>
        <label className="full check">
          <input
            type="checkbox"
            name="own"
            disabled={existing?.linked && player?.id !== existing.id}
            defaultChecked={!!player && player.id === existing?.id}
          />
          내 선수 프로필로 연결
        </label>
        <details className="full border-t border-line pt-4">
          <summary className="font-bold cursor-pointer">시즌 기록 입력</summary>
          <p className="muted my-3">
            시즌 합계를 직접 입력하세요. 공격포인트는 득점과 어시스트를 더해 계산합니다.
          </p>
          <div className="fields two">
            {labels.map(
              ([key, label]) =>
                key !== 'points' &&
                (key !== 'clean' ||
                  roles.includes('GK') ||
                  existing?.stats.clean !== undefined) && (
                  <label key={key}>
                    {label}
                    {key === 'attendance' ? ' (%)' : ''}
                    <input
                      type="number"
                      min="0"
                      step={key === 'attendance' ? 0.1 : 1}
                      max={key === 'attendance' ? 100 : 9999}
                      name={key}
                      defaultValue={existing?.stats[key]}
                    />
                  </label>
                ),
            )}
          </div>
        </details>
        <Save error={error} busy={team.pending} />
      </form>
    </Modal>
  )
}
function Records({ players, edit }: { players: Player[]; edit: (p: Player) => void }) {
  const [sort, setSort] = useState<Metric>('goals')
  const [desc, setDesc] = useState(true)
  const rows = [...players].sort((a, b) => {
    const x = stat(a, sort),
      y = stat(b, sort)
    if (x === undefined || y === undefined) return Number(x === undefined) - Number(y === undefined)
    return (x - y) * (desc ? -1 : 1)
  })
  return (
    <section className="mt-14">
      <Section title="시즌 기록실" />
      <div className="scroll-table" tabIndex={0} role="region" aria-label="시즌 기록 가로 스크롤">
        <table className="stats-table">
          <thead>
            <tr>
              <th>선수</th>
              {labels.map(([key, label]) => {
                const Icon = sort !== key ? ArrowUpDown : desc ? ArrowDown : ArrowUp
                return (
                  <th
                    key={key}
                    aria-sort={sort === key ? (desc ? 'descending' : 'ascending') : 'none'}
                  >
                    <button
                      className="inline-flex items-center gap-1"
                      onClick={() => {
                        setDesc(key === sort ? !desc : true)
                        setSort(key)
                      }}
                    >
                      {label}
                      <Icon size={14} />
                    </button>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td>
                  <button className="font-bold" onClick={() => edit(p)}>
                    {p.number != null && <b className="text-brand mr-2">{p.number}</b>}
                    {p.name}
                  </button>
                </td>
                {labels.map(([key]) => {
                  const value = stat(p, key)
                  return (
                    <td key={key}>
                      {value === undefined ? '—' : value + (key === 'attendance' ? '%' : '')}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted mt-3">항목을 눌러 정렬할 수 있습니다. 미등록 기록은 대시로 표시합니다.</p>
    </section>
  )
}
export function Squad() {
  const [query, update] = useSearchParams()
  const tab = query.get('tab') === 'tactics' ? '전술' : '선수단'
  return (
    <>
      <div className="wrap">
        <Head en="SQUAD" title="스쿼드" />
        <Tabs
          label="스쿼드 메뉴"
          items={['선수단', '전술']}
          current={tab}
          change={(v) => update(v === '전술' ? { tab: 'tactics' } : {})}
        />
      </div>
      {tab === '전술' ? <TacticalGuide /> : <Roster />}
    </>
  )
}

export function RecordRoom() {
  const { data } = useClub()
  const [edit, open] = useState<Player | null>(null)
  const [filter, set] = useState('선수 기록')
  const reports = data.matches
    .filter((m) => m.result)
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
  return (
    <div className="wrap space-end record-room">
      <Head en="RECORDS" title="기록실" />
      <Tabs label="기록 구분" items={['선수 기록', '경기 기록']} current={filter} change={set} />
      {filter === '선수 기록' ? (
        data.players.length ? (
          <Records players={data.players} edit={open} />
        ) : (
          <Empty icon={UsersRound}>
            <Link to="/squad" className="text-link">
              선수단에서 선수를 등록해 주세요.
            </Link>
          </Empty>
        )
      ) : reports.length ? (
        <section className="record-results">
          {reports.map((m) => (
            <Link key={m.id} to={'/matches?id=' + m.id}>
              <small>
                {m.date} · {m.venue}
              </small>
              <span>
                당금질FC{' '}
                <b>
                  {m.result?.scored} : {m.result?.conceded}
                </b>{' '}
                {m.opponent}
              </span>
              {m.result?.mom && <small>MOM · {m.result.mom}</small>}
            </Link>
          ))}
        </section>
      ) : (
        <Empty icon={UsersRound}>등록된 경기 결과가 없습니다.</Empty>
      )}
      {edit &&
        (edit.canEdit ? (
          <PlayerForm existing={edit} close={() => open(null)} />
        ) : (
          <Modal title={edit.name + ' · 시즌 기록'} close={() => open(null)}>
            <dl className="facts">
              {labels.map(([key, label]) => (
                <div key={key}>
                  <dt>{label}</dt>
                  <dd>
                    {stat(edit, key) ?? '—'}
                    {key === 'attendance' && stat(edit, key) !== undefined ? '%' : ''}
                  </dd>
                </div>
              ))}
            </dl>
          </Modal>
        ))}
    </div>
  )
}
function Roster() {
  const {
    data: { players },
  } = useClub()
  const { player, connect } = useAuth()
  const { toast } = useClub()
  const [filter, setFilter] = useState('ALL')
  const [detail, setDetail] = useState<Role | ''>('')
  function chooseGroup(group: string) {
    setFilter(group)
    setDetail('')
  }
  const [edit, setEdit] = useState<Player | 'new' | null>(null)
  function openPlayer(p: Player) {
    if (p.canEdit) {
      setEdit(p)
      return
    }
    if (p.linked) {
      toast('이 프로필은 선수 본인과 운영진이 수정할 수 있습니다.')
      return
    }
    if (confirm(p.name + ' 선수를 내 프로필로 연결할까요?'))
      void connect(p.id).then((issue) => {
        if (issue) toast(issue)
      })
  }
  const matches = (code: Role) => matchesPosition(code, filter, detail)
  const shown = players.filter((p) => p.roles.some(matches))
  return (
    <div className="wrap space-end">
      <Section title="선수단">
        <Add label="선수 등록" action={() => setEdit('new')} />
      </Section>
      <div className="squad-filters">
        <Tabs label="포지션" items={['ALL', ...positions]} current={filter} change={chooseGroup} />
        {filter !== 'GK' && (
          <select
            aria-label="세부 포지션"
            value={detail}
            onChange={(e) => setDetail(e.target.value as Role | '')}
          >
            <option value="">세부 포지션 전체</option>
            {roleCodes
              .filter((code) => filter === 'ALL' || roleGroup[code] === filter)
              .map((code) => (
                <option key={code} value={code}>
                  {code} · {roleName[code]}
                </option>
              ))}
          </select>
        )}
        <span aria-live="polite">
          {filter === 'ALL' && !detail ? '전체' : '부 포지션 포함'}{' '}
          <strong>{shown.length}명</strong>
        </span>
      </div>
      {shown.length === 0 ? (
        <Empty icon={UsersRound}>
          {players.length ? '이 포지션에 등록된 선수가 없습니다.' : '등록된 선수가 없습니다.'}
        </Empty>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3 md:gap-x-6 gap-y-8">
          {shown.map((p) => (
            <button
              key={p.id}
              className="player"
              onClick={() => openPlayer(p)}
              aria-label={[
                p.name,
                ...p.roles.map((code) => roleName[code]),
                p.canEdit ? '프로필 및 기록 수정' : '선수 프로필',
              ].join(' · ')}
            >
              <div className="player-art">
                <span>{p.position}</span>
                <Kit number={p.number} />
              </div>
              <div className="flex items-center justify-between gap-1 mt-3">
                <b className="text-lg md:text-xl">
                  {p.number != null && <span className="text-brand mr-2">{p.number}</span>}
                  {p.name}
                  {player?.id === p.id && ' (나)'}
                </b>
                {p.canEdit && <Pencil size={14} />}
              </div>
              <span className="player-roles">
                {p.roles.map((code) => (
                  <span
                    key={code}
                    title={roleName[code]}
                    data-match={(filter !== 'ALL' || detail !== '') && matches(code)}
                  >
                    {code}
                  </span>
                ))}
              </span>
              {(p.foot || p.nickname) && (
                <p className="text-sm font-semibold my-1">
                  {[p.foot, p.nickname].filter(Boolean).join(' · ')}
                </p>
              )}
              {p.bio && <p className="muted">{p.bio}</p>}
            </button>
          ))}
        </div>
      )}
      <Link to="/records" className="text-link mt-8">
        기록실에서 시즌 기록 보기 →
      </Link>
      {edit && (
        <PlayerForm
          existing={edit === 'new' ? undefined : edit}
          close={() => {
            chooseGroup('ALL')
            setEdit(null)
          }}
        />
      )}
    </div>
  )
}
