import { Inbox } from '../components/Inbox'
import { useState, type FormEvent } from 'react'
import { Copy, Landmark, NotebookPen, Pencil, UsersRound, ChevronDown } from 'lucide-react'
import { useClub } from '../context/ClubContext'
import { ruleTitles, type Payment } from '../data/types'
import { copyText, getText, shiftMonth, thisMonth, today, uid, won } from '../lib'
import { Add, Empty, Head, Modal, Save, Section } from '../components/UI'

type FormKind = 'club' | 'account' | 'entry'
const headings = { club: '팀 정보와 회칙', account: '계좌 및 기초 잔액', entry: '장부 내역 추가' }
const clubFields = [
  ['year', '창단 연도'],
  ['region', '주 활동 지역'],
  ['time', '활동 시간'],
  ['age', '평균 연령대'],
] as const

function OpsForm({
  kind,
  close,
  onEntry,
}: {
  kind: FormKind
  close: () => void
  onEntry: (month: string) => void
}) {
  const {
    data: { club, finance },
    patch,
  } = useClub()
  const [error, setError] = useState('')
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const field = (key: string) => getText(form, key)
    let saved = false
    if (kind === 'entry') {
      if (!field('label')) return setError('내역을 입력해 주세요.')
      const entry = {
        id: uid(),
        date: field('date'),
        label: field('label'),
        amount: Number(field('amount')) * (field('type') === '수입' ? 1 : -1),
      }
      saved = patch({ finance: { ...finance, transactions: [entry, ...finance.transactions] } })
      if (saved) onEntry(entry.date.slice(0, 7))
    } else if (kind === 'account') {
      const account = field('account'),
        bank = field('bank')
      if ((account && !bank) || (bank && !account) || (account && !/^\d[0-9 -]*\d$/.test(account)))
        return setError('은행과 계좌번호를 모두 확인해 주세요.')
      saved = patch({
        finance: {
          ...finance,
          bank,
          account,
          opening: field('opening') === '' ? undefined : Number(field('opening')),
        },
      })
    } else {
      const rules = Object.fromEntries(ruleTitles.map((t) => [t, field(t)]))
      saved = patch({
        club: {
          year: field('year'),
          time: field('time'),
          region: field('region'),
          age: field('age'),
          notice: field('notice'),
          mission: field('mission'),
          rules,
        },
      })
    }
    if (saved) close()
    else setError('저장 공간을 확인해 주세요.')
  }
  return (
    <Modal title={headings[kind]} close={close} wide={kind === 'club'}>
      <form className={kind === 'club' ? 'fields two' : 'fields'} onSubmit={submit}>
        {kind === 'entry' ? (
          <>
            <label>
              날짜
              <input type="date" name="date" max={today()} required />
            </label>
            <label>
              구분
              <select name="type" defaultValue="" required>
                <option value="">선택</option>
                <option>수입</option>
                <option>지출</option>
              </select>
            </label>
            <label>
              내역
              <input name="label" maxLength={70} required />
            </label>
            <label>
              금액 (원)
              <input type="number" name="amount" min="1" max="9999999999" required />
            </label>
          </>
        ) : kind === 'account' ? (
          <>
            <p className="muted">
              이 브라우저에만 저장합니다. 공용 기기에서는 계좌 정보를 입력하지 마세요.
            </p>
            <label>
              은행
              <input name="bank" maxLength={28} defaultValue={finance.bank} />
            </label>
            <label>
              공용 계좌번호
              <input
                name="account"
                inputMode="numeric"
                maxLength={36}
                defaultValue={finance.account}
              />
            </label>
            <label>
              기록 시작 전 잔액 (원)
              <input
                type="number"
                name="opening"
                min="-9999999999"
                max="9999999999"
                defaultValue={finance.opening}
              />
            </label>
          </>
        ) : (
          <>
            <label className="full">
              라커룸 긴급 공지
              <input name="notice" maxLength={180} defaultValue={club.notice} />
            </label>
            <h3 className="full border-t border-line pt-4 font-bold">공개 팀 소개</h3>
            {clubFields.map(([key, label]) => (
              <label key={key}>
                {label}
                <input name={key} maxLength={80} defaultValue={club[key]} />
              </label>
            ))}
            <label className="full">
              팀 철학
              <textarea name="mission" rows={3} maxLength={1200} defaultValue={club.mission} />
            </label>
            <h3 className="full border-t border-line pt-4 font-bold">팀 회칙</h3>
            {ruleTitles.map((title) => (
              <label className="full" key={title}>
                {title}
                <textarea rows={2} name={title} defaultValue={club.rules[title]} />
              </label>
            ))}
          </>
        )}
        <Save error={error} />
      </form>
    </Modal>
  )
}

export function Ops() {
  const {
    data: { finance, players, club },
    patch,
    toast,
  } = useClub()
  const [month, setMonth] = useState(thisMonth)
  const [open, setOpen] = useState<FormKind | null>(null)
  const transactions = finance.transactions
    .filter((t) => t.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date))
  const months = [
    ...new Set([
      ...Array.from({ length: 25 }, (_, i) => shiftMonth(thisMonth(), i - 12)),
      ...finance.transactions.map((t) => t.date.slice(0, 7)),
      ...Object.keys(finance.payments),
    ]),
  ]
    .sort()
    .reverse()
  const payments = finance.payments[month] ?? {}
  function mark(id: string, value: string) {
    const updated = { ...payments }
    if (value) updated[id] = value as Payment
    else delete updated[id]
    patch({ finance: { ...finance, payments: { ...finance.payments, [month]: updated } } })
  }
  const income = transactions.reduce((sum, t) => sum + Math.max(0, t.amount), 0)
  const spent = transactions.reduce((sum, t) => sum - Math.min(0, t.amount), 0)
  const balance =
    finance.opening === undefined
      ? undefined
      : finance.transactions.reduce((sum, t) => sum + t.amount, finance.opening)
  return (
    <div className="wrap space-end">
      <Head en="CLUB OPERATIONS" title="팀 운영 & 회비">
        <button className="btn black small" onClick={() => setOpen('club')}>
          <Pencil size={15} />팀 정보·회칙 편집
        </button>
      </Head>
      <Inbox />
      <p className="muted mb-3">회비와 장부, 팀 정보는 이 브라우저에만 저장됩니다.</p>
      <div className="account-row">
        <Landmark size={28} />
        <div className="mr-auto">
          <p className="muted">팀 공용 계좌</p>
          <b>{finance.account ? finance.bank + ' ' + finance.account : '미등록'}</b>
        </div>
        {finance.account && (
          <button
            className="btn black small"
            onClick={async () =>
              toast(
                (await copyText(finance.account))
                  ? '계좌번호를 복사했습니다.'
                  : '계좌번호를 선택해 직접 복사해 주세요.',
              )
            }
          >
            <Copy size={15} />
            계좌번호 복사
          </button>
        )}
        <button className="text-link" onClick={() => setOpen('account')}>
          <Pencil size={14} />
          계좌 및 잔액 설정
        </button>
      </div>
      <Section title="회비 납부 현황">
        <select
          className="!w-auto !text-sm"
          aria-label="회비 및 장부 월"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        >
          {months.map((m) => (
            <option key={m} value={m}>
              {m.split('-')[0]}년 {Number(m.split('-')[1])}월
            </option>
          ))}
        </select>
      </Section>
      {players.length > 0 ? (
        <div className="grid md:grid-cols-2 gap-x-10">
          {players.map((p) => (
            <div className="payment-row" key={p.id}>
              <b>
                {p.number != null && <span className="text-brand mr-2">{p.number}</span>}
                {p.name}
              </b>
              <select
                aria-label={p.name + ' 납부 상태'}
                data-status={payments[p.id]}
                value={payments[p.id] ?? ''}
                onChange={(e) => mark(p.id, e.target.value)}
              >
                <option value="">미등록</option>
                <option>납부</option>
                <option>미납</option>
              </select>
            </div>
          ))}
        </div>
      ) : (
        <Empty icon={UsersRound}>스쿼드에 선수를 등록하면 납부 상태를 관리할 수 있습니다.</Empty>
      )}
      <p className="muted mt-3">
        납부 상태와 장부는 따로 기록합니다. 월별 수입은 장부에 등록한 금액만 합산합니다.
      </p>
      <section className="my-12">
        <Section title={Number(month.slice(5)) + '월 장부'}>
          <Add label="내역 추가" action={() => setOpen('entry')} />
        </Section>
        <div className="totals">
          <div>
            <span>현재 잔액</span>
            <b>{balance === undefined ? '기초 잔액 미등록' : won(balance)}</b>
          </div>
          <div>
            <span>월 수입</span>
            <b>{transactions.length ? won(income) : '—'}</b>
          </div>
          <div>
            <span>월 지출</span>
            <b>{transactions.length ? won(spent) : '—'}</b>
          </div>
        </div>
        {!transactions.length ? (
          <Empty icon={NotebookPen}>이달에 등록된 수입과 지출이 없습니다.</Empty>
        ) : (
          <div className="scroll-table">
            <table>
              <thead>
                <tr>
                  <th>날짜</th>
                  <th>내역</th>
                  <th>수입</th>
                  <th>지출</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id}>
                    <td>{t.date.slice(5).replace('-', '.')}</td>
                    <td>{t.label}</td>
                    <td>{t.amount > 0 ? won(t.amount) : '—'}</td>
                    <td>{t.amount < 0 ? won(-t.amount) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <Section title="팀 회칙" />
      <div className="rules">
        {ruleTitles.map((t) => (
          <details key={t}>
            <summary>
              {t}
              <ChevronDown size={18} />
            </summary>
            <p>{club.rules[t] || '아직 등록된 내용이 없습니다.'}</p>
          </details>
        ))}
      </div>
      {open && <OpsForm kind={open} onEntry={setMonth} close={() => setOpen(null)} />}
    </div>
  )
}
