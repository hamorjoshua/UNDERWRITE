import type { Card, Power, Table } from './cards.ts'
import { signature } from './companies.ts'
import { bears, bonds, legal, play, quote, reserveQuote, type Move, type State } from './game.ts'
import type { TalentMark } from './faces.ts'

export function talentMarks(c: Card, s: State, moves: Move[]): TalentMark[] {
  const available = (action: Move[0]) => moves.some((m) =>
    m[0] === action && (action === 'bridge' || action === 'salvage' ? m[2] : m[1]) === c.id
  )
  function mark(power: Power): TalentMark {
    switch (power) {
      case 'Reissue':
        return s.reissued.includes(c.id) ? 'Spent' : available('reissue') ? 'Ready' : 'Timed'
      case 'Salvage':
        return s.retired.includes(c.id) ? 'Spent' : available('salvage') ? 'Ready' : 'Timed'
      case 'Shelter': {
        const canStepIn = signature(c) && moves.some((m) =>
          (m[0] === 'standby' || (m[0] === 'cover' && s.stage === 'audit')) && m[2] === c.id
        )
        return available('bridge') || canStepIn ? 'Ready' : 'Timed'
      }
      case 'Margin':
      case 'Coupon':
        return 'Bonus'
      default:
        return 'Passive'
    }
  }
  return [c.power!, ...(c.extra ?? [])].map(mark)
}

// A barred pair's quote describes what is threatened. A replacement can
// change the bonus. An already exposed worker has only a known base price.
export function forecast(t: Table, s: State) {
  const watch = t.audits[s.auditsPaid]
  const rows = bonds(s).map(({ ward, backer }) => {
    const sub = s.insurance[ward]
    const actual = sub ?? backer
    const danger = !!watch && backer !== null && bears(t.deck[backer]!, watch)
    const trouble = actual === null || (danger && sub === undefined)
    const base = t.deck[ward]!.value
    const amount = actual === null || !watch ? base
      : sub === undefined ? quote(t, s, ward, actual) : reserveQuote(t, s, ward, sub)
    return { ward, backer, sub, danger, trouble, base, bonus: amount - base, amount }
  })
  let covered = 0, risk = 0
  for (const row of rows) {
    if (row.trouble) risk += row.amount
    else covered += row.amount
  }
  return { rows, covered, risk, potential: covered + risk }
}

// Only the selected offer and the existing crew can appear here. Neither
// the refill nor the simulated moves are ever sent to the live controls.
export function recruitment(t: Table, s: State, buy: Move) {
  if (buy[0] !== 'buy') throw Error('Expected a recruit')
  const after = play(t, s, buy)
  const moves = legal(t, after).filter((m) =>
    (m[0] === 'secure' || m[0] === 'standby') && (m[1] === buy[1] || m[2] === buy[1])
  )
  return { after, moves }
}

export function bellChange(t: Table, s: State, m: Move, before: ReturnType<typeof forecast>) {
  const after = play(t, s, m)
  // A turn-in can win immediately, before the bell. Never include the
  // bounty a second time when the same move also triggers payment.
  if (after.auditsPaid === s.auditsPaid && after.payout >= t.target) return 'Nut made'
  const paid = after.auditsPaid > s.auditsPaid
  const next = paid ? null : forecast(t, after)
  const amount = next?.covered ?? after.statement.reduce((n, line) => n + line.payment, 0)
  const delta = amount - before.covered
  const change = delta ? ' (' + (delta > 0 ? '+' : '−') + '$' + Math.abs(delta) + ')' : ''
  const risk = next && next.risk !== before.risk ? ' · $' + next.risk + ' at risk' : ''
  return (paid ? 'Landing pays $' : 'Covered $') + amount + change + risk
}
