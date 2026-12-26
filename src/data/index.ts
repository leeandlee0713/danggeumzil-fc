import { club } from './club'
import { players } from './players'
import { matches } from './matches'
import { finance } from './finance'
import { media, entries } from './media'
import type { Data } from './types'

export const initialData: Data = { club, players, matches, finance, media, entries }
