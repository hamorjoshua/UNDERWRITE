import { generate } from '../src/stock.ts'
import { catalogue } from '../src/catalogue.ts'
import { plan } from '../src/planner.ts'
import { bears, initial, legal, score, play, type Move } from '../src/game.ts'
import { type Table } from '../src/cards.ts'

const wins = Array(8).fill(0),
  stripped = Array(8).fill(0),
  unread = Array(8).fill(0)
const ops: Record<string, number> = {}
const attempts = Number(process.argv[2] ?? 10)
let count = 0
function sample(t: Table, moves: Move[], threshold: number) {
  let s = initial(t)
  for (const move of moves) {
    if (score(t, s) >= threshold) break
    ops[move[0]] = (ops[move[0]] ?? 0) + 1
    if (move[0] === 'cover' && s.reserve.includes(move[2])) ops.rescues = (ops.rescues ?? 0) + 1
    if (move[0] === 'reserve' && bears(t.deck[move[1]]!, t.audits[s.auditsPaid]!))
      ops.barred = (ops.barred ?? 0) + 1
    const next = play(t, s, move)
    if (next.auditsPaid > s.auditsPaid) ops.fees = (ops.fees ?? 0) + next.premium / 2
    s = next
  }
}
// Let the exact decisions made without reading the cards receive all passive
// benefits. Check legality again since the two boards need not score alike.
function unreadPeak(t: Table, moves: Move[]) {
  let s = initial(t),
    peak = 0
  for (const move of moves) {
    if (!legal(t, s).some((option) => option.join() === move.join())) throw Error('Control diverged')
    s = play(t, s, move)
    peak = Math.max(peak, score(t, s))
  }
  return peak
}
for (const row of catalogue) {
  const table = generate(row[0]!)
  const blank = { ...table, deck: table.deck.map((c) => ({ ...c, power: null })) }
  sample(table, plan(table, row[1]!).moves, row[9]!)
  for (let trial = 0; trial < attempts; trial++) {
    const die = 8714849 + (trial + 1) * 47387 + row[0]! * 271
    const live = plan(table, die),
      off = plan(blank, die)
    const passive = unreadPeak(table, off.moves)
    for (let tier = 0; tier < 8; tier++) {
      wins[tier] += Number(live.peak >= row[2 + tier]!)
      unread[tier] += Number(passive >= row[2 + tier]!)
      stripped[tier] += Number(off.peak >= row[2 + tier]!)
    }
    count++
  }
}
const rates = (scores: number[]) => scores.map((n) => Math.round((1000 * n) / count) / 10)
console.log(
  JSON.stringify({
    count,
    wins,
    unread,
    stripped,
    printedPercent: rates(wins),
    unreadPercent: rates(unread),
    blankPercent: rates(stripped),
    ops,
  })
)
