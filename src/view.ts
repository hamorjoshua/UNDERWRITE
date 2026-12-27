import { bears, bonds, type State, type Move } from './game.ts'
import type { Table } from './cards.ts'
import { full, two, stamp, flex, section, intro, hint, tag, face, tiny, type Menu } from './pieces.ts'

export const title = 'Underwrite'
export const units = 'Payout'
export const help = [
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
function statement(t: Table, s: State) {
  const total = s.statement.reduce((sum, r) => sum + r.payment, 0)
  return section(
    'Audit ' + s.auditsPaid + ' · ' + t.audits[s.auditsPaid - 1],
    s.statement.map((r) => flex(tiny(t.deck[r.ward]!), '<b>+' + r.payment + '</b>')).join('') ||
      hint('No wards paid this time.'),
    '+' + total + ' paid'
  )
}
export function board(t: Table, s: State) {
  const list = (ids: number[]) =>
    '<div class="inventory">' + ids.map((i) => '<div>' + tiny(t.deck[i]!) + '</div>').join('') + '</div>'
  const rows = bonds(s),
    risk = t.audits[s.auditsPaid]
  const known = (name: string, ids: number[]) =>
    ids.length ? section(name, list(ids), String(ids.length)) : ''
  const pledges = rows
    .map(
      ({ ward, backer }) =>
        '<div class="pledge">' +
        flex(
          '<div>' + (backer === null ? '<b class="danger">Exposed</b>' : tiny(t.deck[backer]!)) + '</div>',
          '→',
          '<div>' + tiny(t.deck[ward]!) + '</div>'
        ) +
        (s.locked.includes(ward)
          ? hint('Protected this chain')
          : risk && backer !== null && bears(t.deck[backer]!, risk)
            ? hint('Backer sits out the ' + risk + ' audit')
            : '') +
        '</div>'
    )
    .join('')
  return (
    section('Purse', s.purse.length ? list(s.purse) : hint('No free cards.'), s.purse.length + ' free') +
    section('Pledges', pledges || hint('Put a ward in the vault to collect at the audit.'), 'Backer → Ward') +
    known('Sidelined guarantors', s.sidelined) +
    known('Default', s.defaults) +
    (s.stage === 'market' ? '' : known('Market', s.market)) +
    known('Retired', s.retired)
  )
}
export function context(t: Table, s: State) {
  if (s.stage === 'statement') return statement(t, s)
  const risk = t.audits[s.auditsPaid]!,
    next = t.audits[s.auditsPaid + 1]
  return (
    '<div class="forecast">' +
    flex(
      tag('Audit ' + (s.auditsPaid + 1) + ' · Pick ' + (s.auditsPaid + 1) * 3),
      stamp(risk),
      hint(next ? 'Then ' + next : 'Final')
    ) +
    '</div>'
  )
}
export function controls(t: Table, s: State, menu: Menu, narrowed: boolean) {
  const card = (id: number) => tiny(t.deck[id]!)
  const source = (id: number) => {
    const bound = bonds(s).find((row) => row.backer === id)
    return bound ? hint('Exposes ' + full(t.deck[bound.ward]!)) : hint('Free in purse')
  }
  if (narrowed) {
    const items = menu.choices,
      op = items[0]![0]
    const header =
      op === 'secure' || op === 'cover'
        ? 'Choose a guarantor'
        : op === 'release'
          ? 'Release a backer'
          : op === 'salvage'
            ? 'Retire to recover'
            : 'Redeem a default'
    if (op === 'secure' || op === 'cover') {
      const ward = items[0]![1]!
      return (
        intro(header, 'Cover ' + full(t.deck[ward]!) + ' with one of these cards.') +
        '<div class="choices">' +
        items.map((m) => menu.move(m, card(m[2]!) + source(m[2]!))).join('') +
        '</div>'
      )
    }
    const branch = menu.branch(items, 'Which ward?', (m) => m[1]!, card)
    return (
      intro(header, 'This uses your adjustment for this pick.') +
      (branch || items.map((m) => menu.move(m, explain(t, s, m))).join(''))
    )
  }
  switch (s.stage) {
    case 'market':
      return (
        intro('Choose a market card', 'Higher cards can back lower ones of the same color or emblem.') +
        '<div class="market">' +
        menu.choices.map((m) => menu.move(m, face(t.deck[m[1]!]!), 'paper-card')).join('') +
        '</div>'
      )
    case 'statement':
      return (
        intro('Statement paid', 'Covered wards stay in place. Sidelined cards return to your purse.') +
        menu.move(menu.choices[0]!, 'Next pick', 'primary')
      )
    case 'pledge': {
      const pairs = menu.list('secure')
      const wards = [...new Set(pairs.map((m) => m[1]!))]
      const adjust =
        menu.group(menu.list('release'), 'Release') +
        menu.group(menu.list('redeem'), 'Redeem') +
        menu.group(menu.list('salvage'), 'Salvage')
      return (
        intro(
          'Choose a ward',
          wards.length
            ? 'This card will earn its value if it keeps its cover.'
            : 'No legal pair is available. Close this pick or adjust if possible.'
        ) +
        '<div class="choices">' +
        wards
          .map((id) =>
            menu.group(
              pairs.filter((m) => m[1] === id),
              card(id) + source(id),
              'choice'
            )
          )
          .join('') +
        '</div>' +
        (adjust ? tag('Or adjust once') + '<div class="choices">' + adjust + '</div>' : '') +
        menu.move(
          menu.list('pass')[0]!,
          s.picks % 3 === 0 ? 'Pass and start audit' : 'Pass this pick',
          'secondary'
        )
      )
    }
    default:
      return (
        intro(
          s.stage === 'audit' ? 'Audit in progress' : 'Repair the chain',
          s.stage === 'audit'
            ? t.audits[s.auditsPaid] + ' cards cannot back any wards this audit.'
            : 'Choose a new backer or send an exposed ward to default.'
        ) +
        menu
          .list('default')
          .map((m) => {
            const id = m[1]!,
              covers = menu.list('cover').filter((q) => q[1] === id)
            return (
              '<div class="exposure">' +
              card(id) +
              flex(
                menu.group(covers, 'Cover · ' + covers.length, 'primary') || hint('No cover'),
                menu.move(m, 'Default', 'soft')
              ) +
              '</div>'
            )
          })
          .join('')
      )
  }
}
