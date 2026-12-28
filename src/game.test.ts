import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quote, bonds, initial, legal, play, type Move } from './game.ts'
import { canUndo, tableFor, blank, guideFor, replay } from './session.ts'

test('a Red audit permits Red wards but rejects a free Red replacement', () => {
  const t = tableFor(blank())
  // Supply a second, otherwise legal, Red backer for the Leaf 4.
  Object.assign(t.deck[3]!, { color: 'Red', value: 8 })
  const start = initial(t)
  start.stage = 'pledge'
  start.picks = 3
  start.purse = [2, 3]
  start.bonds = { 1: 0 }
  const audit = play(t, start, ['pass'])
  assert.deepEqual(audit.sidelined, [0])
  assert.deepEqual(legal(t, audit), [
    ['cover', 1, 2],
    ['default', 1],
  ])
  const paid = play(t, audit, ['cover', 1, 2])
  assert.equal(paid.payout, 4)
  assert.ok(paid.purse.includes(0))
  assert.deepEqual(bonds(paid), [{ ward: 1, backer: 2 }])
})
test('moving a backer into the vault opens its old pledge and protects the new one', () => {
  const t = tableFor(blank())
  const moves: Move[] = [
    ['buy', 5],
    ['secure', 1, 0],
    ['buy', 4],
    ['secure', 0, 4],
  ]
  const state = replay(t, moves).at(-1)!
  assert.equal(state.stage, 'repair')
  assert.equal(state.bonds[1], null)
  assert.deepEqual(state.locked, [0])
  assert.deepEqual(legal(t, state), [
    ['cover', 1, 2],
    ['default', 1],
  ])
})
test('the first deal collects four separate statements', () => {
  const t = tableFor(blank())
  const states = replay(t, guideFor(blank()))
  assert.deepEqual(
    states.filter((s) => s.stage === 'statement').map((s) => s.payout),
    [12, 33, 55, 70]
  )
})
test('Reissue rewards repairs during the audit and Coupon compares consecutive payouts', () => {
  const t = tableFor(blank())
  t.deck[1]!.power = 'Reissue'
  const s = initial(t)
  Object.assign(s, { stage: 'pledge', picks: 3, purse: [2, 3], bonds: { 1: 0 } })
  const paid = play(t, play(t, s, ['pass']), ['cover', 1, 2])
  assert.equal(paid.payout, 8)
  t.deck[1]!.power = 'Coupon'
  const next = play(t, paid, ['next'])
  Object.assign(next, { stage: 'pledge', picks: 6 })
  assert.equal(play(t, next, ['pass']).payout, 14)
})
test('one adjustment per pick even when a redemption is affordable', () => {
  const t = tableFor(blank())
  const s = replay(t, [
    ['buy', 4],
    ['secure', 0, 4],
    ['buy', 5],
    ['release', 0],
  ]).at(-1)!
  assert.ok(s.defaults.includes(0))
  assert.ok(!legal(t, s).some((m) => ['release', 'redeem', 'salvage'].includes(m[0])))
})

test('a reserve may cross suits for one audit, but cannot collect a fee for the same rescue', () => {
  const t = { ...tableFor(blank()), live: true }
  const s = initial(t)
  s.stage = 'pledge'
  s.picks = 3
  s.bonds = { 1: 0 }
  s.purse = [2, 3, 4]
  s.market = [5, 6, 7]
  assert.ok(!legal(t, s).some((m) => m[0] === 'pass'))
  const audit = play(t, s, ['reserve', 4])
  assert.deepEqual(audit.sidelined, [0])
  assert.ok(legal(t, audit).some((m) => m[0] === 'cover' && m[2] === 4))
  const paid = play(t, audit, ['cover', 1, 4])
  assert.equal(paid.payout, 4)
  assert.equal(paid.premium, 0)
  assert.ok(paid.purse.includes(1) && paid.purse.includes(4))
  assert.deepEqual(paid.bonds, {})
  const unused = play(t, audit, ['cover', 1, 2])
  assert.equal(unused.payout, 6)
  assert.equal(unused.premium, 2)
  t.deck[4]!.color = 'Red'
  assert.ok(!legal(t, audit).some((m) => m[0] === 'cover' && m[2] === 4))
})
test('settlement retires a ward immediately and frees its backer, while default forfeits the payout', () => {
  const t = { ...tableFor(blank()), live: true }
  const stages = replay(t, [
    ['buy', 4],
    ['secure', 0, 4],
    ['buy', 5],
  ])
  assert.ok(!canUndo(t, stages))
  const s = stages.at(-1)!
  const retired = play(t, s, ['settle', 0])
  assert.ok(canUndo(t, [s, retired]))
  assert.equal(retired.payout, 6)
  assert.deepEqual(retired.retired, [0])
  assert.ok(retired.purse.includes(4))
  const released = play(t, s, ['release', 0])
  assert.equal(released.payout, 0)
  assert.deepEqual(released.defaults, [0])
})

test('the next audit quote cannot reuse a previous Reissue repair', () => {
  const t = { ...tableFor(blank()), live: true }
  t.deck[1]!.power = 'Reissue'
  const s = initial(t)
  s.stage = 'audit'
  s.bonds = { 1: null }
  s.purse = [2, 3]
  s.sidelined = [0]
  s.picks = 3
  assert.equal(quote(t, s, 1, 2), 8)
  const paid = play(t, s, ['cover', 1, 2])
  assert.equal(paid.payout, 8)
  assert.equal(quote(t, paid, 1, 2), 4)
})
