import { qualifies, stripped } from '../scripts/measure.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { powers } from './cards.ts'
import { fits, initial, legal, outcome, play, quote, reserveQuote } from './game.ts'
import { billFor, cast, firstOrders, orders, person, print, rosters, setID } from './print.ts'
import { challenge, guideFor, replay, restore, same, tableFor, type Fresh } from './session.ts'
import { scene, explain } from './stage.ts'
import { directory, wording } from './faces.ts'
import { companies, roles } from './companies.ts'

test('the companies have a recognizable style and every thief has an individual trick', () => {
  assert.equal(cast.length, 32)
  assert.equal(new Set(cast.map((c) => c.key)).size, cast.length)
  assert.equal(new Set(cast.map((c) => c.name)).size, cast.length)
  assert.equal(new Set(cast.map((c) => c.portrait.join())).size, cast.length)
  assert.deepEqual(Object.keys(print).sort(), [...powers].sort())
  const book = directory()
  for (const c of cast) {
    assert.ok(book.includes(c.name) && book.includes(print[c.power].text))
    const [sheet, x, y, h] = c.portrait as [number, number, number, number]
    assert.ok(existsSync('public/art/' + sheet + '.webp') && x >= 0 && x < 3 && y >= 0 && y < h)
    assert.ok(existsSync('public/art/worker-' + sheet + '.webp'))
    const trick = roles[c.key]!.signature.text
    assert.ok(book.includes(trick) && book.includes(companies[c.color].name))
    assert.ok(wording({ ...c, id: 0, printKey: c.key }).includes(trick))
    const company = cast.filter((other) => c.color === other.color)
    assert.ok(new Set(company.map((other) => other.power)).size <= 3)
    const act = cast.filter((other) => c.emblem === other.emblem)
    assert.ok(act.some((a) => act.filter((b) => a.power === b.power).length >= 3))
    for (const other of cast) {
      if (c.key === other.key || c.power !== other.power) continue
      if (c.color === other.color || c.emblem === other.emblem)
        assert.ok(Math.abs(c.value - other.value) >= 2, c.name + ' and ' + other.name)
    }
  }
  assert.equal(new Set(cast.map((c) => roles[c.key]!.signature.text)).size, 32)
})

test('every program draws from the whole cast and shows its two leads at the start', () => {
  assert.equal(rosters.length, 8)
  assert.equal(orders.length, 192)
  assert.equal(new Set(orders.map((r) => [...r.order].sort().join())).size, orders.length)
  for (const r of rosters) {
    const nights = orders.filter((o) => o.roster === r.key)
    assert.equal(nights.length, 24)
    assert.equal(new Set(nights.map((o) => o.warnings.join())).size, 24)
    assert.deepEqual(new Set(nights.flatMap((o) => o.order)), new Set(cast.map((c) => c.key)))
    for (const row of nights) {
      assert.equal(row.order.length, 16)
      assert.equal(new Set(row.order).size, 16)
      assert.ok(r.leads.every((key) => row.order.slice(0, 8).includes(key)))
      const decoy = cast.find((c) => c.key === r.decoy)!
      assert.ok(r.leads.includes(decoy.key))
      const blocked = row.warnings[0] === decoy.color || row.warnings[0] === decoy.emblem
      assert.equal(billFor(setID, orders.indexOf(row)).premise, blocked ? r.barred : r.premise)
      const featured = cast.filter(
        (c) => row.order.includes(c.key) && (c.color === r.feature || c.emblem === r.feature)
      )
      assert.ok(featured.length >= 5)
    }
  }
})

test('all 192 orders use unchanged cards and all eight ranked guides win', () => {
  for (const [i, row] of orders.entries()) {
    const list = rosters.find((r) => r.key === row.roster)!
    assert.equal(row.targets.length, 8)
    for (const [rank, target] of row.targets.entries()) {
      if (rank) assert.ok(target >= row.targets[rank - 1]! + 3)
      const m = challenge(i, rank)
      const t = tableFor(m)
      assert.equal(t.set, setID)
      assert.equal(t.target, target)
      if (rank === 0) {
        for (const c of t.deck) {
          const { key, color, emblem, value, power } = person(c)
          assert.equal(row.order[c.id], key)
          assert.deepEqual(c, { id: c.id, printKey: key, color, emblem, value, power })
        }
        assert.deepEqual([...t.audits].sort(), [...list.audits].sort())
      }
      const moves = guideFor(m)
      const end = replay(t, moves).at(-1)!
      assert.equal(outcome(t, end), 'won')
    }
  }
})

test('every top-rank guide can be played through visible controls with unique card positions', () => {
  for (const [i] of orders.entries()) {
    const mode = challenge(i, 7)
    const t = tableFor(mode)
    const blank = stripped(t)
    const guide = guideFor(mode)
    assert.ok(qualifies(t, guide, orders[i]!.targets[0]!))
    let needsPrint = false
    let s = initial(t)
    for (const move of guide) {
      if (!legal(blank, s).some((m) => same(m, move))) needsPrint = true
      const moves = legal(t, s)
      const key = moves.findIndex((m) => same(m, move))
      const route = `data-action="move" data-key="${key}"`
      const view = scene(t, s, moves, '')
      const ids = [...view.body.matchAll(/data-piece="(c\d+)"/g)].map((m) => m[1])
      assert.equal(new Set(ids).size, ids.length)
      if (!(view.body + (view.dock ?? '')).includes(route)) {
        const sel = 'c' + move[1]
        assert.ok(
          (view.body + (view.dock ?? '')).includes(`data-action="select" data-key="${sel}"`),
          `Missing ${sel} in ${i}`
        )
        assert.ok(scene(t, s, moves, sel).card?.includes(route), `Missing ${move} in ${i}`)
      }
      assert.doesNotMatch(explain(t, s, move), /undefined|NaN/)
      s = play(t, s, move)
    }
    assert.ok(needsPrint)
    scene(t, s, [], '')
  }
})

test('saves distinguish the print from older deals at the same rules edition', () => {
  const mode = challenge(0)
  const old = challenge(0, 0, mode.edition)
  for (const m of [mode, old]) {
    const save = { mode: m, moves: guideFor(m).slice(0, 3) }
    assert.deepEqual(restore(JSON.stringify(save)), save)
    assert.equal(
      tableFor(m).deck.every((c) => !!c.printKey),
      m === mode
    )
  }
  assert.equal(restore(JSON.stringify({ mode: { ...mode, set: 'bad' }, moves: [] })), null)
})

test('ribbons follow position and never replace a character’s usual talent', () => {
  for (const [i] of orders.entries())
    for (const a of [0, 1, 2])
      for (const b of [0, 1, 2]) {
        const m: Fresh = {
          ...challenge(0, 3),
          kind: 'journey',
          order: [(i + 1) % orders.length, (i + 2) % orders.length, i],
          picks: [a, b],
        }
        const t = tableFor(m)
        assert.equal(t.deck.filter((c) => c.extra).length, 2)
        for (const c of t.deck) {
          assert.equal(c.power, person(c).power)
          assert.ok(!c.extra?.includes(c.power!))
        }
        assert.equal(outcome(t, replay(t, guideFor(m)).at(-1)!), 'won')
      }
})

test('signature cover, worker and decoy bonuses follow the actual partners', () => {
  const t = tableFor(challenge(0))
  t.deck = ['C01', 'C25', 'C21', 'C17', 'C22', 'C04', 'C28', 'C03'].map((key, id) => {
    const member = cast.find((c) => c.key === key)!
    return { ...member, printKey: member.key, id }
  })
  const [nella, sable, belladonna] = t.deck
  assert.ok(fits(nella!, sable!))
  assert.ok(fits(nella!, belladonna!))
  assert.equal(fits({ ...nella!, power: null, printKey: undefined }, belladonna!), false)
  const state = initial(t)
  assert.equal(quote(t, state, 0, 1), 4)
  assert.equal(quote(t, state, 0, 2), 9)
  assert.equal(quote(t, state, 3, 4), 10)
  assert.equal(quote(t, state, 0, 5), 12)
  assert.equal(reserveQuote(t, state, 0, 6), 11)
  assert.equal(quote(t, state, 7, 2), 8)
  assert.equal(quote(stripped(t), state, 0, 5), 4)
})

test('first-print challenges and runs retain the original targets, ribbons and guide decisions', () => {
  for (const [i, row] of firstOrders.entries()) {
    for (let rank = 0; rank < 8; rank++) {
      const mode: Fresh = { ...challenge(i, rank), set: 'bell-1' }
      const table = tableFor(mode)
      assert.equal(table.target, row.targets[rank])
      assert.deepEqual(
        table.deck.map((c) => c.printKey),
        row.order
      )
      const moves = guideFor(mode)
      assert.deepEqual(moves, row.guide.slice(0, moves.length))
      assert.equal(outcome(table, replay(table, moves).at(-1)!), 'won')
    }
    const mode: Fresh = {
      ...challenge(i, 3),
      kind: 'journey',
      set: 'bell-1',
      order: [(i + 1) % firstOrders.length, (i + 2) % firstOrders.length, i],
      picks: [i % 3, 1],
    }
    const save = { mode, moves: guideFor(mode) }
    assert.deepEqual(restore(JSON.stringify(save)), save)
    const t = tableFor(mode)
    assert.equal(outcome(t, replay(t, save.moves).at(-1)!), 'won')
  }
})

test('Mistaken identity, Slip the lock and Raise a scene work independently of personal tricks', () => {
  const t = tableFor(challenge(0))
  t.deck = ['C31', 'C13', 'C09', 'C04', 'C01', 'C05'].map((key, id) => {
    const member = cast.find((c) => c.key === key)!
    return { ...member, printKey: member.key, id }
  })
  const [dame, lark] = t.deck
  assert.ok(fits(dame!, lark!))
  assert.ok(!fits({ ...dame!, power: null }, lark!))
  const s = initial(t)
  assert.equal(quote(t, s, 0, 1), 9)
  t.audits[0] = 'Violet'
  s.reissued.push(2)
  assert.equal(quote(t, s, 2, 5), 5)
  assert.match(wording(t.deck[2]!, ['Spent']), /Wire bonus active/)
  t.audits[0] = 'Moon'
  assert.equal(quote(t, s, 2, 5), 3)
  assert.equal(quote(t, s, 4, 3), 12)
  assert.equal(reserveQuote(t, s, 4, 3), 16)
  const withoutShared = structuredClone(t)
  withoutShared.deck[3]!.power = null
  assert.equal(reserveQuote(withoutShared, s, 4, 3), 12)
})
