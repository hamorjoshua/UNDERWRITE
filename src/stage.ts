import type { Table } from './cards.ts'
import { companies } from './companies.ts'
import { bellChange, forecast, recruitment, talentMarks } from './forecast.ts'
import { bears, quote, reserveQuote, type State, type Move } from './game.ts'
import { image, face, detail, nameOf, roleLine, wording, type Role } from './faces.ts'
import { icon, traitIcon } from './icons.ts'
import { landings, trait, person, playStory, restriction, description } from './print.ts'
import { choose, commit, tag, hint, row, zone, type Scene } from './pieces.ts'

export const units = 'The nut'
const dollars = (amount: number) => '$' + amount
export const turn = (s: State) =>
  `Pick ${s.picks + Number(s.stage === 'market')}/12 · Port ${Math.min(4, s.auditsPaid + Number(s.stage !== 'statement'))}/4`
export const rewardLabel = (t: Table, id: number) => `Gaff · Berth ${id + 1} · ${nameOf(t.deck[id]!)}`
export const opening = (t: Table) =>
  `Wired ahead · ${trait(t.audits[0]!)}. ${restriction(t.audits[0]!)} ${nameOf(t.deck[0]!)} is free in the cabin.`
export const ending = (t: Table, s: State) =>
  `The outfit took $${s.payout} of $${t.target}. ${s.defaults.length} pinched, ${s.retired.length} gone for good.`
export function rules() {
  return [
    'The nut is what you owe your backer. Make it by New Orleans. Each pick, recruit one grifter from the grand saloon. Tap a portrait to preview plays and read talents. Gold outlines mark partners, dashed ones mark ringers. Choose View to flip a card.',
    'Then set up a play, book a ringer or have a hook go ashore. A stall draws attention while a hook takes the money. The stall usually needs more nerve than the hook and must share their racket or pose. Tap a free grifter or movable stall to see plays. Moving a stall exposes the old hook.',
    'Every third pick you land at the next port. Read the two wires posted on deck. Anyone who fits the current wire can still work as a hook but cannot stall there. Cover exposed hooks or let them be pinched. New plays lock during repairs. Each covered hook takes their nerve in dollars plus any bonus. The stall earns nothing. Plays stay together unless a talent says otherwise.',
    'Book a free ringer who’s clear of the wire for a threatened play. Match the hook’s racket or pose, or have at least as much nerve. All three lock until payment. The ringer stalls for one landing, then the original play resumes.',
    'A hook without a ringer can go ashore. Collect their nerve in dollars now and lose them for good. Before your main move you may use one fix. Cut a hook loose for $0 to free their stall, or have a free grifter take the fall for someone pinched. They need at least as much nerve as the person they free. Some talents give other ways out.',
  ]
}
export function explain(t: Table, s: State, m: Move): string {
  const n = (id: number) => nameOf(t.deck[id]!)
  switch (m[0]) {
    case 'buy':
      return 'Recruit ' + n(m[1])
    case 'standby':
      return `Book ${n(m[2])} for ${n(m[1])} · $${reserveQuote(t, s, m[1], m[2])} at the landing`
    case 'secure':
      return `${n(m[2])} stalls for ${n(m[1])}`
    case 'cover':
      return `${n(m[2])} now covers ${n(m[1])}`
    case 'bridge':
      return `${n(m[2])} covers ${n(m[1])} for one landing`
    case 'default':
      return `${n(m[1])} is pinched · no more takes until freed`
    case 'release':
      return `Cut ${n(m[1])} loose for $0 · ${n(s.bonds[m[1]]!)} is free`
    case 'settle':
      return `${n(m[1])} goes ashore for good with ${dollars(t.deck[m[1]]!.value)}`
    case 'reissue':
      return n(m[1]) + ' slips the cuffs'
    case 'redeem':
      return `${n(m[2])} takes the fall for ${n(m[1])}`
    case 'salvage':
      return `${n(m[2])} leaves for good to free ${n(m[1])} · $0`
    case 'next':
      return 'Cast off'
    case 'hold':
      return 'Sit tight · no play, ringer or getaway available'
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
    substitutes.size && 'ringers',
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
       <div><span>Wire to ${landings[s.auditsPaid]}</span><b>${traitIcon(risk)} ${trait(risk)}</b></div>
       <div><span>Wire after that</span><b>${later ? traitIcon(later) + ' ' + trait(later) : 'None'}</b></div>
       <div><span>Until landing</span><b>${icon('Bell')}${countdown}</b></div>
       </div>
       <div class="telegram"><span>${description(risk).wire}</span></div>`
    : ''
  const bell = s.auditsPaid + 1
  const totals =
    risk && rows.length
      ? choose(
          selection === 'forecast' ? '' : 'forecast',
          `<span>Port ${bell}</span>
         <span>Covered <strong>$${billNow.covered}</strong></span>
         <span class="${billNow.risk ? 'unsafe' : ''}">At risk <strong>$${billNow.risk}</strong></span>
         <span>Possible <strong>$${billNow.potential}</strong>${icon('Next')}</span>`,
          'forecast' + (selection === 'forecast' ? ' selected' : '')
        )
      : ''
  const stage = {
    market: 'Recruit a grifter',
    pledge: 'Set up a play',
    repair: 'A hook has no stall',
    audit: 'The wire got here first',
    statement: landings[s.auditsPaid - 1] + ' · The take',
  }[s.stage]
  const direction = {
    market: 'Tap a grifter in the grand saloon to preview plays.',
    pledge: 'Tap a grifter to see available moves.',
    repair: 'Cover exposed hooks or let them be pinched.',
    audit: 'Cover exposed hooks. Grifters on the wire lie low.',
    statement: 'The stall drew the crowd. The hook took the money.',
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
      let cord = tag('Play')
      let warning = ''
      if (trouble) {
        const label = backer === null ? 'Exposed' : 'Wired'
        cord = `<span class="broken" aria-hidden="true">${icon('Exposed')}</span><b>${label}</b>`
        const mark = danger && risk ? traitIcon(risk) : icon('Crown')
        const stake = bonus > 0 ? '+$' + bonus + ' bonus' : dollars(base)
        const baseNote = bonus > 0 ? ' Base $' + base + ' · $' + amount + ' total.' : ''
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
        cord = tag(status) + '<b>$' + amount + '</b>' + (bonus > 0 ? hint('+$' + bonus + ' bonus') : '')
      }
      return `<div class="act${trouble ? ' trouble' : ''}">
   ${backer === null ? tag('No stall') : portrait(backer, 'partner' + (danger ? ' barred' : ''))}
   <div class="cord">${cord}</div>
   ${portrait(ward, 'partner')}
   ${sub === undefined ? '' : '<div class="booking">' + tag('Ringer') + portrait(sub, 'strip') + '</div>'}
   ${warning}
   </div>`
    })
    .join('')
  const bill = jobs ? zone('Stall', jobs, tag('Hook')) : ''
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
                '<strong>+$' + payment + '</strong>'
              ) +
              (s.bonds[ward] !== undefined && s.bonds[ward] !== backer
                ? hint(n(backer) + ' stood in for ' + n(ward))
                : '') +
              '<p class="play-story">' + playStory(card(backer), card(ward)) + '</p>' +
              hint('Mark · ' + companies[card(ward).color].mark +
                (payment > card(ward).value ? ' · ' + breakdown(ward, payment) : ''))
          )
          .join('') +
        tag('This landing · ' + dollars(s.statement.reduce((a, p) => a + p.payment, 0))) +
        '</div>'
      : ''
  const free = others('Cabin', s.purse)
  const rooms =
    others('Pinched', s.defaults) + others('Lying low', s.sidelined) + others('Gone for good', s.retired)
  const pick =
    moves.length && s.stage === 'pledge'
      ? tag(s.adjusted ? 'Fix used' : 'One fix available')
      : ''
  const upcoming = s.stage !== 'market' && moves.length > 0 ? others('Still in the grand saloon', s.market) : ''
  const ahead =
    s.stage === 'statement' && risk
      ? '<section class="next-watch">' + tag('Next landing · ' + landings[bell - 1]) + warnings + totals + '</section>'
      : ''
  // Without any pairs yet, let the crew sit alongside the recruits on wide screens.
  const split = offers && !bill && !rooms
  const body =
    (s.stage === 'statement' ? '' : warnings + totals) +
    `<div class="fairground"><section>${playbill}${offers}${receipts}${ahead}${pick}${split ? '' : free}</section><section>${split ? free : bill}${rooms}${upcoming}</section></div>`
  const bells = t.audits.length - s.auditsPaid
  const loss = (id: number) => `$${card(id).value} base × ${bells} ${bells === 1 ? 'landing' : 'landings'} at stake`
  // Preserve the exposed worker in the fixed drawer even when the bill is off screen.
  const close = choose('', 'Close', 'link-btn')
  function breakdown(worker: number, amount: number) {
    const base = card(worker).value
    return amount === base ? dollars(base) : dollars(base) + ' base + $' + (amount - base) + ' bonus'
  }
  function previewList() {
    if (!preview) return ''
    if (!preview.moves.length) return hint('No immediate play or ringer booking for this grifter.')
    const entries = preview.moves.map((m) => {
      if (m[0] !== 'secure' && m[0] !== 'standby') return ''
      const [, worker, decoy] = m
      const booking = m[0] === 'standby'
      const role = booking ? 'Ringer for' : worker === selected ? 'Hook with' : 'Stall for'
      const amount = booking ? reserveQuote(t, s, worker, decoy) : quote(t, s, worker, decoy)
      const other = worker === selected ? decoy : worker
      const note = (threat(decoy) ? n(decoy) + ' fits the wire · ' : '') + breakdown(worker, amount)
      const total = bellChange(t, preview.after, m, billNow)
      return `<li>${image(person(card(other)), other === worker ? 'Worker' : 'Decoy')}<div><b>${role} ${n(other)}</b>
        ${hint(note + (booking ? '' : alerts([worker, decoy])))}</div><span>${total}</span></li>`
    })
    return (
      row(tag('Possible plays · ' + entries.length), tag('Outfit at ' + landings[bell - 1])) +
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
        const action = worker === id ? 'Stall' : 'Hook'
        const amount = quote(t, s, worker, decoy)
        const take = threat(decoy) ? n(decoy) + ' fits the wire · ' + dollars(amount) + ' at risk' : breakdown(worker, amount)
        const exposed = alerts([worker, decoy])
        const note = m[0] === 'bridge' ? ' · both return free' : exposed
        const label = threat(decoy)
          ? 'At risk'
          : m[0] === 'bridge'
            ? 'One landing'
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
          kind('One landing') + explain(t, s, m) + bonus + hint('Original play resumes') + change(),
          'temporary'
        )
      }
      case 'default':
        return commit(
          moves,
          m,
          kind('Pinched') +
            'Let them be pinched · $0' +
            hint(n(id) + ' loses future takes until freed.') +
            change(),
          'warn'
        )
      case 'settle':
      case 'release':
        return commit(
          moves,
          m,
          kind(m[0] === 'settle' ? 'Permanent' : 'Pinched') + explain(t, s, m) + change(),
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
  function sceneText(id: number) {
    if (!card(id)) return ''
    const pair = rows.find(({ ward, backer, sub }) => id === ward || id === (sub ?? backer))
    if (pair && !pair.trouble) {
      return '<p class="story">' + playStory(card(pair.sub ?? pair.backer!), card(pair.ward)) + '</p>'
    }
    const m = person(card(id))
    return `<p class="story"><b>Stall</b> ${roleLine(m, 'Decoy')} <b>Hook</b> ${roleLine(m, 'Worker')}</p>`
  }
  const story = sceneText(selected)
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
      if (threat(context)) gain = hint(n(context) + ' fits the wire.')
      else {
        const booked = s.insurance[selected] !== undefined
        const amount = booked ? reserveQuote(t, s, selected, context) : quote(t, s, selected, context)
        const standIn = booked || s.returning[selected] !== undefined
        gain = hint(
          n(context) + (standIn ? ' stands in' : ' covers') + ' · ' + dollars(amount) + ' at the landing'
        )
      }
    }
    const state = s.defaults.includes(selected)
      ? 'Pinched'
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
      row(tag(landings[bell - 1] + ' · projected take'), close) +
      hint(
        'Covered plays pay at the landing. Possible includes the current value of threatened plays. A new stall can affect the bonus.'
      ) +
      '<ul class="quotes">' +
      rows
        .map(
          ({ ward, trouble, amount }) =>
            `<li><div><b>${n(ward)}</b>${hint(breakdown(ward, amount))}</div>
        <span class="${trouble ? 'unsafe' : ''}">${trouble ? 'At risk' : 'Covered'} · $${amount}</span></li>`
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
