import source from './cast.json' with { type: 'json' }
import rows from './orders.json' with { type: 'json' }
import type { Card, Power, Table, Trait } from './cards.ts'
import type { Move } from './game.ts'

export const setID = 'bell-1' as const
export const title = 'The Fourth Bell'
export const setName = 'The Fair of Stolen Saints'
export const print = source.ability
export const trait = (t: Trait) => source.traits[t]
export const rosters = source.rosters
export const cast = source.cards as ((typeof source.cards)[number] &
  Pick<Card, 'color' | 'emblem' | 'value'> & { power: Power })[]
const byKey = new Map(cast.map((c) => [c.key, c]))
export const orders = rows as {
  seed: number
  roster: string
  order: string[]
  targets: number[]
  guide: Move[]
  warnings: Trait[]
}[]
export const person = (card: Card) => byKey.get(card.printKey!)!
// A stable print key follows the character. The integer ID is a local arrival
// position used by legal moves, run ribbons, animations and replay.
export function printed(index: number, rank: number): Table {
  const row = orders[index]!
  const deck = row.order.map((printKey, id) => {
    const { color, emblem, value, power } = byKey.get(printKey)!
    return { id, printKey, color, emblem, value, power }
  })
  return {
    set: setID,
    edition: 4,
    live: true,
    revised: true,
    target: row.targets[rank]!,
    deck,
    audits: [...row.warnings],
  }
}
