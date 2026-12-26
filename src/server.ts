import { useEffect, useRef, useState } from 'react'
import { apiUrl, publishableKey } from './data/connection'
import type { Match, Player, Entry } from './data/types'

export interface Snapshot {
  players: Player[]
  matches: Match[]
  entries: Entry[]
  revision: number
  room: string
  playerId: string | null
  staffRoom: string | null
  expires: string | null
}
export const sessionKey = 'dgz-fc:v2:session'
export const deviceKey = 'dgz-fc:v2:device'

const issues: Record<string, string> = {
  session: '로그인 시간이 지났습니다. 다시 로그인해 주세요.',
  pin: 'PIN이 일치하지 않습니다.',
  rate: '요청이 많습니다. 10분 후 다시 시도해 주세요.',
  staff: '운영진 인증이 필요합니다.',
  password: '운영진 비밀번호를 확인해 주세요.',
  invalid: '입력한 항목과 날짜를 확인해 주세요.',
  linked: '다른 기기에 연결된 선수입니다. 운영진에게 연결 해제를 요청해 주세요.',
  inuse: '연결된 경기의 대회 항목을 해제한 뒤 삭제해 주세요.',
  closed: '참석 투표가 마감되었습니다.',
  number: '등록된 등번호입니다. 다른 번호를 선택해 주세요.',
  permission: '작성자 또는 운영진만 변경할 수 있습니다.',
  conflict: '다른 기기에서 먼저 수정했습니다. 창을 닫고 최신 기록을 확인해 주세요.',
  server: '서버에 연결하지 못했습니다. 네트워크를 확인하고 다시 시도해 주세요.',
}
export class ClubError extends Error {
  constructor(readonly code: string) {
    super(issues[code] || issues.server)
  }
}
export const reason = (e: unknown) => (e instanceof ClubError ? e.message : issues.server)

export async function request<T>(op: string, payload: unknown = {}, token?: string): Promise<T> {
  if (!apiUrl) throw new ClubError('server')
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 15000)
  try {
    const res = await fetch(apiUrl + '/functions/v1/dgz-fc', {
      method: 'POST',
      signal: controller.signal,
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      headers: {
        'Content-Type': 'application/json',
        apikey: publishableKey,
        ...(token ? { 'x-dgz-session': token } : {}),
      },
      body: JSON.stringify({ op, payload }),
    })
    const data = await res.json()
    if (data?.error || !res.ok) throw new ClubError(data?.error || 'server')
    return data as T
  } finally {
    clearTimeout(timer)
  }
}

// Notifications carry no club data. Re-fetch on subscription, reconnect and visibility changes.
export function useLive(room: string | null | undefined, refresh: () => void) {
  const latest = useRef(refresh)
  latest.current = refresh
  const [online, setOnline] = useState(false)
  useEffect(() => {
    setOnline(false)
    if (!room) return
    let disposed = false,
      connected = false
    let stop = () => {}
    let next = 0
    const refreshSoon = () => {
      if (disposed || document.hidden || next) return
      next = window.setTimeout(() => {
        next = 0
        if (!disposed) latest.current()
      }, 100)
    }
    let last = Date.now()
    const ping = window.setInterval(() => {
      if (Date.now() - last > (connected ? 55000 : 3900)) {
        last = Date.now()
        refreshSoon()
      }
    }, 2000)
    const off = () => {
      connected = false
      setOnline(false)
    }
    if (publishableKey) {
      import('@supabase/realtime-js')
        .then(({ RealtimeClient }) => {
          if (disposed) return
          const client = new RealtimeClient(apiUrl.replace(/^http/, 'ws') + '/realtime/v1', {
            params: { apikey: publishableKey },
          })
          const channel = client.channel('dgz:' + room)
          channel.on('broadcast', { event: 'refresh' }, refreshSoon).subscribe((status) => {
            if (disposed) return
            connected = status === 'SUBSCRIBED'
            setOnline(connected)
            if (connected) refreshSoon()
          })
          stop = () => {
            void client.removeChannel(channel).finally(() => client.disconnect())
          }
        })
        .catch(off)
    }
    document.addEventListener('visibilitychange', refreshSoon)
    window.addEventListener('online', refreshSoon)
    window.addEventListener('offline', off)
    return () => {
      disposed = true
      stop()
      clearInterval(ping)
      clearTimeout(next)
      document.removeEventListener('visibilitychange', refreshSoon)
      window.removeEventListener('online', refreshSoon)
      window.removeEventListener('offline', off)
    }
  }, [room])
  return online
}
