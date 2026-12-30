import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initial, legal, play } from './game.ts'
import { firstOrders, orders, printed } from './print.ts'
import { boardTips } from './tips.ts'
import { automatic, progress } from './tour.ts'

test('tips are opt-in for existing saves and tolerate corrupt preferences', () => {
  assert.deepEqual(progress(null, false), { off: false, seen: [] })
  for (const raw of [null, 'broken', '{}', '{"off":false,"seen":[1]}'])
    assert.deepEqual(progress(raw, true), { off: true, seen: [] })
  const saved = { off: false, seen: ['goal'] }
  assert.deepEqual(progress(JSON.stringify(saved), true), saved)
  const t = printed(0, 0),
    s = initial(t)
  const tips = boardTips(t, s, legal(t, s), '')
  assert.deepEqual(automatic(tips, saved), tips.slice(1))
  assert.deepEqual(automatic(tips, { ...saved, off: true }), [])
})

test('every opening teaches three steps, later tips appear singly and leave the deal alone', () => {
  for (const [i, order] of orders.entries()) {
    const t = printed(i, 7)
    const prefs = progress(null, false)
    let s = initial(t)
    for (const [n, next] of order.guide.entries()) {
      const before = JSON.stringify(s)
      const all = boardTips(t, s, legal(t, s), '')
      assert.equal(JSON.stringify(s), before)
      assert.doesNotMatch(JSON.stringify(all), /undefined|NaN|key="-1"/)
      assert.equal(new Set(all.map((t) => t.id)).size, all.length)
      const tips = automatic(all, prefs)
      if (!n) {
        assert.equal(tips.length, 3)
        assert.ok(tips[0]!.text.includes(String(t.target)))
      } else assert.ok(tips.length <= 1)
      for (const tip of tips) {
        assert.ok(!prefs.seen.includes(tip.id))
        prefs.seen.push(tip.id)
      }
      s = play(t, s, next)
    }
    const end = boardTips(t, s, legal(t, s), '')
    assert.deepEqual(
      end.map((t) => t.id),
      ['end']
    )
    assert.deepEqual(automatic(end, prefs), [])
  }
})

function tips(n: number, selection = '') {
  const t = printed(0, 7, 'bell-1')
  const s = firstOrders[0]!.guide.slice(0, n).reduce((state, move) => play(t, state, move), initial(t))
  return boardTips(t, s, legal(t, s), selection)
}

test('tips follow the visible fair, offer, watch and receipt', () => {
  assert.deepEqual(
    tips(0).map((t) => t.id),
    ['goal', 'watch', 'recruit']
  )
  assert.match(tips(0)[1]!.text, /Nobles/)
  assert.match(tips(0)[2]!.text, /Orso.*5/)
  assert.equal(tips(0, 'c4')[0]!.id, 'preview')
  assert.match(tips(1, 'c1')[0]!.text, /Sable.*fits the wire/)
  assert.match(tips(2).find((t) => t.id === 'forecast')!.text, /\$9 at risk/)
  assert.match(tips(3, 'c1')[0]!.text, /cover Lady Sable/)
  assert.match(tips(6)[0]!.title, /\$8/)
  assert.equal(tips(13)[0]!.target, '.gap-title')
  assert.equal(tips(13, 'forecast')[0]!.id, 'ledger')
})
