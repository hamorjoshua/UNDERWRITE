import { clauses, take, type Card, type Face, type Table, type Trait } from './cards.ts'

export type Move =
  | ['buy' | 'release' | 'default' | 'reserve' | 'settle', number]
  | ['redeem' | 'salvage' | 'secure' | 'cover', number, number]
  | ['reissue', number]
  | ['bridge', number, number]
  | ['standby', ward: number, substitute: number]
  | ['pass' | 'next' | 'hold']
export type Deal = { deck: Face[]; target: number; audits: Trait[]; guide: Move[] }
type Bonds = Record<number, number | null>
export interface State {
  stage: 'market' | 'pledge' | 'repair' | 'audit' | 'statement'
  picks: number
  reissued: number[]
  reserve: number[]
  // During audit the replacement is the actual paying backer. The
  // original waits in sidelined until every other gap has been resolved.
  returning: Partial<Record<number, number>>
  insurance: Record<number, number>
  emergency: number[]
  premium: number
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
    reissued: [],
    reserve: [],
    returning: {},
    insurance: {},
    emergency: [],
    premium: 0,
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
  if (clauses(ward).some((c) => c.accepts?.({ ward, backer }))) return true
  if (clauses(backer).some((c) => c.covers?.({ ward, backer }))) return true
  return backer.value > ward.value && match(ward, backer)
}
// A named substitute is tied up in advance. It needs a match OR
// sufficient face value. Same-audit repairs still have the usual terms.
export function canReserve(t: Table, ward: Card, sub: Card, risk: Trait) {
  if (bears(sub, risk)) return false
  return t.edition === 4 ? sub.value >= ward.value || match(ward, sub) : sub.value > ward.value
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
  for (const { ward, backer } of rows)
    if (backer !== null && !s.locked.includes(ward) && s.insurance[ward] === undefined) available.push(backer)
  if (s.stage === 'pledge') {
    for (const ward of available)
      for (const backer of available)
        if (fits(cards[ward]!, cards[backer]!)) moves.push(['secure', ward, backer])
    if (!s.adjusted) {
      for (const { ward } of rows) if (s.insurance[ward] === undefined) moves.push(['release', ward])
      for (const id of s.defaults)
        if (!s.reissued.includes(id) && clauses(cards[id]!).some((c) => c.reissue))
          moves.push(['reissue', id])
      for (const payment of s.purse)
        for (const id of s.defaults) {
          const cost = cards[payment]!,
            old = cards[id]!
          if (cost.value >= old.value || (clauses(old).some((c) => c.redeemMatch) && match(old, cost)))
            moves.push(['redeem', id, payment])
          if (clauses(cost).some((c) => c.retire)) moves.push(['salvage', id, payment])
        }
    }
    if (t.revised) {
      const audit = t.audits[s.auditsPaid]!
      for (const { ward, backer } of rows) {
        if (s.insurance[ward] !== undefined || backer === null) continue
        moves.push(['settle', ward])
        if (!bears(cards[backer]!, audit)) continue
        for (const id of s.purse) {
          const c = cards[id]!
          if (canReserve(t, cards[ward]!, c, audit)) moves.push(['standby', ward, id])
        }
      }
      // If all free cards are incompatible and every open pledge has
      // insurance, there is no contract to write. No fee or optional pass.
      if (!moves.some((m) => m[0] === 'standby' || m[0] === 'secure' || m[0] === 'settle'))
        moves.push(['hold'])
    } else if (t.live) {
      // A free card may be committed as insurance until this period closes.
      // It is not available for regular contracts while in reserve.
      for (const id of s.purse) moves.push(['reserve', id])
      for (const { ward } of rows) moves.push(['settle', ward])
    } else moves.push(['pass'])
  } else {
    for (const { ward, backer } of rows)
      if (backer === null) {
        for (const id of available) {
          // The embargo applies to free cards as well as existing guarantors.
          if (s.stage === 'audit' && bears(cards[id]!, t.audits[s.auditsPaid]!)) continue
          if (
            s.stage === 'audit' &&
            s.purse.includes(id) &&
            cards[id]!.value > cards[ward]!.value &&
            clauses(cards[id]!).some((c) => c.emergency)
          )
            moves.push(['bridge', ward, id])
          if (fits(cards[ward]!, cards[id]!)) moves.push(['cover', ward, id])
        }
        if (s.stage === 'audit')
          for (const id of s.reserve) {
            const c = t.deck[id]!
            if (!bears(c, t.audits[s.auditsPaid]!) && c.value > cards[ward]!.value)
              moves.push(['cover', ward, id])
          }
        moves.push(['default', ward])
      }
  }
  return moves
}
function detach(s: State, id: number) {
  if (s.reserve.includes(id)) take(s.reserve, id)
  else if (s.purse.includes(id)) take(s.purse, id)
  else s.bonds[bonds(s).find((row) => row.backer === id)!.ward] = null
}
export function quote(t: Table, s: State, ward: number, backer: number) {
  const card = t.deck[ward]!
  const context = {
    ward: card,
    backer: t.deck[backer]!,
    repeated: s.last[ward] === backer,
    repaired: s.stage === 'audit' && (s.repairs.includes(ward) || s.bonds[ward] === null),
    risk: t.audits[s.auditsPaid]!,
  }
  return card.value +
    clauses(card).reduce((sum, c) => sum + (c.pays?.(context) ?? 0), 0) +
    clauses(context.backer).reduce((sum, c) => sum + (c.backs?.(context) ?? 0), 0)
}
export function reserveQuote(t: Table, s: State, ward: number, sub: number) {
  return quote(t, { ...s, stage: 'audit', repairs: [ward] }, ward, sub)
}
function pay(t: Table, s: State) {
  s.statement = []
  // Unused reserves earn a fee only against a surviving book of pledges.
  s.premium =
    !t.revised && bonds(s).length
      ? s.reserve.filter((id) => !bears(t.deck[id]!, t.audits[s.auditsPaid]!)).length * 2
      : 0
  s.payout += s.premium
  s.purse.push(...s.reserve)
  s.reserve = []
  for (const { ward, backer } of bonds(s)) {
    if (backer === null) throw new Error('Statement has an exposed ward')
    const payment = quote(t, s, ward, backer)
    s.statement.push({ ward, backer, payment })
    s.payout += payment
  }
  s.last = { ...s.bonds }
  // Keep the paying substitute on the statement and in the history
  // for consecutive-payment effects. Only then reinstate the old row.
  for (const key of Object.keys(s.returning)) {
    const ward = Number(key)
    s.purse.push(s.bonds[ward]!)
    s.bonds[ward] = take(s.sidelined, s.returning[ward]!)
  }
  s.returning = {}
  // Shelter and earlier reserves release both cards.
  for (const id of s.emergency) {
    s.purse.push(id, s.bonds[id]!)
    delete s.bonds[id]
  }
  s.emergency = []
  s.locked = []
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
      const sub = s.insurance[ward]
      if (sub === undefined) s.bonds[ward] = null
      else {
        s.bonds[ward] = take(s.reserve, sub)
        delete s.insurance[ward]
        s.locked.push(ward)
        if (t.edition === 4) s.returning[ward] = backer
        else s.emergency.push(ward)
        s.repairs.push(ward)
      }
    }
  if (!Object.values(s.bonds).includes(null)) pay(t, s)
}
// The UI and replay layer only supply moves from legal().
export function play(t: Table, state: State, m: Move): State {
  const s: State = {
    ...state,
    purse: [...state.purse],
    market: [...state.market],
    bonds: { ...state.bonds },
    reissued: [...state.reissued],
    reserve: [...state.reserve],
    returning: { ...state.returning },
    insurance: { ...state.insurance },
    emergency: [...state.emergency],
    sidelined: [...state.sidelined],
    locked: [...state.locked],
    defaults: [...state.defaults],
    retired: [...state.retired],
    repairs: [...state.repairs],
  }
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
    case 'reissue':
      s.reissued.push(take(s.defaults, id))
      s.purse.push(id)
      s.adjusted = true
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
    case 'bridge':
    case 'secure':
    case 'cover':
      if (op === 'secure') {
        detach(s, id)
        s.stage = 'repair'
      }
      if (op === 'bridge' || s.reserve.includes(other)) s.emergency.push(id)
      detach(s, other)
      s.bonds[id] = other
      s.locked.push(id)
      if (s.stage === 'audit') s.repairs.push(id)
      break
    case 'default':
      delete s.bonds[id]
      s.defaults.push(id)
      break
    case 'settle':
      s.purse.push(s.bonds[id]!)
      delete s.bonds[id]
      s.retired.push(id)
      s.payout += t.deck[id]!.value
      if (s.payout >= t.target) return s
      break
    case 'standby':
      s.insurance[id] = take(s.purse, other)
      s.reserve.push(other)
      break
    case 'reserve':
      s.reserve.push(take(s.purse, id))
      break
    case 'hold':
    case 'pass':
      break
  }
  settle(t, s)
  return s
}
