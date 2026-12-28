import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, legal, play, type Move } from './game.ts'
import { icon, traitIcon } from './icons.ts'
import { orders, printed } from './print.ts'
import { explain, scene } from './stage.ts'

function position(index: number, steps: number) {
  const t = printed(index, 7)
  const s = orders[index]!.guide.slice(0, steps).reduce((s, m) => play(t, s, m), initial(t))
  return { t, s, view: (selection = '') => scene(t, s, legal(t, s), selection) }
}

const matches = (body: string) =>
  [...body.matchAll(/data-key="c(\d+)" class="portrait-btn match\b/g)]
    .map((m) => Number(m[1]))
    .sort((a, b) => a - b)

test('the watch marks decoys, and quotes the bonus at risk separately from safe income', () => {
  const { t, s, view } = position(0, 2)
  const { body } = view()
  assert.ok(body.includes(traitIcon('Moon') + ' Music decoys'))
  assert.ok(body.includes(traitIcon('Green') + ' Green'))
  assert.ok(body.includes(icon('Bell') + '2 picks'))
  assert.match(body, /partner barred watched watch-act [^"]+" data-piece="c4"/)
  assert.match(body, /partner Red" data-piece="c1"/)
  assert.match(body, /Sable needs cover\. <b>\+5 bonus at risk\./)
  assert.doesNotMatch(body, /<b>9<\/b>/)
  assert.equal(explain(t, s, ['secure', 1, 4]), 'Orso paired with Sable')
  assert.match(position(0, 24).view().body, /Inés needs cover\. <b>\+2 bonus at risk\./)
})

test('a tap highlights partners in either role and distinguishes a booking from an ordinary pair', () => {
  const opening = position(0, 1)
  assert.deepEqual(matches(opening.view().body), [])
  const sable = opening.view('c1')
  assert.deepEqual(matches(sable.body), [0, 2, 4])
  assert.match(sable.dock!, /Gold outlines show possible partners/)
  const { t, s, view } = position(0, 3)
  const options = view('c1')
  assert.deepEqual(matches(options.body), [2, 3, 5])
  assert.match(options.body, /data-key="c2" class="portrait-btn match substitute"/)
  assert.match(options.dock!, /Book Penny Posy for Sable · 4 at the bell/)
  assert.match(options.dock!, /Book Kit Crooked Dice for Sable · 9 at the bell/)
  for (const [id, amount] of [
    [2, 4],
    [5, 9],
  ] as const) {
    const move: Move = ['standby', 1, id]
    assert.ok(legal(t, s).some((m) => m.join() === move.join()))
    const booked = play(t, s, move)
    const next = scene(t, booked, legal(t, booked), 'c1')
    assert.ok(next.body.includes('Booked</span><b>' + amount + '</b>'))
    assert.ok(next.dock!.includes('stands in · ' + amount + ' crowns'))
    assert.doesNotMatch(next.body, /class="risk"|act trouble/)
    assert.deepEqual(matches(next.body), [])
  }
})

test('after payment the original pair returns and the next watch applies', () => {
  const { body, dock } = position(0, 6).view('c1')
  assert.match(body, /watch-coat Green/)
  assert.match(body, /This bell · 8 crowns/)
  assert.match(dock!, /Orso covers · 9 crowns at the bell/)
  assert.doesNotMatch(body, /class="booking"|watch-act/)
})

test('repairs highlight legal cover for the focused gap and the last bell ends all forecasts', () => {
  const { body, dock } = position(5, 28).view()
  assert.ok(body.includes(icon('Bell') + 'Now'))
  assert.match(body, /Last bell/)
  assert.match(body, /Sister Rue needs cover\. <b>5 crowns at risk\./)
  assert.deepEqual(matches(body), [7])
  assert.match(dock!, /Decoy · Rose-of-May/)
  assert.match(dock!, /1 bell at stake/)
  const end = position(0, orders[0]!.guide.length).view()
  assert.doesNotMatch(end.body, /class="warnings"|class="risk"|>Take<|watched/)
})
