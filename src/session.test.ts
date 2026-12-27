import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deals } from './deals.ts'
import { powers, type Table } from './cards.ts'
import { initial, play, legal, outcome, score, type State } from './game.ts'
import { restore, tableFor, blank, guideFor, replay, type Mode } from './session.ts'
import { bonds, fits, bears } from './game.ts'
function conserve(t: Table, s: State) {
  const ids = [...s.purse, ...s.market, ...s.defaults, ...s.sidelined, ...s.retired]
  for (const { ward, backer } of bonds(s)) {
    ids.push(ward)
    if (backer !== null) {
      ids.push(backer)
      assert.ok(fits(t.deck[ward]!, t.deck[backer]!))
      if (s.stage === 'statement' || s.stage === 'audit')
        assert.ok(!bears(t.deck[backer]!, t.audits[s.auditsPaid - Number(s.stage === 'statement')]!))
    }
  }
  assert.deepEqual(
    ids.sort((a, b) => a - b),
    Array.from({ length: Math.min(8 + s.picks, t.deck.length) }, (_, i) => i)
  )
}
function verify(mode: Mode) {
  const t = tableFor(mode)
  const moves = guideFor(mode)
  const states = replay(t, moves)
  for (const state of states) conserve(t, state)
  const end = states.at(-1)!
  assert.equal(outcome(t, end), 'won')
  assert.deepEqual(legal(t, end), [])
  return score(t, end)
}
test('all eight blank guides reach their printed score and all 160 inscribed variants win', () => {
  assert.deepEqual(
    deals.map((_, i) => verify(blank(i))),
    [70, 70, 81, 74, 98, 106, 120, 99]
  )
  let count = 0
  deals.forEach((_, index) => {
    for (const [i, a] of powers.entries())
      for (const [j, b] of powers.entries())
        if (i < j)
          for (const [k, c] of powers.entries())
            if (j < k) {
              verify({ kind: 'single', index, enabled: [a, b, c] })
              count++
            }
  })
  assert.equal(count, 160)
})
test('each path through the three-deal run is playable and rewards affect only the chosen cards', () => {
  verify({ kind: 'run', choices: [] })
  for (const a of [0, 1, 2]) {
    const second: Mode = { kind: 'run', choices: [a] }
    verify(second)
    const chosen = tableFor(second).deck.filter((c) => c.power)
    assert.equal(chosen.length, 1)
    for (const b of [0, 1, 2]) {
      const last: Mode = { kind: 'run', choices: [a, b] }
      verify(last)
      const final = tableFor(last).deck.filter((c) => c.power)
      assert.equal(final.length, b === 2 ? 2 : 1)
      if (b !== 2) {
        assert.equal(chosen[0]!.power, final[0]!.power)
        assert.equal(chosen[0]!.id === final[0]!.id, b === 0)
      }
    }
  }
})
test('a saved position must be legal from its opening', () => {
  const mode: Mode = { kind: 'run', choices: [2, 1] },
    moves = guideFor(mode).slice(0, 4)
  assert.deepEqual(restore(JSON.stringify({ mode, moves })), { mode, moves })
  for (const raw of [
    'no',
    '{}',
    'null',
    JSON.stringify({ mode, moves: [['fake']] }),
    JSON.stringify({ mode: { kind: 'run', choices: [-1] }, moves: [] }),
    JSON.stringify({ mode: blank(8), moves: [] }),
    JSON.stringify({ mode, moves: [...guideFor(mode), moves[0]] }),
  ])
    assert.equal(restore(raw), null)
})
test('seeded legal play conserves physical cards and terminates, even with inscriptions', () => {
  let seed = 314159
  const pick = (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed % n
  }
  const seen = new Set<string>()
  for (let trial = 0; trial < 300; trial++) {
    const pool = [...powers]
    const enabled = Array.from({ length: 3 }, () => pool.splice(pick(pool.length), 1)[0]!)
    const t = tableFor({ kind: 'single', index: pick(8), enabled })
    let s = initial(t)
    for (let n = 0; n < 180 && outcome(t, s) === 'playing'; n++) {
      const choices = legal(t, s)
      assert.ok(choices.length > 0)
      const m = choices[pick(choices.length)]!
      seen.add(m[0])
      const before = s,
        old = JSON.stringify(s)
      s = play(t, s, m)
      assert.equal(JSON.stringify(before), old)
      conserve(t, s)
    }
    assert.notEqual(outcome(t, s), 'playing')
  }
  assert.ok(seen.size >= 8)
})
