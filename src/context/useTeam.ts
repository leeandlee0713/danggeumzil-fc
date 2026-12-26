import { useEffect, useState, useRef } from 'react'
import {
  request,
  reason,
  ClubError,
  deviceKey,
  sessionKey,
  useLive,
  type Snapshot,
} from '../server'
import type { Match, Player, Vote } from '../data/types'

const loadToken = () => {
  try {
    return localStorage.getItem(sessionKey) || ''
  } catch {
    return ''
  }
}
function device() {
  const id = localStorage.getItem(deviceKey) || crypto.randomUUID()
  localStorage.setItem(deviceKey, id)
  return id
}
export function useTeam(toast: (text: string) => void) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [token, setToken] = useState(loadToken)
  const [failure, setFailure] = useState('')
  const [pending, setPending] = useState(false)
  const current = useRef(token)
  const ticket = useRef(0)
  const busy = useRef(false)
  function change(next: string, initial: Snapshot | null = null) {
    current.current = next
    ticket.current++
    setToken(next)
    setSnapshot(initial)
    setFailure('')
  }
  function logout() {
    const previous = current.current
    try {
      localStorage.removeItem(sessionKey)
    } catch {
      /* invalidate server-side too */
    }
    change('')
    if (previous) void request('logout', {}, previous).catch(() => {})
    return true
  }
  function handleIssue(e: unknown) {
    if (e instanceof ClubError && e.code === 'session') {
      localStorage.removeItem(sessionKey)
      change('')
      toast(reason(e))
    } else setFailure(reason(e))
  }
  async function login(pin: string) {
    try {
      const response = await request<Snapshot & { token: string }>('login', {
        pin,
        device: device(),
      })
      const { token, ...initial } = response
      localStorage.setItem(sessionKey, token)
      change(token, initial)
      return ''
    } catch (e) {
      return reason(e)
    }
  }
  async function refresh() {
    const session = current.current
    if (!session || busy.current) return
    const seq = ++ticket.current
    try {
      const updated = await request<Snapshot>('sync', {}, session)
      if (seq === ticket.current) {
        setSnapshot((last) => (!last || updated.revision >= last.revision ? updated : last))
        setFailure('')
      }
    } catch (e) {
      if (seq === ticket.current) handleIssue(e)
    }
  }
  useEffect(() => {
    const listener = (event: StorageEvent) => {
      if (event.key === sessionKey || event.key === null) change(loadToken())
    }
    window.addEventListener('storage', listener)
    return () => window.removeEventListener('storage', listener)
  }, [])
  useEffect(() => {
    if (!token) return
    void refresh()
    return () => {
      ticket.current++
    }
  }, [token])
  const online = useLive(snapshot?.room, refresh)
  useEffect(() => {
    if (!snapshot?.expires) return
    const timeout = window.setTimeout(
      () => {
        setSnapshot((last) => last && { ...last, expires: null, staffRoom: null })
        void refresh()
      },
      Math.max(0, Date.parse(snapshot.expires) - Date.now() + 500),
    )
    return () => clearTimeout(timeout)
  }, [snapshot?.expires])
  async function write(op: string, payload: unknown = {}, message = '') {
    if (busy.current) throw new Error('처리 중입니다.')
    busy.current = true
    ticket.current++
    const session = current.current
    setPending(true)
    try {
      const next = await request<Snapshot>(op, payload, session)
      if (session !== current.current) return
      setSnapshot(next)
      setFailure('')
      if (message) toast(message)
    } catch (e) {
      if (session === current.current && e instanceof ClubError && e.code === 'session')
        handleIssue(e)
      throw e
    } finally {
      busy.current = false
      setPending(false)
      if (session === current.current) void refresh()
    }
  }
  async function connect(id: string) {
    try {
      await write('link', { id }, id ? '선수 프로필을 연결했습니다.' : '선수 연결을 해제했습니다.')
      return ''
    } catch (e) {
      return reason(e)
    }
  }
  async function saveMatch(match: Match) {
    await write('match', match, '경기 기록을 공유했습니다.')
  }
  async function savePlayer(player: Player) {
    await write('player', player, '선수 정보를 저장했습니다.')
  }
  async function vote(id: string, choice: Vote) {
    await write('vote', { id, choice }, '참석 투표를 반영했습니다.')
  }
  return {
    snapshot,
    token,
    online,
    failure,
    pending,
    restoring: !!token && !snapshot,
    login,
    logout,
    connect,
    write,
    refresh,
    saveMatch,
    savePlayer,
    vote,
  }
}
