import { createContext, useContext, type ReactNode } from 'react'
import { useClub } from './ClubContext'
import type { Player } from '../data/types'

type Auth = {
  signedIn: boolean
  player?: Player
  voterId: string
  login: (pin: string) => Promise<string>
  connect: (id: string) => Promise<string>
  logout: () => boolean
}
const AuthContext = createContext<Auth | null>(null)
export function AuthProvider({ children }: { children: ReactNode }) {
  const {
    data,
    team: { snapshot, login, connect, logout },
  } = useClub()
  const player = data.players.find((p) => p.id === snapshot?.playerId)
  return (
    <AuthContext.Provider
      value={{
        signedIn: Boolean(snapshot),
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
