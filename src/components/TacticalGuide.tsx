import { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useClub } from '../context/ClubContext'
import { upcoming, dateLabel } from '../lib'
import { Section, Add, Tabs } from './UI'
import { EntryForm, Manage } from './Entries'
import { Tactics, Lines } from './Tactics'

const formations = {
  '4-3-3': {
    lines: [['GK'], ['LB', 'CB', 'CB', 'RB'], ['DM'], ['CM', 'CM'], ['LW', 'CF', 'RW']],
    concept:
      '한 명의 수비형 미드필더가 중앙을 지키고 두 명의 중앙 미드필더가 앞쪽을 지원합니다. 양쪽 윙어가 넓게 서면 상대 수비 사이로 들어갈 공간이 생깁니다.',
    attack:
      '상대가 풀백 쪽으로 압박하면 가까운 중앙 미드필더는 비스듬히 내려와 패스 길을 열고, 윙어는 수비 뒤로 움직입니다. 안쪽 길이 막히면 센터백을 거쳐 반대편으로 돌립니다.',
    loss: '가까운 선수가 공을 가진 상대의 전진을 늦춥니다. 수비형 미드필더는 중앙 패스 길을 막고, 먼 쪽 풀백은 안으로 좁혀 센터백 옆을 지킵니다.',
    defend:
      '중앙 공격수가 상대의 중앙 패스를 가립니다. 공이 측면으로 나가면 윙어가 압박하고 가까운 미드필더는 그 뒤를 받칩니다. 압박이 늦으면 무리하게 따라가지 않고 간격을 줄입니다.',
    win: '공을 따낸 선수가 전방을 볼 수 있으면 상대 풀백 뒤로 뛰는 윙어를 확인합니다. 몸이 닫혀 있으면 옆 동료에게 먼저 연결하고 다시 패스 각도를 만듭니다.',
  },
  '4-4-2': {
    lines: [['GK'], ['LB', 'CB', 'CB', 'RB'], ['LM', 'CM', 'CM', 'RM'], ['CF', 'CF']],
    concept:
      '수비와 미드필드에 네 명씩 두 줄을 만들고 두 공격수가 함께 움직입니다. 한 공격수가 내려오면 다른 공격수가 상대 수비 뒤를 노릴 수 있습니다.',
    attack:
      '공격수 한 명이 발밑으로 공을 받으러 오면 다른 한 명은 엇갈려 뒤로 뜁니다. 상대 수비가 따라오지 않으면 공을 받은 공격수가 돌아설 공간을 확인합니다.',
    loss: '공을 잃은 쪽 미드필더가 상대의 첫 전진을 늦추고 중앙 두 명은 나란히 서기보다 앞뒤로 엇갈려 중앙과 배후를 나눠 지킵니다.',
    defend:
      '두 공격수가 상대의 중앙 연결을 막습니다. 상대 풀백이 공을 받으면 측면 미드필더가 접근하고 우리 풀백은 그 뒤의 침투를 살핍니다.',
    win: '가까운 공격수에게 연결할 수 있으면 다른 공격수와 먼 쪽 미드필더가 앞으로 뜁니다. 지원이 멀면 먼저 공을 지키며 동료가 올라올 시간을 법니다.',
  },
  '4-2-3-1': {
    lines: [['GK'], ['LB', 'CB', 'CB', 'RB'], ['DM', 'DM'], ['LW', 'AM', 'RW'], ['CF']],
    concept:
      '두 수비형 미드필더가 수비 앞을 나눠 맡고 공격형 미드필더는 상대 미드필드와 수비 사이에서 패스를 받습니다. 두 선수가 같은 선에 서면 앞쪽 패스 길이 겹칠 수 있습니다.',
    attack:
      '한 미드필더가 센터백 쪽으로 내려오면 짝은 한 칸 앞에서 비스듬히 받습니다. 상대가 중앙을 좁히면 윙어 쪽으로 빠르게 전환합니다.',
    loss: '가까운 미드필더가 전진 패스를 막을 때 다른 한 명은 센터백 앞을 지킵니다. 둘 다 공으로 달려가면 상대 공격수에게 바로 연결될 수 있습니다.',
    defend:
      '공격형 미드필더가 상대의 수비형 미드필더로 가는 길을 막고, 윙어는 안쪽에서 바깥쪽으로 압박합니다. 먼 쪽 윙어는 중앙으로 좁힙니다.',
    win: '공격형 미드필더가 돌아설 수 있으면 발밑으로 연결합니다. 압박이 따라붙으면 가까운 미드필더에게 내주고 반대편 윙어를 찾습니다.',
  },
}
const phases = ['공격', '수비 전환', '수비', '공격 전환']
const keys = ['attack', 'loss', 'defend', 'win'] as const
export function TacticalGuide() {
  const { data } = useClub()
  const [params, update] = useSearchParams()
  const [form, setForm] = useState<keyof typeof formations>('4-3-3')
  const [phase, setPhase] = useState(phases[0])
  const [add, setAdd] = useState(false)
  const guide = formations[form]
  const notes = data.entries.filter((e) => e.kind === '전술')
  const games = [...data.matches].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
  const match = games.find((m) => m.id === params.get('match')) ?? upcoming(games)[0] ?? games[0]
  return (
    <>
      <section className="wrap tactical-guide space-end">
        <Section title="포메이션 가이드" />
        <Tabs
          label="포메이션"
          items={Object.keys(formations)}
          current={form}
          change={(v) => setForm(v as keyof typeof formations)}
        />
        <div className="guide-grid">
          <div className="guide-pitch">
            <div className="pitch" role="img" aria-label={form + ' 기본 배치'}>
              <Lines />
              {guide.lines.map((line, i) => (
                <div className="pitch-line" key={i}>
                  {line.map((pos, j) => (
                    <span className="guide-node" key={j}>
                      {pos}
                    </span>
                  ))}
                </div>
              ))}
            </div>
            <p>
              기본 배치 예시{' '}
              <span>
                공격 방향 <ArrowRight size={15} />
              </span>
            </p>
          </div>
          <div>
            <h2 className="display">{form}</h2>
            <p>{guide.concept}</p>
            <Tabs label="경기 국면" items={phases} current={phase} change={setPhase} />
            <p className="phase-note">{guide[keys[phases.indexOf(phase)]]}</p>
          </div>
        </div>
        <Section title="팀 전술 메모">
          <Add label="메모 작성" action={() => setAdd(true)} />
        </Section>
        {!notes.length && <p className="muted">등록된 팀 전술 메모가 없습니다.</p>}
        {notes.map((item) => (
          <article key={item.id} className="cup-panel">
            <small className="muted">
              {item.date} · {item.author}
            </small>
            <h3>{item.title}</h3>
            <p className="entry-prose">{item.body}</p>
            <Manage item={item} />
          </article>
        ))}
        {add && <EntryForm kind="전술" close={() => setAdd(false)} />}
        <Section title="경기별 전술판" />
        {match ? (
          <select
            aria-label="전술판 경기 선택"
            value={match.id}
            onChange={(e) => update({ tab: 'tactics', match: e.target.value }, { replace: true })}
          >
            {games.map((m) => (
              <option value={m.id} key={m.id}>
                {dateLabel(m.date)} · {m.time} · {m.opponent}
              </option>
            ))}
          </select>
        ) : (
          <Link className="text-link" to="/matches">
            경기 등록 후 쿼터별 라인업을 편집할 수 있습니다. <ArrowRight size={16} />
          </Link>
        )}
      </section>
      {match && <Tactics key={match.id} match={match} />}
    </>
  )
}
