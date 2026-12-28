// Preserve physical positions through a state change. Keep a detached copy only
// for pieces that actually leave play. This code never determines a legal move.
type Origin = { rect: DOMRect; node: HTMLElement; parent: string }
const pieces = () => Array.from(document.querySelectorAll<HTMLElement>('main [data-piece]'))
export function capture() {
  const from = new Map<string, Origin>()
  for (const node of pieces()) {
    const rect = node.getBoundingClientRect()
    if (rect.width)
      from.set(node.dataset.piece!, {
        rect,
        node,
        parent: node.closest<HTMLElement>('[data-seat]')?.dataset.seat ?? '',
      })
  }
  return from
}
export function animate(from: Map<string, Origin>) {
  if (!from.size) return
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (const el of pieces()) {
      const old = from.get(el.dataset.piece!)
      const rect = el.getBoundingClientRect()
      if (!old || Math.abs(old.rect.left - rect.left) > 1 || Math.abs(old.rect.top - rect.top) > 1)
        el.classList.add('arrived')
    }
    return
  }
  const easing = 'cubic-bezier(.19,.69,.28,1)'
  for (const el of pieces()) {
    const id = el.dataset.piece!
    const prior = from.get(id)
    from.delete(id)
    if (!prior) {
      el.animate(
        [
          { opacity: 0, transform: 'translateY(-18px) rotateY(65deg)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 340, easing }
      )
      continue
    }
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) continue
    const parent = el.closest<HTMLElement>('[data-seat]')?.dataset.seat ?? ''
    const same = parent === prior.parent
    const dx = prior.rect.left - rect.left,
      dy = prior.rect.top - rect.top
    if (Math.abs(dx) + Math.abs(dy) < 1 && same) continue
    // An overlay can cross a scrollable hand without being clipped by its edges.
    const flying = el.cloneNode(true) as HTMLElement
    flying.removeAttribute('data-piece')
    flying.setAttribute('aria-hidden', 'true')
    flying.classList.add('travel')
    Object.assign(flying.style, {
      left: rect.left + 'px',
      top: rect.top + 'px',
      width: rect.width + 'px',
      height: rect.height + 'px',
    })
    document.body.append(flying)
    const frames = [
      {
        transform:
          'translate(' +
          dx +
          'px,' +
          dy +
          'px) scale(' +
          prior.rect.width / rect.width +
          ',' +
          prior.rect.height / rect.height +
          ')',
      },
      { transform: 'translate(' + dx * 0.42 + 'px,' + (dy * 0.44 - 16) + 'px) rotate(-3deg)' },
      { transform: 'none' },
    ]
    el.style.visibility = 'hidden'
    const a = flying.animate(frames, { duration: 390, easing })
    const end = () => {
      el.style.visibility = ''
      flying.remove()
    }
    a.onfinish = end
    a.oncancel = end
  }
  for (const { rect, node } of from.values()) {
    if (rect.bottom < 0 || rect.top > innerHeight) continue
    const gone = node.cloneNode(true) as HTMLElement
    gone.setAttribute('aria-hidden', 'true')
    gone.classList.add('travel')
    Object.assign(gone.style, {
      left: rect.left + 'px',
      top: rect.top + 'px',
      width: rect.width + 'px',
      height: rect.height + 'px',
    })
    document.body.append(gone)
    const a = gone.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(28px) scale(.7)' }], {
      duration: 260,
    })
    a.onfinish = a.oncancel = () => gone.remove()
  }
}
