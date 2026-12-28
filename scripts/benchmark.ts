import { generate } from '../src/stock.ts'
import { plan } from '../src/planner.ts'
import { previous } from '../src/previous.ts'
import { original } from '../src/original.ts'
import { catalogue } from '../src/catalogue.ts'
import { sample, stripped } from './measure.ts'
import { initial, legal, play } from '../src/game.ts'

const rows = catalogue.slice(0, Number(process.argv[3] ?? catalogue.length))
const tries = Number(process.argv[2] ?? 5)
const attempts = tries * rows.length
const scores = () => Array<number>(8).fill(0)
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
  const t = generate(row[0]!),
    blank = stripped(t)
  const old = original[index]!,
    before = generate(old[0]!, true)
  sample(t, plan(t, row[1]!).moves, row[9]!, guides)
  if (plan(before, null).peak >= old[9]!) deterministic.oldWins++
  if (plan(t, null).peak >= row[9]!) deterministic.newWins++
  for (let k = 0; k < tries; k++) {
    const policy = 14350939 + (k + 1) * 67289 + index * 7717
    record(oldRank, old, plan(before, policy).peak)
    record(baseline, row, previous(t, policy).peak)
    const live = plan(t, policy),
      off = plan(blank, policy)
    record(read, row, live.peak)
    sample(t, live.moves, row[9]!, observed)
    record(plain, row, off.peak)
    let s = initial(t)
    for (const m of off.moves) {
      if (!legal(t, s).some((x) => x.join() === m.join())) throw Error('Illegal control')
      s = play(t, s, m)
    }
    record(unread, row, sample(t, off.moves, Infinity))
  }
}
const rates = (xs: number[]) => xs.map((x) => Math.round((1000 * x) / attempts) / 10)
console.log(
  JSON.stringify({
    attempts,
    read: rates(read),
    unread: rates(unread),
    plain: rates(plain),
    baseline: rates(baseline),
    oldRank: rates(oldRank),
    deterministic,
    guides,
    observed,
  })
)
