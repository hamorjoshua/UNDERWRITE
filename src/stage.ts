import type { Table } from './cards.ts'
import { bears, bonds, quote, reserveQuote, type State, type Move } from './game.ts'
import { image, face, detail, nameOf, wording } from './faces.ts'
import { trait, person } from './print.ts'
import { choose, commit, tag, hint, row, zone, type Scene } from './pieces.ts'

export const units = 'Crowns'
export const turn = (s: State) =>
  `Pick ${s.picks + Number(s.stage === 'market')}/12 · Bell ${Math.min(4, s.auditsPaid + Number(s.stage !== 'statement'))}/4`
export const rewardLabel = (t: Table, id: number) => `Position ${id + 1} · ${nameOf(t.deck[id]!)}`
export const opening = (t: Table) =>
  `The first watch bars ${trait(t.audits[0]!)} decoys. ${nameOf(t.deck[0]!)} is free in the back room.`
export const ending = (t: Table, s: State) =>
  `The crew took ${s.payout} of ${t.target} crowns. ${s.defaults.length} in jail, ${s.retired.length} gone for good.`
export function rules() {
  return [
    'Collect the target in crowns by the fourth bell. Each pick, recruit one thief from the fair. Tap any portrait to read its talent.',
    'Then make a pair, book an understudy or turn in a worker. A decoy usually needs a higher price and either the same coat or the same act as the worker. Tap a free thief or movable decoy to see pairs. Moving a decoy exposes their old partner.',
    'After every third pick the watch bars decoys matching its warning. Cover exposed workers or let them go to jail. New pairs lock during repairs. Once all are covered, each worker earns their price plus any bonus. Pairs stay together unless a talent says otherwise.',
    'Book a free, safe understudy for a threatened pair. Match the worker’s coat or act, or meet their price. All three lock until payment. The understudy works as decoy this bell only, then the original pair returns.',
    'Turn in an unbooked worker to collect their price now and lose them forever. Before your main action you may make one adjustment. Send a worker to jail for nothing to free their decoy, or trade a free thief worth at least a prisoner’s price to get them back. Some talents give other ways out.',
  ]
}
export function explain(t: Table, s: State, m: Move): string {
  const n = (id: number) => nameOf(t.deck[id]!)
  switch (m[0]) {
    case 'buy':
      return 'Recruit ' + n(m[1])
    case 'standby':
      return `Book ${n(m[2])} for ${n(m[1])} · ${reserveQuote(t, s, m[1], m[2])} at the bell`
    case 'cover':
    case 'secure':
    case 'bridge':
      return `${n(m[2])} covers ${n(m[1])}${m[0] === 'bridge' ? ' for one bell' : ''}`
    case 'default':
      return `${n(m[1])} goes to jail · no more income until freed`
    case 'release':
      return `Send ${n(m[1])} to jail for 0 · free ${n(s.bonds[m[1]]!)}`
    case 'settle':
      return `Turn in ${n(m[1])} forever for ${t.deck[m[1]]!.value} crowns`
    case 'reissue':
      return n(m[1]) + ' slips the lock'
    case 'redeem':
      return `Free ${n(m[1])} · jail ${n(m[2])}`
    case 'salvage':
      return `Free ${n(m[1])} · retire ${n(m[2])} forever for 0`
    case 'next':
      return 'Return to the fair'
    case 'hold':
      return 'Close the pick · no pair, booking or bounty available'
    case 'reserve':
    case 'pass':
      return 'Close the pick'
  }
}
export function scene(t: Table, s: State, moves: Move[], selection: string): Scene {
  const card = (id: number) => t.deck[id]!,
    n = (id: number) => nameOf(card(id))
  const selected = selection.startsWith('c') ? Number(selection.slice(1)) : -1
  const portrait = (id: number, style = 'tile') =>
    choose(
      selected === id ? '' : 'c' + id,
      face(card(id), style),
      'portrait-btn' + (selected === id ? ' focused' : '')
    )
  const rack = (ids: number[]) =>
    '<div class="cast-rack">' + ids.map((id) => portrait(id)).join('') + '</div>'
  const risk = t.audits[s.auditsPaid],
    later = t.audits[s.auditsPaid + 1]
  const threat = (id: number) => !!risk && bears(card(id), risk)
  const rows = bonds(s)
  const gaps = rows.filter((r) => r.backer === null).map((r) => r.ward)
  const owner = (id: number) => rows.find((r) => r.backer === id)?.ward
  const alerts = (ids: number[]) => {
    const exposed = ids.flatMap((id) => (owner(id) === undefined ? [] : [n(owner(id)!)]))
    return exposed.length ? ' · exposes ' + exposed.join(' and ') : ''
  }
  const remaining = 3 * (s.auditsPaid + 1) - s.picks
  const countdown =
    s.stage === 'audit' ? 'Now' : !remaining ? 'This pick' : remaining === 1 ? '1 pick' : remaining + ' picks'
  const warnings = risk
    ? `<div class="warnings"><div>${tag('Watch bars')}<b>${trait(risk)} decoys</b></div><div>${tag('Next watch')}<b>${later ? trait(later) : 'Last bell'}</b></div><div>${tag('Until bell')}<b>${countdown}</b></div></div>`
    : ''
  const stage = {
    market: 'Recruit a thief',
    pledge: 'Give the crew a job',
    repair: 'Cover the gap',
    audit: 'The watch arrives',
    statement: 'The takings',
  }[s.stage]
  const direction = {
    market: 'Choose a recruit, then put the crew to work.',
    pledge: 'Tap a thief to pair up, book an understudy or take a bounty.',
    repair: 'Cover each exposed worker or lose them to jail.',
    audit: 'Warned decoys sit out. Cover exposed workers to get paid.',
    statement: 'Each worker earned their take with the decoy shown.',
  }[s.stage]
  const playbill =
    moves.length === 0 ? '' : `<div class="bill-head"><h2>${stage}</h2>${hint(direction)}</div>`
  const offers =
    s.stage === 'market'
      ? '<div class="cast-rack">' +
        s.market
          .map((id) => {
            const move = moves.find((m) => m[0] === 'buy' && m[1] === id)!
            return `<div>${portrait(id)}${commit(moves, move, 'Recruit')}</div>`
          })
          .join('') +
        '</div>'
      : ''
  const jobs = rows
    .map(({ ward, backer }) => {
      const sub = s.insurance[ward]
      const danger = backer !== null && threat(backer)
      const actual = sub ?? backer
      const amount =
        actual === null ? 0 : sub === undefined ? quote(t, s, ward, actual) : reserveQuote(t, s, ward, actual)
      const bonus = amount - card(ward).value
      const status =
        backer === null
          ? 'Exposed'
          : sub !== undefined
            ? 'Booked'
            : danger
              ? 'Barred'
              : s.emergency.includes(ward)
                ? 'Once'
                : s.returning[ward] !== undefined
                  ? 'Stand-in'
                  : s.locked.includes(ward)
                    ? 'Locked'
                    : 'Take'
      return `<div class="act${(danger && sub === undefined) || backer === null ? ' trouble' : ''}">
   ${backer === null ? tag('No decoy') : portrait(backer, 'partner' + (danger ? ' barred' : ''))}
   <div class="cord">${tag(status)}<b>${backer === null || (danger && sub === undefined) ? '?' : amount}</b>${bonus > 0 ? hint('+' + bonus + ' bonus') : ''}</div>
   ${portrait(ward, 'partner')}
   ${sub === undefined ? '' : '<div class="booking">' + tag('Understudy') + portrait(sub, 'strip') + '</div>'}
   </div>`
    })
    .join('')
  const bill = jobs ? zone('Decoy', jobs, tag('Worker')) : ''
  const others = (label: string, ids: number[]) => (ids.length ? zone(label, rack(ids)) : '')
  const receipts =
    s.stage === 'statement'
      ? '<div class="receipt">' +
        s.statement
          .map(({ ward, backer, payment }) =>
            row(
              face(card(backer), 'strip', false),
              '<b>→</b>',
              face(card(ward), 'strip', false),
              '<strong>+' + payment + '</strong>'
            )
          )
          .join('') +
        tag('This bell · ' + s.statement.reduce((a, p) => a + p.payment, 0) + ' crowns') +
        '</div>'
      : ''
  const free = others('Back room', s.purse)
  const rooms =
    others('In jail', s.defaults) + others('Sitting out', s.sidelined) + others('Gone for good', s.retired)
  const pick =
    moves.length && s.stage === 'pledge'
      ? tag(s.adjusted ? 'Adjustment used' : 'One adjustment available')
      : ''
  const upcoming = s.stage !== 'market' && moves.length > 0 ? others('Still at the fair', s.market) : ''
  const body =
    warnings +
    `<div class="fairground"><section>${playbill}${offers}${receipts}${pick}${free}</section><section>${bill}${rooms}${upcoming}</section></div>`
  const loss = (id: number) => `${card(id).value} base × ${t.audits.length - s.auditsPaid} bells at stake`
  // Preserve the exposed worker in the fixed drawer even when the bill is off screen.
  const focus = gaps.includes(selected) ? selected : gaps[0]
  const close = choose('', 'Close', 'link-btn')
  function choice(m: Move, id: number) {
    switch (m[0]) {
      case 'secure':
      case 'cover':
      case 'bridge': {
        const [, worker, decoy] = m
        const other = worker === id ? decoy : worker
        const action = m[0] === 'bridge' ? 'One bell · both return free' : worker === id ? 'Decoy' : 'Worker'
        const take = threat(decoy) ? 'barred at bell' : quote(t, s, worker, decoy) + ' crowns'
        return commit(moves, m, `${action} · ${n(other)}${hint(take + alerts([worker, decoy]))}`)
      }
      case 'standby':
        return commit(moves, m, explain(t, s, m) + hint('Original pair returns after payment'), 'secondary')
      case 'default':
        return commit(
          moves,
          m,
          'Allow arrest · 0 crowns' + hint(n(id) + ' loses future takes until freed.'),
          'warn'
        )
      case 'settle':
      case 'release':
      case 'salvage':
      case 'redeem':
        return commit(moves, m, explain(t, s, m), 'warn')
      default:
        return commit(moves, m, explain(t, s, m))
    }
  }
  let dock = ''
  if (focus !== undefined) {
    const tabs =
      gaps.length > 1
        ? '<div class="options">' +
          gaps.map((id) => choose('c' + id, n(id), focus === id ? 'selected' : 'soft')).join('') +
          '</div>'
        : ''
    const options = moves
      .filter((m) => m[1] === focus)
      .map((m) => choice(m, focus))
      .join('')
    const inspecting = selected >= 0 ? row(detail(card(selected)), close) + wording(card(selected)) : ''
    dock = `<div class="gap-title">${detail(card(focus))}${tag(loss(focus))}</div>${tabs}${inspecting}<div class="intervene">${options}</div>`
  } else if (selected >= 0 && card(selected)) {
    const actions = moves.filter((m) => m[1] === selected || m[2] === selected)
    const context =
      s.bonds[selected] !== undefined && s.bonds[selected] !== null
        ? (s.insurance[selected] ?? s.bonds[selected])
        : null
    const gain =
      context != null && !threat(context)
        ? hint(n(context) + ' covers · ' + quote(t, s, selected, context) + ' crowns at the next bell')
        : ''
    const state = s.defaults.includes(selected)
      ? 'In jail'
      : s.retired.includes(selected)
        ? 'Gone for good'
        : s.bonds[selected] !== undefined
          ? loss(selected)
          : ''
    dock =
      row(detail(card(selected)), close) +
      wording(card(selected)) +
      gain +
      (state ? hint(state) : '') +
      '<div class="intervene">' +
      actions.map((m) => choice(m, selected)).join('') +
      '</div>'
  }
  for (const m of moves) if (m[0] === 'next' || m[0] === 'hold') dock += commit(moves, m, explain(t, s, m))
  return { body, dock }
}

export function history(t: Table, s: State, m: Move) {
  const id = m[1]
  return (
    '<div class="history-entry">' +
    (id === undefined ? '' : image(person(t.deck[id]!))) +
    '<span>' +
    explain(t, s, m) +
    '</span></div>'
  )
}
