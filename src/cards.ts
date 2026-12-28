import { shared, signature } from './companies.ts'

export type Color = 'Red' | 'Blue' | 'Green' | 'Violet' | 'Gold'
export type Emblem = 'Moon' | 'Leaf' | 'Crown' | 'Star' | 'Key'
export type Trait = Color | Emblem

type Cover = { ward: Card; backer: Card }
type Invoice = Cover & { repeated: boolean; repaired: boolean; risk: Trait }
export type Clause = {
  text: string
  covers?: (c: Cover) => boolean
  backs?: (c: Invoice) => number
  pays?: (c: Invoice) => number
  redeemMatch?: boolean
  retire?: boolean
  reissue?: boolean
  accepts?: (c: Cover) => boolean
  emergency?: boolean
}
// Historical text and behavior must survive an installed update.
const archive = {
  Parity: {
    text: 'Back an equal number on a shared emblem.',
    covers: ({ ward: w, backer: b }) => w.emblem === b.emblem && w.value === b.value,
  },
  Patron: {
    text: 'Back a card one lower without matching.',
    covers: ({ ward: w, backer: b }) => w.value + 1 === b.value,
  },
  Coupon: { text: '+2 on consecutive audits with the same backer.', pays: (c) => (c.repeated ? 2 : 0) },
  Reissue: {
    text: 'Double payment when repaired during the audit.',
    pays: (c) => (c.repaired ? c.ward.value : 0),
  },
  Recourse: { text: 'Redeem with a matching card of any value.', redeemMatch: true },
  Salvage: { text: 'Retire this card to recover a default.', retire: true },
  Accord: { text: '+4 under a different color.', pays: (c) => (c.ward.color !== c.backer.color ? 4 : 0) },
  Guild: {
    text: '+4 with a backer of the same color.',
    pays: (c) => (c.ward.color === c.backer.color ? 4 : 0),
  },
  Margin: {
    text: '+5 with a backer exactly one higher.',
    pays: (c) => (c.backer.value === c.ward.value + 1 ? 5 : 0),
  },
  Shelter: {
    text: '+5 when this ward bears the audit trait.',
    pays: (c) => (c.ward.color === c.risk || c.ward.emblem === c.risk ? 5 : 0),
  },
} satisfies Record<string, Clause>

export const book = {
  ...archive,
  Accord: {
    text: 'As ward, accept an equal backer of a different color.',
    accepts: ({ ward, backer }) => ward.color !== backer.color && ward.value === backer.value,
  },
  Guild: {
    text: 'Back a same-color ward up to one higher than you.',
    covers: ({ ward, backer }) => ward.color === backer.color && ward.value <= backer.value + 1,
  },
  Reissue: { text: 'Once, return from default to the purse as your adjustment.', reissue: true },
  Shelter: { text: 'From the purse, cover any lower ward for one audit. Both then return.', emergency: true },
} satisfies Record<string, Clause>
export type Power = keyof typeof book
export const powers = Object.keys(book) as Power[]
export const effects = Object.fromEntries(powers.map((p) => [p, book[p].text])) as Record<Power, string>
const earlier: Partial<Record<Power, Clause>> = archive
export function inscription(card: Card, p: Power) {
  return card.legacy ? (earlier[p] ?? book[p]).text : effects[p]
}
export function clauses(card: Card): Clause[] {
  const personal = signature(card)
  const rules: Clause[] = []
  for (const p of [card.power, ...(card.extra ?? [])]) {
    if (!p) continue
    const replacement = card.legacy ? earlier[p] : personal ? shared[p] : undefined
    rules.push(replacement ?? book[p])
  }
  if (personal) rules.push(personal)
  return rules
}
// Classic practice uses the original six effects and reward choices.
export const presets: Record<string, Power[]> = {
  Stability: ['Parity', 'Patron', 'Coupon'],
  Recovery: ['Reissue', 'Recourse', 'Salvage'],
}
export type Inscription = [card: number, power: Power]
// A classic run starts blank. Its first reward goes onto a single card in deal 02.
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
export type Card = {
  printKey?: string
  legacy?: boolean
  id: number
  color: Color
  emblem: Emblem
  value: number
  power: Power | null
  extra?: Power[]
}
export type Table = {
  set?: 'bell-1' | 'bell-2'
  edition?: 1 | 2 | 3 | 4
  live?: boolean
  revised?: boolean
  deck: Card[]
  target: number
  audits: Trait[]
}
export function take<T>(items: T[], item: T) {
  const index = items.indexOf(item)
  if (index < 0) throw new Error('Item is missing from its source')
  return items.splice(index, 1)[0]!
}
