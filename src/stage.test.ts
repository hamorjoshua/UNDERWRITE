import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, legal, play, type Move } from './game.ts'
import { icon, traitIcon } from './icons.ts'
import { firstOrders, orders, person, printed } from './print.ts'
import { explain, roleOf, scene } from './stage.ts'
import { image, sample } from './faces.ts'
import { bellChange, forecast, recruitment, talentMarks } from './forecast.ts'

// Fixed snapshots from the first print. The full-guide checks below exercise the current print.
function position(index: number, steps: number) {
  const t = printed(index, 7, 'bell-1')
  const s = firstOrders[index]!.guide.slice(0, steps).reduce((s, m) => play(t, s, m), initial(t))
  return { t, s, view: (selection = '') => scene(t, s, legal(t, s), selection) }
}

const matches = (body: string) =>
  [...body.matchAll(/data-key="c(\d+)" class="portrait-btn match\b/g)]
    .map((m) => Number(m[1]))
    .sort((a, b) => a - b)

test('the watch marks decoys, and quotes the bonus at risk separately from safe income', () => {
  const { t, s, view } = position(0, 2)
  const { body } = view()
  assert.ok(body.includes(traitIcon('Moon') + ' Nobles'))
  assert.ok(body.includes(traitIcon('Green') + ' The Pen'))
  assert.ok(body.includes(icon('Bell') + '2 picks'))
  assert.match(body, /partner barred watched watch-act [^"]+" data-piece="c4"/)
  assert.match(body, /partner Red" data-piece="c1"/)
  assert.match(body, /Lady Sable needs cover\. <b>\+\$5 bonus at risk\./)
  assert.doesNotMatch(body, /<b>9<\/b>/)
  assert.equal(explain(t, s, ['secure', 1, 4]), 'Count Orso stalls for Lady Sable')
  assert.match(position(0, 24).view().body, /Inés needs cover\. <b>\+\$2 bonus at risk\./)
})

test('a tap highlights partners in either role and distinguishes a booking from an ordinary pair', () => {
  const opening = position(0, 1)
  assert.deepEqual(matches(opening.view().body), [])
  const sable = opening.view('c1')
  assert.deepEqual(matches(sable.body), [0, 2, 4])
  assert.match(sable.card!, /Available moves/)
  const { t, s, view } = position(0, 3)
  const options = view('c1')
  assert.deepEqual(matches(options.body), [2, 3, 5])
  assert.match(options.body, /data-key="c2" class="portrait-btn match substitute"/)
  assert.match(options.card!, /Book Penny Drops for Lady Sable · \$4 at the landing/)
  assert.match(options.card!, /Book Kit Collateral for Lady Sable · \$9 at the landing/)
  for (const [id, amount] of [
    [2, 4],
    [5, 9],
  ] as const) {
    const move: Move = ['standby', 1, id]
    assert.ok(legal(t, s).some((m) => m.join() === move.join()))
    const booked = play(t, s, move)
    const next = scene(t, booked, legal(t, booked), 'c1')
    assert.ok(next.body.includes('Booked</span><b>$' + amount + '</b>'))
    assert.ok(next.card!.includes('stands in · $' + amount))
    assert.doesNotMatch(next.body, /class="risk"|act trouble/)
    assert.deepEqual(matches(next.body), [])
  }
})

test('after payment the original pair returns and the next watch applies', () => {
  const { body, card } = position(0, 6).view('c1')
  assert.match(body, /watch-coat Green/)
  assert.match(body, /This landing · \$8/)
  assert.match(card!, /Orso covers · \$9 at the landing/)
  assert.doesNotMatch(body, /class="booking"|watch-act/)
})

test('repairs highlight legal cover for the focused gap and the last bell ends all forecasts', () => {
  const { body, dock } = position(5, 28).view()
  assert.ok(body.includes(icon('Bell') + 'Now'))
  assert.match(body, /Wire after that<\/span><b>None/)
  assert.match(body, /Sister Rue needs cover\. <b>\$5 at risk\./)
  assert.deepEqual(matches(body), [7])
  assert.match(dock!, /Stall · Rose Warrant/)
  assert.match(dock!, /1 landing at stake/)
  const end = position(0, firstOrders[0]!.guide.length).view()
  assert.doesNotMatch(end.body, /class="warnings"|class="risk"|>Take<|watched/)
})

test('a portrait opens the complete two-sided card, leaving only Recruit as a live move', () => {
  const t = printed(170, 0)
  const s = play(t, play(t, initial(t), ['buy', 6]), ['secure', 6, 0])
  const moves = legal(t, s)
  const { card, dock } = scene(t, s, moves, 'c4')
  assert.ok(card)
  assert.equal(dock, '')
  assert.match(card, /id="modal-title">Captain Isola/)
  assert.match(card, /Nerve <b>6/)
  assert.match(card, /The Deal.*Officers/)
  assert.match(card, /Hot streak.*Any stall with nerve 7/)
  assert.match(card, /aria-pressed="false"/)
  for (const side of ['Decoy', 'Worker'] as const) assert.ok(card.includes(image(person(t.deck[4]!), side)))
  assert.match(card, /Possible plays · 3/)
  assert.match(card, /Stall for Dove/)
  assert.match(card, /Hook with Chief Vesper/)
  assert.doesNotMatch(card, /data-piece=|view-card/)
  const actions = [...card.matchAll(/data-action="move" data-key="(\d+)"/g)]
  assert.deepEqual(actions.map((m) => moves[Number(m[1])]), [['buy', 4]])
})

test('switching repair tabs stays on the board and inspecting a hook keeps its repair options', () => {
  const t = printed(3, 7)
  const s = orders[3]!.guide.slice(0, 26).reduce((state, m) => play(t, state, m), initial(t))
  const moves = legal(t, s)
  const tab = scene(t, s, moves, 'g9')
  assert.equal(tab.card, undefined)
  assert.match(tab.dock!, /data-key="g9" class="selected"/)
  const view = scene(t, s, moves, 'c9')
  assert.equal(view.dock, tab.dock)
  assert.match(view.card!, /aria-pressed="true"/)
  for (const [i, m] of moves.entries())
    assert.equal(view.card!.includes(`data-action="move" data-key="${i}"`), m[1] === 9)
})

test('recruit previews show both roles, bookings and exposed workers without committing or revealing the refill', () => {
  const { t, s, view } = position(0, 0)
  const before = structuredClone(s)
  const orso = view('c4')
  assert.deepEqual(matches(orso.body), [0, 1, 2])
  assert.match(orso.card!, /Stall for Lady Sable[\s\S]*\$4 base \+ \$5 bonus[\s\S]*\$9 at risk/)
  assert.match(orso.card!, /Hook with The Red Widow/)
  assert.equal(orso.card!.match(/data-action="move"/g)?.length, 1)
  const swapped = { ...t, deck: [...t.deck.slice(0, 8), ...t.deck.slice(8).reverse()] }
  assert.deepEqual(scene(swapped, s, legal(swapped, s), 'c4'), orso)
  assert.deepEqual(s, before)
  const next = position(0, 2).view('c5')
  assert.match(next.body, /data-key="c1" class="portrait-btn match substitute"/)
  assert.match(next.card!, /Ringer for Lady Sable[\s\S]*Covered \$9 \(\+\$9\)/)
  assert.match(position(0, 20).view('c15').card!, /exposes Old Nettles[\s\S]*Covered \$28 \(\+\$2\)/)
})

test('all top guides preview exactly the available jobs, with totals based on the actual paying decoy', () => {
  for (const [index, order] of orders.entries()) {
    const t = printed(index, 7)
    let s = initial(t)
    for (const m of order.guide) {
      const next = play(t, s, m)
      if (m[0] === 'buy') {
        const options = recruitment(t, s, m)
        assert.deepEqual(options.moves, legal(t, next).filter((job) =>
          (job[0] === 'secure' || job[0] === 'standby') && (job[1] === m[1] || job[2] === m[1])
        ))
      }
      if (next.auditsPaid > s.auditsPaid) {
        const change = bellChange(t, s, m, forecast(t, s))
        const bounty = m[0] === 'settle' ? t.deck[m[1]]!.value : 0
        assert.equal(change.split(' (')[0], 'Landing pays $' + (next.payout - s.payout - bounty))
      }
      s = next
    }
  }
})

test('forecast separates covered, threatened and potential crowns, including understudies and repair chains', () => {
  const { t, s, view } = position(0, 5)
  const bill = forecast(t, s)
  assert.deepEqual([bill.covered, bill.risk, bill.potential], [4, 9, 13])
  assert.match(view('forecast').dock!, /\$4 base \+ \$5 bonus[\s\S]*At risk · \$9/)
  assert.match(view('c1').card!, /Book Penny Drops[\s\S]*Landing pays \$8 \(\+\$4\)/)
  const after = position(0, 6)
  assert.equal(forecast(t, after.s).covered, 15)
  assert.match(after.view().body, /Cairo · The take/)
  assert.match(after.view().body, /Port 2/)
  const repair = position(0, 27)
  assert.match(repair.view().dock!, /Covered \$29 \(\+\$3\) · \$6 at risk/)
  assert.doesNotMatch(position(0, firstOrders[0]!.guide.length).view().body, /class="forecast/)
})

test('a ribbon keeps its own mark even after a once-only action is spent', () => {
  const { t, s } = position(0, 1)
  const c = { ...t.deck[0]!, power: 'Reissue' as const, extra: ['Margin' as const] }
  assert.deepEqual(talentMarks(c, s, []), ['Timed', 'Bonus'])
  assert.deepEqual(talentMarks(c, s, [['reissue', 0]]), ['Ready', 'Bonus'])
  assert.deepEqual(talentMarks(c, { ...s, reissued: [0] }, []), ['Spent', 'Bonus'])
})

test('pairing labels distinguish risk, duration and loss without removing options', () => {
  const pair = position(0, 1).view('c1').card!
  assert.match(pair, /class="threatened".*At risk.*Orso fits the wire/)
  const book = position(0, 3).view('c1').card!
  assert.match(book, /class="temporary".*One landing.*Book Penny Drops/)
  assert.match(book, /Permanent.*Lady Sable goes ashore/)
  assert.match(book, /Pinched.*Cut Lady Sable loose/)
  const gap = position(0, 13).view().dock!
  assert.match(gap, /class="covered".*Covered.*The Whistler/)
  assert.match(gap, /Pinched.*Let them be pinched/)
})

test('the receipt names the actual understudy before showing the next watch', () => {
  const { body } = position(0, 6).view()
  assert.match(body, /Penny Drops stood in for Lady Sable/)
  assert.ok(body.includes('Penny Drops sends a tray of tonic bottles rolling across the deck. Lady Sable pins a stolen emerald to her ermine.'))
  assert.doesNotMatch(body, /Count Orso toasts/)
  assert.ok(body.indexOf('This landing · \$8') < body.indexOf('Next landing · Memphis'))
  assert.match(body, /Next landing · Memphis.*?[\s\S]*The Pen/)
})

test('a decoy taking a job flips to worker and leaves the previous worker exposed on that side', () => {
  const { t, s, view } = position(0, 3)
  const move: Move = ['secure', 4, 0]
  assert.ok(legal(t, s).some((m) => m.join() === move.join()))
  const after = play(t, s, move)
  const next = scene(t, after, legal(t, after), 'c4')
  const orso = person(t.deck[4]!)
  assert.equal(roleOf(s, 4), 'Decoy')
  assert.match(view('c4').card!, /aria-pressed="false"/)
  assert.ok(view('c4').card?.includes(image(orso, 'Decoy')))
  assert.equal(roleOf(after, 4), 'Worker')
  assert.match(next.body, /data-piece="c4" data-role="Worker"/)
  assert.match(next.card!, /aria-pressed="true"/)
  assert.ok(next.card?.includes(image(orso, 'Worker')))
  assert.equal(after.bonds[1], null)
  assert.match(next.body, /data-piece="c1" data-role="Worker"/)
  assert.match(next.body, /data-piece="c0" data-role="Decoy"/)
  assert.equal(roleOf(s, 0), undefined)
  assert.match(view().body, /data-piece="c4" data-role="Decoy"/)
})

test('the viewer shows two distinct prints without adding interactive board pieces', () => {
  const { t } = position(0, 0)
  const c = t.deck[4]!
  const worker = sample(c, 'Worker')
  assert.match(worker, /aria-pressed="true"/)
  assert.match(sample(c), /aria-pressed="false"/)
  assert.doesNotMatch(worker, /data-piece|data-action="move"/)
  assert.match(worker, /data-role="Decoy".*art\/0\.webp/)
  assert.match(worker, /data-role="Worker".*art\/worker-0\.webp/)
})

test('an understudy shows the public act, pays on that side and goes back to being free', () => {
  const { t, s } = position(0, 3)
  const booked = play(t, s, ['standby', 1, 2])
  assert.equal(roleOf(booked, 2), 'Decoy')
  assert.equal(roleOf(booked, 1), 'Worker')
  const paid = position(0, 6)
  const receipt = paid.view().body.split('class="receipt">')[1]!.split('This landing')[0]!
  assert.ok(receipt.includes(image(person(t.deck[2]!), 'Decoy')))
  assert.ok(receipt.includes(image(person(t.deck[1]!), 'Worker')))
  assert.doesNotMatch(receipt, /data-piece/)
  assert.equal(roleOf(paid.s, 2), undefined)
  assert.equal(roleOf(paid.s, 4), 'Decoy')
})
