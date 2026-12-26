import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Plus,
} from 'lucide-react'
import { asset, LOGO } from '../brand'
import { Kit } from '../components/Kit'
import { Head, Modal, Save } from '../components/UI'
import { useClub } from '../context/ClubContext'
import { getText, today, uid } from '../lib'
import { request, reason } from '../server'
import { Gallery } from './Media'
import type { Entry } from '../data/types'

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
          <img className="w-3/5" src={LOGO.color} alt="당금질FC DG 모노그램" />
        ) : (
          <Kit className="w-full h-full" detail />
        )}
      </div>
      <p className="mt-5 leading-7 text-[15px]">
        {index === 0
          ? 'DANGSU의 D와 GEUMGOK의 G를 같은 크기로 나란히 배치했습니다. 두 글자를 감싼 버건디와 크림슨 레드 테두리가 아래에서 V자로 만납니다.'
          : '레드와 화이트 세로 줄무늬에 붓 자국을 살렸습니다. 가슴에는 흰 테두리를 두른 검은색 DANGGUMZIL을 새기고, 목과 소매 끝은 흰색으로 마감했습니다.'}
      </p>
    </Modal>
  )
}

export function PublicHome() {
  const [slide, setSlide] = useState(0)
  const [view, setView] = useState<number | null>(null)
  const [featured, setFeatured] = useState<Entry[]>([])
  const { data } = useClub()
  useEffect(() => {
    let live = true
    void request<{ entries: Entry[] }>('highlights', {})
      .then((r) => {
        if (live) setFeatured(r.entries)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])
  const items = [...featured, ...data.media.filter((m) => m.public)].slice(0, 3)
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
              <img src={LOGO.color} alt="DG 엠블럼" className="show-crest" />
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
      {items.length > 0 && <Gallery items={items} />}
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
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const [id, setId] = useState(uid)
  const title = join ? '입단 신청' : '친선전 신청'
  const oldKey = 'dgz-fc:v1:request:' + (join ? '입단 문의' : '친선전 신청')
  const [old, setOld] = useState(() => {
    try {
      return Boolean(localStorage.getItem(oldKey))
    } catch {
      return false
    }
  })
  const formRef = useRef<HTMLFormElement>(null)
  function recall() {
    try {
      const fields = JSON.parse(localStorage.getItem(oldKey) || '{}')
      for (const [name, value] of Object.entries(fields)) {
        const input = formRef.current?.elements.namedItem(name)
        if (input && 'value' in input) input.value = String(value)
      }
    } catch {
      setError('이전 신청서를 읽지 못했습니다.')
    }
  }
  function discard() {
    localStorage.removeItem(oldKey)
    setOld(false)
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const form = new FormData(e.currentTarget)
    const website = getText(form, 'website')
    const consent = form.has('consent')
    form.delete('website')
    form.delete('consent')
    const fields = Object.fromEntries([...form].map(([k, v]) => [k, String(v).trim()]))
    if (!consent || Object.values(fields).some((v) => !v))
      return setError('필수 항목을 확인해 주세요.')
    if (!/^01[016789][0-9]{7,8}$/.test(getText(form, '연락처').replace(/[- ]/g, '')))
      return setError('휴대전화 번호를 확인해 주세요.')
    setBusy(true)
    setError('')
    try {
      const reply = await request<{ ok: boolean }>('apply', {
        id,
        kind: join ? 'join' : 'friendly',
        fields,
        consent,
        website,
      })
      if (!reply.ok) throw new Error()
      setSaved(true)
      window.scrollTo(0, 0)
    } catch (e) {
      setError(reason(e))
    } finally {
      setBusy(false)
    }
  }
  if (saved)
    return (
      <div className="py-10 fields" role="status">
        <Check size={36} className="text-brand" />
        <h2 className="text-2xl font-bold">{title}이 접수됐어요.</h2>
        <p>당금질FC 운영진이 신청서와 연락처를 확인할 수 있습니다.</p>
        <Link className="btn primary" to="/">
          홈으로
        </Link>
        <button
          className="btn secondary"
          onClick={() => {
            setId(uid())
            setSaved(false)
          }}
        >
          새 신청서 작성
        </button>
      </div>
    )
  return (
    <form ref={formRef} className="fields two mt-7" onSubmit={submit}>
      {old && (
        <div className="full flex flex-wrap gap-3">
          <button className="btn secondary small" type="button" onClick={recall}>
            이전 기기 저장본 불러오기
          </button>
          <button type="button" className="text-link" onClick={discard}>
            기기 저장본 삭제
          </button>
        </div>
      )}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        className="hidden"
        aria-hidden="true"
        autoComplete="off"
      />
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
      <div className="full privacy-note">
        <p className="muted">
          당금질FC 운영진이 신청 확인과 연락을 위해 이름, 휴대전화 번호와 신청 내용을 수집합니다.
          운영진 비밀번호로 인증한 사람은 접수 후 30일 동안 신청서를 볼 수 있습니다. 30일이 지나면
          열람이 차단되고, 다음 로그인이나 운영진 인증, 신청 접수 때 삭제됩니다. 동의하지 않으면
          신청서를 보낼 수 없습니다.
        </p>
        <label className="check mt-3">
          <input type="checkbox" name="consent" required />
          개인정보 수집 및 이용에 동의합니다 (필수)
        </label>
      </div>
      <Save label={title + '서 보내기'} error={error} busy={busy} />
    </form>
  )
}
