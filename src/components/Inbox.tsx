import { useState, useEffect, useRef, type FormEvent } from 'react'
import { ChevronDown, LockKeyhole, Inbox as Tray, RefreshCw, Trash2 } from 'lucide-react'
import { useClub } from '../context/ClubContext'
import { getText } from '../lib'
import { ClubError, reason, request, useLive } from '../server'
import { Empty, Modal, Save, Tabs } from './UI'

interface Application {
  id: string
  kind: 'friendly' | 'join'
  created: string
  status: '신규' | '확인' | '처리 완료'
  fields: Record<string, string>
}

export function Inbox() {
  const { team, toast } = useClub()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  async function unlock(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (team.pending) return
    setError('')
    try {
      await team.write('unlock', { password: getText(new FormData(e.currentTarget), 'password') })
      setOpen(false)
    } catch (e) {
      setError(reason(e))
    }
  }
  async function lock() {
    try {
      await team.write('lock')
    } catch {
      team.logout()
      toast('연결이 끊겨 로그아웃했습니다.')
    }
  }
  const staffRoom = team.snapshot?.staffRoom
  return (
    <section className="inbox">
      <div className="flex gap-3 items-center flex-wrap">
        <span className="tray">
          <Tray size={23} />
        </span>
        <div className="mr-auto">
          <h2>신청함</h2>
          <p className="muted">친선전 · 입단 신청</p>
        </div>
        {staffRoom ? (
          <button className="btn small secondary" onClick={() => void lock()}>
            <LockKeyhole size={15} />
            잠그기
          </button>
        ) : (
          <button
            className="btn small primary"
            onClick={() => {
              setOpen(true)
              setError('')
            }}
          >
            <LockKeyhole size={15} />
            운영진 인증
          </button>
        )}
      </div>
      {staffRoom && <InboxList key={staffRoom} room={staffRoom} />}
      {open && !staffRoom && (
        <Modal title="운영진 인증" close={() => setOpen(false)}>
          <form className="fields" onSubmit={unlock}>
            <label>
              운영진 비밀번호
              <input
                name="password"
                required
                type="password"
                maxLength={64}
                autoComplete="current-password"
              />
            </label>
            <p className="muted">
              인증 후 1시간이 지나면 자동으로 잠깁니다. 확인을 마치면 신청함을 잠가 주세요.
            </p>
            <Save label="신청함 열기" error={error} busy={team.pending} />
          </form>
        </Modal>
      )}
    </section>
  )
}

function InboxList({ room }: { room: string }) {
  const { team, toast, data } = useClub()
  const [filter, setFilter] = useState('전체')
  const [items, setItems] = useState<Application[] | null>(null)
  const [issue, setIssue] = useState('')
  const [saving, setSaving] = useState(false)
  const seq = useRef(0)
  async function load(op = 'inbox', payload: unknown = {}) {
    const n = ++seq.current
    if (op !== 'inbox') setSaving(true)
    try {
      const next = await request<{ requests: Application[] }>(op, payload, team.token)
      if (n === seq.current) {
        setItems(next.requests)
        setIssue('')
      }
      if (op !== 'inbox')
        toast(op === 'status' ? '처리 상태를 저장했습니다.' : '신청서를 삭제했습니다.')
    } catch (e) {
      if (n !== seq.current) return
      setIssue(reason(e))
      if (e instanceof ClubError && ['session', 'staff'].includes(e.code)) {
        setItems(null)
        void team.refresh()
      }
    } finally {
      if (op !== 'inbox') setSaving(false)
    }
  }
  const live = useLive(room, () => void load())
  useEffect(() => {
    void load()
    return () => {
      seq.current++
    }
  }, [room])
  const filtered = (items || []).filter(
    (i) =>
      filter === '전체' ||
      (filter === '신규'
        ? i.status === '신규'
        : i.kind === (filter === '친선전' ? 'friendly' : 'join')),
  )
  async function release(id: string) {
    if (!confirm('이 선수의 기기 연결을 해제할까요?')) return
    try {
      await team.write('release', { id }, '다른 기기에 연결할 수 있습니다.')
    } catch (e) {
      toast(reason(e))
    }
  }
  return (
    <div className="mt-5">
      <div className="flex justify-between items-center mb-3">
        <span className="sync-line" data-live={live}>
          <i />
          {live ? '실시간 연결됨' : '동기화 중'}
        </span>
        <button className="icon-btn" aria-label="신청함 새로고침" onClick={() => void load()}>
          <RefreshCw size={18} />
        </button>
      </div>
      <Tabs
        items={['전체', '신규', '친선전', '입단']}
        current={filter}
        label="신청 구분"
        change={setFilter}
      />
      {issue ? (
        <p role="alert" className="error">
          {issue}
        </p>
      ) : items === null ? (
        <p role="status">신청서를 불러오고 있습니다.</p>
      ) : !filtered.length ? (
        <Empty icon={Tray}>접수된 신청서가 없습니다.</Empty>
      ) : (
        filtered.map((i) => (
          <details className="application" key={i.id}>
            <summary>
              <span className="record-tag" data-new={i.status === '신규'}>
                {i.status}
              </span>
              <b>
                {i.kind === 'join' ? '입단' : '친선전'} · {i.fields['팀명'] || i.fields['이름']}
              </b>
              <time>
                {new Date(i.created).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })}
              </time>
              <ChevronDown size={17} />
            </summary>
            <dl className="facts">
              {Object.entries(i.fields).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>
                    {k === '연락처' ? (
                      <a className="underline" href={'tel:' + v}>
                        {v}
                      </a>
                    ) : (
                      v
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="flex gap-4 mt-4 items-center justify-between">
              <select
                className="!w-auto"
                value={i.status}
                disabled={saving}
                aria-label="처리 상태"
                onChange={(e) => void load('status', { id: i.id, status: e.target.value })}
              >
                <option>신규</option>
                <option>확인</option>
                <option>처리 완료</option>
              </select>
              <button
                className="text-link text-brand"
                disabled={saving}
                onClick={() => {
                  if (confirm('신청서와 연락처를 삭제할까요? 삭제하면 되돌릴 수 없습니다.'))
                    void load('remove', { id: i.id })
                }}
              >
                <Trash2 size={16} />
                삭제
              </button>
            </div>
          </details>
        ))
      )}
      <p className="muted mt-4">
        접수일로부터 30일 이내 신청서만 표시됩니다. 처리가 끝나면 필요 없는 개인정보를 삭제해
        주세요.
      </p>
      {data.players.some((p) => p.linked) && (
        <details className="application">
          <summary>
            <b>선수 기기 연결 관리</b>
            <ChevronDown size={17} />
          </summary>
          {data.players
            .filter((p) => p.linked)
            .map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2 gap-4">
                <b>
                  {p.number == null ? p.name : `#${p.number} ${p.name}`}
                </b>
                <button className="btn secondary small" onClick={() => void release(p.id)}>
                  연결 해제
                </button>
              </div>
            ))}
        </details>
      )}
    </div>
  )
}
