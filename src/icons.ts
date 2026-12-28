import type { Trait } from './cards.ts'

// Keep visible text beside every symbol. The drawing is decorative.
const glyphs = {
  Ready: '<path fill="currentColor" d="M14 2 4 14h7l-1 8 10-13h-7Z"/>',
  Passive: '<path d="M4 11a8 8 0 0 1 14-4l2 3m0-6v6h-6M20 13a8 8 0 0 1-14 4l-2-3m0 6v-6h6"/>',
  Bonus: '<path fill="currentColor" d="m12 2 3 6.5 7 .8-5.2 5 1.5 7.2-6.3-3.6-6.3 3.6 1.5-7.2-5.2-5 7-.8z"/>',
  Timed: '<path d="M5 3h14M5 21h14M7 3v3c0 5 10 7 10 12v3M17 3v3c0 5-10 7-10 12v3M9 18h6"/>',
  Spent: '<path stroke-width="3" d="m4 13 5 5L20 6"/>',
  Music:
    '<path d="M8 17V5l12-3v13M8 9l12-3"/><ellipse cx="5.3" cy="18" rx="3.1" ry="2.6" fill="currentColor"/><ellipse cx="17" cy="15.5" rx="3" ry="2.6" fill="currentColor"/>',
  Flowers:
    '<path d="M12 6C9-3 1 6 7 9c-9-1-5 11 1 6-4 9 10 9 7 1 8 5 10-8 2-6 7-6-4-11-5-4Z"/><circle cx="12" cy="11" r="3"/>',
  Oratory: '<path d="M5 4h14q3 0 3 3v8q0 3-3 3h-6l-6 4v-4H5q-3 0-3-3V7q0-3 3-3ZM7 9h10M7 13h6"/>',
  Dance: '<path d="M11 3q-2 7-8 12-1 8 6 4l5-8M15 3q0 8-3 13-1 7 6 4l2-12M7 11l4 3M14 12l5 2"/>',
  Games:
    '<rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3" d="M8 8h.1M16 8h.1M12 12h.1M8 16h.1M16 16h.1"/>',
  Crown: '<path d="M4 16 2 6l6 5 4-8 4 8 6-5-2 10zM5 20h14"/>',
  Bell: '<path d="M5 11a7 7 0 0 1 14 0c0 4 1 5 2 6H3c1-1 2-2 2-6ZM10 20q2 3 4 0M12 2v2"/>',
}

export function icon(name: keyof typeof glyphs) {
  return `<svg class="sigil" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${glyphs[name]}</svg>`
}

const signs: Record<Trait, string> = {
  Red: '<span class="swatch Red" aria-hidden="true"></span>',
  Blue: '<span class="swatch Blue" aria-hidden="true"></span>',
  Green: '<span class="swatch Green" aria-hidden="true"></span>',
  Violet: '<span class="swatch Violet" aria-hidden="true"></span>',
  Gold: '<span class="swatch Gold" aria-hidden="true"></span>',
  Moon: icon('Music'),
  Leaf: icon('Flowers'),
  Crown: icon('Oratory'),
  Star: icon('Dance'),
  Key: icon('Games'),
}

export const traitIcon = (t: Trait) => signs[t]
