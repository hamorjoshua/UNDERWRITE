// Only the table owns interactive cards. The moving copies are inert and clipped
// to the play area, even when a drawer opens or the player scrolls mid-deal.
type Origin = { rect: DOMRect; node: HTMLElement }
export const turnDuration = 900
const pieces = () => Array.from(document.querySelectorAll<HTMLElement>('main [data-piece]'))
export function capture() {
  const from = new Map<string, Origin>()
  for (const node of pieces()) {
    const rect = node.getBoundingClientRect()
    if (rect.width && rect.height) from.set(node.dataset.piece!, { rect, node })
  }
  return from
}

let layer: HTMLElement | undefined
export function settle() {
  if (!layer) return
  layer.remove()
  layer = undefined
  for (const card of pieces()) card.classList.remove('in-flight')
}

// The bell takes over the board. These cards turn at center stage and
// fade, so they only need a starting position, not a landing position.
function bellCards(html: string, from: Map<string, Origin>) {
  const pair = document.createElement('div')
  pair.innerHTML = html
  const cards = new Map<string, Origin>()
  for (const node of pair.querySelectorAll<HTMLElement>('[data-piece]')) {
    const id = node.dataset.piece!
    const old = from.get(id)
    if (old) cards.set(id, { node, rect: old.rect })
  }
  return cards
}

export function animate(
  main: HTMLElement,
  from: Map<string, Origin>,
  { bellPair = '', afterTurn }: { bellPair?: string; afterTurn?: () => void } = {}
) {
  const opening = !from.size
  const to = bellPair ? bellCards(bellPair, from) : capture()
  const turns = new Set<string>()
  for (const [id, target] of to) {
    const old = from.get(id)
    if (old && old.node.dataset.role !== target.node.dataset.role) turns.add(id)
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (opening) return
    for (const [id, { node, rect }] of to) {
      const old = from.get(id)
      if (
        !old ||
        turns.has(id) ||
        Math.abs(old.rect.left - rect.left) > 1 ||
        Math.abs(old.rect.top - rect.top) > 1
      )
        node.classList.add('arrived')
    }
    return
  }
  const area = main.getBoundingClientRect()
  const visible = (r: DOMRect) =>
    r.bottom > area.top && r.top < area.bottom && r.right > area.left && r.left < area.right
  const wrap = main.querySelector<HTMLElement>('.wrap')!
  const bounds = wrap.getBoundingClientRect()
  const plane = document.createElement('div')
  plane.className = 'flights'
  plane.setAttribute('aria-hidden', 'true')
  plane.inert = true
  plane.style.top = area.top - bounds.top + 'px'
  plane.style.height = area.height + 'px'
  layer = plane
  wrap.append(plane)
  if (turns.size && !bellPair) {
    const shade = document.createElement('div')
    shade.className = 'turn-shade'
    plane.append(shade)
    shade.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.73 }, { opacity: 0 }], {
      duration: turnDuration,
    })
  }
  let count = 0,
    dealt = 0
  const ease = 'cubic-bezier(.2,.65,.28,1)'

  function copy(node: HTMLElement, turning = false) {
    const face = node.cloneNode(true) as HTMLElement
    face.removeAttribute('data-piece')
    if (turning) {
      face.classList.remove('tile', 'partner', 'strip')
      face.classList.add('sample')
    }
    return face
  }

  function fly(
    { node, rect }: Origin,
    frames: Keyframe[],
    duration: number,
    delay = 0,
    reverse?: 'deck' | Origin
  ) {
    const card = document.createElement('div')
    card.className = 'travel'
    Object.assign(card.style, {
      left: rect.left - bounds.left + 'px',
      top: rect.top - area.top + 'px',
      width: rect.width + 'px',
      height: rect.height + 'px',
    })
    const turn = reverse && reverse !== 'deck' ? reverse : undefined
    const face = copy(node, !!turn)
    card.append(face)
    if (reverse === 'deck') plane.prepend(card)
    else plane.append(card)
    node.classList.add('in-flight')
    if (reverse) {
      const back = turn ? copy(turn.node, true) : document.createElement('div')
      if (turn) card.classList.add('role-turn')
      else back.className = 'card-back'
      card.append(back)
      const options = turn
        ? { duration: duration * 0.45, delay: duration * 0.1, fill: 'both' as const, easing: 'ease-in-out' }
        : { duration: duration * 0.58, delay: delay + duration * 0.22, fill: 'both' as const }
      const angle = turn?.node.dataset.role === 'Worker' ? -180 : 180
      back.animate([{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${angle}deg)` }], options)
      face.animate([{ transform: `rotateY(${-angle}deg)` }, { transform: 'rotateY(0deg)' }], options)
    }
    count++
    const motion = card.animate(frames, { duration, delay, fill: 'both', easing: turn ? 'linear' : ease })
    motion.onfinish = motion.oncancel = () => {
      node.classList.remove('in-flight')
      card.remove()
      count--
      if (count === 0 && plane === layer) {
        settle()
        if (turns.size) afterTurn?.()
      }
    }
  }

  for (const [id, target] of to) {
    const { rect } = target
    const source = from.get(id)
    from.delete(id)
    const old = source?.rect
    const changed = turns.has(id)
    if (!changed && !visible(rect) && !(old && visible(old))) continue
    const x = rect.left + rect.width / 2,
      y = rect.top + rect.height / 2
    if (!old || !source) {
      // A single stack for the opening hand. Later draws come from the right.
      const dx = bounds.left + bounds.width * (opening ? 0.5 : 0.94) - x
      const dy = area.top + area.height * (opening ? 0.36 : 0.55) - y
      cardFromStack(target, dx, dy, dealt++)
      continue
    }
    const dx = old.left + old.width / 2 - x,
      dy = old.top + old.height / 2 - y
    if (changed) {
      // Rack tiles and paired cards have different shapes. Use one portrait
      // frame for both sides in flight, then settle into the new layout.
      const frame = new DOMRect(x - 105, y - 155, 210, 310)
      const fit = (r: DOMRect) => Math.min(r.width / frame.width, r.height / frame.height)
      // Keep both prints visible even when the job is below the fold.
      const role = target.node.dataset.role ?? source.node.dataset.role
      const spread = Math.min(bounds.width / 4, 120)
      const offset = turns.size === 1 ? 0 : role === 'Decoy' ? -spread : spread
      const tx = bounds.left + bounds.width / 2 + offset - x
      const ty = area.top + area.height * 0.48 - y
      const zoom = Math.min(1, (spread * 1.8) / frame.width, (area.height * 0.9) / frame.height)
      const raised = `translate(${tx}px,${ty}px) scale(${zoom})`
      fly(
        { node: target.node, rect: frame },
        [
          { transform: `translate(${dx}px,${dy}px) scale(${fit(old)})`, easing: ease },
          { transform: raised, offset: 0.32 },
          { transform: raised, opacity: 1, offset: 0.74, easing: 'ease-in-out' },
          bellPair ? { transform: raised, opacity: 0 } : { transform: `scale(${fit(rect)})` },
        ],
        turnDuration,
        0,
        source
      )
      continue
    }
    const distance = Math.hypot(dx, dy)
    if (distance < 1 && Math.abs(old.width - rect.width) < 1) continue
    const scale = Math.sqrt((old.width * old.height) / (rect.width * rect.height))
    const lift = Math.min(20, distance / 8)
    fly(
      target,
      [
        { transform: `translate(${dx}px,${dy}px) scale(${scale})` },
        {
          transform: `translate(${dx * 0.5}px,${dy * 0.5 - lift}px) rotate(${(Math.sign(dx) * lift) / 6}deg) scale(${(scale + 1) * 0.53})`,
          offset: 0.5,
        },
        { transform: 'none' },
      ],
      Math.min(370, 185 + distance * 0.55)
    )
  }
  if (!bellPair) {
    for (const old of from.values()) {
      if (visible(old.rect))
        fly(old, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(24px) rotate(5deg) scale(.85)' }], 210)
    }
  }
  if (!count) settle()
  return turns.size > 0

  function cardFromStack(target: Origin, dx: number, dy: number, i: number) {
    const width = Math.min(115, bounds.width * 0.24)
    // Identical backs while stacked, even if faces land in different layouts.
    const w = width / target.rect.width,
      h = (width * 1.45) / target.rect.height
    const tilt = dx > 0 ? -7 : 7
    fly(
      target,
      [
        { transform: `translate(${dx + i}px,${dy + i}px) rotate(-6deg) scale(${w},${h})` },
        {
          transform: `translate(${dx * 0.32}px,${dy * 0.32 - 18}px) rotate(${tilt}deg) scale(${w * 0.32 + 0.72}, ${h * 0.32 + 0.72})`,
          offset: 0.68,
        },
        { transform: 'none' },
      ],
      opening ? 480 : 340,
      opening ? 65 + i * 60 : 90 + i * 45,
      'deck'
    )
  }
}
