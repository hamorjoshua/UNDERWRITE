import { icon } from './icons.ts'
import { btn } from './pieces.ts'
import { title } from './print.ts'

export type Tip = { id: string; target: string; title: string; text: string; auto: boolean }
type Progress = { off: boolean; seen: string[] }

// Kept apart from game saves. Players updating an established game can opt in
// from Rules, or ask for one walkthrough without changing their preference.
export function progress(raw: string | null, returning: boolean): Progress {
  try {
    const p = JSON.parse(raw ?? 'null')
    if (
      typeof p?.off === 'boolean' &&
      Array.isArray(p.seen) &&
      p.seen.every((v: unknown) => typeof v === 'string')
    )
      return { off: p.off, seen: p.seen }
  } catch {
    /* An unreadable preference never invalidates a deal. */
  }
  return { off: returning, seen: [] }
}

export function automatic(steps: Tip[], prefs: Progress) {
  if (prefs.off) return []
  const fresh = steps.filter((t) => t.auto && !prefs.seen.includes(t.id))
  // Give the opening room for three short steps. Space later lessons out.
  return fresh.slice(0, steps[0]?.id === 'goal' && steps[0].auto ? 3 : 1)
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))

export function createTour(app: HTMLElement, mark: string, prefs: Progress, save: (data: string) => void) {
  const ring = document.createElement('div')
  ring.className = 'tip-ring'
  ring.setAttribute('aria-hidden', 'true')
  const bubble = document.createElement('aside')
  bubble.className = 'tip'
  bubble.setAttribute('aria-labelledby', 'tip-heading')
  bubble.setAttribute('aria-live', 'polite')
  bubble.setAttribute('aria-atomic', 'true')
  ring.hidden = bubble.hidden = true
  app.append(ring, bubble)

  let steps: Tip[] = []
  let index = 0
  let manual = false
  let target: HTMLElement | null = null
  const observer = new ResizeObserver(() => place(true))
  const persist = () => save(JSON.stringify(prefs))

  function remember(step = steps[index]) {
    if (step && !prefs.seen.includes(step.id)) {
      prefs.seen.push(step.id)
      persist()
    }
  }
  function close(restore = false) {
    if (!target) return
    remember()
    observer.disconnect()
    document.removeEventListener('scroll', track, true)
    ring.hidden = bubble.hidden = true
    if (restore) {
      const focus = manual
        ? app.querySelector<HTMLElement>('[data-action="tips"]')
        : (target.closest('button') ?? app.querySelector<HTMLElement>('[data-action="tips"]'))
      focus?.focus({ preventScroll: true })
    }
    target = null
    steps = []
  }
  function track() {
    place(false)
  }

  // Work in the frame's coordinates, including the update bar, notches and
  // home indicator. Main and the repair drawer scroll independently.
  function place(reveal: boolean): void {
    if (!target) return
    const frame = app.getBoundingClientRect()
    const header = app.querySelector('header')!
    const padding = getComputedStyle(header)
    const left = frame.left + parseFloat(padding.paddingLeft) + 9
    const right = frame.right - parseFloat(padding.paddingRight) - 9
    const top = frame.top + parseFloat(padding.paddingTop) + 5
    const bottom = app.querySelector('.tools')!.getBoundingClientRect().top - 6
    const area = target.closest('main, .dock')?.getBoundingClientRect()
    if (reveal && area) target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    const r = target.getBoundingClientRect()
    const y1 = Math.max(r.top, area?.top ?? top)
    const y2 = Math.min(r.bottom, area?.bottom ?? bottom)
    const x = (r.left + r.right) / 2
    const y = (y1 + y2) / 2
    const gap = 15
    const beside = Math.max(r.left - left, right - r.right) - gap
    const side = beside >= 290 || (bottom - top < 390 && beside >= 245)
    bubble.style.width = Math.min(344, side ? beside : right - left) + 'px'
    const width = bubble.offsetWidth
    // Measure unconstrained content before choosing an edge. The previous
    // step may have been squeezed into a much smaller space.
    const copy = bubble.querySelector<HTMLElement>('.tip-copy')!
    const height = bubble.offsetHeight + copy.scrollHeight - copy.clientHeight
    const below = bottom - y2
    const above = y1 - top
    // On small phones a card can sit too close to the middle for either
    // edge. Make room once, without pulling against a player's own scroll.
    if (reveal && !side && Math.max(above, below) < height + gap) {
      const page = target.closest('main')
      if (page && page.scrollHeight > page.clientHeight && r.height < page.clientHeight) {
        const old = page.scrollTop
        page.scrollTop += Math.min(r.top - area!.top, Math.ceil(height + gap - below))
        if (old !== page.scrollTop) return place(false)
      }
    }
    const inDrawer = !!target.closest('.dock')
    const down =
      (below >= height + gap && (!inDrawer || above < height + gap)) ||
      (above < height + gap && below > above)
    const after = right - r.right >= r.left - left
    const edge = side ? (after ? 'left' : 'right') : down ? 'top' : 'bottom'
    const space = (down ? below : above) - gap
    const visible = y2 > y1
    const limit = side || !visible ? bottom - top : Math.min(bottom - top, Math.max(124, space))
    bubble.style.setProperty('--tip-room', limit + 'px')
    const h = bubble.offsetHeight
    const bx = clamp(
      side ? (after ? r.right + gap : r.left - gap - width) : x - width / 2,
      left,
      right - width
    )
    const by = clamp(side ? y - h / 2 : down ? y2 + gap : y1 - gap - h, top, bottom - h)
    bubble.style.left = bx - frame.left + 'px'
    bubble.style.top = by - frame.top + 'px'
    bubble.dataset.edge = visible ? edge : ''
    const pointer = side ? clamp(y - by, 18, h - 18) : clamp(x - bx, 18, width - 18)
    bubble.style.setProperty('--tip-point', pointer + 'px')
    ring.hidden = !visible
    if (visible)
      Object.assign(ring.style, {
        left: r.left - frame.left - 3 + 'px',
        top: y1 - frame.top - 3 + 'px',
        width: r.width + 6 + 'px',
        height: y2 - y1 + 6 + 'px',
      })
  }
  function render() {
    observer.disconnect()
    const step = steps[index]!
    target = app.querySelector<HTMLElement>(step.target)!
    const count = steps.length > 1 ? `${index + 1} of ${steps.length}` : 'Tip'
    bubble.innerHTML =
      `<div class="tip-paper"><div class="tip-line">${mark}${title}<span>${count}</span></div>` +
      '<div class="tip-copy"><h2 id="tip-heading"></h2><p id="tip-description"></p></div><div class="tip-nav">' +
      btn(manual ? 'Close' : 'Skip tips', 'tip-stop', '', 'link-btn') +
      (index ? btn('Back', 'tip-back', '', 'back') : '') +
      btn(index + 1 === steps.length ? 'Got it' : 'Next ' + icon('Next'), 'tip-next', '', 'primary') +
      '</div></div>'
    bubble.querySelector('h2')!.textContent = step.title
    bubble.querySelector('p')!.textContent = step.text
    bubble.hidden = false
    place(true)
    observer.observe(app)
    observer.observe(target)
    observer.observe(app.querySelector('main')!)
    document.addEventListener('scroll', track, true)
    const next = bubble.querySelector<HTMLElement>('[data-action="tip-next"]')!
    next.setAttribute('aria-describedby', 'tip-heading tip-description')
    next.focus({ preventScroll: true })
  }
  function start(all: Tip[], requested = false) {
    close()
    manual = requested
    const available = all.filter((step) => app.querySelector(step.target))
    steps = manual ? available : automatic(available, prefs)
    index = 0
    if (steps.length) render()
  }
  return {
    start,
    close,
    // Native modal dialogs make the board's floating tips inert. Keep the
    // same one-time lesson next to the relevant plays without covering art.
    inline(container: HTMLElement, all: Tip[]) {
      const modal = container.closest('dialog')!
      const [tip] = automatic(all.filter((step) => modal.querySelector(step.target)), prefs)
      if (!tip) return
      const note = document.createElement('p')
      note.className = 'card-tip'
      note.textContent = tip.text
      container.prepend(note)
      const seen = new IntersectionObserver(([entry]) => {
        if (!entry?.isIntersecting) return
        remember(tip)
        seen.disconnect()
      })
      seen.observe(note)
      modal.addEventListener('close', () => seen.disconnect(), { once: true })
    },
    get open() {
      return !!target
    },
    get off() {
      return prefs.off
    },
    next() {
      if (index + 1 === steps.length) return close(true)
      remember()
      index++
      render()
    },
    back() {
      if (index) {
        index--
        render()
      }
    },
    stop() {
      if (!manual) prefs.off = true
      close(true)
      persist()
    },
    toggle() {
      prefs.off = !prefs.off
      persist()
    },
    reset() {
      prefs = { off: false, seen: [] }
      persist()
    },
  }
}
