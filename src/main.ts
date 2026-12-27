import { start } from './frame/start.ts'
import './style.css'
import { effects, powers, presets, type Power, type Table } from './cards.ts'
import { deals } from './deals.ts'
import { legal, outcome, play, score, type Move } from './game.ts'
import {
  blank,
  guideFor,
  indexOf,
  optionsAfter,
  replay,
  restore,
  tableFor,
  type Mode,
  type Save,
} from './session.ts'
import { full, btn, flex, hint, Menu, section, tag, two } from './pieces.ts'
import { board, context, controls, ending, explain, help, opening, title, turn, units } from './view.ts'

start()

const app = document.querySelector<HTMLElement>('#app')!
const header = app.querySelector('header')!
const main = app.querySelector('main')!
const footer = document.createElement('footer')
app.append(footer)
const dialog = document.createElement('dialog')
dialog.setAttribute('aria-labelledby', 'modal-title')
document.body.append(dialog)

// A single deal and a run have independent slots, even on a shared Pages origin.
const key = title.toLowerCase() + ':v1:'
let warning = ''
function read(slot: string) {
  try {
    return localStorage.getItem(key + slot)
  } catch {
    warning = 'Storage is unavailable. Keep this tab open to keep playing.'
    return null
  }
}
function load(slot: Mode['kind']): Save {
  const raw = read(slot),
    saved = restore(raw)
  if (saved?.mode.kind === slot) return saved
  if (raw) warning = 'This saved position could not be restored. The opening deal is available.'
  return { mode: slot === 'single' ? blank() : { kind: 'run', choices: [] }, moves: [] }
}
const slots = { single: load('single'), run: load('run') }
let game = read('active') === 'run' ? slots.run : slots.single
let table = tableFor(game.mode)
let states = replay(table, game.moves)
let guide: number | null = null
let selections: { key: string; title: string }[] = []
let draft = 0,
  enabled: Power[] = []
const wonDeals = new Set((read('wins') || '').split(',').filter(Boolean).map(Number))
const current = () => states.at(-1)!
const lastRun = (mode: Mode) => mode.kind === 'run' && mode.choices.length === 2

function persist() {
  if (outcome(table, current()) === 'won' && game.mode.kind === 'single') wonDeals.add(game.mode.index)
  try {
    localStorage.setItem(key + game.mode.kind, JSON.stringify(game))
    localStorage.setItem(key + 'active', game.mode.kind)
    localStorage.setItem(key + 'wins', [...wonDeals].join(','))
  } catch {
    warning = 'Could not save progress. Keep this tab open to keep playing.'
  }
}
function change(next: Save) {
  game = next
  slots[game.mode.kind] = next
  table = tableFor(game.mode)
  states = replay(table, game.moves)
  selections = []
  guide = null
  dialog.close()
  persist()
  render()
}
function startDeal(mode: Mode) {
  change({ mode, moves: [] })
}
function commit(m: Move) {
  game.moves.push(m)
  states.push(play(table, current(), m))
  selections = []
  persist()
  render()
}
function undo() {
  if (!game.moves.length) return
  game.moves.pop()
  states.pop()
  selections = []
  persist()
  render()
}

const tools = [
  [
    'deals',
    'Deals',
    '<rect x="4" y="5" width="13" height="16" rx="2"/><path d="M8 2h11a2 2 0 0 1 2 2v13M10 9l3 4-3 4-3-4Z"/>',
  ],
  ['undo', 'Undo', '<path d="M4 9h10a6 6 0 1 1 0 12H9M10 3 4 9l6 6"/>'],
  ['history', 'Log', '<path d="M8 6h12M8 12h12M8 18h12M3 6h.5M3 12h.5M3 18h.5"/>'],
  ['guide', 'Guide', '<circle cx="12" cy="12" r="9.5"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>'],
  ['rules', 'Rules', '<path d="M12 6Q9 3 2 4v15q7-1 10 2 3-3 10-2V4q-7-1-10 2v15"/>'],
] as const
function toolbar() {
  return tools
    .map(([action, name, path]) =>
      btn(
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true">' +
          path +
          '</svg>' +
          name,
        action,
        '',
        'tool',
        action === 'undo' && !game.moves.length
      )
    )
    .join('')
}
function active(t: Table) {
  const shown = new Set(t.deck.map((c) => c.power))
  return powers
    .filter((p) => shown.has(p))
    .map((p) => '<p><b>' + p + '</b> · ' + effects[p] + '</p>')
    .join('')
}
function modeText(mode: Mode) {
  if (mode.kind === 'run') return 'Run ' + (mode.choices.length + 1) + ' / 3'
  return 'Deal ' + two(mode.index + 1) + ' · ' + (mode.enabled.length ? 'Inscribed' : 'Blank')
}
function result() {
  const mode = game.mode,
    won = outcome(table, current()) === 'won'
  const heading = won ? (lastRun(mode) ? 'Run complete' : 'Target reached') : 'Deal lost'
  const advance =
    mode.kind === 'run' && !lastRun(mode)
      ? btn('Choose a reward', 'reward', '', 'primary')
      : mode.kind === 'single' && mode.index < deals.length - 1
        ? btn('Next deal', 'next', '', 'primary')
        : btn('Choose a deal', 'deals', '', 'primary')
  return (
    '<div class="result">' +
    tag(modeText(mode)) +
    '<h2>' +
    heading +
    '</h2><p>' +
    ending(table, current()) +
    '</p>' +
    (won ? advance : btn('Try this deal again', 'retry', '', 'primary')) +
    (lastRun(mode) && won ? btn('Play this deal blank', 'compare', '', 'secondary') : '') +
    '</div>'
  )
}

function render() {
  const mode = game.mode,
    watching = guide !== null
  const steps = watching ? guideFor(mode) : game.moves
  const position = guide ?? steps.length
  const sequence = watching ? replay(table, steps.slice(0, position)) : states
  const s = sequence[position]!
  const moves = legal(table, s)
  const menu = new Menu(moves, watching ? undefined : selections.at(-1)?.key)
  const points = score(table, s)
  header.innerHTML =
    '<div class="mast"><img src="./icon-192.png" alt=""><h1>' +
    title +
    '</h1><div class="score">' +
    tag(units) +
    '<b>' +
    points +
    ' <span>/ ' +
    table.target +
    '</span></b></div></div><div class="meter"><span style="width:' +
    Math.min(100, (100 * points) / table.target) +
    '%"></span></div>'
  const status = flex(tag(modeText(mode)), tag(turn(s)))
  const finished = outcome(table, s) !== 'playing'
  const last = position ? explain(table, sequence[position - 1]!, steps[position - 1]!) : ''
  const back =
    selections.length && !watching
      ? flex(btn('‹ Back', 'back', '', 'back'), hint(selections.map((v) => v.title).join(' / ')))
      : ''
  const guideText = watching
    ? '<div class="guidance">' +
      tag('Winning line · ' + position + ' / ' + steps.length) +
      '<p>' +
      (finished
        ? 'Target reached. Return to your own position at any time.'
        : explain(table, s, steps[position]!)) +
      '</p></div>'
    : ''
  const question = finished
    ? watching
      ? ''
      : result()
    : '<div class="actions" ' +
      (watching ? 'inert' : '') +
      '>' +
      back +
      controls(table, s, menu, !!back) +
      '</div>'
  const info = active(table)
  main.innerHTML =
    '<div class="wrap"><div class="status">' +
    status +
    '</div>' +
    (warning ? '<p role="alert">' + warning + '</p>' : '') +
    '<div class="layout"><div class="play"><div class="live" aria-live="polite">' +
    guideText +
    '</div>' +
    context(table, s) +
    question +
    (last ? '<div class="last">' + tag('Last') + hint(last) + '</div>' : '') +
    '</div><div class="aside">' +
    board(table, s) +
    (info ? section('Active inscriptions', info) : '') +
    '</div></div></div>'
  footer.innerHTML = watching
    ? '<div class="guidebar">' +
      btn('Previous', 'prev', '', 'soft', !position) +
      btn('Resume game', 'resume', '', 'secondary') +
      btn('Step ›', 'step', '', 'primary', finished) +
      '</div>'
    : '<div class="tools">' + toolbar() + '</div>'
  main.scrollTop = 0
  const focus = watching
    ? footer.querySelector<HTMLElement>(finished ? '[data-action="resume"]' : '[data-action="step"]')
    : main
  if (focus) {
    focus.tabIndex = watching ? 0 : -1
    focus.focus({ preventScroll: true })
  }
}
function show(heading: string, body: string, preserve = false) {
  const top = preserve ? dialog.scrollTop : 0
  const focused = preserve ? document.activeElement?.closest('button') : null
  dialog.innerHTML =
    '<div class="dialog-title"><h2 id="modal-title">' +
    heading +
    '</h2>' +
    btn('Close', 'close', '', 'back') +
    '</div><div class="dialog-body">' +
    body +
    '</div>'
  if (!dialog.open) dialog.showModal()
  if (focused)
    dialog
      .querySelector<HTMLElement>(
        '[data-action="' + focused.dataset.action + '"][data-key="' + focused.dataset.key + '"]'
      )
      ?.focus({ preventScroll: true })
  dialog.scrollTop = top
}
function setup() {
  const mode = slots.single.mode
  draft = indexOf(mode)
  enabled = mode.kind === 'single' ? [...mode.enabled] : []
  catalogue()
}
function catalogue(preserve = false) {
  const run = slots.run,
    valid = !enabled.length || enabled.length === 3
  const running = run.moves.length || indexOf(run.mode) > 0
  const runBtn = running
    ? btn('Resume ' + modeText(run.mode).toLowerCase(), 'switch', 'run', 'secondary')
    : ''
  const solo =
    game.mode.kind === 'run' ? btn('Resume saved single deal', 'switch', 'single', 'secondary') : ''
  const dealsList = deals
    .map((d, i) =>
      btn(
        '<b>' + two(i + 1) + (wonDeals.has(i) ? ' ✓' : '') + '</b>' + hint(d.target + ' pts'),
        'pick',
        i,
        draft === i ? 'selected' : 'soft'
      )
    )
    .join('')
  const presetButtons = Object.keys(presets)
    .map((name) => btn(name, 'preset', name))
    .join('')
  const choices = powers
    .map((p) =>
      btn(
        '<strong>' + (enabled.includes(p) ? '✓ ' : '') + p + '</strong>' + hint(effects[p]),
        'power',
        p,
        enabled.includes(p) ? 'choice selected' : 'choice',
        !enabled.includes(p) && enabled.length === 3
      )
    )
    .join('')
  const startBtn = btn(
    valid ? 'Play deal ' + two(draft + 1) : 'Select three or clear',
    'play',
    '',
    'primary',
    !valid
  )
  show(
    'Deals & runs',
    '<h3>Three-deal run</h3><p>Start blank. Win to choose a card to inscribe. After the second win, keep the inscription, move it or trade it for a pair. A run has its own save.</p><div class="choices">' +
      runBtn +
      btn('New run', 'run', '', 'primary') +
      '</div>' +
      '<h3>Single deal</h3>' +
      solo +
      '<div class="catalogue">' +
      dealsList +
      '</div>' +
      flex(tag('Inscriptions · ' + enabled.length + ' / 3'), btn('Clear', 'preset', '', 'back')) +
      '<div class="choices">' +
      presetButtons +
      '</div>' +
      hint('Leave all cards blank or enable three abilities across the deck.') +
      choices +
      '<div class="anchor">' +
      startBtn +
      '</div>' +
      (game.moves.length ? btn('Restart current deal', 'restart', '', 'secondary') : ''),
    preserve
  )
}
function confirmNew(kind: 'single' | 'run') {
  const old = slots[kind]
  if (old.moves.length || (indexOf(old.mode) && kind === 'run')) {
    const label = kind === 'run' ? 'run' : 'single deal'
    show(
      'Replace your ' + label + '?',
      '<p>This starts over in that slot. The other slot and your record of completed deals are safe.</p>' +
        btn('Start new ' + label, 'confirm', kind, 'primary') +
        btn('Keep playing', 'close', '', 'secondary')
    )
  } else fresh(kind)
}
function fresh(kind: 'single' | 'run') {
  startDeal(kind === 'run' ? { kind: 'run', choices: [] } : { kind: 'single', index: draft, enabled })
}
function reward() {
  const m = game.mode
  if (m.kind !== 'run' || lastRun(m) || outcome(table, current()) !== 'won') return
  const preview = tableFor(blank(m.choices.length + 1))
  const offers = optionsAfter(m.choices)
    .map((options, index) => {
      const summary = options
        .map(([id, p]) => '<strong>' + rewardLabel(preview, id) + ' · ' + p + '</strong>' + hint(effects[p]))
        .join('')
      return btn(
        (m.choices.length ? tag(['Keep', 'Move', 'Trade'][index]!) : '') + summary,
        'accept',
        index,
        'choice'
      )
    })
    .join('')
  show(
    'Choose your reward',
    tag('Deal ' + two(indexOf(m) + 2) + ' · Target ' + preview.target) +
      '<p>' +
      opening(preview) +
      '</p><p>' +
      (m.choices.length
        ? 'Keep the same card number, move the ability to a different card, or trade it for two new ones.'
        : 'Inscribe one card in the next deal.') +
      '</p>' +
      offers
  )
}
function rewardLabel(t: Table, id: number) {
  return full(t.deck[id]!)
}
function history() {
  const lines = game.moves
    .map(
      (m, i) =>
        '<li>' + explain(table, states[i]!, m) + hint(units + ' · ' + score(table, states[i + 1]!)) + '</li>'
    )
    .join('')
  show(
    'Move log',
    tag(modeText(game.mode)) +
      (lines ? '<ol>' + lines + '</ol>' : '<p>Your first move will appear here.</p>') +
      btn('Restart deal', 'restart', '', 'secondary', !game.moves.length)
  )
}
function select(button: HTMLButtonElement) {
  const action = button.dataset.action,
    id = button.dataset.key!,
    n = Number(id)
  switch (action) {
    case 'move': {
      const move = legal(table, current())[n]
      if (move && guide === null) commit(move)
      break
    }
    case 'group':
      selections.push({ key: id, title: button.innerText.split('\n')[0]! })
      render()
      break
    case 'back':
      selections.pop()
      render()
      break
    case 'undo':
      undo()
      break
    case 'rules':
      show(
        'How to play',
        '<ol>' +
          help.map((t) => '<li>' + t + '</li>').join('') +
          '</ol><p>Guide plays through one winning line from the opening. Resume returns to your position.</p>' +
          active(table)
      )
      break
    case 'history':
      history()
      break
    case 'deals':
      setup()
      break
    case 'switch':
      change(slots[id as Mode['kind']])
      break
    case 'preset':
      enabled = [...(presets[id] ?? [])]
      catalogue(true)
      break
    case 'pick':
      draft = n
      catalogue(true)
      break
    case 'power':
      enabled = enabled.includes(id as Power) ? enabled.filter((p) => p !== id) : [...enabled, id as Power]
      catalogue(true)
      break
    case 'play':
      confirmNew('single')
      break
    case 'run':
      confirmNew('run')
      break
    case 'compare':
      draft = indexOf(game.mode)
      enabled = []
      confirmNew('single')
      break
    case 'confirm':
      fresh(id as Mode['kind'])
      break
    case 'next':
      if (game.mode.kind === 'single') startDeal({ ...game.mode, index: game.mode.index + 1 })
      break
    case 'guide':
      guide = 0
      render()
      break
    case 'prev':
    case 'step':
      if (guide !== null) {
        guide += action === 'step' ? 1 : -1
        render()
      }
      break
    case 'resume':
      guide = null
      render()
      break
    case 'close':
      dialog.close()
      break
    case 'restart':
      show(
        'Restart this deal?',
        '<p>Your moves in this deal will be cleared. All reward choices stay in place.</p>' +
          btn('Restart deal', 'retry', '', 'primary') +
          btn('Cancel', 'close', '', 'soft')
      )
      break
    case 'retry':
      startDeal(game.mode)
      break
    case 'reward':
      reward()
      break
    case 'accept':
      if (game.mode.kind === 'run' && outcome(table, current()) === 'won' && !lastRun(game.mode))
        startDeal({ kind: 'run', choices: [...game.mode.choices, n] })
      break
  }
}
document.addEventListener('click', (event) => {
  const control =
    event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button[data-action]') : null
  if (control && !control.disabled && !control.closest('[inert]')) select(control)
})
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || dialog.open) return
  if (guide !== null) guide = null
  else if (selections.length) selections.pop()
  else return
  render()
})
render()
