import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initial, play } from './game.ts'
import { firstOrders, orders, person, printed } from './print.ts'
import { image } from './faces.ts'
import { recap, sequence } from './story.ts'

test('Bell reveals match actual repairs, payments and turn-in bounties across all deals', () => {
  for (const [i, order] of orders.entries()) {
    const t = printed(i, 7)
    let state = initial(t)
    for (const move of order.guide) {
      const before = state
      state = play(t, before, move)
      const turn = sequence(t, before, state, move)
      const paid = state.auditsPaid > before.auditsPaid
      const arrived = state.stage === 'audit' && before.stage !== 'audit'
      if (!paid && !arrived) {
        assert.equal(turn, null)
        continue
      }
      assert.ok(turn)
      let total = before.payout + (move[0] === 'settle' ? t.deck[move[1]]!.value : 0)
      assert.equal(turn.start, total)
      if (paid) {
        const totals = state.statement.map(({ ward, backer, payment }) => {
          assert.ok(turn.html.includes(person(t.deck[ward]!).name))
          assert.ok(turn.html.includes(person(t.deck[backer]!).name))
          const pair = image(person(t.deck[backer]!), 'Decoy') + image(person(t.deck[ward]!), 'Worker')
          assert.ok(turn.html.includes(pair))
          total += payment
          return total
        })
        assert.deepEqual(
          turn.cues.flatMap((cue) => cue.score ?? []),
          totals
        )
        assert.equal(total, state.payout)
        assert.ok(recap(t, before, state, move).includes('Bell ' + state.auditsPaid))
      } else {
        assert.match(turn.html, /Needs cover/)
        for (const [id, backer] of Object.entries(state.bonds)) {
          if (backer === null) assert.ok(turn.html.includes(person(t.deck[Number(id)]!).name))
        }
      }
      assert.doesNotMatch(turn.html, /NaN|undefined/)
      assert.deepEqual(
        [...turn.html.matchAll(/data-beat="(\d+)"/g)].map((m) => Number(m[1])),
        turn.cues.map((_, k) => k)
      )
      assert.ok(turn.cues.length > 0)
      for (const [i, cue] of turn.cues.entries()) {
        assert.ok(cue.at >= 0)
        if (i) assert.ok(turn.cues[i - 1]!.at < cue.at)
      }
    }
  }
})

test('a last-pick understudy turns to decoy even when payment immediately restores the pair', () => {
  const t = printed(0, 7, 'bell-1')
  const guide = firstOrders[0]!.guide
  const before = guide.slice(0, 5).reduce((s, m) => play(t, s, m), initial(t))
  const move = guide[5]!
  assert.deepEqual(move, ['standby', 1, 2])
  const paid = play(t, before, move)
  assert.ok(paid.purse.includes(2))
  assert.equal(paid.bonds[1], 4)
  const turn = sequence(t, before, paid, move)!
  assert.match(turn.pair, /data-piece="c2" data-role="Decoy"/)
  assert.doesNotMatch(turn.pair, /data-role="Worker"/)
})
