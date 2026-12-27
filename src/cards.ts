export type Color = 'Red' | 'Blue' | 'Green' | 'Violet' | 'Gold'
export type Emblem = 'Moon' | 'Leaf' | 'Crown' | 'Star' | 'Key'
export type Trait = Color | Emblem
export const effects = {
  Parity: 'Back an equal number if the emblems match.',
  Patron: 'Back a card exactly one lower, even with no shared trait.',
  Coupon: 'As a ward, earn 2 extra when the same pair also paid at the last audit.',
  Reissue: 'As a ward, pay double when repaired during this audit.',
  Recourse: 'Redeem this default with any card matching its color or emblem, even a smaller one.',
  Salvage: 'Retire this free card to recover any one default.',
} as const
export type Power = keyof typeof effects
export const powers = Object.keys(effects) as Power[]
export const presets: Record<string, Power[]> = {
  Stability: ['Parity', 'Patron', 'Coupon'],
  Recovery: ['Reissue', 'Recourse', 'Salvage'],
}
export type Inscription = [card: number, power: Power]
// A run starts blank. Its first reward goes onto a single card in deal 02.
// In deal 03 the player can retain it, move it, or trade it for a different pair.
export const rewards: Inscription[] = [
  [0, 'Coupon'],
  [3, 'Patron'],
  [4, 'Recourse'],
]
export const transfers = [1, 7, 2]
export const trade: Inscription[] = [
  [3, 'Parity'],
  [2, 'Coupon'],
]
export type Face = [Color, Emblem, number, Power]
export type Card = { id: number; color: Color; emblem: Emblem; value: number; power: Power | null }
export type Table = { deck: Card[]; target: number; audits: Trait[] }
export function take<T>(items: T[], item: T) {
  const index = items.indexOf(item)
  if (index < 0) throw new Error('Item is missing from its source')
  return items.splice(index, 1)[0]!
}
