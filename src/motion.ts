// Only the table owns interactive cards. The moving copies are inert and clipped
// to the play area, even when a drawer opens or the player scrolls mid-deal.
type Origin = { rect: DOMRect; node: HTMLElement }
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

export function animate(main: HTMLElement, from: Map<string, Origin>) {
  const opening = !from.size
  const to = capture()
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (opening) return
    for (const [id, { node, rect }] of to) {
      const old = from.get(id)?.rect
      if (!old || Math.abs(old.left - rect.left) > 1 || Math.abs(old.top - rect.top) > 1)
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
  let count = 0,
    dealt = 0
  const ease = 'cubic-bezier(.2,.65,.28,1)'

  function fly({ node, rect }: Origin, frames: Keyframe[], duration: number, delay = 0, flip = false) {
    const card = document.createElement('div')
    card.className = 'travel'
    Object.assign(card.style, {
      left: rect.left - bounds.left + 'px',
      top: rect.top - area.top + 'px',
      width: rect.width + 'px',
      height: rect.height + 'px',
    })
    const face = node.cloneNode(true) as HTMLElement
    face.removeAttribute('data-piece')
    card.append(face)
    if (flip) plane.prepend(card)
    else plane.append(card)
    node.classList.add('in-flight')
    if (flip) {
      const back = document.createElement('div')
      back.className = 'card-back'
      card.append(back)
      const options = { duration: duration * 0.58, delay: delay + duration * 0.22, fill: 'both' as const }
      back.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(180deg)' }], options)
      face.animate([{ transform: 'rotateY(-180deg)' }, { transform: 'rotateY(0deg)' }], options)
    }
    count++
    const motion = card.animate(frames, { duration, delay, fill: 'both', easing: ease })
    motion.onfinish = motion.oncancel = () => {
      node.classList.remove('in-flight')
      card.remove()
      count--
      if (count === 0 && plane === layer) settle()
    }
  }

  for (const [id, target] of to) {
    const { rect } = target
    const old = from.get(id)?.rect
    from.delete(id)
    if (!visible(rect) && !(old && visible(old))) continue
    const x = rect.left + rect.width / 2,
      y = rect.top + rect.height / 2
    if (!old) {
      // A single stack for the opening hand. Later draws come from the right.
      const dx = bounds.left + bounds.width * (opening ? 0.5 : 0.94) - x
      const dy = area.top + area.height * (opening ? 0.36 : 0.55) - y
      cardFromStack(target, dx, dy, dealt++)
      continue
    }
    const dx = old.left + old.width / 2 - x,
      dy = old.top + old.height / 2 - y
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
  for (const old of from.values()) {
    if (visible(old.rect))
      fly(old, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(24px) rotate(5deg) scale(.85)' }], 210)
  }
  if (!count) settle()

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
      true
    )
  }
}
