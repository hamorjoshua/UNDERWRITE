import { powers, rewards, transfers, trade, type Power, type Table, type Inscription } from './cards.ts'
import { deals } from './deals.ts'
import { initial, legal, outcome, play, type Move } from './game.ts'

export type Mode = { kind: 'single'; index: number; enabled: Power[] } | { kind: 'run'; choices: number[] }
export interface Save {
  mode: Mode
  moves: Move[]
}
export const blank = (index = 0): Mode => ({ kind: 'single', index, enabled: [] })
export const indexOf = (mode: Mode) => (mode.kind === 'single' ? mode.index : mode.choices.length)
export const optionsAfter = (choices: number[]): Inscription[][] => {
  if (!choices.length) return rewards.map((r) => [r])
  if (choices.length !== 1) return []
  const first = choices[0]!,
    reward = rewards[first]!
  return [[reward], [[transfers[first]!, reward[1]]], trade]
}
export function tableFor(mode: Mode): Table {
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
    return { id, color, emblem, value, power }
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
export function guideFor(mode: Mode) {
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
    if (!validMode(data.mode) || !Array.isArray(data.moves) || data.moves.length > 512) return null
    replay(tableFor(data.mode), data.moves)
    return data
  } catch {
    return null
  }
}
