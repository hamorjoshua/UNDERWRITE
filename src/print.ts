import source from './cast.json' with { type: 'json' }
import originalRows from './orders.json' with { type: 'json' }
import rows from './fair.json' with { type: 'json' }
import { roles, shared } from './companies.ts'
import type { Card, Power, Table, Trait } from './cards.ts'
import type { Move } from './game.ts'

export const setID = 'bell-2' as const
export const title = 'The Fourth Bell'
export const setName = 'The Fair of Stolen Saints'
export const print = { ...source.ability }
for (const power of Object.keys(shared) as Power[]) {
  const { text, when } = shared[power]!
  print[power] = { ...print[power], when, text }
}
export const printing = (set: Table['set']) => (set === 'bell-1' ? source.ability : print)
export const trait = (t: Trait) => source.traits[t]

// Preserve the original names, portraits and stories. Different keys let
// both prints live together without changing any saved decisions or ribbons.
export const firstCast = source.cards as ((typeof source.cards)[number] &
  Pick<Card, 'color' | 'emblem' | 'value'> & { power: Power })[]
export const cast = firstCast.map((member) => {
  const key = 'C' + member.key.slice(1)
  const { value, power } = roles[key]!
  return { ...member, key, value, power, design: '' }
})
const byKey = new Map([...firstCast, ...cast].map((c) => [c.key, c]))
export type FairOrder = {
  seed: number
  roster: string
  order: string[]
  targets: number[]
  guide: Move[]
  warnings: Trait[]
}
export const orders = rows as FairOrder[]
export const firstOrders = originalRows as FairOrder[]
export const bankFor = (set: Table['set']) => (set === 'bell-1' ? firstOrders : orders)
export const person = (card: Card) => byKey.get(card.printKey!)!

// The opening always shows the two principals. Each program favors one
// coat or act, and the remaining jobs are open to the entire fair.
type Program = {
  leads: [string, string]
  decoy: string
  feature: Trait
  premise: string
  barred: string
}
const programs: Program[] = [
  {
    leads: ['C01', 'C25'],
    decoy: 'C25',
    feature: 'Red',
    premise: 'Sable can cover Nella. A five-crown decoy would unlock Nella’s bonus.',
    barred: 'Sable sits out as decoy at the first bell. Look for a safe five to unlock Nella’s bonus.',
  },
  {
    leads: ['C02', 'C05'],
    decoy: 'C02',
    feature: 'Moon',
    premise: 'Orso can drum for Inés. Keep them together for a repeat fee, or find her a dancer.',
    barred: 'Orso cannot lead at the first bell. A dancer could earn Inés a bonus while the drummer waits.',
  },
  {
    leads: ['C17', 'C22'],
    decoy: 'C22',
    feature: 'Key',
    premise: 'Aunt Cherry and the Prince each add to her take when he covers her. Watch for a ban on Games.',
    barred: 'The Prince cannot lead at the first bell. Who could cover Aunt Cherry until the watch moves on?',
  },
  {
    leads: ['C09', 'C16'],
    decoy: 'C16',
    feature: 'Violet',
    premise:
      'Dove earns extra behind Vesper. Both dancers can slip the lock once if the watch breaks up their act.',
    barred: 'Neither Dove nor Vesper can lead at the first bell. Both can slip the lock once if arrested.',
  },
  {
    leads: ['C18', 'C24'],
    decoy: 'C18',
    feature: 'Crown',
    premise: 'Silas can hide any orator, including Marcel. Which later warnings will silence his bottles?',
    barred: 'Silas cannot lead at the first bell. Once clear, he can cover Marcel or any other orator.',
  },
  {
    leads: ['C13', 'C31'],
    decoy: 'C13',
    feature: 'Leaf',
    premise: 'Lark and Dame Sorrel can swap roles. Which way earns more at the first bell?',
    barred: 'Lark and Dame Sorrel both face the first ban. Once clear, try them together in either order.',
  },
  {
    leads: ['C14', 'C20'],
    decoy: 'C20',
    feature: 'Star',
    premise: 'Jo and Isola each add two crowns when he covers her. Could another seven free Jo for a rescue?',
    barred: 'Jo cannot lead at the first bell. A safe seven would bring out Isola’s knife trick.',
  },
  {
    leads: ['C12', 'C22'],
    decoy: 'C12',
    feature: 'Gold',
    premise: 'Basil can put the Prince to work. The crier adds two crowns when he covers a Gold coat.',
    barred: 'Basil cannot lead at the first bell. Once clear, he can cover the Prince despite the price gap.',
  },
]
export const rosters = source.rosters.map(({ key, title, audits }, i) => ({
  key,
  title,
  audits: audits as Trait[],
  ...programs[i]!,
}))
export const billFor = (set: Table['set'], index: number) => {
  const row = bankFor(set)[index]!
  if (set === 'bell-1') return source.rosters.find((r) => r.key === row.roster)!
  const program = rosters.find((r) => r.key === row.roster)!
  const decoy = byKey.get(program.decoy)!
  const blocked = row.warnings[0] === decoy.color || row.warnings[0] === decoy.emblem
  return { ...program, premise: blocked ? program.barred : program.premise }
}

export function deal(row: FairOrder, target: number, set: Table['set'] = setID): Table {
  const deck = row.order.map((printKey, id) => {
    const { color, emblem, value, power } = byKey.get(printKey)!
    return { id, printKey, color, emblem, value, power }
  })
  return {
    set,
    edition: 4,
    live: true,
    revised: true,
    target,
    deck,
    audits: [...row.warnings],
  }
}
export function printed(index: number, rank: number, set: Table['set'] = setID): Table {
  const row = bankFor(set)[index]!
  return deal(row, row.targets[rank]!, set)
}
