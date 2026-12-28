import { deals } from './deals.ts'
import type { Power, Table } from './cards.ts'
// Freeze the first print run. Extending the registry must not redeal existing saves.
const edition: Power[] = [
  'Parity',
  'Patron',
  'Coupon',
  'Reissue',
  'Recourse',
  'Salvage',
  'Accord',
  'Guild',
  'Margin',
  'Shelter',
]
export function random(seed: number) {
  let x = seed >>> 0
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0
    return x / 4294967296
  }
}
export function shuffle<T>(values: T[], r: () => number) {
  const items = [...values]
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor((i + 1) * r())
    const a = items[i]!
    items[i] = items[j]!
    items[j] = a
  }
  return items
}
// A case in the catalogue fixes a shuffled order and a new set of printed
// abilities. Version the catalogue if this function or the templates change.
export function generate(seed: number, version: 1 | 2 | 3 | 4 = 4): Table {
  const r = random(Math.imul(seed, 7919) + 34441)
  const source = deals[(seed - 1) % deals.length]!
  const hand = shuffle(source.deck, r)
  const pool = shuffle([...edition, ...edition.slice(6)], r)
  const deck = hand.map((row, id) => ({
    id,
    legacy: version < 3,
    color: row[0],
    emblem: row[1],
    value: row[2],
    power: pool[id % pool.length]!,
  }))
  return {
    edition: version,
    live: true,
    revised: version !== 1,
    deck,
    target: Infinity,
    audits: shuffle(source.audits, r),
  }
}
