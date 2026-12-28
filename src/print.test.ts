import { qualifies, stripped } from '../scripts/measure.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { powers } from './cards.ts'
import { initial, legal, outcome, play } from './game.ts'
import { cast, orders, person, print, rosters, setID } from './print.ts'
import { challenge, guideFor, replay, restore, same, tableFor, type Fresh } from './session.ts'
import { scene, explain } from './stage.ts'
import { directory } from './faces.ts'

test('eight fixed lists use every print four times, with a distinct illustration for each', () => {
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
    assert.equal(rosters.filter((r) => r.cards.includes(c.key)).length, 4)
  }
  assert.equal(rosters.length, 8)
  assert.equal(orders.length, 192)
  assert.equal(new Set(orders.map((r) => r.order.join())).size, orders.length)
  for (const r of rosters) {
    assert.equal(r.cards.length, cast.length / 2)
    assert.equal(new Set(r.cards).size, r.cards.length)
    assert.equal(orders.filter((o) => o.roster === r.key).length, 24)
    assert.equal(new Set(orders.filter((o) => o.roster === r.key).map((o) => o.warnings.join())).size, 24)
    assert.deepEqual(
      new Set(cast.filter((c) => r.cards.includes(c.key)).map((c) => c.power)),
      new Set(powers)
    )
  }
})

test('all 192 orders use unchanged cards and all eight ranked guides win', () => {
  for (const [i, row] of orders.entries()) {
    const list = rosters.find((r) => r.key === row.roster)!
    assert.deepEqual([...row.order].sort(), [...list.cards].sort())
    assert.equal(row.targets.length, 8)
    for (const [rank, target] of row.targets.entries()) {
      if (rank) assert.ok(target > row.targets[rank - 1]!)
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
        assert.ok(scene(t, s, moves, sel).dock?.includes(route), `Missing ${move} in ${i}`)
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
