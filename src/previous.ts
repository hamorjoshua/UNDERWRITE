import {
  bears,
  bonds,
  fits,
  quote,
  initial,
  play,
  score,
  outcome,
  legal,
  type Move,
  type State,
} from './game.ts'
import type { Table } from './cards.ts'
import { random } from './stock.ts'
// The decision function only receives a projection of the public board.
// The engine alone advances the actual stack when a move reveals cards.
export function previous(t: Table, policy: number) {
  const r = random(policy)
  const moves: Move[] = []
  let s = initial(t),
    peak = 0
  while (outcome(t, s) === 'playing') {
    const open = visible(t, s)
    const choices = legal(open, s)
    let best = -Infinity,
      winner: Move | undefined
    for (const m of choices) {
      const v = priority(open, s, m) + noise * (r() + r() - 1)
      if (v > best) {
        best = v
        winner = m
      }
    }
    if (!winner || moves.length > 240) throw Error('Unresolved decision')
    moves.push(winner)
    s = play(t, s, winner)
    peak = Math.max(peak, score(t, s))
  }
  return { moves, peak }
}
export function visible(t: Table, s: State): Table {
  return { ...t, deck: t.deck.slice(0, 8 + s.picks), audits: t.audits.slice(0, s.auditsPaid + 2) }
}
function priority(t: Table, s: State, m: Move) {
  const cards = t.deck,
    risk = t.audits[s.auditsPaid]!
  const danger = (id: number) => bears(cards[id]!, risk)
  function claim(ward: number, backer: number) {
    const later = t.audits[s.auditsPaid + 1]
    return (
      quote(t, s, ward, backer) * (danger(backer) ? 0.12 : 1) +
      (later && !bears(cards[backer]!, later) ? 0.45 : 0) * cards[ward]!.value
    )
  }
  if (m[0] === 'buy') {
    let v = 0
    for (const i of s.purse) {
      if (fits(cards[i]!, cards[m[1]]!)) v = Math.max(v, claim(i, m[1]))
      if (fits(cards[m[1]]!, cards[i]!)) v = Math.max(v, claim(m[1], i))
    }
    return v + cards[m[1]]!.value * 0.14
  }
  if (m[0] === 'secure' || m[0] === 'cover') {
    let v = claim(m[1], m[2])
    for (const { ward, backer } of bonds(s))
      if (backer === m[2] || (m[0] === 'secure' && backer === m[1])) v -= claim(ward, backer!) * 0.84
    if (s.reserve.includes(m[2])) v -= 2
    return v
  }
  if (m[0] === 'settle') {
    const backer = s.bonds[m[1]]!
    const remaining = 4 - s.auditsPaid
    return cards[m[1]]!.value - (danger(backer) ? 0.15 : 1) * remaining * claim(m[1], backer)
  }
  if (m[0] === 'standby') return 0.85 * quote(t, s, m[1], m[2])
  if (m[0] === 'reserve') return danger(m[1]) ? -2 : 1.75 + 0.05 * cards[m[1]]!.value
  if (m[0] === 'default') return -1
  if (m[0] === 'salvage' || m[0] === 'redeem') return 0.65 * (cards[m[1]]!.value - cards[m[2]]!.value)
  return -4
}
const noise = 2.4
