import { cast, firstCast, printed, orders, firstOrders, setID } from '../src/print.ts'
import { outcome } from '../src/game.ts'
import { replay } from '../src/session.ts'
import type { Power } from '../src/cards.ts'

// Hold the player's decisions fixed. A missing talent matters here only
// if the sample stops being legal or no longer reaches the top target.
const whole = process.argv.includes('--whole')
const old = process.argv.includes('--first')
const members = old ? firstCast : cast
const rows = old ? firstOrders : orders
const samples = new Map(members.map((c) => [c.key, { games: 0, affected: 0 }]))
for (const [index, row] of rows.entries()) {
  const t = printed(index, 7, old ? 'bell-1' : setID)
  for (const card of t.deck) {
    const sample = samples.get(card.printKey!)!
    const trial = {
      ...t,
      deck: t.deck.with(card.id, { ...card, power: null, printKey: whole ? undefined : card.printKey }),
    }
    sample.games++
    try {
      if (outcome(trial, replay(trial, row.guide).at(-1)!) !== 'won') sample.affected++
    } catch (error) {
      if (!(error instanceof Error) || error.message !== 'Illegal saved move') throw error
      sample.affected++
    }
  }
}
const groups = new Map<Power, { games: number; affected: number }>()
for (const card of members) {
  const sample = samples.get(card.key)!
  const group = groups.get(card.power) ?? { games: 0, affected: 0 }
  group.games += sample.games
  group.affected += sample.affected
  groups.set(card.power, group)
  if (process.argv.includes('--detail')) console.log(card.name, card.power, sample)
}
for (const [power, group] of groups)
  console.log(power, group.affected, '/', group.games, Math.round((100 * group.affected) / group.games) + '%')
