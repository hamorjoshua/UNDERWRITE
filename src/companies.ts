import type { Card, Clause, Color, Power } from './cards.ts'

export const companies: Record<Color, { name: string; style: string }> = {
  Red: { name: 'The Firecrackers', style: 'Watch the price gap. Three musicians can even lead an equal.' },
  Blue: {
    name: 'The Tide Players',
    style: 'Keep a steady partner or stay free to rescue a worker at the bell.',
  },
  Green: {
    name: 'The Thorn Guild',
    style: 'The florists buy pardons. A cheap lookalike can cover their stars or take their place in jail.',
  },
  Gold: {
    name: 'The Sun Court',
    style: 'Their criers cover Gold stars at any price. Their gamblers can lead outsiders.',
  },
  Violet: {
    name: 'The Midnight Masks',
    style: 'Dancers escape jail once. The rest hide behind equally priced rivals.',
  },
}

// A signature belongs to one print, never to a ribbon. Keep its exact rule
// alongside the words the player sees. Position and arrival order play no part.
type Role = { value: number; power: Power; signature: Clause }
function role(value: number, power: Power, signature: Clause): Role {
  return { value, power, signature }
}
export const roles: Record<string, Role> = {
  // The Firecrackers. The three Double Act musicians have different audiences.
  C01: role(4, 'Margin', {
    text: 'Nella can work behind any 5, even without a match.',
    accepts: ({ backer }) => backer.value === 5,
  }),
  C02: role(5, 'Parity', {
    text: 'Orso can also cover dancers worth up to 5.',
    covers: ({ ward }) => ward.emblem === 'Star' && ward.value <= 5,
  }),
  C03: role(2, 'Margin', {
    text: 'Penny takes 3 extra with a flower seller as decoy.',
    pays: ({ backer }) => (backer.emblem === 'Leaf' ? 3 : 0),
  }),
  C07: role(6, 'Margin', {
    text: 'The Widow can work behind any Red musician, even one worth less.',
    accepts: ({ backer }) => backer.color === 'Red' && backer.emblem === 'Moon',
  }),
  C17: role(3, 'Patron', {
    text: 'As worker, Aunt Cherry takes 4 extra with a Games decoy.',
    pays: ({ backer }) => (backer.emblem === 'Key' ? 4 : 0),
  }),
  C18: role(8, 'Patron', {
    text: 'Silas can also cover any orator, even another 8.',
    covers: ({ ward }) => ward.emblem === 'Crown',
  }),
  C25: role(3, 'Parity', {
    text: 'Sable can also cover any Games worker worth up to 5.',
    covers: ({ ward }) => ward.emblem === 'Key' && ward.value <= 5,
  }),
  C32: role(7, 'Parity', {
    text: 'The Whistler can also cover any Green worker.',
    covers: ({ ward }) => ward.color === 'Green',
  }),

  // The Tide Players. Rescue specialists can instead take a permanent
  // booking and earn a fee for the worker every time they cover.
  C04: role(5, 'Shelter', {
    text: 'Kit adds 3 to the take when covering a worker worth 4.',
    backs: ({ ward }) => (ward.value === 4 ? 3 : 0),
  }),
  C05: role(4, 'Coupon', {
    text: 'Inés takes 2 extra with a Dance decoy, even on the first bell.',
    pays: ({ backer }) => (backer.emblem === 'Star' ? 2 : 0),
  }),
  C14: role(6, 'Coupon', {
    text: 'Any 7 can cover Isola and adds 2 to her take.',
    accepts: ({ backer }) => backer.value === 7,
    pays: ({ backer }) => (backer.value === 7 ? 2 : 0),
  }),
  C19: role(2, 'Coupon', {
    text: 'Mina takes 5 extra with a Blue decoy, even on the first bell.',
    pays: ({ backer }) => (backer.color === 'Blue' ? 5 : 0),
  }),
  C20: role(7, 'Shelter', {
    text: 'Jo adds 2 to the take when covering another dancer.',
    backs: ({ ward }) => (ward.emblem === 'Star' ? 2 : 0),
  }),
  C28: role(9, 'Shelter', {
    text: 'Madam Pearl adds 3 to the take when covering a different coat.',
    backs: ({ ward }) => (ward.color !== 'Blue' ? 3 : 0),
  }),

  // The Thorn Guild. With a profitable garden, freeing someone costs a real job.
  C10: role(3, 'Salvage', {
    text: 'Old Nettles takes 4 extra with a decoy worth 5 or less.',
    pays: ({ backer }) => (backer.value <= 5 ? 4 : 0),
  }),
  C13: role(1, 'Salvage', {
    text: 'Lark takes 5 extra with a Green decoy.',
    pays: ({ backer }) => (backer.color === 'Green' ? 5 : 0),
  }),
  C15: role(5, 'Recourse', {
    text: 'Sister Rue takes 3 extra with an orator as decoy.',
    pays: ({ backer }) => (backer.emblem === 'Crown' ? 3 : 0),
  }),
  C21: role(5, 'Salvage', {
    text: 'Belladonna adds 3 to the take when covering another flower seller.',
    backs: ({ ward }) => (ward.emblem === 'Leaf' ? 3 : 0),
  }),
  C26: role(3, 'Recourse', {
    text: 'Rose takes 3 extra with a decoy in a rival coat.',
    pays: ({ backer }) => (backer.color !== 'Green' ? 3 : 0),
  }),
  C31: role(7, 'Recourse', {
    text: 'Dame Sorrel takes 2 extra with a decoy worth 4 or less.',
    pays: ({ backer }) => (backer.value <= 4 ? 2 : 0),
  }),

  // The Sun Court. The criers bring their own audience.
  C06: role(6, 'Guild', {
    text: 'Father Brass can also cover any musician, even one worth more.',
    covers: ({ ward }) => ward.emblem === 'Moon',
  }),
  C08: role(5, 'Patron', {
    text: 'As worker, Milo takes 3 extra with a decoy worth at least 7.',
    pays: ({ backer }) => (backer.value >= 7 ? 3 : 0),
  }),
  C12: role(8, 'Guild', {
    text: 'Basil adds 2 to the take when covering a Gold worker.',
    backs: ({ ward }) => (ward.color === 'Gold' ? 2 : 0),
  }),
  C22: role(9, 'Patron', {
    text: 'The Prince adds 3 to the take when covering another Games caller.',
    backs: ({ ward }) => (ward.emblem === 'Key' ? 3 : 0),
  }),
  C24: role(4, 'Guild', {
    text: 'Marcel can also cover an orator of any price.',
    covers: ({ ward }) => ward.emblem === 'Crown',
  }),
  C29: role(3, 'Patron', {
    text: 'As worker, Saint Nobody takes 3 extra with a Gold decoy.',
    pays: ({ backer }) => (backer.color === 'Gold' ? 3 : 0),
  }),

  // The Midnight Masks. The dancers have an escape route even when
  // their best partners sit out the bell.
  C09: role(3, 'Reissue', {
    text: 'Dove takes 4 extra with a Violet decoy.',
    pays: ({ backer }) => (backer.color === 'Violet' ? 4 : 0),
  }),
  C11: role(6, 'Accord', {
    text: 'Lucan takes 3 extra behind an equally priced decoy.',
    pays: ({ backer }) => (backer.value === 6 ? 3 : 0),
  }),
  C16: role(7, 'Reissue', {
    text: 'Vesper can work behind any dancer worth at least 5.',
    accepts: ({ backer }) => backer.emblem === 'Star' && backer.value >= 5,
  }),
  C23: role(5, 'Reissue', {
    text: 'Zora takes 3 extra with a decoy worth 6 or 7.',
    pays: ({ backer }) => (backer.value === 6 || backer.value === 7 ? 3 : 0),
  }),
  C27: role(4, 'Accord', {
    text: 'Colm takes 3 extra behind a decoy worth 4 or 5.',
    pays: ({ backer }) => (backer.value === 4 || backer.value === 5 ? 3 : 0),
  }),
  C30: role(2, 'Accord', {
    text: 'Violet Jack takes 4 extra with a flower seller as decoy.',
    pays: ({ backer }) => (backer.emblem === 'Leaf' ? 4 : 0),
  }),
}

// Changes to the shared rules apply only to this print, including its ribbons.
export const shared: Partial<Record<Power, Clause & { when: string }>> = {
  Parity: {
    when: 'As decoy',
    text: 'Cover any equal price, or lead a fellow musician up to 2 crowns dearer.',
    covers: ({ ward, backer }) =>
      ward.value === backer.value || (ward.emblem === backer.emblem && ward.value <= backer.value + 2),
  },
  Patron: {
    when: 'As decoy',
    text: 'Cover anyone priced 1 or 2 crowns below you, even without a match.',
    covers: ({ ward, backer }) => backer.value > ward.value && backer.value <= ward.value + 2,
  },
  Guild: {
    when: 'As decoy',
    text: 'Cover anyone in your coat at any price.',
    covers: ({ ward, backer }) => backer.color === ward.color,
  },
  Reissue: {
    when: 'At the bell or in jail',
    text: 'Earn 2 extra as a worker if your coat or act is barred. Once per deal, use an adjustment to leave jail free.',
    reissue: true,
    pays: ({ ward, risk }) => (ward.color === risk || ward.emblem === risk ? 2 : 0),
  },
  Recourse: {
    when: 'As worker or in jail',
    text: 'Anyone matching your coat or act can cover you or trade places with you in jail, even at a lower price.',
    redeemMatch: true,
    accepts: ({ ward, backer }) => ward.color === backer.color || ward.emblem === backer.emblem,
  },
  Shelter: {
    when: 'At the bell',
    text: 'Add 4 when stepping in as understudy or replacement. From the back room you can cover anyone cheaper for one bell, then both return free.',
    emergency: true,
    backs: ({ repaired }) => (repaired ? 4 : 0),
  },
}

export function signature(card: Card) {
  return card.printKey ? roles[card.printKey]?.signature : undefined
}
