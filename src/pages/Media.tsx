import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Images,
  MessageSquare,
  Play,
  Expand,
  Newspaper,
  Pin,
  ArrowUpRight,
  ChevronDown,
} from 'lucide-react'
import { useClub } from '../context/ClubContext'
import { categories, type Entry, type EntryKind } from '../data/types'
import { dateLabel } from '../lib'
import { Add, Empty, Head, Modal, Section, Tabs, Video } from '../components/UI'
import { EntryForm, Manage, Picture, isArchive, newest } from '../components/Entries'

export function Gallery({
  items,
  tab,
  change,
  add,
}: {
  items: Entry[]
  tab?: string
  change?: (value: string) => void
  add?: () => void
}) {
  const [id, select] = useState('')
  const open = items.find((item) => item.id === id)
  const news = tab === '팀 소식'
  return (
    <section className={'archive ' + (news ? 'archive-news' : 'bg-night text-white')}>
      <div className="wrap">
        <div className="editorial-head">
          <h2>{tab ? 'MATCH ARCHIVE' : 'CLUB FEED'}</h2>
          {add && <Add label={news ? '기사 작성' : '미디어 등록'} action={add} />}
        </div>
        {tab && change && (
          <Tabs label="매치 아카이브" items={['미디어', '팀 소식']} current={tab} change={change} />
        )}
        {!items.length ? (
          <Empty icon={news ? Newspaper : Images}>
            {news ? '게시된 팀 소식이 없습니다.' : '등록된 사진이나 영상이 없습니다.'}
          </Empty>
        ) : (
          <div className={news ? 'story-list' : 'grid sm:grid-cols-2 lg:grid-cols-3 gap-6'}>
            {items.map((m) => (
              <button
                className={m.kind === '기사' ? 'story-tile' : 'media-tile'}
                key={m.id}
                onClick={() => select(m.id)}
              >
                {m.kind === '기사' ? (
                  <>
                    {(m.hasImage || m.url) && <Picture item={m} key={m.version} />}
                    <span className="story-info">
                      <span className="display text-lg">CLUB NEWS</span>
                      <strong>{m.title}</strong>
                      {m.subtitle && <span>{m.subtitle}</span>}
                      <small>
                        {dateLabel(m.date)} · {m.author || '당금질FC'}
                      </small>
                    </span>
                    <ArrowUpRight size={20} />
                  </>
                ) : (
                  <>
                    <span className="block relative aspect-video bg-zinc-900">
                      <Picture item={m} key={m.version} />
                      <span className="absolute bottom-0 right-0 p-3 bg-brand">
                        {m.kind === '사진' ? <Expand size={18} /> : <Play size={18} />}
                      </span>
                    </span>
                    <strong className="block text-lg mt-3">{m.title}</strong>
                    <time className="text-sm text-zinc-400">{dateLabel(m.date)}</time>
                  </>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
      {open && (
        <Modal title={open.kind === '기사' ? '팀 소식' : open.title} close={() => select('')} wide>
          <article className="story">
            {open.kind === '기사' && (
              <>
                <p className="kicker">DANGGUMZIL FC · CLUB NEWS</p>
                <h1>{open.title}</h1>
                {open.subtitle && <h3>{open.subtitle}</h3>}
              </>
            )}
            <p className="muted mb-4">
              {dateLabel(open.date)} {open.author && ' · ' + open.author}{' '}
              {tab && open.public && ' · 홈 공개'}
            </p>
            {open.kind === '영상' ? (
              <Video url={open.url || ''} title={open.title} />
            ) : (
              (open.url || open.hasImage) && <Picture item={open} key={open.version} />
            )}
            {open.body && <p className="entry-prose">{open.body}</p>}
            <Manage item={open} after={() => select('')} />
          </article>
        </Modal>
      )}
    </section>
  )
}

export function Media() {
  const { data } = useClub()
  const [params] = useSearchParams()
  const [filter, setFilter] = useState(params.get('tab') === 'notice' ? '공지' : '전체')
  const [tab, setTab] = useState('미디어')
  useEffect(() => {
    if (params.get('tab') !== 'notice') return
    const raf = requestAnimationFrame(() => {
      const el = document.querySelector<HTMLDetailsElement>('.board-row.pinned')
      if (el) {
        el.open = true
        el.scrollIntoView({ block: 'center' })
      }
    })
    return () => cancelAnimationFrame(raf)
  }, [params])
  const [pop, setPop] = useState<EntryKind | null>(null)
  const archive = [...data.entries.filter(isArchive), ...data.media]
    .filter((e) => (tab === '팀 소식' ? e.kind === '기사' : e.kind !== '기사'))
    .sort(newest)
  const posts = data.entries
    .filter((e) => e.kind === '글' && (filter === '전체' || filter === e.category))
    .sort((a, b) => Number(b.category === '공지') - Number(a.category === '공지'))
  return (
    <>
      <div className="wrap">
        <Head en="CLUB MEDIA" title="미디어 & 라운지" />
      </div>
      <Gallery
        items={archive}
        tab={tab}
        change={setTab}
        add={() => setPop(tab === '팀 소식' ? '기사' : '사진')}
      />
      <section className="wrap space-end pt-10 lounge">
        <Section title="팀 라운지">
          <Add label="글쓰기" action={() => setPop('글')} />
        </Section>
        <Tabs label="게시판" items={['전체', ...categories]} current={filter} change={setFilter} />
        {!posts.length ? (
          <Empty icon={MessageSquare}>아직 등록된 글이 없습니다.</Empty>
        ) : (
          posts.map((post) => (
            <details
              key={post.id}
              className={'board-row ' + (post.category === '공지' ? 'pinned' : '')}
            >
              <summary>
                <b>
                  {post.category === '공지' && <Pin size={14} />}
                  {post.category}
                </b>
                <span>{post.title}</span>
                <small>
                  {post.author} · {post.date}
                </small>
                <ChevronDown size={17} />
              </summary>
              <div className="board-body">
                <p className="entry-prose">{post.body}</p>
                <Manage item={post} />
              </div>
            </details>
          ))
        )}
      </section>
      {pop && (
        <EntryForm
          kind={pop}
          close={() => setPop(null)}
          category={filter === '전체' ? '자유' : filter}
          onSaved={(_, c) => {
            if (pop === '글' && filter !== '전체') setFilter(c)
          }}
        />
      )}
    </>
  )
}
