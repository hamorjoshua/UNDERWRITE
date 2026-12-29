import type { Table } from './cards.ts'
import { bellChange, forecast, recruitment, talentMarks } from './forecast.ts'
import { bears, quote, reserveQuote, type State, type Move } from './game.ts'
import { image, face, detail, nameOf, wording, type Role } from './faces.ts'
import { icon, traitIcon } from './icons.ts'
import { trait, person } from './print.ts'
import { choose, commit, tag, hint, row, zone, type Scene } from './pieces.ts'

export const units = 'Crowns'
const crowns = (amount: number) => amount + (amount === 1 ? ' crown' : ' crowns')
export const turn = (s: State) =>
  `Pick ${s.picks + Number(s.stage === 'market')}/12 · Bell ${Math.min(4, s.auditsPaid + Number(s.stage !== 'statement'))}/4`
export const rewardLabel = (t: Table, id: number) => `Position ${id + 1} · ${nameOf(t.deck[id]!)}`
export const opening = (t: Table) =>
  `${trait(t.audits[0]!)} decoys are banned at the first bell. ${nameOf(t.deck[0]!)} is free in the back room.`
export const ending = (t: Table, s: State) =>
  `The crew took ${s.payout} of ${t.target} crowns. ${s.defaults.length} in jail, ${s.retired.length} gone for good.`
export function rules() {
  return [
    'Collect the target in crowns by the fourth bell. Each pick, recruit one thief from the fair. Tap a recruit to preview jobs with the current crew. Gold outlines mark partners and dashed outlines mark understudy bookings. Tap any portrait to read its talent. Choose View to flip the card and see both roles.',
    'Then make a pair, book an understudy or turn in a worker. A decoy usually needs a higher price and either the same coat or the same act as the worker. Tap a free thief or movable decoy to see pairs. Moving a decoy exposes their old partner.',
    'After every third pick the watch bans decoys matching its warning. Cover exposed workers or let them go to jail. New pairs lock during repairs. Once all are covered, each worker earns their price plus any bonus. Pairs stay together unless a talent says otherwise.',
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
    case 'secure':
      return `${n(m[2])} paired with ${n(m[1])}`
    case 'cover':
      return `${n(m[2])} now covers ${n(m[1])}`
    case 'bridge':
      return `${n(m[2])} covers ${n(m[1])} for one bell`
    case 'default':
      return `${n(m[1])} goes to jail · no more income until freed`
    case 'release':
      return `Send ${n(m[1])} to jail for 0 · free ${n(s.bonds[m[1]]!)}`
    case 'settle':
      return `Turn in ${n(m[1])} forever for ${crowns(t.deck[m[1]]!.value)}`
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
export function roleOf(s: State, id: number): Role | undefined {
  // A null bond is an exposed worker, still waiting for a new decoy.
  if (s.bonds[id] !== undefined) return 'Worker'
  if (Object.values(s.bonds).includes(id) || s.reserve.includes(id)) return 'Decoy'
}

export function scene(t: Table, s: State, moves: Move[], selection: string): Scene {
  const card = (id: number) => t.deck[id]!,
    n = (id: number) => nameOf(card(id))
  const selected = selection.startsWith('c') ? Number(selection.slice(1)) : -1
  const risk = moves.length ? t.audits[s.auditsPaid] : undefined,
    later = t.audits[s.auditsPaid + 1]
  const threat = (id: number) => !!risk && bears(card(id), risk)
  const billNow = forecast(t, s)
  const { rows } = billNow
  const offer = moves.find((m) => m[0] === 'buy' && m[1] === selected)
  const preview = offer && recruitment(t, s, offer)
  const marks = (id: number) => talentMarks(card(id), s, moves)
  const gaps = rows.filter((r) => r.backer === null).map((r) => r.ward)
  const focus = gaps.includes(selected) ? selected : gaps[0]
  // The repair drawer keeps its worker even while another card is being inspected.
  const source = focus ?? selected
  const partners = new Set<number>()
  const substitutes = new Set<number>()
  for (const [action, worker, decoy] of preview?.moves ?? moves) {
    if (action !== 'secure' && action !== 'cover' && action !== 'bridge' && action !== 'standby') continue
    const matches = action === 'standby' ? substitutes : partners
    if (worker === source) matches.add(decoy)
    if (decoy === source) matches.add(worker)
  }
  const highlighted = [
    partners.size && (focus !== undefined ? 'cover' : 'partners'),
    substitutes.size && 'bookings',
  ]
    .filter(Boolean)
    .join(' and ')
  const matchHint = highlighted ? hint('Gold outlines show possible ' + highlighted + '.') : ''
  function portrait(id: number, style = 'tile') {
    const watched =
      threat(id) && s.bonds[id] === undefined && !s.defaults.includes(id) && !s.retired.includes(id)
    const watch = watched ? ' watched ' + (risk === card(id).color ? 'watch-coat' : 'watch-act') : ''
    const match = partners.has(id) ? ' match' : substitutes.has(id) ? ' match substitute' : ''
    return choose(
      selected === id ? '' : 'c' + id,
      face(card(id), style + watch, { role: roleOf(s, id), marks: marks(id) }),
      'portrait-btn' + (selected === id ? ' focused' : '') + match
    )
  }
  const rack = (ids: number[]) =>
    '<div class="cast-rack">' + ids.map((id) => portrait(id)).join('') + '</div>'
  const owner = (id: number) => rows.find((r) => r.backer === id)?.ward
  const alerts = (ids: number[]) => {
    const exposed = ids.flatMap((id) => (owner(id) === undefined ? [] : [n(owner(id)!)]))
    return exposed.length ? ' · exposes ' + exposed.join(' and ') : ''
  }
  const remaining = 3 * (s.auditsPaid + 1) - s.picks
  const countdown =
    s.stage === 'audit' ? 'Now' : !remaining ? 'This pick' : remaining === 1 ? '1 pick' : remaining + ' picks'
  const warnings = risk
    ? `<div class="warnings">
       <div><span>Banned</span><b>${traitIcon(risk)} ${trait(risk)} decoys</b></div>
       <div><span>Next ban</span><b>${later ? traitIcon(later) + ' ' + trait(later) : 'None'}</b></div>
       <div><span>Until bell</span><b>${icon('Bell')}${countdown}</b></div>
       </div>`
    : ''
  const bell = s.auditsPaid + 1
  const totals =
    risk && rows.length
      ? choose(
          selection === 'forecast' ? '' : 'forecast',
          `<span>Bell ${bell}</span>
         <span>Covered <strong>${billNow.covered}</strong></span>
         <span class="${billNow.risk ? 'unsafe' : ''}">At risk <strong>${billNow.risk}</strong></span>
         <span>Potential <strong>${billNow.potential}</strong>${icon('Next')}</span>`,
          'forecast' + (selection === 'forecast' ? ' selected' : '')
        )
      : ''
  const stage = {
    market: 'Recruit a thief',
    pledge: 'Give the crew a job',
    repair: 'Cover the gap',
    audit: 'The watch arrives',
    statement: 'Bell ' + s.auditsPaid + ' takings',
  }[s.stage]
  const direction = {
    market: 'Tap a recruit to preview partners and earnings.',
    pledge: 'Tap a thief to see available moves.',
    repair: 'Cover exposed workers or let them go to jail.',
    audit: 'Banned decoys sit out. Cover exposed workers to get paid.',
    statement: 'Each payment shows the decoy who worked.',
  }[s.stage]
  const playbill =
    moves.length === 0
      ? ''
      : `<div class="bill-head"><h2>${stage}</h2>${direction ? hint(direction) : ''}</div>`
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
    .map(({ ward, backer, sub, danger, trouble, base, amount, bonus }) => {
      let cord = tag('Paired')
      let warning = ''
      if (trouble) {
        const label = backer === null ? 'Exposed' : 'Banned'
        cord = `<span class="broken" aria-hidden="true">${icon('Exposed')}</span><b>${label}</b>`
        const mark = danger && risk ? traitIcon(risk) : icon('Crown')
        const stake = bonus > 0 ? '+' + bonus + ' bonus' : crowns(base)
        const baseNote = bonus > 0 ? ' Base ' + base + ' · ' + amount + ' total.' : ''
        warning = `<div class="risk">${mark}<span>${n(ward)} needs cover. <b>${stake} at risk.</b>${baseNote}</span></div>`
      } else if (risk) {
        const status =
          sub !== undefined
            ? 'Booked'
            : s.emergency.includes(ward)
              ? 'Once'
              : s.returning[ward] !== undefined
                ? 'Stand-in'
                : s.locked.includes(ward)
                  ? 'Locked'
                  : 'Take'
        cord = tag(status) + '<b>' + amount + '</b>' + (bonus > 0 ? hint('+' + bonus + ' bonus') : '')
      }
      return `<div class="act${trouble ? ' trouble' : ''}">
   ${backer === null ? tag('No decoy') : portrait(backer, 'partner' + (danger ? ' barred' : ''))}
   <div class="cord">${cord}</div>
   ${portrait(ward, 'partner')}
   ${sub === undefined ? '' : '<div class="booking">' + tag('Understudy') + portrait(sub, 'strip') + '</div>'}
   ${warning}
   </div>`
    })
    .join('')
  const bill = jobs ? zone('Decoy', jobs, tag('Worker')) : ''
  const others = (label: string, ids: number[]) => (ids.length ? zone(label, rack(ids)) : '')
  const receipts =
    s.stage === 'statement'
      ? '<div class="receipt">' +
        s.statement
          .map(
            ({ ward, backer, payment }) =>
              row(
                face(card(backer), 'strip', { role: 'Decoy', track: false }),
                '<b role="img" aria-label="paid for">' + icon('Payment') + '</b>',
                face(card(ward), 'strip', { role: 'Worker', track: false }),
                '<strong>+' + payment + '</strong>'
              ) +
              (s.bonds[ward] !== undefined && s.bonds[ward] !== backer
                ? hint(n(backer) + ' stood in for ' + n(ward))
                : '') +
              (payment > card(ward).value ? hint(n(ward) + ' · ' + breakdown(ward, payment)) : '')
          )
          .join('') +
        tag('This bell · ' + crowns(s.statement.reduce((a, p) => a + p.payment, 0))) +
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
  const ahead =
    s.stage === 'statement' && risk
      ? '<section class="next-watch">' + tag('Coming up · Bell ' + bell) + warnings + totals + '</section>'
      : ''
  // Without any pairs yet, let the crew sit alongside the recruits on wide screens.
  const split = offers && !bill && !rooms
  const body =
    (s.stage === 'statement' ? '' : warnings + totals) +
    `<div class="fairground"><section>${playbill}${offers}${receipts}${ahead}${pick}${split ? '' : free}</section><section>${split ? free : bill}${rooms}${upcoming}</section></div>`
  const bells = t.audits.length - s.auditsPaid
  const loss = (id: number) => `${card(id).value} base × ${bells} ${bells === 1 ? 'bell' : 'bells'} at stake`
  // Preserve the exposed worker in the fixed drawer even when the bill is off screen.
  const close = choose('', 'Close', 'link-btn')
  function breakdown(worker: number, amount: number) {
    const base = card(worker).value
    return amount === base ? crowns(base) : base + ' base + ' + (amount - base) + ' bonus'
  }
  function previewList() {
    if (!preview) return ''
    if (!preview.moves.length) return hint('No immediate pair or booking with this thief.')
    const entries = preview.moves.map((m) => {
      if (m[0] !== 'secure' && m[0] !== 'standby') return ''
      const [, worker, decoy] = m
      const booking = m[0] === 'standby'
      const role = booking ? 'Understudy for' : worker === selected ? 'Worker with' : 'Decoy for'
      const amount = booking ? reserveQuote(t, s, worker, decoy) : quote(t, s, worker, decoy)
      const other = worker === selected ? decoy : worker
      const note = (threat(decoy) ? n(decoy) + ' banned · ' : '') + breakdown(worker, amount)
      const total = bellChange(t, preview.after, m, billNow)
      return `<li>${image(person(card(other)), other === worker ? 'Worker' : 'Decoy')}<div><b>${role} ${n(other)}</b>
        ${hint(note + (booking ? '' : alerts([worker, decoy])))}</div><span>${total}</span></li>`
    })
    return (
      row(tag('Possible jobs · ' + entries.length), tag('Crew at bell ' + bell)) +
      '<ul class="quotes">' +
      entries.join('') +
      '</ul>'
    )
  }
  function choice(m: Move, id: number) {
    const kind = (label: string) => '<span class="term">' + label + '</span>'
    const change = () => '<span class="change">' + bellChange(t, s, m, billNow) + '</span>'
    switch (m[0]) {
      case 'secure':
      case 'cover':
      case 'bridge': {
        const [, worker, decoy] = m
        const other = worker === id ? decoy : worker
        const action = worker === id ? 'Decoy' : 'Worker'
        const amount = quote(t, s, worker, decoy)
        const take = threat(decoy) ? n(decoy) + ' banned · ' + amount + ' at risk' : breakdown(worker, amount)
        const exposed = alerts([worker, decoy])
        const note = m[0] === 'bridge' ? ' · both return free' : exposed
        const label = threat(decoy)
          ? 'At risk'
          : m[0] === 'bridge'
            ? 'One bell'
            : exposed
              ? 'Moves cover'
              : 'Covered'
        const cls = threat(decoy) || exposed ? 'threatened' : m[0] === 'bridge' ? 'temporary' : 'covered'
        return commit(
          moves,
          m,
          kind(label) + `${action} · ${n(other)}${hint(take + note)}${change()}`,
          cls
        )
      }
      case 'standby': {
        const amount = reserveQuote(t, s, m[1], m[2])
        const bonus = amount > card(m[1]).value ? hint(breakdown(m[1], amount)) : ''
        return commit(
          moves,
          m,
          kind('One bell') + explain(t, s, m) + bonus + hint('Original pair returns') + change(),
          'temporary'
        )
      }
      case 'default':
        return commit(
          moves,
          m,
          kind('Jail') +
            'Allow arrest · 0 crowns' +
            hint(n(id) + ' loses future takes until freed.') +
            change(),
          'warn'
        )
      case 'settle':
      case 'release':
        return commit(
          moves,
          m,
          kind(m[0] === 'settle' ? 'Permanent' : 'Jail') + explain(t, s, m) + change(),
          'warn'
        )
      case 'salvage':
      case 'redeem':
        return commit(moves, m, kind(m[0] === 'salvage' ? 'Permanent' : 'Trade') + explain(t, s, m), 'warn')
      default:
        return commit(moves, m, explain(t, s, m))
    }
  }
  let dock = ''
  const selectedCard = selected >= 0 && card(selected) ? detail(card(selected), roleOf(s, selected), true) : ''
  const story =
    selected >= 0 && card(selected) ? '<p class="story">' + person(card(selected)).story + '</p>' : ''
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
    const inspecting =
      selected >= 0 ? row(selectedCard, close) + wording(card(selected), marks(selected)) : ''
    dock = `<div class="gap-title">${detail(card(focus), 'Worker')}${tag(loss(focus))}</div>${tabs}${inspecting}${matchHint}<div class="intervene">${options}</div>`
  } else if (offer) {
    const recruit = commit(moves, offer, 'Recruit<span class="live"> ' + n(selected) + '</span>')
    dock =
      '<div class="recruit-choice">' +
      selectedCard +
      recruit +
      close +
      '</div>' +
      wording(card(selected), marks(selected)) +
      story +
      previewList()
  } else if (selected >= 0 && card(selected)) {
    const actions = moves.filter((m) => m[1] === selected || m[2] === selected)
    const context =
      s.bonds[selected] !== undefined && s.bonds[selected] !== null
        ? (s.insurance[selected] ?? s.bonds[selected])
        : null
    let gain = ''
    if (risk && context != null) {
      if (threat(context)) gain = hint(n(context) + ' is banned at the bell.')
      else {
        const booked = s.insurance[selected] !== undefined
        const amount = booked ? reserveQuote(t, s, selected, context) : quote(t, s, selected, context)
        const standIn = booked || s.returning[selected] !== undefined
        gain = hint(
          n(context) + (standIn ? ' stands in' : ' covers') + ' · ' + crowns(amount) + ' at the bell'
        )
      }
    }
    const state = s.defaults.includes(selected)
      ? 'In jail'
      : s.retired.includes(selected)
        ? 'Gone for good'
        : s.bonds[selected] !== undefined
          ? loss(selected)
          : ''
    dock =
      row(selectedCard, close) +
      wording(card(selected), marks(selected)) +
      gain +
      (state ? hint(state) : '') +
      matchHint +
      '<div class="intervene">' +
      actions
        .sort((a, b) => Number(b[0] === 'standby') - Number(a[0] === 'standby'))
        .map((m) => choice(m, selected))
        .join('') +
      '</div>'
  }
  if (totals && selection === 'forecast') {
    dock =
      row(tag('Bell ' + bell + ' · projected crowns'), close) +
      hint(
        'Covered pairs pay at the bell. Potential includes the current value of threatened pairs. A new decoy can change the bonus.'
      ) +
      '<ul class="quotes">' +
      rows
        .map(
          ({ ward, trouble, amount }) =>
            `<li><div><b>${n(ward)}</b>${hint(breakdown(ward, amount))}</div>
        <span class="${trouble ? 'unsafe' : ''}">${trouble ? 'At risk' : 'Covered'} · ${amount}</span></li>`
        )
        .join('') +
      '</ul>'
  }
  if (!offer && dock) dock += story
  for (const m of moves) if (m[0] === 'next' || m[0] === 'hold') dock += commit(moves, m, explain(t, s, m))
  return { body, dock }
}

export function history(t: Table, s: State, m: Move) {
  const id = m[1]
  const role = m[0] === 'secure' ? 'Worker' : id !== undefined ? roleOf(s, id) : undefined
  return (
    '<div class="history-entry">' +
    (id === undefined ? '' : image(person(t.deck[id]!), role)) +
    '<span>' +
    explain(t, s, m) +
    '</span></div>'
  )
}
