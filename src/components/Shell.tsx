import { type FormEvent, type ReactNode, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  CircleUserRound,
  Ellipsis,
  House,
  Newspaper,
  ChartColumn,
  LogOut,
  Menu,
  UserRound,
  UsersRound,
  Wallet,
} from 'lucide-react'
import { LOGO } from '../brand'
import { useAuth } from '../context/AuthContext'
import { useClub } from '../context/ClubContext'
import { getText, stat, thisMonth } from '../lib'
import { Modal, Save } from './UI'

const baseLinks = [
  ['/', '홈'],
  ['/about', '팀 소개'],
  ['/contact', '친선전 신청'],
  ['/contact?type=join', '입단 문의'],
]
const members = [
  ['/', '홈'],
  ['/matches', '매치'],
  ['/squad', '스쿼드'],
  ['/club-ops', '운영'],
  ['/media', '미디어'],
  ['/records', '기록실'],
]
const bottom = [House, CalendarDays, UsersRound, Wallet, Newspaper, ChartColumn, Ellipsis]
const protectedPaths = new Set(members.slice(1).map(([to]) => to))

function Login({ complete }: { complete: () => void }) {
  const { login } = useAuth()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    if (busy) return
    setBusy(true)
    const issue = await login(getText(form, 'pin'))
    setBusy(false)
    if (issue) setError(issue)
    else complete()
  }
  return (
    <form className="fields" onSubmit={submit}>
      <img src={LOGO.color} className="w-24 mx-auto my-2" alt="DG" />
      <label>
        선수단 PIN
        <input
          name="pin"
          type="password"
          pattern="[0-9]{4}"
          required
          inputMode="numeric"
          maxLength={4}
          autoComplete="off"
          placeholder="숫자 4자리"
          autoFocus
        />
      </label>
      <Save label="로그인" error={error} busy={busy} />
      <p className="muted text-center">공용 기기에서는 이용 후 로그아웃해 주세요.</p>
    </form>
  )
}

function Account({ close }: { close: () => void }) {
  const { player, connect, logout } = useAuth()
  const { data, toast, reset, team } = useClub()
  const [issue, setIssue] = useState('')
  const navigate = useNavigate()
  const attendance = player?.stats.attendance
  return (
    <div className="fields">
      {data.players.length > 0 ? (
        <label>
          내 선수 프로필
          <select
            value={player?.id ?? ''}
            disabled={team.pending}
            onChange={async (e) => setIssue(await connect(e.target.value))}
          >
            <option value="">선수를 선택하세요</option>
            {data.players.map((p) => (
              <option key={p.id} value={p.id} disabled={p.linked && p.id !== player?.id}>
                #{p.number} {p.name}
                {p.linked && p.id !== player?.id ? ' · 다른 기기 연결 중' : ''}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <Link className="btn secondary" to="/squad" onClick={close}>
          스쿼드에서 선수 등록 <ChevronRight size={17} />
        </Link>
      )}
      {player && (
        <dl className="facts">
          <div>
            <dt>시즌 출석률</dt>
            <dd>{attendance === undefined ? '미등록' : attendance + '%'}</dd>
          </div>
          <div>
            <dt>누적 공격포인트</dt>
            <dd>{stat(player, 'points') ?? '미등록'}</dd>
          </div>
          <div>
            <dt>이달의 회비</dt>
            <dd>{data.finance.payments[thisMonth()]?.[player.id] ?? '미등록'}</dd>
          </div>
        </dl>
      )}
      {issue && (
        <p role="alert" className="error">
          {issue}
        </p>
      )}
      <p className="muted">
        경기와 스쿼드, 참석 투표는 팀원과 공유합니다. 선수 프로필은 기기 한 대에 연결할 수 있습니다.
        기기를 바꿀 때는 먼저 연결을 해제해 주세요.
      </p>
      <button
        className="btn black"
        onClick={() => {
          if (logout()) {
            close()
            navigate('/')
            toast('로그아웃했습니다.')
          } else toast('로그아웃할 수 없습니다.')
        }}
      >
        <LogOut size={17} />
        로그아웃
      </button>
      <button
        type="button"
        className="text-sm text-gray-600 underline underline-offset-4"
        onClick={() => {
          if (
            !window.confirm(
              '이 기기에만 저장한 회비, 장부, 팀 정보와 이전 버전의 기록을 삭제할까요? 서버의 선수, 경기, 신청서와 게시글은 유지됩니다.',
            )
          )
            return
          if (reset()) {
            logout()
            close()
            navigate('/')
            toast('이 기기의 라커룸 기록을 삭제했습니다.')
          } else toast('저장된 데이터를 지우지 못했습니다.')
        }}
      >
        이 기기의 라커룸 기록 삭제
      </button>
    </div>
  )
}

function Brand() {
  return (
    <Link className="brand" to="/" aria-label="당금질FC 홈">
      <img alt="DG" width="81" height="54" src={LOGO.color} />
      <span>DANGGUMZIL FC</span>
    </Link>
  )
}
export function Shell({ children, opening }: { children: ReactNode; opening: boolean }) {
  const { signedIn, player } = useAuth()
  const { team } = useClub()
  const { pathname, search } = useLocation()
  const [pop, setPop] = useState<'login' | 'menu' | 'account' | null>(null)
  const [after, setAfter] = useState('')
  const navigate = useNavigate()
  const restricted =
    !team.restoring && !signedIn && protectedPaths.has(pathname.replace(/\/+$/, ''))
  const home = pathname === '/'
  const mobile = signedIn ? members : members.slice(0, 4)
  const links = signedIn ? members : baseLinks
  const menu = signedIn ? [...members, ...baseLinks.slice(1)] : baseLinks
  useEffect(() => {
    setPop(null)
    setAfter('')
    window.scrollTo(0, 0)
    const title = [...members, ...baseLinks].find(([to]) => to === pathname + search)?.[1]
    document.title = (title && title !== '홈' ? title + ' · ' : '') + '당금질FC | DANGGUMZIL FC'
  }, [pathname, search, signedIn])
  const dismiss = () => {
    setPop(null)
    if (restricted) navigate('/', { replace: true })
    setAfter('')
  }
  const openLogin = (to: string) => {
    setAfter(to)
    setPop('login')
  }
  const active = (to: string) =>
    to === pathname + search || (protectedPaths.has(to) && pathname === to)
  return (
    <>
      <a
        href="#page"
        className="sr-only focus:not-sr-only"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('page')?.focus()
        }}
      >
        본문 바로가기
      </a>
      <header className={home ? 'mast on-cloth' : 'mast'}>
        <div className="wrap mast-inner">
          <Brand />
          <nav aria-label="주 메뉴" className="desk-nav">
            {links.map(([to, label]) => (
              <Link key={to} to={to} aria-current={active(to) ? 'page' : undefined}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2 lg:gap-5">
            <button
              className="btn black login"
              onClick={() => (signedIn ? setPop('account') : openLogin(''))}
            >
              <UserRound size={17} />
              <span>{signedIn ? player?.name || '마이 페이지' : '선수단 로그인'}</span>
            </button>
            <button
              className={'icon-btn ' + (signedIn ? '' : 'lg:hidden')}
              aria-label="전체 메뉴"
              onClick={() => setPop('menu')}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
      <main id="page" tabIndex={-1}>
        {team.restoring ? (
          <div className="wrap py-16">
            <p role="status">{team.failure || '라커룸에 연결하고 있습니다.'}</p>
            {team.failure && (
              <div className="mt-5 flex gap-3">
                <button className="btn primary" onClick={() => void team.refresh()}>
                  다시 시도
                </button>
                <button className="btn secondary" onClick={team.logout}>
                  로그아웃
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            {signedIn && team.failure && (
              <div className="bg-rose-50">
                <div className="wrap flex justify-between items-center gap-2 py-3 text-sm text-brand">
                  <span>{team.failure}</span>
                  <button className="shrink-0 font-bold" onClick={() => void team.refresh()}>
                    다시 시도
                  </button>
                </div>
              </div>
            )}
            {children}
          </>
        )}
      </main>
      <footer>
        <div className="wrap foot">
          <Brand />
          <nav className="flex gap-5 items-center" aria-label="팀 안내">
            {baseLinks.slice(1).map(([to, label]) => (
              <Link key={to} to={to}>
                {label}
              </Link>
            ))}
          </nav>
          <small>© DANGGUMZIL FC</small>
        </div>
      </footer>
      <nav
        className={`bottom-nav${signedIn ? ' full-nav' : ''}${home ? ' on-cloth' : ''}`}
        aria-label="하단 메뉴"
      >
        {[...mobile, ['more', '더보기']].map(([to, label], i) => {
          const Icon = to === 'more' ? Ellipsis : bottom[i]
          return (
            <button
              key={to}
              aria-current={
                active(to) || (to === 'more' && !mobile.some(([url]) => active(url)))
                  ? 'page'
                  : undefined
              }
              onClick={() => {
                if (to === 'more') setPop('menu')
                else if (!signedIn && i > 0) openLogin(to)
                else navigate(to)
              }}
            >
              <Icon size={21} strokeWidth={1.9} />
              {label}
            </button>
          )
        })}
      </nav>
      {!opening && (pop === 'login' || restricted) && (
        <Modal title="선수단 로그인" close={dismiss}>
          <Login
            complete={() => {
              setPop(null)
              if (after) navigate(after)
            }}
          />
        </Modal>
      )}
      {pop === 'account' && signedIn && (
        <Modal title="마이 페이지" close={dismiss}>
          <Account close={dismiss} />
        </Modal>
      )}
      {pop === 'menu' && !restricted && (
        <Modal title="전체 메뉴" close={dismiss}>
          <nav className="more">
            {menu.map(([to, label]) => (
              <Link to={to} key={to} onClick={dismiss}>
                {label}
                <ArrowUpRight size={18} />
              </Link>
            ))}
            <button onClick={() => (signedIn ? setPop('account') : openLogin(''))}>
              {signedIn ? '마이 페이지' : '선수단 로그인'}
              <CircleUserRound size={18} />
            </button>
          </nav>
        </Modal>
      )}
    </>
  )
}
