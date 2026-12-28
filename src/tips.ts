import type { Table } from './cards.ts'
import { nameOf } from './faces.ts'
import { forecast, recruitment } from './forecast.ts'
import { bears, quote, type State, type Move } from './game.ts'
import { trait } from './print.ts'
import type { Tip } from './tour.ts'

const crowns = (n: number) => n + (n === 1 ? ' crown' : ' crowns')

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
      'The fair is over',
      `Your crew took ${crowns(s.payout)} against a target of ${t.target}. Open Log to see how each pick changed your total.`,
      false
    )
    return steps
  }
  if (selection === 'forecast') {
    add(
      'ledger',
      '.dock .row',
      'Read the bill',
      'Each worker earns their price plus any bonus. Potential counts threatened pairs at today’s value. Changing a decoy can change the bonus.',
      false
    )
    return steps
  }
  if (s.stage === 'audit' || s.stage === 'repair') {
    const gap =
      bill.rows.find((r) => r.backer === null && r.ward === selected) ??
      bill.rows.find((r) => r.backer === null)!
    const canCover = moves.some((m) => (m[0] === 'cover' || m[0] === 'bridge') && m[1] === gap.ward)
    const reason = s.stage === 'audit' ? `The watch barred ${trait(watch)} decoys.` : 'A decoy moved.'
    add(
      s.stage,
      '.gap-title',
      `${name(gap.ward)} needs cover`,
      `${reason} ${canCover ? 'Pick a replacement below to keep this worker earning.' : 'There’s no cover for this worker right now.'} An arrest pays nothing and sends the worker to jail.`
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
          ? 'Gold outlines mark partners. Dashed ones mark understudies.'
          : `${name(selected)} has no immediate job. You can still recruit them for later.`) +
          ' Tap Recruit to take this thief or Close to compare another.'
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
        'Hire an understudy',
        `${name(booking[2])} can cover ${name(booking[1])} for one bell. Booking locks all three thieves until payday, then the original pair returns.`
      )
    }
    if (job?.[0] === 'secure') {
      const [, worker, decoy] = job
      const amount = crowns(quote(t, s, worker, decoy))
      const danger = bears(card(decoy), watch)
      add(
        'job',
        action(job),
        'Read a job offer',
        `${name(decoy)} would distract the watch for ${name(worker)}. ${
          danger
            ? `This decoy is barred, so ${amount} would be at risk.`
            : `This pair could earn ${amount} at the bell.`
        } Tap the offer to make the pair.`
      )
    }
    if (turnIn)
      add(
        'turn-in',
        action(turnIn),
        'Cash out early',
        `Turning in ${name(selected)} pays ${crowns(card(selected).value)} now. You lose this worker for good and their decoy becomes free.`,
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
      `Bell ${s.auditsPaid} paid ${crowns(paid)}`,
      `You have ${s.payout} of ${t.target} crowns. Pairs can earn again. Check the new watch before you head back to the fair.`
    )
    return steps
  }
  add(
    'goal',
    '.tally',
    'Make a fortune at the fair',
    `Collect ${crowns(t.target)} by the fourth bell. Pair a worker with a decoy to earn crowns. The bell rings every three picks.`,
    s.picks === 0
  )
  if (s.stage === 'market') {
    if (bill.rows.length) {
      add(
        'forecast',
        '.forecast',
        'What will the bell pay?',
        `${crowns(bill.covered)} covered. ${bill.risk ? `${crowns(bill.risk)} at risk until you find cover.` : 'Every pair is safe for now.'} Tap the forecast to see each worker’s share.`
      )
    }
    add(
      'watch',
      '.warnings > div:first-child',
      'Watch the decoys',
      `At the next bell, ${trait(watch)} decoys must sit out. Their workers need cover to get paid. The watch only checks the decoy’s traits.`,
      s.picks === 0
    )
    const thief = s.market[0]!
    add(
      'recruit',
      '.bill-head + .cast-rack > div:first-child',
      'Pick one thief',
      `${name(thief)} can earn ${crowns(card(thief).value)} before bonuses. Tap a portrait to preview jobs. Recruit takes the thief.`,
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
        'Keep a barred pair earning',
        `Tap ${name(booking[1])} to see who can stand in. An understudy needs a matching coat or act, or a price at least as high as the worker’s.`
      )
    if (job?.[0] === 'secure') {
      add(
        'pair',
        portrait(job[1]),
        'Find a decoy',
        `Tap ${name(job[1])} to see partners. A decoy usually needs a higher price and the same coat or act as the worker.`
      )
    } else if (!booking && sell?.[0] === 'settle') {
      add(
        'sell',
        portrait(sell[1]),
        'No new pair fits',
        `Tap ${name(sell[1])} to see the turn-in price. ` +
          (s.adjusted ? 'Your adjustment is spent.' : 'You can make one adjustment first.')
      )
    } else if (hold) {
      add(
        'hold',
        action(hold),
        'Keep the crew for later',
        'No pair, booking or bounty is available. Close the pick to move on. Your free thieves stay in the back room.'
      )
    }
  }
  return steps
}
