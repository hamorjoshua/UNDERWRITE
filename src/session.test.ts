import { visible } from './previous.ts'
import { choose } from './planner.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deals } from './deals.ts'
import { book, powers as registered, type Table } from './cards.ts'
import { initial, play, legal, outcome, score, type State } from './game.ts'
import { catalogue } from './catalogue.ts'
import { random } from './stock.ts'
import {
  type Fresh,
  offers,
  same,
  drawOrder,
  challenge,
  restore,
  tableFor,
  blank,
  guideFor,
  replay,
  type Mode,
} from './session.ts'
import { bonds, fits, bears, canReserve } from './game.ts'
const powers = registered.slice(0, 6)
function conserve(t: Table, s: State) {
  if (t.revised) {
    assert.equal(s.premium, 0)
    assert.deepEqual([...s.reserve].sort(), Object.values(s.insurance).sort())
    for (const key of Object.keys(s.insurance)) {
      const ward = Number(key),
        audit = t.audits[s.auditsPaid]!
      assert.ok(bears(t.deck[s.bonds[ward]!]!, audit))
      assert.ok(canReserve(t, t.deck[ward]!, t.deck[s.insurance[ward]!]!, audit))
    }
  }
  // A statement names the payer, even when the ledger already shows
  // the original backer who was barred for this audit.
  if (s.stage === 'statement') {
    const audit = t.audits[s.auditsPaid - 1]!
    assert.deepEqual(s.returning, {})
    for (const { ward, backer } of s.statement) {
      assert.ok(!bears(t.deck[backer]!, audit))
      assert.equal(s.last[ward], backer)
      const original = s.bonds[ward]
      if (original != null && original !== backer) {
        assert.equal(t.edition, 4)
        assert.ok(bears(t.deck[original]!, audit))
        assert.ok(canReserve(t, t.deck[ward]!, t.deck[backer]!, audit))
        assert.ok(s.purse.includes(backer))
      }
    }
  }
  const ids = [...s.reserve, ...s.purse, ...s.market, ...s.defaults, ...s.sidelined, ...s.retired]
  for (const { ward, backer } of bonds(s)) {
    ids.push(ward)
    if (backer !== null) {
      ids.push(backer)
      const original = s.returning[ward]
      if (original !== undefined) {
        assert.equal(s.stage, 'audit')
        assert.ok(s.locked.includes(ward) && s.sidelined.includes(original))
        assert.ok(bears(t.deck[original]!, t.audits[s.auditsPaid]!))
        assert.ok(fits(t.deck[ward]!, t.deck[original]!))
        assert.ok(canReserve(t, t.deck[ward]!, t.deck[backer]!, t.audits[s.auditsPaid]!))
      } else if (s.emergency.includes(ward)) assert.ok(t.deck[backer]!.value > t.deck[ward]!.value)
      else assert.ok(fits(t.deck[ward]!, t.deck[backer]!))
      if (s.stage === 'audit') assert.ok(!bears(t.deck[backer]!, t.audits[s.auditsPaid]!))
      if (s.stage === 'statement') assert.ok(s.statement.some((row) => row.ward === ward))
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

test('most printed effects change something beyond the score', () => {
  const keys = new Set(['text', 'value', 'legacy', 'pays'])
  const scoring = Object.values(book).filter((entry) => Object.keys(entry).every((k) => keys.has(k)))
  assert.ok(scoring.length <= 2)
})
test('all 192 archived edition 4 shuffles have printed winners at all eight ranks and every guide depends on card text', () => {
  assert.equal(catalogue.length, 192)
  const seen = new Set<string>()
  for (const [id, row] of catalogue.entries()) {
    const t = tableFor(challenge(id, 0, 4))
    assert.equal(t.edition, 4)
    assert.ok(t.live && t.deck.every((c) => c.power))
    seen.add(JSON.stringify(t.deck))
    assert.equal(row[0], id + 1, 'Do not discard a deal based on the winning policy')
    assert.equal(row.length, 10)
    const targets = row.slice(2)
    assert.ok(targets.every((v, i) => v > 0 && (!i || v > targets[i - 1]!)))
    // Remove effects without changing any face, target or draw order. The guided
    // line must become illegal or fall short even at the easiest target.
    const plain = { ...t, deck: t.deck.map((c) => ({ ...c, power: null, extra: [] })) }
    let state = initial(plain)
    for (const m of guideFor(challenge(id, 7, 4))) {
      if (!legal(plain, state).some((x) => same(m, x))) break
      state = play(plain, state, m)
      assert.notEqual(outcome(plain, state), 'won')
    }
    for (let rank = 0; rank < 8; rank++) {
      const mode = challenge(id, rank, 4)
      const table = tableFor(mode)
      assert.equal(table.target, targets[rank])
      const guide = guideFor(mode)
      const result = replay(table, guide)
      if (rank === 7) {
        // At the very same position, removing the print must actually
        // remove a chosen move. A smaller score alone cannot pass this test.
        const muted = { ...plain, target: Infinity }
        assert.ok(
          guide.some((m, i) => !legal(muted, result[i]!).some((x) => same(x, m))),
          'No move needed the print on ' + row[0]
        )
      }
      if (rank === 7) for (const s of result) conserve(table, s)
      assert.equal(outcome(table, result.at(-1)!), 'won', 'Seed ' + row[0] + ', rank ' + (rank + 1))
    }
  }
  assert.equal(seen.size, catalogue.length)
})
test('the bag deals without replacement and protects adjacent runs across a refill', () => {
  const bag: number[] = [],
    r = random(11112)
  let order: number[] = []
  const drawn = new Set<number>()
  for (let stage = 0; stage < 65; stage++) {
    const next = drawOrder(bag, 3, r, order)
    assert.equal(new Set(next).size, 3)
    assert.ok(next.every((id) => !order.includes(id)))
    if (stage < 64) next.forEach((id) => drawn.add(id))
    order = next
  }
  assert.equal(drawn.size, catalogue.length)
})
test('reward offers vary, stack without erasing print, and survive save and resume', () => {
  const options = new Set<string>()
  for (let i = 0; i < 4; i++) {
    const start: Fresh = { edition: 4, kind: 'journey', rank: 4, order: [i, i + 29, i + 71], picks: [] }
    options.add(JSON.stringify(offers(start)))
    for (const a of [0, 1, 2])
      for (const b of [0, 1, 2]) {
        const two = { ...start, picks: [a] }
        const [id, power] = offers(start)[a]!
        const [second, bonus] = offers(two)[b]!
        const mode = { ...start, picks: [a, b] }
        const table = tableFor(mode)
        assert.equal(tableFor(two).target, catalogue[start.order[1]!]![8])
        assert.equal(table.target, catalogue[start.order[2]!]![9])
        assert.notEqual(id, second)
        for (const [serial, added] of [
          [id, power],
          [second, bonus],
        ] as const) {
          assert.ok(table.deck[serial]!.power)
          assert.notEqual(table.deck[serial]!.power, added)
          assert.deepEqual(table.deck[serial]!.extra, [added])
        }
        const save = { mode, moves: guideFor(mode) }
        assert.equal(outcome(table, replay(table, save.moves).at(-1)!), 'won')
        assert.deepEqual(restore(JSON.stringify(save)), save)
      }
  }
  assert.equal(options.size, 4)
  const mode = { edition: 4, kind: 'journey', rank: 0, order: [0, 1, 2], picks: [] }
  for (const update of [{ order: [0, 1, 1] }, { picks: [0, 3] }, { rank: 8 }, { order: [0, -1, 2] }]) {
    assert.equal(restore(JSON.stringify({ mode: { ...mode, ...update }, moves: [] })), null)
  }
})

test('unversioned ranked deals and runs keep their original cards, targets, offers and guide', () => {
  for (const mode of [
    challenge(17, 7, 1),
    { kind: 'journey', edition: 1, rank: 3, order: [2, 90, 178], picks: [1, 2] } as Fresh,
  ]) {
    const t = tableFor(mode)
    const moves = guideFor(mode)
    const save = restore(JSON.stringify({ mode: { ...mode, edition: undefined }, moves: moves.slice(0, 6) }))
    assert.ok(save)
    assert.deepEqual(save.mode, mode)
    assert.deepEqual(tableFor(save.mode), t)
    assert.equal(t.revised, false)
    assert.equal(outcome(t, replay(t, moves).at(-1)!), 'won')
    assert.equal(restore(JSON.stringify({ mode: { ...mode, edition: 9 }, moves: [] })), null)
  }
  assert.equal(tableFor(challenge(17, 7)).revised, true)
})
test('hidden cards cannot affect the first choice or enter the planning table', () => {
  const t = tableFor(challenge(3, 7))
  const start = initial(t)
  const hidden = structuredClone(t)
  const count = 8
  for (const card of hidden.deck.slice(count)) {
    card.power = null
    card.value = 99
  }
  hidden.audits[2] = hidden.audits[2] === 'Gold' ? 'Blue' : 'Gold'
  const open = visible(t, start)
  assert.deepEqual(visible(hidden, start), open)
  assert.equal(open.deck.filter(Boolean).length, count)
  assert.deepEqual(choose(open, start, random(419)), choose(visible(hidden, start), start, random(419)))
})
test('all three earlier editions reproduce their hardest guides for every saved shuffle', () => {
  for (const version of [1, 2, 3] as const)
    for (let i = 0; i < 192; i++) {
      const mode = challenge(i, 7, version),
        t = tableFor(mode)
      assert.equal(outcome(t, replay(t, guideFor(mode)).at(-1)!), 'won', 'Previous shuffle ' + i)
    }
})
test('random live decisions conserve pieces and leave their input untouched', () => {
  const roll = random(204814)
  for (let id = 0; id < 48; id++) {
    const t = tableFor(challenge(id, 7))
    let state = initial(t)
    let steps = 0
    while (outcome(t, state) === 'playing') {
      assert.ok(steps++ < 256)
      const choices = legal(t, state)
      assert.ok(choices.length > 0)
      const old = structuredClone(state)
      const next = play(t, state, choices[Math.floor(roll() * choices.length)]!)
      assert.deepEqual(state, old)
      conserve(t, next)
      state = next
    }
  }
})
