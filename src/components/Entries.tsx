import { useState, useEffect, useRef, type FormEvent } from 'react'
import { ImageOff, Pencil, Trash2 } from 'lucide-react'
import { categories, type Entry, type EntryKind } from '../data/types'
import { useAuth } from '../context/AuthContext'
import { useClub } from '../context/ClubContext'
import { request, reason } from '../server'
import { getText, today, uid, videoId } from '../lib'
import { Modal, Save, Tabs } from './UI'

export const isArchive = (e: Entry) => ['기사', '사진', '영상'].includes(e.kind)
export const newest = (a: Entry, b: Entry) => b.date.localeCompare(a.date)
export const captions = {
  글: '글쓰기',
  기사: '기사 작성',
  사진: '미디어 등록',
  영상: '미디어 등록',
  대회: '대회 등록',
  전술: '전술 메모 작성',
}

async function photo(file: File) {
  if (file.size > 25 * 1024 * 1024 || !file.type.startsWith('image/'))
    throw Error('25MB 이하의 사진을 선택해 주세요.')
  const img = new Image()
  img.src = URL.createObjectURL(file)
  try {
    await img.decode()
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    for (const edge of [1680, 1280, 960, 720]) {
      const ratio = Math.min(1, edge / Math.max(img.naturalWidth, img.naturalHeight))
      canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio))
      canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio))
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const data = canvas.toDataURL('image/jpeg', 0.85)
      if (data.length < 680000 && data.startsWith('data:image/jpeg;base64,')) return data
    }
  } finally {
    URL.revokeObjectURL(img.src)
  }
  throw Error('사진의 크기를 줄여 주세요.')
}

export function Picture({ item }: { item: Entry }) {
  const { team } = useClub()
  const [src, setSrc] = useState('')
  const [error, setError] = useState(false)
  const slot = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!item.hasImage) return
    let live = true
    const fetchImage = () =>
      request<{ image: string }>('picture', { id: item.id }, team.token)
        .then((res) => {
          if (live) setSrc(res.image)
        })
        .catch(() => {
          if (live) setError(true)
        })
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect()
          void fetchImage()
        }
      },
      { rootMargin: '220px' },
    )
    if (slot.current) observer.observe(slot.current)
    return () => {
      live = false
      observer.disconnect()
    }
  }, [item.id, item.version, item.hasImage, team.token])
  const url = item.hasImage
    ? src
    : item.kind === '영상'
      ? 'https://i.ytimg.com/vi/' + videoId(item.url || '') + '/hqdefault.jpg'
      : item.url
  return (
    <span ref={slot} className="entry-photo">
      {error ? (
        <ImageOff aria-label="사진을 불러올 수 없습니다." />
      ) : url ? (
        <img
          referrerPolicy="no-referrer"
          src={url}
          alt={item.title}
          loading="lazy"
          onError={() => setError(true)}
        />
      ) : null}
    </span>
  )
}

export function EntryForm({
  kind: initial,
  existing,
  close,
  category = '자유',
  onSaved,
}: {
  kind: EntryKind
  existing?: Entry
  close: () => void
  category?: string
  onSaved?: (id: string, category: string) => void
}) {
  const { team } = useClub()
  const { player } = useAuth()
  const [kind, setKind] = useState(initial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [draft] = useState(existing)
  const [id] = useState(() => draft?.id ?? uid())
  const [source, setSource] = useState(draft?.url ? '주소' : '파일')
  const [start, setStart] = useState(draft?.date ?? today())
  const [show, setShow] = useState(draft?.category || category)
  const media = kind === '사진' || kind === '영상',
    article = kind === '기사',
    event = kind === '대회'
  const archive = article || media
  const [ending, setEnding] = useState(draft?.ending || '')
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const form = new FormData(e.currentTarget)
    const read = (k: string) => getText(form, k)
    const title = read('title'),
      body = read('body'),
      url = read('url')
    if (!title || (!body && !media && !event)) return setError('제목과 내용을 입력해 주세요.')
    if (url && !/^https:\/\//i.test(url)) return setError('HTTPS 주소를 입력해 주세요.')
    if (kind === '영상' && !videoId(url)) return setError('YouTube 주소를 확인해 주세요.')
    if (event && ending && ending < start) return setError('종료일을 확인해 주세요.')
    setBusy(true)
    setError('')
    try {
      const file = form.get('photo')
      const image =
        file instanceof File && file.size
          ? await photo(file)
          : source === '파일' && draft?.hasImage && !form.has('removePhoto')
            ? 'keep'
            : ''
      if (kind === '사진' && !url && !image)
        return setError('사진을 선택하거나 주소를 입력해 주세요.')
      const entry = {
        id,
        version: draft?.version,
        title,
        kind,
        body,
        url,
        image,
        public: form.has('public'),
        date: start,
        ending: ending || start,
        venue: read('venue'),
        category: show,
        author: article ? read('author') : draft?.author || player?.name || '선수단',
        subtitle: read('subtitle'),
      }
      await team.write('publish', entry, draft ? '수정했습니다.' : '등록했습니다.')
      onSaved?.(id, show)
      close()
    } catch (err) {
      setError(
        err instanceof DOMException
          ? '사진을 읽을 수 없습니다. JPG 또는 PNG로 다시 선택해 주세요.'
          : err instanceof Error && err.message.includes('사진')
            ? err.message
            : reason(err),
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal title={draft ? '내용 수정' : captions[kind]} close={close} wide={article}>
      <form className="fields" onSubmit={submit}>
        {media && !draft && (
          <Tabs
            items={['사진', '영상']}
            label="미디어 형식"
            current={kind}
            change={(v) => setKind(v as EntryKind)}
          />
        )}
        {kind === '글' && (
          <Tabs items={categories} current={show} label="게시판 분류" change={setShow} />
        )}
        <label>
          {event ? '대회명' : article ? '기사 제목' : '제목'}
          <input name="title" required maxLength={100} defaultValue={draft?.title} />
        </label>
        {article && (
          <>
            <label>
              부제목
              <input name="subtitle" maxLength={175} defaultValue={draft?.subtitle} />
            </label>
            <label>
              글쓴이
              <input name="author" maxLength={30} defaultValue={draft?.author || '당금질FC'} />
            </label>
          </>
        )}
        {kind !== '글' && (
          <label>
            {event ? '시작일' : article ? '발행일' : '날짜'}
            <input
              name="date"
              type="date"
              value={start}
              required
              max={event ? undefined : today()}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
        )}
        {event && (
          <>
            <label>
              종료일 (여러 날 열리는 경우)
              <input
                name="ending"
                type="date"
                value={ending}
                min={start}
                onChange={(e) => setEnding(e.target.value)}
              />
            </label>
            <label>
              대회 장소
              <input name="venue" maxLength={80} defaultValue={draft?.venue} />
            </label>
          </>
        )}
        {(kind === '사진' || article) && (
          <>
            <div>
              <b className="text-sm">{article ? '대표 사진 (선택)' : '사진'}</b>
              <Tabs
                label="사진 등록 방법"
                items={['파일', '주소']}
                current={source}
                change={setSource}
              />
            </div>
            {source === '파일' ? (
              <>
                <label>
                  사진 선택
                  <input type="file" accept="image/*" name="photo" />
                </label>
                {draft?.hasImage &&
                  (article ? (
                    <label className="check">
                      <input type="checkbox" name="removePhoto" />
                      기존 사진 삭제
                    </label>
                  ) : (
                    <small>새 사진을 선택하지 않으면 기존 사진을 유지합니다.</small>
                  ))}
              </>
            ) : (
              <label>
                사진 주소 (HTTPS)
                <input
                  key="image"
                  type="url"
                  name="url"
                  defaultValue={draft?.url}
                  required={!article}
                  maxLength={1024}
                />
              </label>
            )}
          </>
        )}
        {kind === '영상' && (
          <label>
            YouTube 영상 주소
            <input
              key="video"
              type="url"
              name="url"
              defaultValue={draft?.url}
              required
              maxLength={1024}
            />
          </label>
        )}
        <label>
          {article
            ? '기사 본문'
            : media
              ? '설명 (선택)'
              : event
                ? '대회 요강 및 결과 (선택)'
                : kind === '전술'
                  ? '전술 설명'
                  : '내용'}
          <textarea
            name="body"
            defaultValue={draft?.body}
            required={!media && !event}
            rows={article ? 9 : 5}
            maxLength={8000}
          />
        </label>
        {archive &&
          (team.snapshot?.staffRoom ? (
            <label className="check">
              <input name="public" type="checkbox" defaultChecked={draft?.public} />
              비로그인 홈에 공개 (공개 권한이 있는 자료만 선택)
            </label>
          ) : (
            <small className="muted">
              선수단에게 공유됩니다. 홈 공개는 운영진 인증 후 선택할 수 있습니다.
            </small>
          ))}
        <Save
          label={draft ? '수정 완료' : article ? '기사 게시' : '등록'}
          busy={busy}
          error={error}
        />
      </form>
    </Modal>
  )
}

export function Manage({ item, after }: { item: Entry; after?: () => void }) {
  const { team, toast } = useClub()
  const [edit, setEdit] = useState(false)
  async function remove() {
    if (!confirm('이 항목을 삭제할까요?')) return
    try {
      await team.write('unpublish', { id: item.id, version: item.version }, '삭제했습니다.')
      after?.()
    } catch (err) {
      toast(reason(err))
    }
  }
  if (!item.canEdit) return null
  return (
    <div className="entry-actions">
      <button onClick={() => setEdit(true)}>
        <Pencil size={15} />
        수정
      </button>
      <button disabled={team.pending} onClick={remove}>
        <Trash2 size={15} />
        삭제
      </button>
      {edit && <EntryForm kind={item.kind} existing={item} close={() => setEdit(false)} />}
    </div>
  )
}
