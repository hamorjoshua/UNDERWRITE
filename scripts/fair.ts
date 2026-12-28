import { cast, deal, rosters, type FairOrder } from '../src/print.ts'
import { random, shuffle } from '../src/stock.ts'
import { plan } from '../src/planner.ts'
import { initial, legal, play, type Move } from '../src/game.ts'
import { qualifies, stripped } from './measure.ts'

function permutations<T>(list: T[]): T[][] {
  return list.length
    ? list.flatMap((item, i) => permutations(list.filter((_, j) => i !== j)).map((tail) => [item, ...tail]))
    : [[]]
}

function draw(seed: number): FairOrder {
  const list = rosters[(seed - 1) % rosters.length]!
  const cycle = Math.floor((seed - 1) / rosters.length)
  const warnings = permutations(list.audits)[cycle]!
  const roll = random(Math.imul(seed, 1140071481) + 6157)
  const guests = shuffle(cast, roll).filter((c) => !list.leads.includes(c.key))
  const matches = (c: (typeof cast)[number]) => c.color === list.feature || c.emblem === list.feature
  const supporting = guests
    .filter(matches)
    .slice(0, 5 - cast.filter((c) => list.leads.includes(c.key) && matches(c)).length)
  const others = guests.filter((c) => !supporting.includes(c)).slice(0, 14 - supporting.length)
  const troupe = shuffle([...supporting, ...others], roll).map((c) => c.key)
  const opening = shuffle([...list.leads, ...troupe.slice(0, 6)], roll)
  return { seed, roster: list.key, order: [...opening, ...troupe.slice(6)], warnings, targets: [], guide: [] }
}

// Calibrate on the first eighteen public-information trials. Never discard a
// draw, or move its targets to obtain a more illustrative demonstration.
function calibrate(row: FairOrder) {
  const t = deal(row, Infinity)
  const trial = (i: number) => plan(t, 67507 + 100003 * i)
  const samples = Array.from({ length: 18 }, (_, i) => trial(i)).sort((a, b) => b.peak - a.peak)
  const high = samples[0]!.peak
  const spread = Math.max(21, high - samples.at(-1)!.peak + 6)
  row.targets = Array.from({ length: 8 }, (_, i) => high - Math.round(((7 - i) * spread) / 7))
  if (row.targets[0]! <= 0) throw Error('No room for eight ranks on seed ' + row.seed)
  const blank = stripped(t)
  function demonstrates(moves: Move[]) {
    if (!qualifies(t, moves, row.targets[0]!)) return false
    let s = initial(t)
    let needsTalent = false
    for (const move of moves) {
      if (move[0] === 'hold') return false // Ribbons can remove a forced pass.
      if (!legal(blank, s).some((m) => m.join() === move.join())) needsTalent = true
      s = play(t, s, move)
    }
    return needsTalent
  }
  for (let i = 0; i < 4096; i++) {
    const candidate = samples[i] ?? trial(i)
    if (candidate.peak >= high && demonstrates(candidate.moves)) {
      row.guide = candidate.moves
      return row
    }
  }
  throw Error('No guide for seed ' + row.seed)
}

const all = []
for (let i = 1; i <= 192; i++) {
  all.push(JSON.stringify(calibrate(draw(i))))
  if (i % 24 === 0) console.error('Verified', i)
}
console.log('[\n  ' + all.join(',\n  ') + '\n]')
