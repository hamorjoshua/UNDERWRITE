import source from './cast.json' with { type: 'json' }
import originalRows from './orders.json' with { type: 'json' }
import rows from './fair.json' with { type: 'json' }
import { roles, shared } from './companies.ts'
import type { Card, Power, Table, Trait } from './cards.ts'
import type { Move } from './game.ts'

export const setID = 'bell-2' as const
export const title = 'Ahead of the Wire'
export const landings = ['Cairo', 'Memphis', 'Vicksburg', 'New Orleans'] as const
export const setName = 'The rogues’ gallery'
export const print = { ...source.ability }
for (const power of Object.keys(shared) as Power[]) {
  const { text, when } = shared[power]!
  print[power] = { ...print[power], when, text }
}
export const printing = (set: Table['set']) => (set === 'bell-1' ? source.ability : print)
export const description = (t: Trait) => source.traits[t]
export const trait = (t: Trait) => description(t).label
export const restriction = (t: Trait) => `No ${description(t).people} can stall at the next landing.`

// Both prints share names, portraits and stories. Different keys let
// both prints live together without changing any saved decisions or gaffs.
export const firstCast = source.cards as ((typeof source.cards)[number] &
  Pick<Card, 'color' | 'emblem' | 'value'> & { power: Power })[]
export const cast = firstCast.map((member) => {
  const key = 'C' + member.key.slice(1)
  const { value, power } = roles[key]!
  return { ...member, key, value, power }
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
// Each side supplies just its part of the scene, even when a ringer steps in.
export function playStory(stall: Card, hook: Card) {
  const a = person(stall)
  const b = person(hook)
  return `${a.name} ${a.stall} ${b.name} ${b.hook}`
}

// The two leads start on board. Each steamer features one racket or pose.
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
    premise: 'Sable can stall for Nella. A stall with nerve 5 would earn Nella another $5.',
    barred: 'Sable fits the first wire. Find a stall with nerve 5 to earn Nella an extra $5.',
  },
  {
    leads: ['C02', 'C05'],
    decoy: 'C02',
    feature: 'Moon',
    premise: 'Orso and Inés earn extra on their second landing together. An officer pays sooner.',
    barred: 'Orso fits the first wire. An officer could stall for Inés while he lies low.',
  },
  {
    leads: ['C17', 'C22'],
    decoy: 'C22',
    feature: 'Key',
    premise: 'Mr. Gilt can stall for Aunt Cherry, and each of them adds to her take. Bankers on the wire would end it.',
    barred: 'Mr. Gilt fits the first wire. Who could stall for Aunt Cherry until it passes?',
  },
  {
    leads: ['C09', 'C16'],
    decoy: 'C16',
    feature: 'Violet',
    premise: 'Dove takes extra behind Vesper. Each can slip the cuffs once.',
    barred: 'Dove and Vesper both fit the first wire. Each can slip the cuffs once if pinched.',
  },
  {
    leads: ['C18', 'C24'],
    decoy: 'C18',
    feature: 'Crown',
    premise: 'Silas can stall for any cleric, Marcel included. Which of the later wires describes him?',
    barred: 'Silas fits the first wire. After that he can stall for Marcel or any other cleric.',
  },
  {
    leads: ['C13', 'C31'],
    decoy: 'C13',
    feature: 'Leaf',
    premise: 'Lark and Dame Sorrel can stall for each other. Which way takes more at the first landing?',
    barred: 'Lark and Dame Sorrel both fit the first wire. After that, either can stall for the other.',
  },
  {
    leads: ['C14', 'C20'],
    decoy: 'C20',
    feature: 'Star',
    premise: 'Jo can stall for Isola, and each of them adds $2 to her take. Another 7 would free Jo to burst in elsewhere.',
    barred: 'Jo fits the first wire. Any safe 7 will do as well for Isola.',
  },
  {
    leads: ['C12', 'C22'],
    decoy: 'C12',
    feature: 'Gold',
    premise: 'Bishop Rook can stall for Mr. Gilt despite having less nerve, and adds $2 to the take.',
    barred: 'Bishop Rook fits the first wire. After that he can put Mr. Gilt to work.',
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
