import {
  initial,
  play,
  legal,
  score,
  outcome,
  type Move,
  type State,
  bears,
  bonds,
  quote,
  reserveQuote,
} from './game.ts'
import type { Table } from './cards.ts'
import { random } from './stock.ts'
import { visible } from './previous.ts'

// Only this loop has the unexposed cards. The policy gets a fresh projection
// on each decision. It does not receive the seed, guide or target.
export function plan(t: Table, policy: number | null, allowReserve = true) {
  // A null policy removes all random variation for the deterministic check.
  const r = policy === null ? () => 0.5 : random(policy)
  let state = initial(t),
    peak = 0
  const moves: Move[] = []
  while (outcome(t, state) === 'playing') {
    const open = visible(t, state)
    const m = choose({ ...open, target: Infinity }, state, r, allowReserve)
    if (!m || moves.length > 240) throw Error('Unresolved decision')
    state = play(t, state, m)
    moves.push(m)
    peak = Math.max(peak, score(t, state))
  }
  return { moves, peak }
}
// Price the current audit and the next public risk. A replacement contract
// that leaks a different ward must pay for that loss too.
function portfolio(t: Table, s: State) {
  let v = s.payout
  const risk = t.audits[s.auditsPaid],
    later = t.audits[s.auditsPaid + 1]
  if (!risk) return v
  for (const { ward, backer } of bonds(s)) {
    const sub = s.insurance[ward]
    if (backer === null) continue
    const exposed = bears(t.deck[backer]!, risk)
    const payment = sub === undefined ? quote(t, s, ward, backer) : reserveQuote(t, s, ward, sub)
    const original = s.returning[ward] ?? backer
    if (t.edition === 4 && (sub !== undefined || s.returning[ward] !== undefined)) {
      // Price the substitute now and the restored pair under the next
      // public risk. An expiring contract has no continuation value.
      v += payment
      if (later) v += (bears(t.deck[original]!, later) ? 0.18 : 0.66) * t.deck[ward]!.value
    } else if (sub !== undefined || s.emergency.includes(ward)) v += payment
    else {
      v += exposed ? 0.13 * payment : payment
      if (later && !bears(t.deck[backer]!, later)) v += 0.66 * payment
      else if (s.auditsPaid < 3) v += 0.18 * payment
    }
  }
  return v
}
function bestPledge(t: Table, s: State, allowReserve: boolean) {
  let best = -Infinity
  for (const m of legal(t, s)) {
    if (!allowReserve && m[0] === 'standby') continue
    if (m[0] === 'reissue' || m[0] === 'release' || m[0] === 'salvage' || m[0] === 'redeem') continue
    best = Math.max(best, portfolio(t, play(t, s, m)))
  }
  return best
}
export function choose(t: Table, s: State, r: () => number, allowReserve = true) {
  const options = legal(t, s).filter((m) => allowReserve || m[0] !== 'standby')
  if (options.length === 1) return options[0]!
  let best = -Infinity,
    winner = options[0]!
  for (const m of options) {
    const next = play(t, s, m)
    let v = portfolio(t, next)
    // The visible stock ends at the market. Simulated purchases cannot
    // refill it. Compare a new contract after each available purchase.
    if (
      m[0] === 'buy' ||
      m[0] === 'reissue' ||
      m[0] === 'release' ||
      m[0] === 'redeem' ||
      m[0] === 'salvage'
    ) {
      v = bestPledge(t, next, allowReserve)
      if (m[0] === 'buy') v += t.deck[m[1]]!.value * 0.16
      else v -= 0.45
    } else if (next.stage === 'audit' || next.stage === 'repair') {
      const fixes = legal(t, next)
      v = Math.max(...fixes.map((c) => portfolio(t, play(t, next, c))))
    }
    v += 1.3 * (r() - r())
    if (v > best) {
      winner = m
      best = v
    }
  }
  return winner
}
