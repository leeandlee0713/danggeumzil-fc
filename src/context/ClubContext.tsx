import { createContext, useContext, useEffect, useState, useRef, type ReactNode } from 'react'
import { initialData } from '../data'
import type { Data, Match, Player } from '../data/types'

const prefix = 'dgz-fc:v1:'
export function useStored<T>(key: string, fallback: T) {
  const storageKey = prefix + key
  const [state, setState] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      return raw === null ? fallback : JSON.parse(raw)
    } catch {
      return fallback
    }
  })
  useEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key === storageKey || e.key === null) {
        try {
          setState(e.newValue === null ? fallback : JSON.parse(e.newValue))
        } catch {
          /* preserve the last readable value */
        }
      }
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [storageKey, fallback])
  function save(update: T | ((previous: T) => T)) {
    try {
      const previous = localStorage.getItem(storageKey)
      const next =
        typeof update === 'function'
          ? (update as (previous: T) => T)(previous === null ? fallback : JSON.parse(previous))
          : update
      localStorage.setItem(storageKey, JSON.stringify(next))
      setState(next)
      return true
    } catch {
      return false
    }
  }
  return [state, save] as const
}

type State = {
  data: Data
  patch: (change: Partial<Data>, message?: string) => boolean
  saveMatch: (match: Match, message?: string) => boolean
  savePlayer: (player: Player) => boolean
  reset: () => boolean
  toast: (message: string) => void
}
const ClubContext = createContext<State | null>(null)

export function ClubProvider({ children }: { children: ReactNode }) {
  const [overrides, save] = useStored<Partial<Data>>('club', {})
  const data = { ...initialData, ...overrides }
  const [message, setMessage] = useState('')
  const timer = useRef<number>()
  function toast(text: string) {
    clearTimeout(timer.current)
    setMessage(text)
    timer.current = window.setTimeout(() => setMessage(''), 3000)
  }
  function patch(change: Partial<Data>, message = '이 브라우저에 저장했습니다.') {
    if (!save((previous) => ({ ...previous, ...change }))) {
      toast('저장하지 못했습니다. 브라우저의 저장 공간과 설정을 확인해 주세요.')
      return false
    }
    if (message) toast(message)
    return true
  }
  function saveMatch(match: Match, message?: string) {
    return patch({ matches: [...data.matches.filter((m) => m.id !== match.id), match] }, message)
  }
  function savePlayer(player: Player) {
    return patch({
      players: [...data.players.filter((p) => p.id !== player.id), player].sort(
        (a, b) => a.number - b.number,
      ),
    })
  }
  return (
    <ClubContext.Provider
      value={{ data, patch, savePlayer, saveMatch, toast, reset: () => save({}) }}
    >
      {children}
      <div role="status" aria-live="polite" className={'toast' + (message ? ' shown' : '')}>
        {message}
      </div>
    </ClubContext.Provider>
  )
}
export function useClub() {
  const state = useContext(ClubContext)
  if (!state) throw new Error('ClubProvider missing')
  return state
}
