// Shared by the player editor and the Edge Function. The first role determines
// the one group counted in the match attendance breakdown.
export const roleGroup = {
  GK: 'GK',
  CB: 'DF',
  FB: 'DF',
  LB: 'DF',
  RB: 'DF',
  DM: 'MF',
  CM: 'MF',
  AM: 'MF',
  CF: 'FW',
  SS: 'FW',
  WF: 'FW',
  LW: 'FW',
  RW: 'FW',
} as const

export type Role = keyof typeof roleGroup
export const roleCodes = Object.keys(roleGroup) as Role[]
export function validRoles(value: unknown): value is Role[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= roleCodes.length &&
    value.every((code) => roleCodes.includes(code)) &&
    new Set(value).size === value.length
  )
}
