import { take, type Card, type Face, type Table, type Trait } from './cards.ts'

export type Move =
  | ['buy' | 'release' | 'default', number]
  | ['redeem' | 'salvage' | 'secure' | 'cover', number, number]
  | ['pass' | 'next']
export type Deal = { deck: Face[]; target: number; audits: Trait[]; guide: Move[] }
type Bonds = Record<number, number | null>
export interface State {
  stage: 'market' | 'pledge' | 'repair' | 'audit' | 'statement'
  picks: number
  purse: number[]
  market: number[]
  // Keys are ward IDs. A null value marks a ward waiting for cover.
  bonds: Bonds
  defaults: number[]
  retired: number[]
  sidelined: number[]
  locked: number[]
  repairs: number[]
  adjusted: boolean
  auditsPaid: number
  payout: number
  last: Bonds
  statement: { ward: number; backer: number; payment: number }[]
}
export function initial(_t: Table): State {
  return {
    stage: 'market',
    picks: 0,
    purse: [0, 1, 2, 3],
    market: [4, 5, 6, 7],
    bonds: {},
    defaults: [],
    retired: [],
    sidelined: [],
    locked: [],
    repairs: [],
    adjusted: false,
    auditsPaid: 0,
    payout: 0,
    last: {},
    statement: [],
  }
}
export function bonds(s: State) {
  return Object.entries(s.bonds).map(([id, backer]) => ({ ward: Number(id), backer }))
}
export function bears(c: Card, t: Trait) {
  return c.color === t || c.emblem === t
}
const match = (a: Card, b: Card) => a.color === b.color || a.emblem === b.emblem
export function fits(ward: Card, backer: Card) {
  if (ward.id === backer.id) return false
  if (backer.power === 'Patron' && backer.value === ward.value + 1) return true
  if (backer.power === 'Parity' && backer.emblem === ward.emblem && backer.value === ward.value) return true
  return backer.value > ward.value && match(ward, backer)
}
export const score = (_t: Table, s: State) => s.payout
export function outcome(t: Table, s: State) {
  return s.payout >= t.target ? 'won' : s.auditsPaid === t.audits.length ? 'lost' : 'playing'
}
export function legal(t: Table, s: State): Move[] {
  if (outcome(t, s) !== 'playing') return []
  if (s.stage === 'market') return s.market.map((id) => ['buy', id])
  if (s.stage === 'statement') return [['next']]
  const cards = t.deck
  const moves: Move[] = []
  const rows = bonds(s)
  const available = [...s.purse]
  for (const { ward, backer } of rows) if (backer !== null && !s.locked.includes(ward)) available.push(backer)
  if (s.stage === 'pledge') {
    for (const ward of available)
      for (const backer of available)
        if (fits(cards[ward]!, cards[backer]!)) moves.push(['secure', ward, backer])
    if (!s.adjusted) {
      for (const { ward } of rows) moves.push(['release', ward])
      for (const payment of s.purse)
        for (const id of s.defaults) {
          const cost = cards[payment]!,
            old = cards[id]!
          if (cost.value >= old.value || (old.power === 'Recourse' && match(old, cost)))
            moves.push(['redeem', id, payment])
          if (cost.power === 'Salvage') moves.push(['salvage', id, payment])
        }
    }
    moves.push(['pass'])
  } else {
    for (const { ward, backer } of rows)
      if (backer === null) {
        for (const id of available) {
          // The embargo applies to free cards as well as existing guarantors.
          if (s.stage === 'audit' && bears(cards[id]!, t.audits[s.auditsPaid]!)) continue
          if (fits(cards[ward]!, cards[id]!)) moves.push(['cover', ward, id])
        }
        moves.push(['default', ward])
      }
  }
  return moves
}
function detach(s: State, id: number) {
  if (s.purse.includes(id)) take(s.purse, id)
  else s.bonds[bonds(s).find((row) => row.backer === id)!.ward] = null
}
function pay(t: Table, s: State) {
  s.statement = []
  for (const { ward, backer } of bonds(s)) {
    if (backer === null) throw new Error('Statement has an exposed ward')
    const { value, power } = t.deck[ward]!
    let payment = value
    if (power === 'Coupon' && s.last[ward] === backer) payment += 2
    if (power === 'Reissue' && s.repairs.includes(ward)) payment += value
    s.statement.push({ ward, backer, payment })
    s.payout += payment
  }
  s.last = { ...s.bonds }
  s.purse.push(...s.sidelined)
  s.sidelined = []
  s.auditsPaid++
  s.stage = 'statement'
}
// A completed pledge closes the pick. An audit starts its own repair chain,
// so protections acquired before the audit expire as a group.
function settle(t: Table, s: State) {
  if (Object.values(s.bonds).includes(null)) return
  s.locked = []
  if (s.stage === 'audit') return pay(t, s)
  if (s.picks % 3 !== 0) {
    s.stage = 'market'
    return
  }
  s.stage = 'audit'
  s.repairs = []
  const risk = t.audits[s.auditsPaid]!
  for (const { ward, backer } of bonds(s))
    if (backer !== null && bears(t.deck[backer]!, risk)) {
      s.sidelined.push(backer)
      s.bonds[ward] = null
    }
  if (!s.sidelined.length) pay(t, s)
}
// The UI and replay layer only supply moves from legal().
export function play(t: Table, state: State, m: Move): State {
  const s = structuredClone(state)
  const [op, id, other] = m
  switch (op) {
    case 'buy':
      s.purse.push(take(s.market, id))
      if (s.picks + 8 < t.deck.length) s.market.push(s.picks + 8)
      s.picks++
      s.stage = 'pledge'
      s.adjusted = false
      return s
    case 'next':
      s.stage = 'market'
      return s
    case 'redeem':
    case 'salvage':
      s.purse.push(take(s.defaults, id))
      if (op === 'redeem') s.defaults.push(take(s.purse, other))
      else s.retired.push(take(s.purse, other))
      s.adjusted = true
      return s
    case 'release':
      s.purse.push(s.bonds[id]!)
      delete s.bonds[id]
      s.defaults.push(id)
      s.adjusted = true
      return s
    case 'secure':
    case 'cover':
      if (op === 'secure') {
        detach(s, id)
        s.stage = 'repair'
      }
      detach(s, other)
      s.bonds[id] = other
      s.locked.push(id)
      if (s.stage === 'audit') s.repairs.push(id)
      break
    case 'default':
      delete s.bonds[id]
      s.defaults.push(id)
      break
    case 'pass':
      break
  }
  settle(t, s)
  return s
}
