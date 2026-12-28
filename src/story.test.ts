import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initial, play } from './game.ts'
import { orders, person, printed } from './print.ts'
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
      // The last fade-in takes 320 ms. Leave at least four seconds after it.
      assert.ok(turn.holdMs - 320 >= 4000)
      for (const [i, cue] of turn.cues.entries()) {
        assert.ok(cue.at >= 0)
        if (i) assert.ok(turn.cues[i - 1]!.at < cue.at)
      }
    }
  }
})
