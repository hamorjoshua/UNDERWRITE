import type { Table } from './cards.ts'
import { nameOf } from './faces.ts'
import { forecast, recruitment } from './forecast.ts'
import { bears, quote, type State, type Move } from './game.ts'
import { trait, restriction, description } from './print.ts'
import type { Tip } from './tour.ts'

const dollars = (n: number) => '$' + n

// Each visit teaches the part of the turn that is actually on screen. Examples
// use the visible crew and legal actions, never the solution or the next draw.
export function boardTips(t: Table, s: State, moves: Move[], selection: string) {
  const steps: Tip[] = []
  const add = (id: string, target: string, title: string, text: string, auto = true) =>
    steps.push({ id, target, title, text, auto })
  const card = (id: number) => t.deck[id]!
  const name = (id: number) => nameOf(card(id))
  const portrait = (id: number) => `.portrait-btn[data-key="c${id}"]`
  const action = (move: Move) => `.dock [data-action="move"][data-key="${moves.indexOf(move)}"]`
  const selected = selection.startsWith('c') ? Number(selection.slice(1)) : -1
  const watch = t.audits[s.auditsPaid]!
  const bill = forecast(t, s)
  if (!moves.length) {
    add(
      'end',
      '.result h2',
      'End of the line',
      `Your outfit took ${dollars(s.payout)}. The nut was $${t.target}. Open Log to see how each pick changed your total.`,
      false
    )
    return steps
  }
  if (selection === 'forecast') {
    add(
      'ledger',
      '.dock .row',
      'Read the forecast',
      'Each hook takes their nerve in dollars plus any bonus. Possible counts threatened plays at today’s value. Swapping stalls can affect the bonus.',
      false
    )
    return steps
  }
  if (s.stage === 'audit' || s.stage === 'repair') {
    const gap =
      bill.rows.find((r) => r.backer === null && r.ward === selected) ??
      bill.rows.find((r) => r.backer === null)!
    const canCover = moves.some((m) => (m[0] === 'cover' || m[0] === 'bridge') && m[1] === gap.ward)
    const reason = s.stage === 'audit' ? `No ${description(watch).people} can stall here.` : 'A stall moved.'
    add(
      s.stage,
      '.gap-title',
      `${name(gap.ward)} needs cover`,
      `${reason} ${canCover ? 'Pick a replacement below to keep this hook earning.' : 'There’s no cover for this hook right now.'} A pinched hook takes nothing until freed.`
    )
    return steps
  }
  if (selected >= 0) {
    const offer = moves.find((m) => m[0] === 'buy' && m[1] === selected)
    if (offer) {
      const jobs = recruitment(t, s, offer).moves
      add(
        'preview',
        '.recruit-choice .primary',
        'Ready to recruit?',
        (jobs.length
          ? 'Gold outlines mark partners. Dashed ones mark ringers.'
          : `${name(selected)} has no immediate play. You can still recruit them for later.`) +
          ' Tap Recruit to take this grifter or Close to compare another.'
      )
      return steps
    }
    const job = moves.find((m) => m[0] === 'secure' && (m[1] === selected || m[2] === selected))
    const booking = moves.find((m) => m[0] === 'standby' && (m[1] === selected || m[2] === selected))
    const turnIn = moves.find((m) => m[0] === 'settle' && m[1] === selected)
    if (booking?.[0] === 'standby') {
      add(
        'book',
        action(booking),
        'Book a ringer',
        `${name(booking[2])} can cover ${name(booking[1])} for one town. Booking locks all three grifters until payment, then the original play resumes.`
      )
    }
    if (job?.[0] === 'secure') {
      const [, worker, decoy] = job
      const amount = dollars(quote(t, s, worker, decoy))
      const danger = bears(card(decoy), watch)
      add(
        'job',
        action(job),
        'Read a play',
        `${name(decoy)} would stall for ${name(worker)}. ${
          danger
            ? `This stall fits the wire, so ${amount} would be at risk.`
            : `This play could bring in ${amount} in town.`
        } Tap the offer to set up the play.`
      )
    }
    if (turnIn)
      add(
        'turn-in',
        action(turnIn),
        'Skip town',
        `Have ${name(selected)} skip town for ${dollars(card(selected).value)} now. You lose this hook for good and their stall goes free.`,
        !booking && !job
      )
    if (!steps.length)
      add(
        'talent',
        '.dock .talent',
        'Read the fine print',
        'The symbol tells you when this talent works. Only the moves you can make right now appear below.',
        false
      )
    return steps
  }
  if (s.stage === 'statement') {
    const paid = s.statement.reduce((total, entry) => total + entry.payment, 0)
    add(
      'paid',
      '.bill-head h2',
      `Town ${s.auditsPaid} paid ${dollars(paid)}`,
      `You have $${s.payout} of $${t.target}. Plays can pay again. Read the next wire before you get back on the train.`
    )
    return steps
  }
  add(
    'goal',
    '.tally',
    'Make the nut',
    `You owe your backer ${dollars(t.target)} by the fourth town. The stall draws attention. The hook takes the money. You reach a town every three picks.`,
    s.picks === 0
  )
  if (s.stage === 'market') {
    if (bill.rows.length) {
      add(
        'forecast',
        '.forecast',
        'What’s the take?',
        `${dollars(bill.covered)} covered. ${bill.risk ? `${dollars(bill.risk)} at risk until you find cover.` : 'Every play is safe for now.'} Tap the forecast to see each hook’s take.`
      )
    }
    add(
      'watch',
      '.warnings > div:first-child',
      'Read the wire',
      `Wired ahead · ${trait(watch)}. ${restriction(watch)} They can still work as hooks.`,
      s.picks === 0
    )
    const thief = s.market[0]!
    add(
      'recruit',
      '.bill-head + .cast-rack > div:first-child',
      'Recruit a grifter',
      `${name(thief)} can earn ${dollars(card(thief).value)} before bonuses. Tap a portrait to preview plays. Recruit takes the grifter.`,
      s.picks === 0
    )
  } else {
    const job = moves.find((m) => m[0] === 'secure')
    const booking = moves.find((m) => m[0] === 'standby')
    const sell = moves.find((m) => m[0] === 'settle')
    const hold = moves.find((m) => m[0] === 'hold')
    if (booking?.[0] === 'standby')
      add(
        'understudy',
        portrait(booking[1]),
        'Keep a play earning',
        `Tap ${name(booking[1])} to see who can stand in. A ringer needs a matching racket or pose, or at least as much nerve as the hook.`
      )
    if (job?.[0] === 'secure') {
      add(
        'pair',
        portrait(job[1]),
        'Find a stall',
        `Tap ${name(job[1])} to see partners. A stall usually needs more nerve than the hook and the same racket or pose.`
      )
    } else if (!booking && sell?.[0] === 'settle') {
      add(
        'sell',
        portrait(sell[1]),
        'No new play fits',
        `Tap ${name(sell[1])} to see the take for skipping town. ` +
          (s.adjusted ? 'Your fix is spent.' : 'You can make one fix first.')
      )
    } else if (hold) {
      add(
        'hold',
        action(hold),
        'Sit tight',
        'No play, ringer or getaway is available. Sit tight to move on. Free grifters stay in the compartment.'
      )
    }
  }
  return steps
}
