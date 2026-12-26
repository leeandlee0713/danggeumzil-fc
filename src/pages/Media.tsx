import { useState, type FormEvent } from 'react'
import { Images, MessageSquare, Play, Expand, Plus, Check } from 'lucide-react'
import { useClub } from '../context/ClubContext'
import { useAuth } from '../context/AuthContext'
import { categories, type MediaItem, type Post } from '../data/types'
import { dateLabel, getText, today, uid, videoId } from '../lib'
import { Add, Empty, Head, Modal, Save, Section, Tabs, Video } from '../components/UI'

export function Gallery({ items, add }: { items: MediaItem[]; add?: () => void }) {
  const [open, setOpen] = useState<MediaItem | null>(null)
  return (
    <section className="bg-night text-white py-10 md:py-14">
      <div className="wrap">
        <div className="editorial-head">
          <h2>{add ? 'MATCH ARCHIVE' : 'HIGHLIGHTS'}</h2>
          {add && <Add label="미디어 등록" action={add} />}
        </div>
        {!items.length ? (
          <Empty icon={Images}>등록된 사진이나 영상이 없습니다.</Empty>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((m) => (
              <button className="media-tile" key={m.id} onClick={() => setOpen(m)}>
                <span className="block relative aspect-video bg-zinc-900">
                  <img
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    src={
                      m.kind === '영상'
                        ? 'https://i.ytimg.com/vi/' + videoId(m.url) + '/hqdefault.jpg'
                        : m.url
                    }
                    alt={m.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-0 right-0 p-3 bg-brand">
                    {m.kind === '사진' ? <Expand size={18} /> : <Play size={18} />}
                  </span>
                </span>
                <span className="block font-bold text-lg mt-3">{m.title}</span>
                <time className="text-sm text-zinc-400">{dateLabel(m.date)}</time>
              </button>
            ))}
          </div>
        )}
      </div>
      {open && (
        <Modal title={open.title} close={() => setOpen(null)} wide>
          {open.kind === '사진' ? (
            <img
              src={open.url}
              referrerPolicy="no-referrer"
              alt={open.title}
              className="w-full object-contain max-h-[66dvh]"
            />
          ) : (
            <Video url={open.url} title={open.title} />
          )}
          <p className="muted mt-3">{dateLabel(open.date)}</p>
        </Modal>
      )}
    </section>
  )
}
function MediaForm({ close }: { close: () => void }) {
  const { data, patch } = useClub()
  const [error, setError] = useState('')
  const [kind, setKind] = useState<MediaItem['kind']>('사진')
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const url = getText(form, 'url'),
      title = getText(form, 'title')
    if (!title) return setError('제목을 입력해 주세요.')
    if (kind === '영상' ? !videoId(url) : !/^https:\/\//.test(url))
      return setError(
        kind === '영상'
          ? 'YouTube 영상 주소를 확인해 주세요.'
          : 'HTTPS 이미지 주소를 입력해 주세요.',
      )
    const record = {
      id: uid(),
      kind,
      url,
      title,
      date: getText(form, 'date'),
      public: form.has('public'),
    }
    if (patch({ media: [record, ...data.media] })) close()
    else setError('저장 공간을 확인해 주세요.')
  }
  return (
    <Modal title="미디어 등록" close={close}>
      <form onSubmit={submit} className="fields">
        <Tabs
          items={['사진', '영상']}
          current={kind}
          change={(v) => setKind(v as MediaItem['kind'])}
          label="미디어 형식"
        />
        <label>
          제목
          <input name="title" required maxLength={80} />
        </label>
        <label>
          날짜
          <input type="date" name="date" max={today()} required />
        </label>
        <label>
          {kind === '영상' ? 'YouTube 영상 주소' : '사진 파일 주소 (HTTPS)'}
          <input key={kind} type="url" name="url" required />
        </label>
        <label className="check">
          <input type="checkbox" name="public" />이 브라우저의 공개 홈에도 표시
        </label>
        <Save error={error} label="등록" />
      </form>
    </Modal>
  )
}
function PostForm({
  close,
  choose,
  initial,
}: {
  close: () => void
  choose: (value: string) => void
  initial: string
}) {
  const { data, patch } = useClub()
  const { player } = useAuth()
  const [error, setError] = useState('')
  const [category, setCategory] = useState(initial === '전체' ? categories[0] : initial)
  const [poll, setPoll] = useState(false)
  const vote = poll || category === categories[2]
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const body = getText(form, 'body'),
      title = getText(form, 'title')
    const choices = [
      ...new Set(
        getText(form, 'choices')
          .split('\n')
          .map((t) => t.trim())
          .filter(Boolean),
      ),
    ]
    if (!title || !body) return setError('제목과 내용을 입력해 주세요.')
    if (vote && choices.length < 2) return setError('서로 다른 선택지를 두 개 이상 입력해 주세요.')
    const post: Post = {
      id: uid(),
      created: today(),
      category: category as Post['category'],
      author: player?.name || '이 기기',
      title,
      body,
      choices,
      ballots: {},
    }
    if (patch({ posts: [post, ...data.posts] })) {
      choose(category)
      close()
    } else setError('저장 공간을 확인해 주세요.')
  }
  return (
    <Modal title="라운지 글쓰기" close={close}>
      <form className="fields" onSubmit={submit}>
        <label>
          카테고리
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          제목
          <input name="title" required maxLength={80} />
        </label>
        <label>
          내용
          <textarea name="body" rows={4} maxLength={1500} required />
        </label>
        {category !== categories[2] && (
          <label className="check">
            <input type="checkbox" checked={poll} onChange={(e) => setPoll(e.target.checked)} />
            투표 추가
          </label>
        )}
        {vote && (
          <label>
            선택지 한 줄에 하나씩
            <textarea name="choices" rows={3} maxLength={320} required />
          </label>
        )}
        <Save error={error} label="글 저장" />
      </form>
    </Modal>
  )
}
export function Media() {
  const { data, patch } = useClub()
  const { voterId } = useAuth()
  const [filter, setFilter] = useState('전체')
  const [pop, setPop] = useState('')
  const posts = data.posts.filter((p) => filter === '전체' || p.category === filter)
  function ballot(post: Post, index: number) {
    const ballots = { ...post.ballots }
    if (ballots[voterId] === index) delete ballots[voterId]
    else ballots[voterId] = index
    patch({ posts: data.posts.map((p) => (p.id === post.id ? { ...post, ballots } : p)) }, '')
  }
  return (
    <>
      <div className="wrap">
        <Head en="MEDIA & LOUNGE" title="미디어 & 라운지" />
      </div>
      <Gallery
        add={() => setPop('media')}
        items={[...data.media].sort((a, b) => b.date.localeCompare(a.date))}
      />
      <section className="wrap space-end mt-12">
        <Section title="팀 라운지">
          <button className="btn black small" onClick={() => setPop('post')}>
            <Plus size={16} />
            글쓰기
          </button>
        </Section>
        <Tabs
          label="글 카테고리"
          items={['전체', ...categories]}
          current={filter}
          change={setFilter}
        />
        {posts.length === 0 ? (
          <Empty icon={MessageSquare}>아직 작성한 글이 없습니다.</Empty>
        ) : (
          posts.map((post) => (
            <article className="border-t border-line py-6" key={post.id}>
              <p className="muted">
                <b className="text-brand mr-3">{post.category}</b>
                {post.author} · {post.created}
              </p>
              <h3 className="font-bold text-xl my-3">{post.title}</h3>
              <p className="whitespace-pre-line">{post.body}</p>
              {post.choices.length > 0 && (
                <div className="mt-4 grid gap-2 max-w-lg">
                  {post.choices.map((choice, i) => {
                    const selected = post.ballots[voterId] === i
                    return (
                      <button
                        key={i}
                        onClick={() => ballot(post, i)}
                        aria-pressed={selected}
                        className={'btn justify-between ' + (selected ? 'primary' : 'secondary')}
                      >
                        {selected && <Check size={16} />}
                        {choice}
                        <span className="ml-auto shrink-0">
                          {Object.values(post.ballots).filter((n) => n === i).length}표
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </article>
          ))
        )}
      </section>
      {pop === 'media' && <MediaForm close={() => setPop('')} />}
      {pop === 'post' && <PostForm close={() => setPop('')} initial={filter} choose={setFilter} />}
    </>
  )
}
