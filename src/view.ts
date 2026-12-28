import { bears, bonds, quote, type State, type Move } from './game.ts'
import type { Table } from './cards.ts'
import {
  choose,
  commit,
  full,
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
    'Instead of a new pledge, commit a free card as a reserve. It can cover any lower ward during the audit unless barred. Emergency pairs return to the purse after payment. Each safe unused reserve earns 2 if a pledge survives.',
    'Or settle a covered ward early for face value. It retires and its backer returns to the purse. Default pays nothing. To redeem a default, select it and offer an eligible replacement.',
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
  const id = selected ?? (gaps.length === 1 ? gaps[0]!.ward : undefined)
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
        s.statement.map((p) => row(full(t.deck[p.ward]!), '<strong>+' + p.payment + '</strong>')).join('') +
        (s.premium ? row('Unused reserves', '+' + s.premium) : '') +
        '</div>'
      : ''
  const ledger = zone(
    'Book of guarantees',
    rows
      .map(({ ward, backer }) => {
        const vulnerable = backer !== null && risk && bears(t.deck[backer]!, risk)
        const payment =
          backer === null
            ? 0
            : risk
              ? quote(t, s, ward, backer)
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
              : vulnerable
                ? 'Sits out'
                : s.locked.includes(ward)
                  ? 'Locked'
                  : 'Backs'
          ) +
          '<i></i><strong>' +
          (backer === null ? '—' : '+' + payment) +
          '</strong></div>' +
          card(ward) +
          '</div>'
        )
      })
      .join('') || hint('Put a ward under cover to collect.'),
    hint('Backer → Ward')
  )
  const free = sheet('Free in the purse', s.purse)
  const market = sheet('Market', s.market, 'market')
  const pending = sheet('Reserved', s.reserve) + sheet('Sidelined', s.sidelined)
  const files = sheet('In default', s.defaults) + sheet('Retired', s.retired)
  const message = {
    market: 'Choose a card to acquire',
    pledge: 'Choose a ward, reserve or settlement',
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
  if (chosen && id !== undefined) {
    const c = chosen
    const can = moves.filter((m) => (m[0] === 'secure' || m[0] === 'cover') && m[1] === id)
    const buy = action('buy', 'Acquire ' + c.value)
    const fallback = action(
      'reserve',
      'Reserve' + (risk && bears(c, risk) ? ' · barred' : ' for audit'),
      'soft'
    )
    const settle = action('settle', 'Settle now +' + c.value)
    const release = action('release', 'Default and free backer', 'warn')
    const loss = action('default', 'Default · forfeit payouts', 'warn')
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
          : 'No ordinary redemption available.'
      : eligible
    dock =
      row('<b>' + full(c) + '</b>', choose('clear', 'Clear', 'link-btn')) +
      hint(wording(c)) +
      (reminder ? '<p>' + reminder + '</p>' : '') +
      (loss || release ? '<p class="loss">' + cost(t, s, id) + '</p>' : '') +
      (settle ? hint('Settle to retire the ward and free its backer.') : '') +
      '<div class="options ' +
      (release && settle ? 'terms' : '') +
      '">' +
      buy +
      fallback +
      settle +
      release +
      loss +
      salvage +
      '</div>'
  }
  const pass = moves.find((m) => m[0] === 'pass')
  if (pass && !dock) dock = commit(moves, pass, 'Pass this pick', 'soft')
  if (!dock && gaps.length) dock = hint('Tap a gap in the book to review its options.')
  if (!dock && s.stage === 'pledge')
    dock = hint('Tap a card. A higher backer must match its color or emblem unless its text allows more.')
  if (s.stage === 'statement' && !ended) dock = commit(moves, moves[0]!, 'Next acquisition')
  return { body, dock }
}
