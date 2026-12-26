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
  number: number
  position: Position
  secondary?: string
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
export const categories = ['카풀 모집', '장비 나눔', '뒤풀이 투표'] as const
export interface Post {
  id: string
  created: string
  author: string
  category: (typeof categories)[number]
  title: string
  body: string
  choices: string[]
  ballots: Record<string, number>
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
  posts: Post[]
}
