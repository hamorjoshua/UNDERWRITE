import { start } from './frame/start.ts'
import './style.css'
import { inscription, powers, presets, type Power } from './cards.ts'
import { deals } from './deals.ts'
import { billFor, cast, landings, orders, person, playStory, printing, setID, setName, title } from './print.ts'
import { icon } from './icons.ts'
import { directory, image, legend, type Role } from './faces.ts'
import * as stage from './stage.ts'
import * as archive from './view.ts'
import './world.css'
import './tour.css'
import './story.css'
import './inspection.css'
import * as story from './story.ts'
import { playSequence } from './sequence.ts'
import { boardTips } from './tips.ts'
import { createTour, progress } from './tour.ts'
import { legal, outcome, play, score, type Move } from './game.ts'
import {
  canUndo,
  blank,
  challenge,
  drawOrder,
  fresh,
  guideFor,
  indexOf,
  offers,
  optionsAfter,
  rankOf,
  replay,
  restore,
  tableFor,
  type Mode,
  type Save,
} from './session.ts'
import { btn, tag, hint, two } from './pieces.ts'
import { capture, animate, settle, turnDuration } from './motion.ts'
const presentation = (t: ReturnType<typeof tableFor>) => (t.set ? stage : archive)
start()
const app = document.querySelector<HTMLElement>('#app')!
const header = app.querySelector('header')!
const main = app.querySelector('main')!
const footer = document.createElement('footer')
app.append(footer)
const dialog = document.createElement('dialog')
dialog.setAttribute('aria-labelledby', 'modal-title')
document.body.append(dialog)
const key = archive.title.toLowerCase() + ':v1:'
let warning = ''
function read(name: string) {
  try {
    return localStorage.getItem(key + name)
  } catch {
    warning = 'Storage is off. Keep this tab open to keep playing.'
    return null
  }
}
function write(name: string, data: string) {
  try {
    localStorage.setItem(key + name, data)
  } catch {
    warning = 'Storage is unavailable. Progress lasts only in this tab.'
  }
}
function load(kind: Mode['kind']) {
  const value = restore(read(kind))
  return value?.mode.kind === kind ? value : null
}
const slots = {
  single: load('single'),
  run: load('run'),
  challenge: load('challenge'),
  journey: load('journey'),
}
function draw(count: number, avoid: number[] = []) {
  let bag: number[] = []
  try {
    const list = JSON.parse(read('bag.' + setID) ?? '[]')
    if (
      Array.isArray(list) &&
      list.every((i) => Number.isInteger(i) && i >= 0 && i < orders.length) &&
      new Set(list).size === list.length
    )
      bag = list
  } catch {
    /* A damaged bag never invalidates a saved game. */
  }
  const ids = drawOrder(bag, count, Math.random, avoid)
  write('bag.' + setID, JSON.stringify(bag))
  return ids
}
const previous = read('active')
// Upgrade a classic installation into live play. Its original slots remain
// accessible in Deals, and selecting one again makes it resumable on launch.
const active =
  previous === 'journey' ||
  previous === 'challenge' ||
  ((slots.challenge || slots.journey) && (previous === 'single' || previous === 'run'))
    ? slots[previous]
    : null
let game: Save = active ?? slots.challenge ?? { mode: challenge(draw(1)[0]!), moves: [] }
// No moves or rewards to preserve on an unused, pre-print single deal.
if (game.mode.kind === 'challenge' && !game.mode.set && game.moves.length === 0) {
  game = { mode: challenge(draw(1)[0]!, game.mode.rank), moves: [] }
}
let table = tableFor(game.mode)
let states = replay(table, game.moves)
let selection = ''
let beforeCard = ''
let rank = fresh(game.mode) ? game.mode.rank : 0
let practice = 0
let enabled: Power[] = []
let demo: { mode: Mode; moves: Move[]; step: number; scroll: number } | null = null
const current = () => states.at(-1)!
let motion = read('turn-motion') !== 'off'
let stopSequence: (() => void) | undefined
function clearSequence() {
  stopSequence?.()
  stopSequence = undefined
}
function finishSequence() {
  clearSequence()
  settle()
  app.classList.add('arriving')
  explainBoard()
}
function rosterOf(mode: Mode) {
  return fresh(mode) && mode.set
    ? billFor(mode.set, mode.order[indexOf(mode)]!)
    : undefined
}
function illustrations(ids: number[], role?: Role) {
  return '<div class="cameos">' + ids.map((id) => image(person(table.deck[id]!), role)).join('') + '</div>'
}
function headliners(roster: ReturnType<typeof billFor>) {
  if (!('leads' in roster)) return illustrations([0, 1])
  const stall = table.deck.find((c) => c.printKey === roster.decoy)!
  const hook = table.deck.find((c) => c !== stall && roster.leads.includes(c.printKey!))!
  return (
    '<div class="cameos">' + image(person(stall), 'Decoy') + image(person(hook), 'Worker') +
    '</div><p class="play-story">' + playStory(stall, hook) + '</p>'
  )
}
const steamer = '<img class="steamer" src="./art/canopy.webp" alt="A Mississippi paddle steamer in the moonlight">'
function playbill() {
  const roster = rosterOf(game.mode)
  if (!roster) return
  const paid = current().auditsPaid
  const route = landings.map((port, i) =>
    `<li${i === paid ? ' aria-current="step"' : ''}>${port}</li>`
  ).join('')
  show(
    roster.title,
    '<div class="playbill">' +
      steamer +
      '<h3>' +
      title +
      '</h3><p>' +
      story.premise +
      '</p><ol class="landings" aria-label="Landings downriver">' + route + '</ol>' +
      tag('A play aboard the ' + roster.title) +
      headliners(roster) +
      '<p>' +
      roster.premise +
      '</p></div>'
  )
}
function openingCard(roster: ReturnType<typeof billFor>) {
  return (
    '<div class="invitation">' +
    steamer +
    '<div><strong>' +
    story.opening +
    '</strong> <span>' +
    roster.premise +
    '</span></div></div>'
  )
}

const returning = Object.values(slots).some((save) => save && save.moves.length > 0)
const tour = createTour(app, icon('Crown'), progress(read('tips'), returning), (data) => write('tips', data))
function explainBoard(requested = false) {
  if (!table.set || demo || dialog.open || (!requested && tour.off)) return
  tour.start(boardTips(table, current(), legal(table, current()), selection), requested)
}
function persist() {
  slots[game.mode.kind] = game
  write(game.mode.kind, JSON.stringify(game))
  write('active', game.mode.kind)
}
function change(next: Save, deal = true) {
  game = next
  table = tableFor(next.mode)
  states = replay(table, game.moves)
  selection = ''
  demo = null
  dialog.close()
  persist()
  drawBoard(deal ? 'deal' : 'new')
}
function startNew(kind: 'challenge' | 'journey' | 'single') {
  const old = slots[kind]?.mode
  const avoid = old && fresh(old) && old.set === setID ? old.order : []
  const mode: Mode =
    kind === 'single'
      ? { kind, index: practice, enabled }
      : kind === 'challenge'
        ? challenge(draw(1, avoid)[0]!, rank)
        : { kind, set: setID, edition: 4, rank, order: draw(3, avoid), picks: [] }
  change({ mode, moves: [] })
}
function askReplace(kind: 'challenge' | 'journey' | 'single') {
  const old = slots[kind]
  if (!old) return startNew(kind)
  const t = tableFor(old.mode)
  const inProgress = old.moves.length > 0 || (fresh(old.mode) && old.mode.picks.length > 0)
  if (inProgress && outcome(t, replay(t, old.moves).at(-1)!) === 'playing') {
    show(
      'Replace this save?',
      '<p>' +
        modeLabel(old.mode) +
        ' has a game in progress. Other saves are separate.</p>' +
        btn('Replace and play', 'start', kind, 'primary') +
        btn('Cancel', 'close')
    )
  } else startNew(kind)
}
function commit(m: Move) {
  states.push(play(table, current(), m))
  game.moves.push(m)
  persist()
  selection = ''
  dialog.close()
  drawBoard('play', m)
}
function undo() {
  if (demo || !canUndo(table, states)) return
  game.moves.pop()
  states.pop()
  persist()
  selection = ''
  drawBoard('play')
}
const tools = [
  ['deals', 'Deals'],
  ['undo', 'Undo'],
  ['history', 'Log'],
  ['guide', 'Tips'],
  ['rules', 'Rules'],
] as const
function toolbar() {
  return tools
    .map(([action, name]) =>
      btn(
        icon(name) + (action === 'guide' && !table.set ? 'Guide' : action === 'deals' ? 'Trips' : name),
        action === 'guide' && table.set ? 'tips' : action,
        '',
        'tool',
        action === 'undo' && !canUndo(table, states)
      )
    )
    .join('')
}

function modeLabel(mode: Mode) {
  if (fresh(mode))
    return (
      (mode.edition === 1
        ? 'First edition · '
        : mode.edition === 2
          ? 'Second edition · '
          : mode.edition === 3
            ? 'Third edition · '
            : '') +
      (mode.kind === 'journey' ? 'Circuit ' + (mode.picks.length + 1) + '/3 · ' : '') +
      'Rank ' +
      (rankOf(mode) + 1)
    )
  return (mode.kind === 'run' ? 'Classic run ' : 'Study ') + two(indexOf(mode) + 1)
}
function endPanel() {
  const won = outcome(table, current()) === 'won',
    m = game.mode
  const run = m.kind === 'run' || m.kind === 'journey'
  const final = run && indexOf(m) === 2
  const call =
    run && won && !final
      ? btn(table.set ? 'Choose a gaff' : 'Choose a reward', 'reward', '', 'primary')
      : fresh(m)
        ? btn(run ? 'New circuit' : 'Fresh trip · Same rank', 'again', '', 'primary')
        : btn('Replay this study', 'again', '', 'primary')
  if (table.set) {
    const finalScene = story.finale(table, current(), won)
    const next =
      m.kind === 'challenge' && won && m.rank < 7 ? btn('Advance to rank ' + (m.rank + 2), 'advance') : ''
    const retry = !won && m.kind === 'challenge' ? btn('Retry this trip', 'retry', '', 'primary') : ''
    return `<section class="result conclusion ${won ? 'triumph' : 'defeat'}">
      <div class="emblem">${story.seal}</div>
      ${tag((run && (final || !won) ? (won ? 'Circuit complete' : 'Circuit over') : won ? 'Victory' : 'Trip lost') + ' · ' + modeLabel(m))}
      <h2>${finalScene.headline}</h2>
      ${illustrations(finalScene.faces, finalScene.paid ? 'Worker' : undefined)}
      <div class="ending-score">$${score(table, current())} / $${table.target}</div>
      <p>${finalScene.story}</p>
      ${tag(finalScene.detail)}
      <div class="ending-actions">${retry}${retry ? btn('Fresh trip · Same rank', 'again') : call}${next}</div>
    </section>`
  }
  return (
    '<section class="result">' +
    tag(modeLabel(m)) +
    '<h2>' +
    (won ? (final ? 'Run complete' : 'Target reached') : 'Deal lost') +
    '</h2><p>' +
    presentation(table).ending(table, current()) +
    '</p>' +
    call +
    (m.kind === 'challenge' && won && m.rank < 7 ? btn('Advance to rank ' + (m.rank + 2), 'advance') : '') +
    '</section>'
  )
}
// A forecast or repair drawer should not rearrange the hand.
function fitBoard() {
  if (!app.classList.contains('named')) return
  const wrap = main.querySelector<HTMLElement>('.wrap')!
  const height = main.clientHeight + (footer.querySelector<HTMLElement>('.dock')?.offsetHeight ?? 0)
  wrap.classList.remove('compact')
  if (wrap.offsetHeight > height) wrap.classList.add('compact')
}
new ResizeObserver(fitBoard).observe(main)

function drawBoard(reason: 'deal' | 'new' | 'play' | 'select' | 'guide', committed?: Move) {
  clearSequence()
  app.classList.remove('arriving')
  tour.close()
  settle()
  const reset = reason === 'new' || reason === 'deal'
  const animateMoves = !table.set || motion
  const before = animateMoves && (reason === 'play' || reason === 'guide') ? capture() : new Map()
  const scroll = main.scrollTop
  const rails = new Map(
    Array.from(main.querySelectorAll<HTMLElement>('[data-rail]'), (e) => [e.dataset.rail, e.scrollLeft])
  )
  const mode = demo?.mode ?? game.mode,
    t = demo ? tableFor(mode) : table
  const moves = demo ? demo.moves.slice(0, demo.step) : game.moves
  const line = demo ? replay(t, moves) : states
  const state = line.at(-1)!
  const points = score(t, state),
    ended = outcome(t, state) !== 'playing'
  const prev = line.at(-2)
  const reveal =
    t.set && motion && !matchMedia('(prefers-reduced-motion: reduce)').matches ? committed : undefined
  const performance = reveal && prev ? story.sequence(t, prev, state, reveal) : null
  const roster = rosterOf(mode)
  const { scene, turn, units, explain } = presentation(t)
  const view = scene(t, state, legal(t, state), selection)
  app.classList.toggle('named', !!t.set)
  header.innerHTML =
    (roster
      ? '<div class="book-line"><h1>' +
        title +
        '</h1>' +
        btn(roster.title + icon('Next'), 'playbill', '', 'roster-name') +
        '</div>'
      : '') +
    '<div class="scoreline">' +
    (roster ? '' : '<h1>' + title + '</h1>') +
    tag(modeLabel(mode)) +
    '<span class="turn-label">' +
    tag(turn(state)) +
    '</span>' +
    '<div class="tally">' +
    (t.set ? icon('Crown') : '') +
    tag(units) +
    '<b><strong class="amount">' +
    points +
    '</strong> <span>/ ' +
    t.target +
    '</span></b></div></div>' +
    '<div class="meter"><i style="width:' +
    Math.min((points / t.target) * 100, 100) +
    '%"></i></div>'
  const caption = demo
    ? '<div class="demotext">' +
      tag(
        (demo.mode === game.mode ? 'Guide' : 'Separate example') +
          ' · ' +
          demo.step +
          ' / ' +
          demo.moves.length
      ) +
      '<p>' +
      (ended ? 'Target reached. Resume to return to your game.' : explain(t, state, demo.moves[demo.step]!)) +
      '</p></div>'
    : ''
  const last = moves.length ? explain(t, line[line.length - 2]!, moves.at(-1)!) : ''
  const recap = t.set && prev && moves.length ? story.recap(t, prev, state, moves.at(-1)!) : ''
  const summary = recap || last
  main.innerHTML =
    '<div class="wrap">' +
    (!t.set && !demo
      ? '<div class="old-print">' +
        archive.title +
        ' · Original cards ' +
        btn('New trip', 'deals', '', 'link-btn') +
        '</div>'
      : '') +
    (warning ? '<p role="alert">' + warning + '</p>' : '') +
    caption +
    (ended && !demo ? endPanel() : '') +
    (roster && !moves.length && !demo ? openingCard(roster) : '') +
    (roster && summary && !demo && !ended
      ? btn('<span>' + summary + '</span>' + icon('Next'), 'history', '', 'last-turn')
      : '') +
    '<div class="table" ' +
    (demo ? 'inert' : '') +
    '>' +
    view.body +
    '</div>' +
    (last && (!t.set || demo) ? '<p class="last">' + tag('Last move') + last + '</p>' : '') +
    '</div>'
  footer.innerHTML = demo
    ? '<div class="guidebar">' +
      btn('Previous', 'prev', '', 'soft', !demo.step) +
      btn('Resume', 'resume') +
      btn('Step ' + icon('Next'), 'step', '', 'primary', ended) +
      '</div>'
    : (view.dock && !ended ? '<div class="dock">' + view.dock + '</div>' : '') +
      '<div class="tools">' +
      toolbar() +
      '</div>'
  fitBoard()
  if (!reset) {
    for (const el of main.querySelectorAll<HTMLElement>('[data-rail]'))
      el.scrollLeft = rails.get(el.dataset.rail) ?? 0
  }
  // Preserve the scroll position on inspection, but bring new decisions into view.
  main.scrollTop = reset || (reason === 'play' && ended) ? 0 : scroll
  if (t.set && reason === 'play' && (state.stage === 'statement' || state.stage === 'audit'))
    main.scrollTop = 0
  if (t.set && reason === 'play' && !ended && state.stage === 'market') {
    const offers = main.querySelector('.bill-head')
    if (offers && offers.getBoundingClientRect().bottom < main.getBoundingClientRect().top) main.scrollTop = 0
  }
  if (view.card && !demo) showCard(view.card)
  if (!demo && reason === 'play') {
    live.textContent = last + ' · ' + points + ' of ' + t.target
  }
  if (performance) {
    const delay = performance.pair ? turnDuration : 0
    stopSequence = playSequence(app, performance, t.target, finishSequence, delay)
    if (performance.pair) animate(main, before, { bellPair: performance.pair })
    return
  }
  if (reveal && ended) app.classList.add('arriving')
  else if (animateMoves && (before.size || reason === 'deal')) {
    // Give the player a clear view of the flip before a tip can scroll
    // the table or put its explanation on top of the cards.
    const turning = animate(main, before, { afterTurn: () => !tour.open && explainBoard() })
    if (turning) return
  }
  if (reason !== 'select' || selection) explainBoard()
}

function showCard(content: string) {
  dialog.className = 'card-preview'
  dialog.innerHTML = content
  const page = dialog.querySelector<HTMLElement>('.print-scroll')!
  const plays = page.querySelector<HTMLElement>('.print-plays')
  const jump = dialog.querySelector<HTMLButtonElement>('.jump')
  if (plays && !tour.off) {
    tour.inline(plays, boardTips(table, current(), legal(table, current()), selection))
  }
  dialog.showModal()
  if (jump && plays) {
    const label = jump.textContent
    const sync = () => {
      const remaining = page.scrollHeight - page.clientHeight
      const atPlays = page.scrollTop >= Math.min(plays.offsetTop, remaining) - 1
      if (atPlays === jump.classList.contains('up')) return
      jump.classList.toggle('up', atPlays)
      jump.textContent = atPlays ? 'Card' : label
    }
    page.onscroll = sync
    const observer = new ResizeObserver(sync)
    observer.observe(page)
    observer.observe(plays)
    dialog.addEventListener('close', () => observer.disconnect(), { once: true })
    sync()
  }
}

// Native Escape, Close and a tap on the dimmed table all return to the
// same spot. Committing a move has already cleared the selection.
dialog.addEventListener('close', () => {
  if (dialog.open || !dialog.classList.contains('card-preview')) return
  dialog.className = ''
  dialog.replaceChildren()
  if (!selection.startsWith('c')) return
  const id = selection
  selection = beforeCard
  drawBoard('select')
  main.querySelector<HTMLElement>(`.portrait-btn[data-key="${id}"]`)?.focus({ preventScroll: true })
})
dialog.addEventListener('click', (event) => {
  if (event.target !== dialog || !dialog.classList.contains('card-preview')) return
  const { left, right, top, bottom } = dialog.getBoundingClientRect()
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)
    dialog.close()
})

function show(heading: string, body: string, preserve = false) {
  clearSequence()
  tour.close()
  dialog.className = ''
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

function setup(keep = false) {
  const ranks = Array.from({ length: 8 }, (_, i) =>
    btn(String(i + 1), 'rank', i, rank === i ? 'selected' : 'soft')
  ).join('')
  const saves = Object.values(slots)
    .flatMap((s) => (s && s !== game ? [btn('Resume ' + modeLabel(s.mode), 'switch', s.mode.kind)] : []))
    .join('')
  const mode = game.mode
  const roster = rosterOf(mode)
  show(
    'Play',
    (roster
      ? tag('Playing · ' + roster.title) +
        '<p>' +
        roster.premise +
        '</p>' +
        btn('Read the story', 'playbill', '', 'link-btn')
      : '') +
      tag('Starting rank') +
      '<div class="ranks">' +
      ranks +
      '</div>' +
      '<p>' +
      title +
      ' · ' +
      cast.length +
      ' grifters in five rackets. Each of the 192 trips brings a different outfit of 16. Each rank raises the nut by at least $3.</p>' +
      btn(setName + ' · ' + cast.length, 'cast') +
      btn('New trip · Rank ' + (rank + 1), 'ask', 'challenge', 'primary') +
      '<h3>Three-trip circuit</h3><p>After a win, hide a gaff in a berth. Whoever gets that berth gains its talent for the rest of the circuit. Ranks rise by two each trip up to 8. Losing ends the circuit.</p>' +
      btn('New circuit', 'ask', 'journey', 'primary') +
      (saves ? '<h3>Other saves</h3>' + saves : '') +
      '<h3>Practice</h3>' +
      btn('Original fixed puzzles', 'practice'),
    keep
  )
}
function study(keep = false) {
  const buttons = deals
    .map((d, i) =>
      btn(two(i + 1) + hint(d.target + ' pts'), 'study', i, practice === i ? 'selected' : 'soft')
    )
    .join('')
  const presetsUI = Object.keys(presets)
    .map((name) => btn(name, 'preset', name))
    .join('')
  const powerUI = powers
    .slice(0, 6)
    .map((p) => {
      const selected = enabled.includes(p)
      return btn(
        (selected ? icon('Selected') + ' ' : '') + p,
        'power',
        p,
        selected ? 'selected' : 'soft',
        enabled.length === 3 && !selected,
        selected
      )
    })
    .join('')
  show(
    'Classic studies',
    '<p>These eight orders and their guides are fixed. They use the original rules. Choose a preset, three abilities or plain cards.</p><div class="ranks">' +
      buttons +
      '</div><div class="options">' +
      presetsUI +
      powerUI +
      btn('Clear', 'preset') +
      '</div>' +
      btn(
        enabled.length ? 'Play with inscriptions' : 'Play plain cards',
        'ask',
        'single',
        'primary',
        !!enabled.length && enabled.length !== 3
      ),
    keep
  )
}
function reward() {
  const m = game.mode
  if ((m.kind !== 'journey' && m.kind !== 'run') || outcome(table, current()) !== 'won' || indexOf(m) >= 2)
    return
  const options = m.kind === 'run' ? optionsAfter(m.choices) : offers(m).map((p) => [p])
  const next = tableFor(
    m.kind === 'run'
      ? blank(indexOf(m) + 1)
      : {
          ...challenge(m.order[indexOf(m) + 1]!, Math.min(7, rankOf(m) + 2), m.edition),
          set: m.set,
        }
  )
  show(
    next.set ? 'Choose a gaff' : 'Choose a reward',
    tag((next.set ? 'Next nut · $' : 'Next target · ') + next.target) +
      '<p>' +
      presentation(next).opening(next) +
      '</p><p>' +
      (m.kind === 'journey'
        ? m.set
          ? 'The gaff stays in this berth. Each new occupant keeps their own talents too.'
          : 'Add an ability to the indicated serial for every remaining deal. Its printed text stays active.'
        : 'Choose your next inscription.') +
      '</p>' +
      options
        .map((set, i) =>
          btn(
            set
              .map(
                ([id, p]) =>
                  '<b>' +
                  presentation(next).rewardLabel(next, id) +
                  ' · ' +
                  (next.set ? printing(next.set)[p].name : p) +
                  '</b>' +
                  hint(next.set ? printing(next.set)[p].text : inscription(next.deck[id]!, p))
              )
              .join(''),
            'accept',
            i,
            'choice'
          )
        )
        .join('')
  )
}
// Classic studies and saved decks from earlier editions use their own rules.
function archiveGuide() {
  if (table.set) return
  // A working position must never give away its own future through the guide.
  const m = game.mode
  const activeIds = Object.values(slots).flatMap((s) => (s && fresh(s.mode) ? s.mode.order : []))
  let mode = m
  if (fresh(m) && outcome(table, current()) === 'playing') {
    let example = (m.order[indexOf(m)]! + 1) % orders.length
    while (activeIds.includes(example)) example = (example + 1) % orders.length
    mode = challenge(example, rankOf(m), m.set ? undefined : m.edition)
  }
  demo = { mode, moves: guideFor(mode), step: 0, scroll: main.scrollTop }
  selection = ''
  drawBoard('new')
}
function resume() {
  const old = demo?.scroll ?? main.scrollTop
  demo = null
  selection = ''
  drawBoard('select')
  main.scrollTop = old
}
function select(button: HTMLButtonElement) {
  const { action, key: id = '' } = button.dataset,
    n = Number(id)
  switch (action) {
    case 'playbill':
      playbill()
      break
    case 'retry':
      if (table.set && game.mode.kind === 'challenge' && outcome(table, current()) === 'lost')
        change({ mode: game.mode, moves: [] })
      break
    case 'turn-motion':
      motion = !motion
      write('turn-motion', motion ? 'on' : 'off')
      button.textContent = 'Turn animations · ' + (motion ? 'On' : 'Off')
      break
    case 'move': {
      const m = legal(table, current())[n]
      if (m && !demo) commit(m)
      break
    }
    case 'select':
      if (table.set && id.startsWith('c')) beforeCard = selection
      selection = id
      drawBoard('select')
      break
    case 'undo':
      undo()
      break
    case 'card-plays': {
      const page = dialog.querySelector<HTMLElement>('.print-scroll')!
      const plays = page.querySelector<HTMLElement>('.print-plays')!
      page.scrollTop = button.classList.contains('up') ? 0 : plays.offsetTop
      break
    }
    case 'flip':
      button.classList.toggle('turning', motion)
      button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'))
      break
    case 'cast':
      show(setName, directory(table.set))
      break
    case 'rules':
      show(
        'How to play',
        (table.set
          ? '<p>Tap Tips for a walkthrough of your board. Automatic tips appear once as you play. Restart tips to see them again without affecting your trip.</p>' +
            btn(tour.off ? 'Automatic tips · Off' : 'Automatic tips · On', 'tips-toggle') +
            btn('Restart tips', 'tips-reset') +
            btn('Turn animations · ' + (motion ? 'On' : 'Off'), 'turn-motion')
          : '') +
          '<ol>' +
          presentation(table)
            .rules(table)
            .map((r) => '<li>' + r + '</li>')
            .join('') +
          '</ol><p>Undo stops at a reveal or the end of a live trip. Practice has unrestricted undo and its own guides.</p>' +
          (table.set ? btn(setName + ' · ' + cast.length, 'cast') : '') +
          (table.set === setID
            ? '<h3>Shared talents</h3><p>Each grifter also has a personal trick. Tap a portrait to see both. Stall bonuses count for whoever actually covers the hook, including a ringer.</p>'
            : '<h3>Abilities</h3>') +
          (table.set ? legend() : '') +
          powers
            .map(
              (p) =>
                '<p><b>' +
                (table.set ? printing(table.set)[p].name : p) +
                '</b> · ' +
                (table.set ? printing(table.set)[p].text : inscription(table.deck[0]!, p)) +
                '</p>'
            )
            .join('')
      )
      break
    case 'history':
      show(
        'Move log',
        tag(modeLabel(game.mode)) +
          '<ol>' +
          game.moves
            .map(
              (m, i) =>
                '<li>' +
                (table.set ? stage.history : archive.explain)(table, states[i]!, m) +
                hint(presentation(table).units + ' · ' + score(table, states[i + 1]!)) +
                '</li>'
            )
            .join('') +
          '</ol>' +
          (!game.moves.length ? '<p>Your first move will appear here.</p>' : '')
      )
      break
    case 'deals':
      rank = fresh(game.mode) ? game.mode.rank : 0
      setup()
      break
    case 'rank':
      rank = n
      setup(true)
      break
    case 'switch': {
      const s = slots[id as Mode['kind']]
      if (s) change(s, false)
      break
    }
    case 'practice':
      enabled = []
      practice = 0
      study()
      break
    case 'study':
      practice = n
      study(true)
      break
    case 'preset':
      enabled = [...(presets[id] ?? [])]
      study(true)
      break
    case 'power':
      enabled = enabled.includes(id as Power) ? enabled.filter((p) => p !== id) : [...enabled, id as Power]
      study(true)
      break
    case 'ask':
      askReplace(id as 'challenge' | 'journey' | 'single')
      break
    case 'start':
      startNew(id as 'challenge' | 'journey' | 'single')
      break
    case 'again':
    case 'advance': {
      const m = game.mode
      if (!fresh(m)) change({ mode: m, moves: [] })
      else {
        rank = Math.min(7, m.rank + Number(action === 'advance'))
        startNew(m.kind)
      }
      break
    }
    case 'tips':
      explainBoard(true)
      break
    case 'tip-stop':
      tour.stop()
      break
    case 'tip-back':
      tour.back()
      break
    case 'tip-next':
      tour.next()
      break
    case 'tips-toggle':
      tour.toggle()
      button.textContent = tour.off ? 'Automatic tips · Off' : 'Automatic tips · On'
      break
    case 'tips-reset':
      tour.reset()
      dialog.close()
      explainBoard(true)
      break
    case 'guide':
      archiveGuide()
      break
    case 'step':
    case 'prev':
      if (demo) {
        demo.step += action === 'step' ? 1 : -1
        drawBoard('guide')
      }
      break
    case 'resume':
      resume()
      break
    case 'close':
      dialog.close()
      break
    case 'reward':
      reward()
      break
    case 'accept': {
      const m = game.mode
      if (indexOf(m) >= 2 || outcome(table, current()) !== 'won') break
      if (m.kind === 'journey') change({ mode: { ...m, picks: [...m.picks, n] }, moves: [] })
      if (m.kind === 'run') change({ mode: { ...m, choices: [...m.choices, n] }, moves: [] })
    }
  }
}
document.addEventListener('click', (event) => {
  const control =
    event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button[data-action]') : null
  if (control && !control.disabled && !control.closest('[inert]')) select(control)
})
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || dialog.open) return
  if (stopSequence) finishSequence()
  else if (tour.open) tour.close(true)
  else if (demo) resume()
  else if (selection) {
    selection = ''
    drawBoard('select')
  }
})
const live = document.createElement('span')
live.className = 'live'
live.setAttribute('role', 'status')
app.append(live)
persist()
drawBoard(!active && !game.moves.length ? 'deal' : 'new')
