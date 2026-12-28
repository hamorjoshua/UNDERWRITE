import { orders, printed, setID } from '../src/print.ts'
import { generate, random } from '../src/stock.ts'
import { plan, choose } from '../src/planner.ts'
import { previous } from '../src/previous.ts'
import { third } from '../src/third.ts'
import { calibrate } from './calibrate.ts'
import { visible } from '../src/previous.ts'
import { catalogue } from '../src/catalogue.ts'
import { sample, stripped } from './measure.ts'
import { initial, legal, play, outcome, type Move } from '../src/game.ts'

let substitutions = 0
// benchmark.ts [trials] [number of shuffles] [first off-catalogue seed]
// A numerical seed requests the historical generator for comparison.
const archive = process.argv.includes('--archive') || Number(process.argv[4]) > 0
const first = Number(process.argv[4]) || 0
const size = Number(process.argv[3] ?? catalogue.length)
const rows = first
  ? Array.from({ length: size }, (_, i) => calibrate(first + i))
  : archive
    ? catalogue.slice(0, size)
    : orders.slice(0, size).map((r) => [r.seed, 0, ...r.targets])
const tries = Number(process.argv[2] ?? 5)
const attempts = tries * rows.length
const scores = () => Array<number>(8).fill(0)
const noReserve = scores()
const read = scores(),
  unread = scores(),
  plain = scores(),
  baseline = scores(),
  oldRank = scores()
const deterministic = { deals: rows.length, oldWins: 0, newWins: 0 }
const guides: Record<string, number> = {},
  observed: Record<string, number> = {}
function record(dst: number[], row: number[], value: number) {
  for (let i = 0; i < 8; i++) if (value >= row[i + 2]!) dst[i] = dst[i]! + 1
}
for (const [index, row] of rows.entries()) {
  const t = archive ? generate(row[0]!) : { ...printed(index, 7), target: Infinity },
    blank = stripped(t)
  const old = !first ? third[index] : undefined,
    before = old ? generate(old[0]!, 3) : undefined
  sample(t, archive ? plan(t, row[1]!).moves : orders[index]!.guide, row[9]!, guides)
  if (old && before && plan(before, null).peak >= old[9]!) deterministic.oldWins++
  if (plan(t, null).peak >= row[9]!) deterministic.newWins++
  for (let k = 0; k < tries; k++) {
    const policy = 14350939 + (k + 1) * 67289 + index * 7717
    if (old && before) record(oldRank, old, plan(before, policy).peak)
    record(baseline, row, previous(t, policy).peak)
    const live = plan(t, policy),
      off = plan(blank, policy)
    record(read, row, live.peak)
    record(noReserve, row, plan(t, policy, false).peak)
    sample(t, live.moves, row[9]!, observed)
    record(plain, row, off.peak)
    // Plan on a blank copy of the public position but resolve the
    // chosen actions on live cards. If a forced fallback no longer
    // exists, use the first legal move and report that substitution.
    const blind: Move[] = [],
      r = random(policy)
    let s = initial(t)
    while (outcome(t, s) === 'playing') {
      const move = choose(visible(blank, s), s, r)
      const options = legal(t, s)
      let m = options.find((x) => x.join() === move.join())
      if (!m) {
        substitutions++
        m = options[0]!
      }
      blind.push(m)
      if (blind.length > 240) throw Error('Blind player stalled')
      s = play(t, s, m)
    }
    record(unread, row, sample(t, blind, Infinity))
  }
}
const rates = (xs: number[]) => xs.map((x) => Math.round((1000 * x) / attempts) / 10)
console.log(
  JSON.stringify({
    set: archive ? 'archive' : setID,
    attempts,
    substitutions,
    read: rates(read),
    unread: rates(unread),
    plain: rates(plain),
    noReserve: rates(noReserve),
    baseline: rates(baseline),
    oldRank: first ? undefined : rates(oldRank),
    seeds: [rows[0]![0], rows.at(-1)![0]],
    deterministic: first ? { deals: rows.length, newWins: deterministic.newWins } : deterministic,
    guides,
    observed,
  })
)
