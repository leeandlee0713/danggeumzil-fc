import { reason } from '../server'
import { useState, type FormEvent } from 'react'
import { ArrowRight, Pencil } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useClub } from '../context/ClubContext'
import { useAuth } from '../context/AuthContext'
import { type Lineup, type Match } from '../data/types'
import { lineupSizes } from '../lib'
import { Modal, Save, Tabs } from './UI'

export function Lines() {
  return (
    <svg
      className="absolute inset-0 w-full h-full"
      viewBox="0 0 1050 680"
      fill="none"
      stroke="#FFFFFF66"
      strokeWidth="2.2"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect x="1" y="1" width="1048" height="678" />
      <path d="M525 1V679M1 138H165V542H1M1 248H56V432H1M1049 138H885V542H1049M1049 248H994V432H1049M165 267Q239 340 165 413M885 267Q811 340 885 413" />
      <circle cx="525" cy="340" r="91.5" />
      {[110, 525, 940].map((x) => (
        <circle key={x} cx={x} cy="340" r="3" fill="#ffffff88" />
      ))}
    </svg>
  )
}
function EditLineup({
  match,
  quarter,
  close,
}: {
  match: Match
  quarter: number
  close: () => void
}) {
  const { data, team } = useClub()
  const [original] = useState(match)
  const existing = match.lineups[quarter]
  const [formation, setFormation] = useState(existing?.formation ?? '')
  const [error, setError] = useState('')
  const layout: Lineup = { formation, slots: [] }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const slots = form.getAll('slot').map(String)
    const players = slots.filter(Boolean)
    if (!players.length) return setError('선수를 한 명 이상 선택해 주세요.')
    if (new Set(players).size !== players.length)
      return setError('한 선수가 두 자리에 있습니다. 배치를 확인해 주세요.')
    try {
      await team.saveMatch({
        ...original,
        lineups: { ...original.lineups, [quarter]: { formation, slots } },
      })
      close()
    } catch (e) {
      setError(reason(e))
    }
  }
  let index = 0
  return (
    <Modal title={quarter + 'Q 라인업 편집'} close={close} wide>
      {!data.players.length ? (
        <Link className="btn black w-full" to="/squad">
          스쿼드에서 선수 등록 <ArrowRight size={18} />
        </Link>
      ) : (
        <form className="fields" onSubmit={save}>
          <label>
            포메이션
            <select value={formation} onChange={(e) => setFormation(e.target.value)} required>
              <option value="">선택</option>
              {['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '3-4-3', '5-3-2', '4-1-4-1'].map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          {formation && (
            <div key={formation} className="grid gap-4">
              {lineupSizes(layout).map((size, line) => (
                <div key={line} className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {Array.from({ length: size }, (_, i) => {
                    const slot = index++
                    const label =
                      line === 0
                        ? 'GK'
                        : line === 1
                          ? 'DF'
                          : line === lineupSizes(layout).length - 1
                            ? 'FW'
                            : 'MF'
                    return (
                      <label key={i}>
                        {label} {size > 1 ? i + 1 : ''}
                        <select name="slot" defaultValue={existing?.slots[slot] ?? ''}>
                          <option value="">미배정</option>
                          {data.players.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.number == null ? p.name : `#${p.number} ${p.name}`}{' '}
                              {match.votes[p.id] ?? ''}
                            </option>
                          ))}
                        </select>
                      </label>
                    )
                  })}
                </div>
              ))}
            </div>
          )}
          <Save error={error} busy={team.pending} />
        </form>
      )}
    </Modal>
  )
}
export function Tactics({ match }: { match: Match }) {
  const { data } = useClub()
  const { player } = useAuth()
  const [quarter, setQuarter] = useState(1)
  const [edit, setEdit] = useState(false)
  const [highlight, setHighlight] = useState(true)
  const lineup = match.lineups[quarter]
  let index = 0
  return (
    <section className="bg-night text-white py-10 md:py-14">
      <div className="wrap">
        <div className="editorial-head">
          <h2>LINEUP</h2>
          {match.canEdit && (
            <button className="btn primary small" onClick={() => setEdit(true)}>
              <Pencil size={15} />
              라인업 편집
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-5 items-center justify-between mb-6">
          <Tabs
            label="쿼터"
            items={['1Q', '2Q', '3Q', '4Q']}
            current={quarter + 'Q'}
            change={(key) => setQuarter(Number(key[0]))}
          />
          {player && (
            <label className="text-sm flex items-center gap-2">
              <input
                type="checkbox"
                checked={highlight}
                onChange={(e) => setHighlight(e.target.checked)}
              />
              내 이름 강조
            </label>
          )}
        </div>
        <div className="pitch">
          <Lines />
          {!lineup ? (
            <p className="relative m-auto px-3 py-2 bg-night text-sm">
              {quarter}Q 라인업이 등록되지 않았습니다.
            </p>
          ) : (
            lineupSizes(lineup).map((size, line) => (
              <div className="pitch-line" key={line}>
                {Array.from({ length: size }, (_, i) => {
                  const id = lineup.slots[index++]
                  const p = data.players.find((p) => p.id === id)
                  return (
                    <div
                      className={
                        'pitch-player ' +
                        (highlight && player && p?.id === player.id ? 'is-me' : '')
                      }
                      key={i}
                    >
                      {p ? (
                        <>
                          <b>{p.number ?? p.position}</b>
                          <span>{p.name}</span>
                        </>
                      ) : (
                        <b className="opacity-40">–</b>
                      )}
                    </div>
                  )
                })}
              </div>
            ))
          )}
        </div>
        <div className="flex justify-between items-center mt-4 max-w-[860px] mx-auto">
          <b className="display text-2xl">
            {quarter}Q {lineup?.formation}
          </b>
          <span className="flex items-center gap-1 text-sm">
            공격 방향 <ArrowRight size={16} />
          </span>
        </div>
      </div>
      {edit && <EditLineup match={match} quarter={quarter} close={() => setEdit(false)} />}
    </section>
  )
}
