import { createContext, useContext, type ReactNode } from 'react'
import { useClub, useStored } from './ClubContext'
import type { Player } from '../data/types'

// 데모용 화면 전환입니다. 실제 운영 시 이 공급자를 서버 인증 및 접근 정책과 함께 교체하세요.
const demoCheck = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4'
type Auth = {
  signedIn: boolean
  player?: Player
  voterId: string
  login: (pin: string) => Promise<string>
  connect: (id: string) => void
  logout: () => boolean
}
const AuthContext = createContext<Auth | null>(null)
export function AuthProvider({ children }: { children: ReactNode }) {
  const { data, toast, patch } = useClub()
  const [session, setSession] = useStored<{ playerId: string } | null>('auth-v2', null)
  const player = data.players.find((p) => p.id === session?.playerId)
  async function login(pin: string) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pin))
    if (
      Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('') !==
      demoCheck
    )
      return 'PIN이 일치하지 않습니다.'
    return setSession({ playerId: '' })
      ? ''
      : '로그인하려면 브라우저의 사이트 데이터 저장을 허용해 주세요.'
  }
  function connect(id: string) {
    if (!setSession({ playerId: id })) {
      toast('선수를 연결할 수 없습니다.')
      return
    }
    if (!player && id) {
      // 프로필을 연결하기 전의 임시 투표를 같은 선수에게 중복으로 집계하지 않습니다.
      function transfer<T>(original: Record<string, T>) {
        const votes = { ...original }
        if (votes.local !== undefined) {
          votes[id] ??= votes.local
          delete votes.local
        }
        return votes
      }
      const matches = data.matches.map((m) => ({ ...m, votes: transfer(m.votes) }))
      const posts = data.posts.map((p) => ({ ...p, ballots: transfer(p.ballots) }))
      if (
        data.matches.some((m) => m.votes.local) ||
        data.posts.some((p) => p.ballots.local !== undefined)
      ) {
        patch({ matches, posts }, '')
      }
    }
  }
  function logout() {
    return setSession(null)
  }
  return (
    <AuthContext.Provider
      value={{
        signedIn: session !== null,
        player,
        voterId: player?.id ?? 'local',
        login,
        connect,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
export function useAuth() {
  const state = useContext(AuthContext)
  if (!state) throw new Error('AuthProvider missing')
  return state
}
