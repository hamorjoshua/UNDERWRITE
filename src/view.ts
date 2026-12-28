import { icon } from './icons.ts'
import { bears, bonds, quote, reserveQuote, type State, type Move } from './game.ts'
import type { Table } from './cards.ts'
import {
  choose,
  commit,
  full,
  serial,
  two,
  stamp,
  zone,
  hint,
  tag,
  row,
  face,
  wording,
  type Scene,
} from './pieces.ts'
export const title = 'Underwrite'
export const units = 'Payout'
const classic = [
  'Reach the payout target by the fourth audit. A ward pays its printed value at each audit where it has cover. Previous payouts are safe.',
  'Take one market card per pick. The market refills while the source lasts. Pledge a ward under a higher guarantor with a common color or emblem, or close the pick. One card can only hold one job at a time.',
  'Once before securing, you may release a pair, sending the ward to default. Or redeem a default with a free card worth at least as much. That payment replaces it in default.',
  'A guarantor can become a ward or back a different card. Protect the new pledge. Cover every exposed ward or accept default. Moving a backer exposes its old ward. Each repair locks the new pair for this chain.',
  'After picks 3, 6, 9 and 12, set aside guarantors bearing the announced trait. Free cards bearing it also cannot help. Start a fresh repair chain. All covered wards pay, then sidelined cards return to the purse.',
  'In Deal 01 try Gold Moon 9 as a guarantor for Red Moon 6. Red wards still pay in the Red audit.',
]
export function turn(s: State) {
  return 'Pick ' + two(Math.min(12, s.picks + Number(s.stage === 'market'))) + ' / 12'
}
export function opening(t: Table) {
  return 'First audits · ' + t.audits.slice(0, 2).join(' then ')
}
export function ending(t: Table, s: State) {
  return 'You collected ' + s.payout + ' of ' + t.target + ' after ' + s.auditsPaid + ' audits.'
}
export function explain(t: Table, _s: State, m: Move): string {
  const card = (id: number) => full(t.deck[id]!)
  switch (m[0]) {
    case 'hold':
      return 'No available contract · close without payment'
    case 'standby':
      return (
        'Reserve ' +
        card(m[2]) +
        ' for ' +
        card(m[1]) +
        ' at the next audit' +
        (t.edition === 4 ? '. ' + card(_s.bonds[m[1]]!) + ' resumes after payment.' : '')
      )
    case 'bridge':
      return 'Shelter ' + card(m[1]) + ' with ' + card(m[2]) + ' for this audit only'
    case 'reissue':
      return 'Return ' + card(m[1]) + ' from default to the purse'
    case 'reserve':
      return 'Reserve ' + card(m[1]) + ' until the audit'
    case 'settle':
      return 'Settle ' + card(m[1]) + ' for ' + t.deck[m[1]]!.value + ' and free its backer'
    case 'buy':
      return 'Acquire ' + card(m[1])
    case 'pass':
      return 'Close this pick without a new pledge'
    case 'next':
      return 'Return to market'
    case 'release':
      return 'Default ' + card(m[1]) + ' and release its backer'
    case 'secure':
    case 'cover':
      return card(m[2]) + ' backs ' + card(m[1])
    case 'default':
      return 'Send ' + card(m[1]) + ' to default'
    case 'redeem':
    case 'salvage':
      return (m[0] === 'redeem' ? 'Pay ' : 'Retire ') + card(m[2]) + ' for ' + card(m[1])
  }
}
export function rewardLabel(t: Table, id: number) {
  return full(t.deck[id]!)
}
export function rules(t: Table) {
  if (!t.live) return classic
  return [
    'Tap a market card to read it, then acquire it. Select a free card or existing guarantor to make it a ward. Tap a highlighted higher card of matching color or emblem to back it. Inscriptions change the terms.',
    'Every third purchase brings an audit. Backers bearing the named trait are sidelined, including potential replacements. Covered wards still pay even if they bear the trait. The next two risks are public.',
    'Moving either guarantor exposes its old ward. Tap a gap to repair that row, then choose a highlighted backer. A repaired pair is locked for this chain. A new chain starts at the audit.',
    t.edition === 4
      ? 'Reserve before the audit to keep a threatened guarantee. Choose a free substitute that survives the embargo and either matches the ward’s color or emblem, or is worth at least as much. The pledge and substitute lock until payment. A pick with no available contract can close for zero.'
      : t.revised
        ? 'Reserve a higher free card for a ward whose backer will sit out. It must survive the next audit. No matching trait is needed. The bond locks until the reserve steps in. After the payout both return to the purse. A pick with no contract can close for zero.'
        : 'Instead of a new pledge, commit a free card as a reserve. It can cover any lower ward during the audit unless banned. Emergency pairs return to the purse after payment. Each safe unused reserve earns 2 if a pledge survives.',
    'Or settle a covered ward early for face value. It retires and its backer returns to the purse. Default pays nothing. To redeem a default, select it and offer an eligible replacement.',
    ...(t.edition === 4
      ? [
          'The substitute backs the ward for this payment. It then returns to the purse and the original backer resumes the guarantee. The statement records who actually backed each payment. An unused reserve earns nothing.',
        ]
      : []),
    ...(t.edition === 3 || t.edition === 4
      ? [
          'Reissue returns its own card from default once as an adjustment. Shelter can cover a lower ward across traits from the purse for one audit. Both cards return to the purse. A banned card still sits out.',
        ]
      : []),
    'Once before the pledge, you may release a backer by defaulting its ward, redeem a default or use Salvage. Collect the target by the fourth audit.',
  ]
}
function cost(t: Table, s: State, id: number) {
  const c = t.deck[id]!,
    left = 4 - s.auditsPaid
  return (
    'Default loses the ward until redemption. Forfeit up to ' +
    c.value * left +
    ' in base payments (' +
    c.value +
    ' × ' +
    left +
    ').'
  )
}
export function scene(t: Table, s: State, moves: Move[], selection: string): Scene {
  const risk = t.audits[s.auditsPaid],
    later = t.audits[s.auditsPaid + 1]
  const rows = bonds(s),
    gaps = rows.filter((r) => r.backer === null)
  const ended = !moves.length
  const selected = selection === 'clear' ? -1 : selection ? Number(selection.slice(1)) : undefined
  const id = gaps.length ? (gaps.find((g) => g.ward === selected) ?? gaps[0]!).ward : selected
  const chosen = id === undefined ? undefined : t.deck[id]
  const find = (op: Move[0], a = id, b?: number) =>
    moves.find((m) => m[0] === op && m[1] === a && (b === undefined || m[2] === b))
  const source = (i: number) => rows.find((r) => r.backer === i)
  function card(i: number) {
    const c = t.deck[i]!
    const cover = find('cover', id, i) ?? find('secure', id, i)
    const swap = find(selection.startsWith('s') ? 'salvage' : 'redeem', id, i)
    const link = id === undefined ? undefined : (cover ?? swap)
    const warning =
      source(i) && cover
        ? '<span class="tiny-cost">Exposes ' + t.deck[source(i)!.ward]!.value + '</span>'
        : ''
    const skin = 'card-button ' + (id === i ? 'selected-card' : '')
    if (!link) return choose(id === i && selection ? 'clear' : 'c' + i, face(c), skin)
    const preview = cover
      ? '<span class="tiny-cost">' +
        (risk && s.stage !== 'audit' && bears(c, risk) ? 'At risk' : 'Back ' + t.deck[id!]!.value) +
        '</span>'
      : '<span class="tiny-cost">Pay</span>'
    return commit(moves, link, face(c) + preview + warning, skin + ' eligible')
  }
  const sheet = (name: string, ids: number[], css = '') =>
    ids.length
      ? zone(
          name,
          '<div class="rack ' + css + '">' + ids.map(card).join('') + '</div>',
          hint(String(ids.length))
        )
      : ''
  const atRisk = t.edition === 4 ? [...new Set(moves.flatMap((m) => (m[0] === 'standby' ? [m[1]] : [])))] : []
  const riskStrip = risk
    ? '<div class="risk-strip">' +
      tag('Audit ' + (s.auditsPaid + 1) + ' · Pick ' + (s.auditsPaid * 3 + 3)) +
      stamp(risk) +
      hint(later ? 'Then ' + later : 'Last audit') +
      '</div>'
    : ''
  const paid =
    s.stage === 'statement'
      ? '<div class="statement">' +
        row(
          tag('Statement ' + s.auditsPaid + ' · ' + t.audits[s.auditsPaid - 1]),
          '<b>+' + (s.premium + s.statement.reduce((n, r) => n + r.payment, 0)) + '</b>'
        ) +
        s.statement
          .map((p) => {
            const original = s.bonds[p.ward]
            const reinstated = t.edition === 4 && original != null && original !== p.backer
            return row(
              '<span>' +
                full(t.deck[p.ward]!) +
                (reinstated
                  ? hint(
                      'Reserve ' +
                        serial(t.deck[p.backer]!) +
                        ' paid · ' +
                        serial(t.deck[original]!) +
                        ' resumes'
                    )
                  : '') +
                '</span>',
              '<strong>+' + p.payment + '</strong>'
            )
          })
          .join('') +
        (s.premium ? row('Unused reserves', '+' + s.premium) : '') +
        '</div>'
      : ''
  const ledger = zone(
    'Book of guarantees',
    rows
      .map(({ ward, backer }) => {
        const sub = s.insurance[ward]
        const vulnerable = sub === undefined && backer !== null && risk && bears(t.deck[backer]!, risk)
        const payment =
          backer === null
            ? 0
            : risk
              ? sub === undefined
                ? quote(t, s, ward, backer)
                : reserveQuote(t, s, ward, sub)
              : (s.statement.find((p) => p.ward === ward)?.payment ?? 0)
        return (
          '<div class="bond ' +
          (vulnerable ? 'vulnerable' : '') +
          '">' +
          (backer === null ? choose('c' + ward, 'Repair<br>' + t.deck[ward]!.value, 'gap') : card(backer)) +
          '<div class="link">' +
          tag(
            backer === null
              ? 'Exposed'
              : sub !== undefined
                ? 'Reserve ' + serial(t.deck[sub]!)
                : vulnerable
                  ? 'Sits out'
                  : s.locked.includes(ward)
                    ? 'Locked'
                    : 'Backs'
          ) +
          '<i></i><strong>' +
          (backer === null ? '—' : '+' + payment) +
          '</strong>' +
          (atRisk.includes(ward) ? choose('c' + ward, 'Reserve', 'protect') : '') +
          (s.returning[ward] !== undefined ? hint(serial(t.deck[s.returning[ward]!]!) + ' resumes') : '') +
          '</div>' +
          card(ward) +
          '</div>'
        )
      })
      .join('') || hint('Put a ward under cover to collect.'),
    hint('Backer <span role="img" aria-label="covers">' + icon('Payment') + '</span> Ward')
  )
  const free = sheet('Free in the purse', s.purse)
  const market = sheet('Market', s.market, 'market')
  const pending = sheet('Reserved', s.reserve) + sheet('Sidelined', s.sidelined)
  const files = sheet('In default', s.defaults) + sheet('Retired', s.retired)
  const message = {
    market: 'Choose a card to acquire',
    pledge: t.revised ? 'Pledge, protect or settle' : 'Choose a ward, reserve or settlement',
    audit: 'Repair the audit gaps',
    repair: 'Cover the exposed wards',
    statement: 'Payments collected',
  }[s.stage]
  const prompt = '<div class="ledger-title">' + tag('Mutual assurance') + '<h2>' + message + '</h2></div>'
  const body =
    riskStrip +
    paid +
    (ended ? '' : prompt) +
    '<div class="book-layout"><div>' +
    (s.stage === 'market' ? market : '') +
    free +
    pending +
    '</div><div>' +
    ledger +
    files +
    (s.stage !== 'market' ? market : '') +
    '</div></div>'
  let dock = ''
  const action = (op: Move[0], text: string, cls = 'primary') => {
    const move = find(op)
    return move ? commit(moves, move, text, cls) : ''
  }
  // Repairs stay in the fixed footer even when the actual row is off screen.
  // The inset card is a reference, not another tracked piece.
  if (gaps.length && chosen && id !== undefined && !ended) {
    const switches =
      gaps.length > 1
        ? '<div class="ward-tabs">' +
          gaps
            .map(({ ward }) =>
              choose(
                'c' + ward,
                serial(t.deck[ward]!) + ' · ' + t.deck[ward]!.value,
                ward === id ? 'selected' : 'soft'
              )
            )
            .join('') +
          '</div>'
        : ''
    const choices = moves.flatMap((m) => {
      if ((m[0] !== 'cover' && m[0] !== 'bridge') || m[1] !== id) return []
      const sub = t.deck[m[2]]!,
        prior = source(m[2])
      const exposure =
        m[0] === 'bridge'
          ? 'Shelter · one audit'
          : prior
            ? 'Opens ' + serial(t.deck[prior.ward]!)
            : s.reserve.includes(sub.id)
              ? 'One audit'
              : 'Free'
      const result =
        s.stage !== 'audit' && risk && bears(sub, risk) ? 'At risk' : '+' + quote(t, s, id, sub.id)
      return [commit(moves, m, full(sub) + hint(exposure + ' · ' + result), 'soft')]
    })
    const payments = 4 - s.auditsPaid
    const lose = action(
      'default',
      'Default · lose ward' +
        hint('Forfeit up to ' + payments * chosen.value + ' base (' + chosen.value + ' × ' + payments + ')'),
      'warn'
    )
    const covers = choices.length
      ? '<div class="cover-list">' + choices.join('') + '</div>'
      : hint('No eligible backer. Default to continue.')
    dock =
      '<div class="rescue">' +
      switches +
      '<div class="at-risk">' +
      face(chosen, false, false) +
      '<div>' +
      tag('Exposed ' + serial(chosen) + ' · ' + (s.stage === 'audit' ? risk + ' audit' : 'Repair')) +
      hint(wording(chosen)) +
      lose +
      '</div></div>' +
      (choices.length ? tag('Cover with · ' + choices.length + ' eligible') : '') +
      covers +
      '</div>'
    return { body, dock }
  }
  if (chosen && id !== undefined) {
    const c = chosen
    const can = moves.filter((m) => (m[0] === 'secure' || m[0] === 'cover') && m[1] === id)
    const buy = action('buy', 'Acquire ' + c.value)
    const fallback = action(
      'reserve',
      'Reserve' + (risk && bears(c, risk) ? ' · banned' : ' for audit'),
      'soft'
    )
    const substitutes = moves.flatMap((m) => {
      if (m[0] !== 'standby' || (m[1] !== id && m[2] !== id && !(t.edition === 4 && s.bonds[m[1]] === id)))
        return []
      const [, ward, sub] = m
      const words = sub === id ? 'Reserve for ' + full(t.deck[ward]!) : 'Reserve ' + full(t.deck[sub]!)
      const after = t.edition === 4 ? ' · ' + serial(t.deck[s.bonds[ward]!]!) + ' resumes' : ' once'
      return [
        commit(
          moves,
          m,
          words + hint('Locks until ' + risk + ' · +' + reserveQuote(t, s, ward, sub) + after),
          'soft'
        ),
      ]
    })
    const standby = substitutes.length
      ? (t.edition === 4 ? hint('Keep the guarantee · lock a substitute for one audit.') : '') +
        '<div class="cover-list">' +
        substitutes.join('') +
        '</div>'
      : ''
    const locked = rows.find(
      (r) => s.insurance[r.ward] !== undefined && [r.ward, r.backer, s.insurance[r.ward]].includes(id)
    )
    const promise = locked
      ? hint(
          'Locked · ' +
            full(t.deck[s.insurance[locked.ward]!]!) +
            ' will back ' +
            full(t.deck[locked.ward]!) +
            ' for one audit.' +
            (t.edition === 4 ? ' The original backer resumes.' : '')
        )
      : ''
    const settle = action('settle', 'Settle now +' + c.value)
    const release = action('release', 'Default and free backer', 'warn')

    const reissue = action('reissue', 'Reissue · return to purse')
    const salvage = find('salvage', id) ? choose('s' + id, 'Use Salvage', 'soft') : ''
    const eligible = can.length
      ? 'Tap a highlighted backer for ' +
        full(c) +
        '. ' +
        (source(id) ? 'Exposes ' + full(t.deck[source(id)!.ward]!) + '.' : '')
      : ''
    const reminder = s.defaults.includes(id)
      ? selection.startsWith('s')
        ? 'Retire a highlighted card.'
        : find('redeem', id)
          ? 'Tap a highlighted card to swap it into default.'
          : reissue
            ? 'Use this pick’s adjustment. Once per card.'
            : 'No ordinary redemption available.'
      : eligible
    dock =
      row('<b>' + full(c) + '</b>', choose('clear', 'Clear', 'link-btn')) +
      hint(wording(c)) +
      (reminder ? '<p>' + reminder + '</p>' : '') +
      promise +
      standby +
      (release ? '<p class="loss">' + cost(t, s, id) + '</p>' : '') +
      (settle ? hint('Settle to retire the ward and free its backer.') : '') +
      '<div class="options ' +
      (release && settle ? 'terms' : '') +
      '">' +
      buy +
      fallback +
      settle +
      release +
      reissue +
      salvage +
      '</div>'
  }
  const pass = moves.find((m) => m[0] === 'pass')
  if (pass && !dock) dock = commit(moves, pass, 'Pass this pick', 'soft')
  const hold = moves.find((m) => m[0] === 'hold')
  if (hold && !dock) dock = commit(moves, hold, 'No contract available · close for 0', 'soft')
  if (!dock && atRisk.length)
    dock =
      tag('Reserve to keep a guarantee') +
      '<div class="cover-list">' +
      atRisk
        .map((ward) =>
          choose(
            'c' + ward,
            full(t.deck[ward]!) + hint('Backer ' + serial(t.deck[s.bonds[ward]!]!) + ' sits out'),
            'soft'
          )
        )
        .join('') +
      '</div>'
  if (!dock && s.stage === 'pledge')
    dock = hint('Tap a card. A higher backer must match its color or emblem unless its text allows more.')
  if (s.stage === 'statement' && !ended) dock = commit(moves, moves[0]!, 'Next acquisition')
  return { body, dock }
}
