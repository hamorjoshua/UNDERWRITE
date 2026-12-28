// Rebuild the verified shuffle bank. This script runs outside the web app.
// node scripts/rank.ts > src/catalogue.ts
import { plan } from '../src/planner.ts'
import { generate } from '../src/stock.ts'
import { initial, legal, play, score, type Move } from '../src/game.ts'
import type { Table } from '../src/cards.ts'
function blankPeak(t: Table, moves: Move[]) {
  const blank = { ...t, deck: t.deck.map((c) => ({ ...c, power: null })) }
  let s = initial(blank),
    peak = 0
  for (const m of moves) {
    if (!legal(blank, s).some((x) => x.join() === m.join())) break
    s = play(blank, s, m)
    peak = Math.max(peak, score(blank, s))
  }
  return peak
}
const limit = Number(process.argv[2] ?? 192)
const bank: number[][] = []
const quantiles = [0.08, 0.18, 0.28, 0.38, 0.48, 0.58, 0.68, 0.78]
const policies = 30
for (let seed = 1; bank.length < limit; seed++) {
  const t = generate(seed)
  const trials = Array.from({ length: policies }, (_, i) => {
    const policy = (i + 1) * 103993 + 29
    return { ...plan(t, policy), policy }
  }).sort((a, b) => a.peak - b.peak)
  const best = trials.at(-1)!
  const targets = quantiles.map((q) => trials[Math.floor(q * policies)]!.peak)
  for (let i = 1; i < 8; i++) targets[i] = Math.max(targets[i]!, targets[i - 1]! + 1)
  if (targets[0]! < 22 || targets[7]! > best.peak || targets[7]! - targets[0]! < 8) continue
  if (blankPeak(t, best.moves) >= targets[0]!) continue
  bank.push([seed, best.policy, ...targets])
  if (bank.length % 32 === 0) console.error('Qualified', bank.length, 'of', seed)
}
console.log(
  '// Generated with node scripts/rank.ts. Each row contains a deck seed, guide policy and eight targets.'
)
console.log('export const catalogue: number[][] = [')
for (const row of bank) console.log('  ' + JSON.stringify(row) + ',')
console.log(']')
