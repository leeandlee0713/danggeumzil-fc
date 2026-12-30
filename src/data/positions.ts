import { roleGroup, type Role } from '../../server/dgz-fc/positions'

export { roleCodes, roleGroup, type Role } from '../../server/dgz-fc/positions'

export const roleName: Record<Role, string> = {
  GK: '골키퍼',
  CB: '센터백',
  FB: '풀백',
  LB: '왼쪽 풀백',
  RB: '오른쪽 풀백',
  DM: '수비형 미드필더',
  CM: '중앙 미드필더',
  AM: '공격형 미드필더',
  CF: '톱',
  SS: '세컨톱',
  WF: '윙',
  LW: '왼쪽 윙',
  RW: '오른쪽 윙',
}

export function matchesPosition(code: Role, group: string, detail: Role | '') {
  if (group !== 'ALL' && roleGroup[code] !== group) return false
  // Side-specific roles belong to the wider category, never the reverse.
  return (
    !detail ||
    code === detail ||
    (detail === 'FB' && (code === 'LB' || code === 'RB')) ||
    (detail === 'WF' && (code === 'LW' || code === 'RW'))
  )
}
