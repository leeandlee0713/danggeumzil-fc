import { useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Maximize2,
  Plus,
} from 'lucide-react'
import { asset, LOGO } from '../brand'
import { Kit } from '../components/Kit'
import { Head, Modal, Save } from '../components/UI'
import { useClub } from '../context/ClubContext'
import { copyText, getText, today } from '../lib'
import { Gallery } from './Media'

function Identity({ about = false }: { about?: boolean }) {
  const [view, setView] = useState<number | null>(null)
  const labels = ['클럽 엠블럼', '홈 유니폼']
  return (
    <section className="wrap identity">
      <div className="editorial-head">
        <h2>CLUB IDENTITY</h2>
        {!about && (
          <Link to="/about">
            팀 소개 <ArrowRight size={18} />
          </Link>
        )}
      </div>
      <div className="identity-grid">
        {labels.map((label, i) => (
          <button
            key={label}
            className={i === 0 ? 'identity-tile tile-0' : 'identity-tile tile-1'}
            onClick={() => setView(i)}
          >
            <span className="tile-label">{i === 0 ? 'EMBLEM' : 'HOME KIT'}</span>
            <strong>{label}</strong>
            <Plus size={23} strokeWidth={1.6} />
            {i === 0 ? (
              <img className="identity-art" src={LOGO.white} alt="" />
            ) : (
              <Kit className="identity-art" detail />
            )}
          </button>
        ))}
      </div>
      {view !== null && <Product index={view} close={() => setView(null)} />}
    </section>
  )
}

function Product({ index, close }: { index: number; close: () => void }) {
  return (
    <Modal wide title={index === 0 ? '클럽 엠블럼' : '홈 유니폼'} close={close}>
      <div className="product">
        {index === 0 ? (
          <img className="w-3/5" src={LOGO.color} alt="당금질FC DGZ 모노그램" />
        ) : (
          <Kit className="w-full h-full" detail />
        )}
      </div>
      <p className="mt-5 leading-7 text-[15px]">
        {index === 0
          ? '당금질FC의 이니셜 DGZ를 한 글자처럼 연결했습니다. 크림색 글자에 버건디와 크림슨 레드 테두리를 두르고, 양옆과 아래 끝을 뾰족하게 다듬었습니다.'
          : '레드와 화이트 세로 줄무늬에 붓 자국을 살렸습니다. 가슴에는 흰 테두리를 두른 검은색 DANGGUMZIL을 새기고, 목과 소매 끝은 흰색으로 마감했습니다.'}
      </p>
    </Modal>
  )
}

export function PublicHome() {
  const [slide, setSlide] = useState(0)
  const [view, setView] = useState<number | null>(null)
  const { data } = useClub()
  const featured = data.media
    .filter((m) => m.public)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3)
  const flip = () => setSlide((x) => 1 - x)
  const touchStart = useRef<[number, number] | null>(null)
  return (
    <>
      <section
        className={'hero hero-' + slide}
        aria-label="당금질FC"
        aria-roledescription="슬라이드"
        onTouchStart={(e) => {
          const touch = e.touches[0]
          touchStart.current = e.touches.length === 1 ? [touch.clientX, touch.clientY] : null
        }}
        onTouchEnd={(e) => {
          if (!touchStart.current) return
          const [x, y] = touchStart.current
          touchStart.current = null
          const dx = Math.abs(e.changedTouches[0].clientX - x)
          const dy = Math.abs(e.changedTouches[0].clientY - y)
          if (dx > 60 && dx > dy * 1.5) flip()
        }}
      >
        <div className="wrap hero-inner">
          <div className="hero-body">
            <div className="hero-tag">
              <i />
              당금질FC 공식 홈페이지
            </div>
            <h1>
              DANGGUMZIL <span>FC</span>
            </h1>
            <div className="hero-actions">
              <Link to="/contact" className="btn primary">
                친선전 신청 <ArrowUpRight size={19} />
              </Link>
              <Link to="/contact?type=join" className="btn secondary">
                입단 문의 <ArrowUpRight size={19} />
              </Link>
            </div>
          </div>
          <div className="hero-visual" key={slide}>
            <img src={asset('brush.svg')} className="brush" alt="" />
            {slide === 0 ? (
              <Kit detail className="show-kit" />
            ) : (
              <img src={LOGO.color} alt="DGZ 엠블럼" className="show-crest" />
            )}
          </div>
          <div className="switcher">
            <button onClick={flip} aria-label="이전 슬라이드">
              <ChevronLeft size={20} />
            </button>
            <span aria-live="polite">0{slide + 1}</span>
            <div className="progress">
              <i style={{ left: slide * 50 + '%' }} />
            </div>
            <span className="total">02</span>
            <button onClick={flip} aria-label="다음 슬라이드">
              <ChevronRight size={20} />
            </button>
          </div>
          <button
            className="enlarge"
            onClick={() => setView(1 - slide)}
            aria-label={slide === 0 ? '홈 유니폼 확대' : '엠블럼 확대'}
          >
            <Maximize2 size={16} />
            {slide === 0 ? 'HOME KIT' : 'EMBLEM'}
          </button>
        </div>
      </section>
      {view !== null && <Product index={view} close={() => setView(null)} />}
      <Identity />
      {featured.length > 0 && <Gallery items={featured} />}
    </>
  )
}
export function About() {
  const {
    data: { club },
  } = useClub()
  return (
    <>
      <section className="wrap">
        <Head en="ABOUT THE CLUB" title="팀 소개" />
        <div className="about">
          <div>
            <h2>당금질FC</h2>
            <p className="display text-brand text-2xl">DANGGUMZIL FC</p>
          </div>
          <div>
            {club.mission && <p className="text-lg whitespace-pre-line mb-4">{club.mission}</p>}
            <dl className="facts">
              <div>
                <dt>팀 구분</dt>
                <dd>조기축구팀</dd>
              </div>
              <div>
                <dt>영문 약칭</dt>
                <dd>DGZ FC</dd>
              </div>
              {Object.entries({
                '창단 연도': club.year,
                '주 활동 지역': club.region,
                '활동 시간': club.time,
                '평균 연령대': club.age,
              })
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>
          </div>
        </div>
      </section>
      <Identity about />
      <div className="wrap pb-14 flex gap-3 justify-center">
        <Link className="btn primary" to="/contact">
          친선전 신청
          <ArrowUpRight size={18} />
        </Link>
        <Link className="btn secondary" to="/contact?type=join">
          입단 문의
          <ArrowUpRight size={18} />
        </Link>
      </div>
    </>
  )
}

export function Contact() {
  const [query] = useSearchParams()
  const join = query.get('type') === 'join'
  return (
    <section className="wrap narrow space-end">
      <Head
        en={join ? 'JOIN THE CLUB' : 'FRIENDLY MATCH'}
        title={join ? '입단 문의' : '친선전 신청'}
      />
      <div className="contact-tabs">
        <Link aria-current={!join ? 'page' : undefined} to="/contact">
          친선전 신청
        </Link>
        <Link aria-current={join ? 'page' : undefined} to="/contact?type=join">
          입단 문의
        </Link>
      </div>
      <RequestForm key={String(join)} join={join} />
    </section>
  )
}
function RequestForm({ join }: { join: boolean }) {
  const { toast } = useClub()
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')
  const title = join ? '입단 문의' : '친선전 신청'
  const key = 'dgz-fc:v1:request:' + title
  const [hasCopy, setHasCopy] = useState(() => {
    try {
      return Boolean(localStorage.getItem(key))
    } catch {
      return false
    }
  })
  function serialize(fields: Record<string, string>) {
    return [
      '[당금질FC ' + title + ']',
      ...Object.entries(fields).map(([k, v]) => k + '  ' + v),
    ].join('\n')
  }
  function readSaved() {
    try {
      const copy = localStorage.getItem(key)
      if (copy) setSaved(serialize(JSON.parse(copy)))
      else setHasCopy(false)
    } catch {
      setError('저장한 신청서를 불러오지 못했습니다.')
    }
  }
  function discard() {
    try {
      localStorage.removeItem(key)
      setHasCopy(false)
      setSaved('')
      setError('')
    } catch {
      toast('신청서를 삭제하지 못했습니다.')
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const fields = Object.fromEntries([...form].map(([k, v]) => [k, String(v).trim()]))
    if (Object.values(fields).some((value) => !value)) return setError('빈칸을 채워 주세요.')
    if (!/^01[016789][0-9]{7,8}$/.test(getText(form, '연락처').replace(/[- ]/g, '')))
      return setError('휴대전화 번호를 확인해 주세요.')
    const message = serialize(fields)
    // 실제 접수 시 여기서 인증된 서버 API에 전송하고, 성공 응답을 받은 뒤 접수 완료를 표시합니다.
    try {
      localStorage.setItem(key, JSON.stringify(fields))
      setHasCopy(true)
      setSaved(message)
    } catch {
      setError('브라우저에 저장하지 못했습니다. 사이트 데이터 설정을 확인해 주세요.')
    }
  }
  if (saved)
    return (
      <div className="py-8 fields">
        <Check size={36} className="text-brand" />
        <h2 className="text-2xl font-bold">신청서를 이 기기에 저장했습니다.</h2>
        <p>운영진에게 전송되지 않았습니다. 내용을 복사해 직접 전달해 주세요.</p>
        <pre className="bg-mist p-5 whitespace-pre-wrap font-sans break-all text-sm leading-7">
          {saved}
        </pre>
        <button
          className="btn primary"
          onClick={async () =>
            toast(
              (await copyText(saved))
                ? '신청 내용을 복사했습니다.'
                : '화면의 내용을 선택해 복사해 주세요.',
            )
          }
        >
          <Copy size={18} />
          신청 내용 복사
        </button>
        <button className="btn secondary" onClick={discard}>
          저장본 삭제 후 새로 작성
        </button>
      </div>
    )
  return (
    <form className="fields two mt-7" onSubmit={submit}>
      {hasCopy && (
        <button type="button" className="btn secondary full" onClick={readSaved}>
          이 기기에 저장한 신청서 보기
        </button>
      )}
      {!join && (
        <label className="full">
          팀명
          <input name="팀명" maxLength={40} required />
        </label>
      )}
      <label>
        {join ? '이름' : '담당자 이름'}
        <input name="이름" autoComplete="name" required maxLength={24} />
      </label>
      <label>
        휴대전화
        <input
          name="연락처"
          type="tel"
          placeholder="숫자 또는 하이픈 포함"
          autoComplete="tel"
          required
          maxLength={16}
        />
      </label>
      {join ? (
        <>
          <label>
            주 포지션
            <select name="포지션" required defaultValue="">
              <option value="">선택</option>
              {['FW', 'MF', 'DF', 'GK', '미정'].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            참여 가능한 요일과 시간
            <input name="참여 가능 시간" maxLength={60} required />
          </label>
        </>
      ) : (
        <>
          <label>
            희망 경기일
            <input type="date" name="경기일" required min={today()} />
          </label>
          <label>
            희망 시간
            <input name="시간" type="time" required />
          </label>
        </>
      )}
      <label className="full">
        {join ? '자기소개와 문의 내용' : '희망 구장과 경기 방식'}
        <textarea name="내용" maxLength={1200} rows={5} required />
      </label>
      <p className="full muted">
        이 브라우저에만 최신 신청서 한 건을 저장합니다. 운영진에게 자동으로 전달되지 않습니다.
      </p>
      <Save label="신청서 저장" error={error} />
    </form>
  )
}
