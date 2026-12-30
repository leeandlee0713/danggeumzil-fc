import type { Role } from './positions'

export const positions = ['FW', 'MF', 'DF', 'GK'] as const
export type Position = (typeof positions)[number]
export type RecordKey = 'attendance' | 'goals' | 'assists' | 'clean' | 'mom'
export type Stats = Partial<Record<RecordKey, number>>

export interface Player {
  version?: number
  canEdit?: boolean
  linked?: boolean
  id: string
  name: string
  number?: number
  position: Position
  roles: Role[]
  foot?: string
  nickname?: string
  bio?: string
  stats: Stats
}

export type Vote = '참석' | '불참' | '미정'
export type Votes = Record<string, Vote>
export type Lineup = { formation: string; slots: string[] }
export interface Match {
  version?: number
  canEdit?: boolean
  myVote?: Vote | null
  id: string
  date: string
  time: string
  tournament?: string
  opponent: string
  venue: string
  parking?: string
  kit?: '홈' | '어웨이'
  votes: Votes
  lineups: Record<number, Lineup>
  result?: { scored: number; conceded: number; goals: string; mom: string; video?: string }
}

export type Payment = '납부' | '미납'
export interface Transaction {
  id: string
  date: string
  label: string
  amount: number
}
export interface Finance {
  bank: string
  account: string
  opening?: number
  transactions: Transaction[]
  payments: Record<string, Record<string, Payment>>
}
export const categories = ['공지', '자유', '정보'] as const
export type EntryKind = '글' | '기사' | '사진' | '영상' | '대회' | '전술'
export interface Entry {
  id: string
  kind: EntryKind
  title: string
  date: string
  version?: number
  canEdit?: boolean
  hasImage?: boolean
  category?: string
  author?: string
  subtitle?: string
  body?: string
  url?: string
  public?: boolean
  venue?: string
  ending?: string
}
export interface MediaItem {
  id: string
  title: string
  date: string
  kind: '사진' | '영상'
  url: string
  public: boolean
}

export const ruleTitles = ['지각 및 당일 불참', '회비 규정', '유니폼 구매 안내'] as const
export type Club = {
  year: string
  region: string
  time: string
  age: string
  mission: string
  notice: string
  rules: Partial<Record<(typeof ruleTitles)[number], string>>
}
export type Data = {
  club: Club
  players: Player[]
  matches: Match[]
  finance: Finance
  media: MediaItem[]
  entries: Entry[]
}
