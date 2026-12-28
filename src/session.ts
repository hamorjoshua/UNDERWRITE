import { third } from './third.ts'
import { bankFor, setID, printed, orders } from './print.ts'
import { powers, rewards, transfers, trade, type Power, type Table, type Inscription } from './cards.ts'
import { second } from './second.ts'
import { original } from './original.ts'
import { previous } from './previous.ts'
import { catalogue } from './catalogue.ts'
import { generate, random, shuffle } from './stock.ts'
import { plan } from './planner.ts'
import { deals } from './deals.ts'
import { initial, legal, outcome, play, type State, type Move } from './game.ts'

// The old single and run formats stay readable as practice saves.
export type Fresh = {
  set?: Table['set']
  edition: 1 | 2 | 3 | 4
  kind: 'challenge' | 'journey'
  rank: number
  order: number[]
  picks: number[]
}
export type Mode =
  Fresh | { kind: 'single'; index: number; enabled: Power[] } | { kind: 'run'; choices: number[] }
export interface Save {
  mode: Mode
  moves: Move[]
}
export const blank = (index = 0): Mode => ({ kind: 'single', index, enabled: [] })
export const indexOf = (mode: Mode) =>
  mode.kind === 'single' ? mode.index : mode.kind === 'run' ? mode.choices.length : mode.picks.length
export const optionsAfter = (choices: number[]): Inscription[][] => {
  if (!choices.length) return rewards.map((r) => [r])
  if (choices.length !== 1) return []
  const first = choices[0]!,
    reward = rewards[first]!
  return [[reward], [[transfers[first]!, reward[1]]], trade]
}

export function fresh(m: Mode): m is Fresh {
  return m.kind === 'challenge' || m.kind === 'journey'
}
export const rankOf = (m: Fresh) => Math.min(7, m.rank + m.picks.length * 2)
const bank = (m: Fresh) =>
  m.edition === 1 ? original : m.edition === 2 ? second : m.edition === 3 ? third : catalogue
// Only old saves and archived guide examples use an explicit numerical edition.
export const challenge = (id: number, rank = 0, edition?: Fresh['edition']): Fresh => ({
  kind: 'challenge',
  edition: edition ?? 4,
  ...(edition === undefined ? { set: setID } : {}),
  rank,
  order: [id],
  picks: [],
})
// A bag spans every available shuffle before the next cycle begins.
export function drawOrder(bag: number[], size: number, roll: () => number, avoid: number[] = []) {
  if (size > orders.length - new Set(avoid).size) throw Error('Not enough distinct shuffles')
  const result: number[] = []
  while (result.length < size) {
    if (!bag.length)
      bag.push(
        ...shuffle(
          orders.map((_, i) => i),
          roll
        )
      )
    const at = bag.findIndex((id) => !result.includes(id) && !avoid.includes(id))
    if (at === -1) {
      // Finish a cycle with a card reserved for the current run.
      const end = bag.splice(0)
      bag.push(
        ...shuffle(
          orders.map((_, i) => i).filter((i) => !end.includes(i)),
          roll
        ),
        ...end
      )
      continue
    }
    result.push(bag.splice(at, 1)[0]!)
  }
  return result
}

const upgrades: Power[] = ['Coupon', 'Reissue', 'Accord', 'Guild', 'Margin', 'Shelter']
export function offers(m: Fresh, stage = m.picks.length): Inscription[] {
  const r = random((m.order[0]! + 1) * 12737 + (m.order[stage + 1]! + 13) * 131071)
  const next = m.order
    .slice(stage + 1)
    .map((id) => (m.set ? printed(id, 0, m.set) : generate(bank(m)[id]![0]!, m.edition)))
  const prior = stage ? offers(m, 0)[m.picks[0]!]![0] : -1
  const ids = shuffle(
    Array.from({ length: 8 }, (_, i) => i).filter((i) => i !== prior),
    r
  )
  // Never replace a printed ability or put a duplicate on its carrier.
  const available = shuffle(upgrades, r)
  return ids.slice(0, 3).map((id) => {
    const k = available.findIndex((p) => next.every((t) => t.deck[id]!.power !== p))
    return [id, available.splice(k, 1)[0]!]
  })
}
export function tableFor(mode: Mode): Table {
  if (fresh(mode)) {
    const id = mode.order[mode.picks.length]!
    const row = bank(mode)[id]!
    const t = mode.set ? printed(id, rankOf(mode), mode.set) : generate(row[0]!, mode.edition)
    if (!mode.set) t.target = row[2 + rankOf(mode)]!
    mode.picks.forEach((pick, i) => {
      const [id, power] = offers(mode, i)[pick]!
      t.deck[id]!.extra = [power]
    })
    return t
  }

  const deal = deals[indexOf(mode)]!
  const active = new Map<number, Power>()
  if (mode.kind === 'run' && mode.choices.length) {
    const offered = optionsAfter(mode.choices.slice(0, -1))
    for (const [id, p] of offered[mode.choices.at(-1)!]!) active.set(id, p)
  }
  const deck = deal.deck.map((row, id) => {
    const [color, emblem, value, printed] = row
    const power =
      mode.kind === 'run' ? (active.get(id) ?? null) : mode.enabled.includes(printed) ? printed : null
    return { id, legacy: true, color, emblem, value, power }
  })
  return { target: deal.target, deck, audits: deal.audits }
}

export const same = (a: Move, b: Move) => a.length === b.length && a.every((v, i) => v === b[i])
export function replay(t: Table, moves: Move[]) {
  let state = initial(t)
  const history = [state]
  for (const move of moves) {
    if (!Array.isArray(move) || !legal(t, state).some((candidate) => same(candidate, move)))
      throw new Error('Illegal saved move')
    state = play(t, state, move)
    history.push(state)
  }
  return history
}
// Some inscriptions bring victory forward. Truncate before any extra moves.
export function guideFor(mode: Mode): Move[] {
  if (fresh(mode)) {
    const row = bank(mode)[mode.order[mode.picks.length]!]!
    // Replay the verified decisions from the original print. Rewards
    // preserve that path and can bring victory forward.
    const path = mode.set
      ? bankFor(mode.set)[mode.order[mode.picks.length]!]!.guide
      : (mode.edition === 1 ? previous : plan)(generate(row[0]!, mode.edition), row[1]!).moves
    const table = tableFor(mode)
    let state = initial(table)
    const result: Move[] = []
    for (const m of path) {
      if (outcome(table, state) !== 'playing') break
      result.push(m)
      state = play(table, state, m)
    }
    return result
  }

  const t = tableFor(mode)
  const steps: Move[] = []
  let s = initial(t)
  for (const move of deals[indexOf(mode)]!.guide) {
    if (outcome(t, s) !== 'playing') break
    steps.push(move)
    s = play(t, s, move)
  }
  return steps
}
const choice = (x: unknown) => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < 3
function validMode(m: Mode) {
  if (fresh(m)) {
    if (m.set !== undefined && ((m.set !== setID && m.set !== 'bell-1') || m.edition !== 4)) return false
    const count = m.kind === 'journey' ? 3 : 1
    return (
      (m.edition === 1 || m.edition === 2 || m.edition === 3 || m.edition === 4) &&
      Number.isInteger(m.rank) &&
      m.rank >= 0 &&
      m.rank < 8 &&
      Array.isArray(m.order) &&
      m.order.length === count &&
      new Set(m.order).size === count &&
      m.order.every((i) => Number.isInteger(i) && i >= 0 && i < (m.set ? bankFor(m.set).length : bank(m).length)) &&
      Array.isArray(m.picks) &&
      m.picks.length < count &&
      m.picks.every(choice)
    )
  }

  if (m.kind === 'run') return Array.isArray(m.choices) && m.choices.length <= 2 && m.choices.every(choice)
  if (m.kind !== 'single' || !Number.isInteger(m.index) || !deals[m.index]) return false
  return (
    Array.isArray(m.enabled) &&
    (m.enabled.length === 0 || m.enabled.length === 3) &&
    new Set(m.enabled).size === m.enabled.length &&
    m.enabled.every((p) => powers.includes(p))
  )
}
// Only replayable decisions go into storage. No serialized board or user-provided
// markup is trusted on load. A failed parse never affects another game's data.
export function restore(raw: string | null): Save | null {
  if (!raw) return null
  try {
    const data: Save = JSON.parse(raw)
    // Ranked saves made before the rules change were unversioned.
    if (fresh(data.mode) && data.mode.edition === undefined) data.mode.edition = 1
    if (!validMode(data.mode) || !Array.isArray(data.moves) || data.moves.length > 512) return null
    replay(tableFor(data.mode), data.moves)
    return data
  } catch {
    return null
  }
}

// Draws, new risks and deeper previews commit a live decision. Practice is reversible.
export function canUndo(t: Table, states: State[]) {
  const before = states.at(-2),
    after = states.at(-1)
  if (!before || !after) return false
  if (!t.live) return true
  if (outcome(t, after) !== 'playing') return false
  return (
    (before.picks === after.picks || before.picks + 8 >= t.deck.length) &&
    (before.auditsPaid === after.auditsPaid || before.auditsPaid + 2 >= t.audits.length)
  )
}
