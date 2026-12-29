import { tag } from './pieces.ts'

// Times are offsets from the start of the reveal. The engine has already
// finished and saved the move. Only this presentation owns temporary totals.
export type Sequence = {
  html: string
  pair: string
  heading: string
  start: number
  cues: { at: number; score?: number }[]
}

export function playSequence(
  app: HTMLElement,
  scene: Sequence,
  target: number,
  done: () => void,
  delay = 0
) {
  const main = app.querySelector('main')!
  const board = app.querySelectorAll<HTMLElement>(':scope > header, :scope > main, :scope > footer')
  const meter = app.querySelector<HTMLElement>('.meter i')!
  const total = app.querySelector<HTMLElement>('.amount')!
  const turn = app.querySelector<HTMLElement>('.turn-label')!
  const final = { turn: turn.innerHTML, score: total.textContent!, width: meter.style.width }
  const layer = document.createElement('section')
  layer.className = 'sequence-stage'
  layer.setAttribute('aria-label', scene.heading)
  const action = matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Click'
  layer.innerHTML = `<div class="performance">${scene.html}</div>
    <button type="button" class="link-btn skip-sequence">${action} anywhere to continue</button>`
  for (const region of board) region.inert = true
  app.classList.add('performing')
  turn.innerHTML = tag(scene.heading)
  function showScore(points: number) {
    total.textContent = String(points)
    meter.style.width = Math.min(100, (100 * points) / target) + '%'
  }
  showScore(scene.start)
  // Capture the whole click, including taps over the toolbar. A scroll or a
  // press alone must never dismiss the result or activate the next board.
  function dismiss(event: MouseEvent) {
    event.preventDefault()
    event.stopPropagation()
    done()
  }
  document.addEventListener('click', dismiss, true)
  const prompt = layer.querySelector('button')!
  // The last pair can finish turning before the watch appears. Dismissal
  // and the temporary score are already active throughout that turn.
  function reveal() {
    app.append(layer)
    prompt.focus({ preventScroll: true })
  }
  const timers = scene.cues.map(({ at, score }, i) =>
    window.setTimeout(() => {
      for (const el of layer.querySelectorAll<HTMLElement>(`[data-beat="${i}"]`)) {
        el.classList.add('shown')
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      }
      if (score !== undefined) {
        showScore(score)
        total.animate([{ color: '#fff', transform: 'scale(1.22)' }, { transform: 'scale(1)' }], {
          duration: 300,
        })
      }
    }, delay + at)
  )
  if (delay) timers.push(window.setTimeout(reveal, delay))
  else reveal()
  return () => {
    document.removeEventListener('click', dismiss, true)
    timers.forEach(clearTimeout)
    const focused = document.activeElement === prompt
    layer.remove()
    for (const region of board) region.inert = false
    app.classList.remove('performing')
    total.textContent = final.score
    meter.style.width = final.width
    turn.innerHTML = final.turn
    if (focused)
      main
        .querySelector<HTMLElement>('.result button, .last-turn, .table button')
        ?.focus({ preventScroll: true })
  }
}
