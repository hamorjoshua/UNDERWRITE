import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bonds, initial, legal, play, type Move } from './game.ts'
import { tableFor, blank, guideFor, replay } from './session.ts'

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
