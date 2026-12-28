import { scene } from './view.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quote, reserveQuote, bonds, initial, legal, play, type Move } from './game.ts'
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

test('the reserve locks one threatened pledge, steps across suits and earns the actual repair payment', () => {
  const t = { ...tableFor(blank()), live: true, revised: true }
  t.deck[1]!.power = 'Reissue'
  t.deck[3]!.color = 'Green'
  t.deck[7]!.color = 'Gold'
  const s = replay(t, [
    ['buy', 4],
    ['secure', 1, 0],
    ['buy', 6],
  ]).at(-1)!
  const options = legal(t, s)
  assert.ok(options.some((m) => m.join() === 'standby,1,4'))
  assert.ok(!options.some((m) => ['pass', 'reserve', 'hold'].includes(m[0])))
  assert.ok(!options.some((m) => m.join() === 'standby,1,3'))
  const next = play(t, s, ['standby', 1, 4])
  assert.equal(next.insurance[1], 4)
  assert.deepEqual(next.reserve, [4])
  const atPick = play(t, next, ['buy', 7])
  const choices = legal(t, atPick)
  assert.ok(choices.every((m) => m.slice(1).every((id) => ![0, 1, 4].includes(Number(id)))))
  assert.ok(choices.some((m) => m[0] === 'hold'))
  const paid = play(t, atPick, ['hold'])
  assert.deepEqual(paid.statement, [{ ward: 1, backer: 4, payment: 8 }])
  assert.equal(reserveQuote(t, s, 1, 4), paid.payout)
  assert.deepEqual(paid.locked, [])
  assert.equal(paid.payout, 8)
  assert.equal(paid.premium, 0)
  assert.deepEqual(paid.insurance, {})
  assert.deepEqual(paid.reserve, [])
  for (const id of [0, 1, 4]) assert.ok(paid.purse.includes(id))
})
test('no reserve for a safe pledge or a barred substitute and all repair gaps can be focused', () => {
  const t = { ...tableFor(blank()), live: true, revised: true }
  const s = initial(t)
  s.stage = 'pledge'
  s.picks = 3
  s.bonds = { 1: 2 }
  s.purse = [0, 3, 4]
  assert.ok(!legal(t, s).some((m) => m[0] === 'standby'))
  s.bonds = { 3: 0 }
  s.purse = [1, 2, 4]
  assert.ok(!legal(t, s).some((m) => m.join() === 'standby,3,1'))
  s.stage = 'audit'
  s.bonds = { 1: null, 3: null }
  s.purse = [2, 4]
  const choices = legal(t, s)
  const first = scene(t, s, choices, '').dock!
  assert.match(first, /Exposed #02/)
  assert.match(first, /Default · lose ward/)
  assert.match(first, /Cover with/)
  assert.doesNotMatch(first, /data-piece/)
  assert.match(scene(t, s, choices, 'c3').dock!, /Exposed #04/)
})

function liveTable() {
  const t = { ...tableFor(blank()), live: true, revised: true, edition: 3 as const, target: 999 }
  for (const c of t.deck) c.legacy = false
  return t
}

test('the ward and backer can each change eligibility independently of the payout', () => {
  const t = liveTable()
  const s = initial(t)
  s.stage = 'pledge'
  s.purse = [1, 2, 4, 6, 12]
  const can = (w: number, b: number) => legal(t, s).some((m) => m.join() === ['secure', w, b].join())
  assert.equal(can(2, 6), false)
  t.deck[2]!.power = 'Accord'
  assert.equal(can(2, 6), true)
  assert.equal(quote(t, s, 2, 6), 5)
  assert.equal(can(6, 12), false)
  t.deck[12]!.power = 'Guild'
  assert.equal(can(6, 12), true)
  t.deck[6]!.value = 6
  assert.equal(can(6, 12), false)
})
test('Shelter bridges an unmatched ward only in an audit and releases both after payment', () => {
  const t = liveTable()
  const s = initial(t)
  s.stage = 'audit'
  s.purse = [4, 0]
  s.bonds = { 3: null }
  t.deck[4]!.power = 'Shelter'
  t.deck[0]!.power = 'Shelter'
  assert.deepEqual(legal(t, s), [
    ['bridge', 3, 4],
    ['default', 3],
  ])
  assert.ok(!legal(t, { ...s, stage: 'repair' }).some((m) => m[0] === 'bridge'))
  const paid = play(t, s, ['bridge', 3, 4])
  assert.equal(paid.payout, 2)
  assert.equal(paid.stage, 'statement')
  assert.deepEqual(paid.bonds, {})
  assert.deepEqual(paid.purse, [0, 3, 4])
  assert.equal(paid.emergency.length, 0)
})
test('Reissue spends the adjustment and cannot rescue the same serial twice', () => {
  const t = liveTable()
  t.deck[2]!.power = 'Reissue'
  const s = initial(t)
  s.stage = 'pledge'
  s.defaults = [2]
  s.purse = []
  assert.ok(legal(t, s).some((m) => m[0] === 'reissue'))
  const back = play(t, s, ['reissue', 2])
  assert.equal(back.adjusted, true)
  assert.deepEqual(back.purse, [2])
  assert.deepEqual(back.defaults, [])
  assert.ok(!legal(t, { ...s, reissued: back.reissued }).some((m) => m[0] === 'reissue'))
})

test('reserving accepts a match or enough face value, but never a barred substitute', () => {
  const t = { ...liveTable(), edition: 4 as const }
  const s = initial(t)
  s.stage = 'pledge'
  s.picks = 3
  s.purse = [2, 3, 4]
  s.bonds = { 1: 0 }
  t.deck[2]!.value = 2
  t.deck[4]!.color = 'Red'
  const options = () => legal(t, s).filter((m) => m[0] === 'standby')
  assert.deepEqual(options(), [['standby', 1, 2]])
  t.deck[3]!.value = 4
  assert.deepEqual(options(), [
    ['standby', 1, 2],
    ['standby', 1, 3],
  ])
  const paid = play(t, s, ['standby', 1, 2])
  assert.equal(paid.stage, 'statement')
  assert.equal(paid.premium, 0)
  assert.match(scene(t, paid, legal(t, paid), '').body, /Reserve #03 paid · #01 resumes/)
  assert.deepEqual(paid.statement, [{ ward: 1, backer: 2, payment: 4 }])
  assert.equal(paid.last[1], 2)
  assert.deepEqual(paid.bonds, { 1: 0 })
  assert.ok(paid.purse.includes(2))
  assert.deepEqual(s.purse, [2, 3, 4])
})

test('reserve locks both cards through other repairs, then restores the original for the next audit', () => {
  const t = { ...liveTable(), edition: 4 as const }
  Object.assign(t.deck[4]!, { color: 'Red', emblem: 'Key' })
  const s = initial(t)
  s.stage = 'pledge'
  s.picks = 2
  t.deck[6]!.color = 'Green'
  s.purse = [2, 5]
  s.bonds = { 1: 0, 3: 4 }
  s.market = [6, 7, 8, 9]
  const booked = play(t, s, ['standby', 1, 2])
  assert.deepEqual(booked.reserve, [2])
  const next = play(t, booked, ['buy', 6])
  assert.ok(
    !legal(t, next).some((m) => (m[0] === 'settle' || m[0] === 'release' || m[0] === 'standby') && m[1] === 1)
  )
  assert.ok(!legal(t, next).some((m) => m[0] === 'secure' && [0, 2].some((id) => m[1] === id || m[2] === id)))
  assert.ok(legal(t, next).some((m) => m.join() === 'secure,5,6'))
  const gap = play(t, next, ['secure', 5, 6])
  assert.equal(gap.stage, 'audit')
  assert.deepEqual(gap.returning, { 1: 0 })
  assert.deepEqual(gap.sidelined, [0, 4])
  assert.deepEqual(gap.bonds, { 1: 2, 3: null, 5: 6 })
  // The Blue Leaf 5 could ordinarily cover the Blue Key 2, but is locked.
  assert.deepEqual(legal(t, gap), [['default', 3]])
  const paid = play(t, gap, ['default', 3])
  assert.deepEqual(paid.bonds, { 1: 0, 5: 6 })
  assert.equal(paid.last[1], 2)
  assert.deepEqual(paid.returning, {})
  let again = paid
  const moves: Move[] = [
    ['next'],
    ['buy', 7],
    ['settle', 5],
    ['buy', 8],
    ['secure', 8, 6],
    ['buy', 9],
    ['settle', 8],
  ]
  for (const m of moves) {
    assert.ok(
      legal(t, again).some((a) => a.join() === m.join()),
      m.join()
    )
    again = play(t, again, m)
  }
  assert.deepEqual(
    again.statement.find((r) => r.ward === 1),
    { ward: 1, backer: 0, payment: 4 }
  )
})
