// Deploy as dgz-fc with verify_jwt=false. Each protected action validates its own revocable session.
import { roleGroup, validRoles } from './positions.ts'

const api = Deno.env.get('SUPABASE_URL')!
const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const serverHeaders = {
  apikey: key,
  Authorization: 'Bearer ' + key,
  'Content-Type': 'application/json',
}
const origins = new Set([
  'https://leeandlee0713.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5217',
  'http://127.0.0.1:5218',
])
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const hour = /^([01][0-9]|2[0-3]):[0-5][0-9]$/
const date = (s: unknown): s is string =>
  typeof s === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  !isNaN(Date.parse(s)) &&
  new Date(s).toISOString().startsWith(s)
const currentDate = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date())
async function hash(input: string) {
  const bytes = new Uint8Array(
    await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input)),
  )
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}
function need(value: unknown): asserts value {
  if (!value) throw new TypeError('invalid')
}
function short(value: unknown, limit: number, optional = false) {
  if (optional && value == null) return ''
  need(typeof value === 'string' && value.length <= limit && (optional || value.trim().length))
  return value.trim()
}
function version(v: unknown) {
  if (v === undefined) return {}
  need(typeof v === 'number' && Number.isInteger(v) && v > 0)
  return { version: v }
}
function validate(op: string, payload: Record<string, unknown>) {
  const { id, choice, status, kind } = payload
  if (['unlock'].includes(op)) return { password: short(payload.password, 64) }
  if (['sync', 'logout', 'lock', 'inbox', 'highlights'].includes(op)) return {}
  if (op === 'link' && id === '') return { id }
  need(typeof id === 'string' && uuid.test(id))
  if (op === 'link' || op === 'remove' || op === 'release' || op === 'delete_match') return { id }
  if (op === 'picture') return { id }
  if (op === 'unpublish') return { id, ...version(payload.version) }
  if (op === 'publish') {
    need(typeof kind === 'string' && ['글', '기사', '사진', '영상', '대회', '전술'].includes(kind))
    need(date(payload.date))
    const archive = ['기사', '사진', '영상'].includes(kind)
    const url = archive ? short(payload.url, 1024, true) : ''
    if (url) need(/^https:\/\/[^\s]+$/i.test(url))
    const image = kind === '기사' || kind === '사진' ? short(payload.image, 680000, true) : ''
    if (image && image !== 'keep') {
      need(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(image))
    }
    if (kind === '사진') need(Boolean(image) !== Boolean(url))
    if (kind === '기사') need(!image || !url)
    if (kind === '영상')
      need(/^https:\/\/(?:(?:www\.|m\.)?youtube(?:-nocookie)?\.com|youtu\.be)\//i.test(url))
    if (kind === '글')
      need(
        typeof payload.category === 'string' && ['공지', '자유', '정보'].includes(payload.category),
      )
    if (kind === '대회') need(date(payload.ending) && payload.ending >= payload.date)
    return {
      id,
      kind,
      ...version(payload.version),
      date: payload.date,
      title: short(payload.title, 100),
      body: short(payload.body, 8000, !['기사', '글', '전술'].includes(kind)),
      author: short(payload.author, 30, true),
      subtitle: short(payload.subtitle, 175, true),
      ending: kind === '대회' ? payload.ending : '',
      venue: kind === '대회' ? short(payload.venue, 80, true) : '',
      category: kind === '글' ? payload.category : '',
      public: archive && payload.public === true,
      url,
      image,
    }
  }
  if (op === 'status') {
    need(['신규', '확인', '처리 완료'].includes(String(status)))
    return { id, status }
  }
  if (op === 'vote') {
    need(typeof choice === 'string' && ['참석', '불참', '미정'].includes(choice))
    return { id, choice }
  }
  if (op === 'apply') {
    need(payload.consent === true && !payload.website && (kind === 'join' || kind === 'friendly'))
    const f = payload.fields as Record<string, string>
    const phone = short(f['연락처'], 16).replace(/[- ]/g, '')
    need(/^01[016789][0-9]{7,8}$/.test(phone))
    const common = { 이름: short(f['이름'], 24), 연락처: phone, 내용: short(f['내용'], 1200) }
    if (kind === 'join') {
      need(['GK', 'DF', 'MF', 'FW', '미정'].includes(f['포지션']))
      return {
        id,
        kind,
        fields: {
          ...common,
          포지션: f['포지션'],
          '참여 가능 시간': short(f['참여 가능 시간'], 60),
        },
      }
    }
    need(date(f['경기일']) && f['경기일'] >= currentDate() && hour.test(f['시간']))
    return {
      id,
      kind,
      fields: { ...common, 팀명: short(f['팀명'], 40), 경기일: f['경기일'], 시간: f['시간'] },
    }
  }
  if (op === 'player') {
    const { number, roles } = payload
    need(
      number === undefined ||
        (typeof number === 'number' && Number.isInteger(number) && number >= 0 && number < 100),
    )
    need(validRoles(roles))
    const stats: Record<string, number> = {}
    for (const [k, v] of Object.entries(payload.stats as Record<string, unknown>)) {
      need(
        ['attendance', 'goals', 'assists', 'mom', 'clean'].includes(k) &&
          typeof v === 'number' &&
          v >= 0 &&
          (k === 'attendance' ? v <= 100 : Number.isInteger(v) && v <= 9999),
      )
      stats[k] = v
    }
    return {
      id,
      ...version(payload.version),
      number,
      name: short(payload.name, 20),
      position: roleGroup[roles[0]],
      roles,
      stats,
      foot: short(payload.foot, 6, true),
      nickname: short(payload.nickname, 18, true),
      bio: short(payload.bio, 90, true),
    }
  }
  if (op === 'match') {
    need(date(payload.date) && hour.test(short(payload.time, 5)))
    const kit = short(payload.kit, 5, true)
    need(['홈', '어웨이', ''].includes(kit))
    const lineups: Record<string, unknown> = {}
    for (const [q, l] of Object.entries(
      payload.lineups as Record<string, { formation: string; slots: string[] }>,
    )) {
      need(
        /^[1-4]$/.test(q) &&
          ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '3-4-3', '5-3-2', '4-1-4-1'].includes(l.formation),
      )
      need(
        Array.isArray(l.slots) &&
          l.slots.length === 11 &&
          l.slots.every((i) => typeof i === 'string' && (!i || uuid.test(i))),
      )
      const assigned = l.slots.filter(Boolean)
      need(new Set(assigned).size === assigned.length)
      lineups[q] = { formation: l.formation, slots: l.slots }
    }
    const tournament = short(payload.tournament, 36, true)
    need(!tournament || uuid.test(tournament))
    const match = {
      tournament,
      id,
      ...version(payload.version),
      date: payload.date,
      time: payload.time,
      opponent: short(payload.opponent, 32),
      venue: short(payload.venue, 80),
      parking: short(payload.parking, 180, true),
      kit,
      lineups,
    }
    if (!payload.result) return match
    const r = payload.result as Record<string, unknown>
    need(
      payload.date <= currentDate() &&
        [r.scored, r.conceded].every(
          (n) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 100,
        ),
    )
    return {
      ...match,
      result: {
        scored: r.scored,
        conceded: r.conceded,
        goals: short(r.goals, 2000, true),
        mom: short(r.mom, 30, true),
        video: short(r.video, 512, true),
      },
    }
  }
  throw new TypeError('invalid')
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin') || ''
  if (origin && !origins.has(origin)) return new Response(null, { status: 403 })
  const headers = {
    'Access-Control-Allow-Origin': origin || 'https://leeandlee0713.github.io',
    Vary: 'Origin',
    'Access-Control-Allow-Headers': 'content-type,apikey,x-dgz-session',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '600',
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
  }
  const send = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), { headers, status })
  if (req.method === 'OPTIONS') return new Response('ok', { headers })
  if (req.method !== 'POST') return send({ error: 'invalid' }, 405)
  if (
    !req.headers.get('content-type')?.startsWith('application/json') ||
    Number(req.headers.get('content-length')) > 740000
  )
    return send({ error: 'invalid' }, 400)
  try {
    const text = await req.text()
    need(text.length <= 740000)
    const { op, payload = {} } = JSON.parse(text)
    need(typeof op === 'string' && op.length < 20 && typeof payload === 'object' && payload)
    let token = req.headers.get('x-dgz-session') || ''
    let clean
    if (op === 'login') {
      need(
        typeof payload.pin === 'string' &&
          /^[0-9]{4}$/.test(payload.pin) &&
          uuid.test(payload.device),
      )
      const actor = (await hash('dgz-player:' + payload.device)).slice(0, 32)
      clean = { pin: payload.pin, actor }
      token = crypto.randomUUID() + crypto.randomUUID()
    } else {
      if (!['apply', 'picture', 'highlights'].includes(op) && token.length !== 72)
        return send({ error: 'session' })
      clean = validate(op, payload)
    }
    const ip =
      req.headers.get('cf-connecting-ip') ||
      req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() ||
      'unknown'
    const source_id = await hash('dgz-quota:' + ip)
    const response = await fetch(api + '/rest/v1/rpc/dgz_fc_api', {
      method: 'POST',
      headers: serverHeaders,
      body: JSON.stringify({ op, payload: clean, token_hash: await hash(token), source_id }),
    })
    if (!response.ok) {
      console.error('DGZ API status', response.status)
      return send({ error: 'server' }, 503)
    }
    const { signal, ...body } = await response.json()
    if (signal) {
      // Only an invalidation notice is broadcast. Clients re-authorize for the new data.
      try {
        const live = await fetch(api + '/realtime/v1/api/broadcast', {
          method: 'POST',
          headers: serverHeaders,
          signal: AbortSignal.timeout(2200),
          body: JSON.stringify({
            messages: [{ topic: 'dgz:' + signal, event: 'refresh', payload: {}, private: false }],
          }),
        })
        if (!live.ok) console.error('DGZ signal status', live.status)
        await live.body?.cancel()
      } catch {
        console.error('Signal delayed')
      }
    }
    if (op === 'login' && !body.error) body.token = token
    return send(body)
  } catch (err) {
    if (err instanceof SyntaxError || (err instanceof TypeError && !err.message.includes('fetch')))
      return send({ error: 'invalid' })
    return send({ error: 'server' }, 503)
  }
})
