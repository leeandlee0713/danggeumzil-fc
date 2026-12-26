import { useEffect, useRef, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, X, Plus, type LucideIcon } from 'lucide-react'
import { shiftMonth, videoId } from '../lib'

export function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector<HTMLInputElement>('input[name="pin"]')?.focus()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = previous
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={wide ? 'dialog-wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal-box">
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 className="text-xl font-extrabold tracking-tight">{title}</h2>
          <button className="icon-btn -mr-2" type="button" aria-label="닫기" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Head({ en, title, children }: { en: string; title: string; children?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <div className="kicker">{en}</div>
        <h1>{title}</h1>
      </div>
      {children}
    </div>
  )
}
export function Section({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {children}
    </div>
  )
}
export function Empty({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="empty">
      <Icon size={32} strokeWidth={1.5} />
      <div>{children}</div>
    </div>
  )
}
export function MonthPicker({ value, set }: { value: string; set: (v: string) => void }) {
  return (
    <div className="month-picker">
      <button className="icon-btn" aria-label="이전 달" onClick={() => set(shiftMonth(value, -1))}>
        <ChevronLeft size={20} />
      </button>
      <b>
        {value.split('-')[0]}년 {Number(value.split('-')[1])}월
      </b>
      <button className="icon-btn" aria-label="다음 달" onClick={() => set(shiftMonth(value, 1))}>
        <ChevronRight size={20} />
      </button>
    </div>
  )
}
export function Add({ label, action }: { label: string; action: () => void }) {
  return (
    <button className="btn primary small" onClick={action}>
      <Plus size={17} />
      {label}
    </button>
  )
}
export function Video({ url, title }: { url: string; title: string }) {
  const id = videoId(url)
  return id ? (
    <iframe
      title={title}
      className="aspect-video w-full bg-night"
      referrerPolicy="strict-origin-when-cross-origin"
      src={'https://www.youtube-nocookie.com/embed/' + id}
      loading="lazy"
      allow="fullscreen; picture-in-picture"
      allowFullScreen
    />
  ) : null
}
export function Save({
  label = '저장',
  error,
  busy = false,
}: {
  label?: string
  error?: string
  busy?: boolean
}) {
  return (
    <div className="full">
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} aria-busy={busy} className="btn primary w-full">
        {busy ? '처리 중…' : label}
      </button>
    </div>
  )
}
export function Tabs({
  items,
  current,
  change,
  label,
}: {
  items: readonly string[]
  current: string
  change: (key: string) => void
  label: string
}) {
  return (
    <div role="group" aria-label={label} className="tabs">
      {items.map((key) => (
        <button type="button" key={key} aria-pressed={current === key} onClick={() => change(key)}>
          {key}
        </button>
      ))}
    </div>
  )
}
