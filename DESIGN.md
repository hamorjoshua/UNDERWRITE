# Ahead of the Wire

## Aboard the steamboat

### Two scenes per grifter

Each play combines the stall scene from one card with the hook scene from another. The mark sees a commotion in the first scene and the score in the second. Leave enough room to see what the grifter is doing. Keep the face, clothes and headwear consistent across the flip, and change the setting, pose and point of view. Keep the prize clear of the corner badges.

The largest garment shows the racket. A visor, cap, head mirror, clerical collar or tiara helps distinguish the pose at playing size. Each portrait occupies a 608-pixel square. Check the silhouette at board size and the hands, expression and prize in the enlarged card. The stall and hook sheets share the coordinates in `src/cast.json`. The card back shown in motion carries the ship’s wheel. The paddle steamer appears on the trip banner, app icons and launch screens.

### Five rackets

Each of the 32 grifters has a shared talent and a personal trick. Only the shared talent can travel as a gaff. Nerve, racket, pose and both rules stay with the character across trips.

| Racket | What to look for |
| --- | --- |
| The Lift · Red | Pickpockets can cover an equal, earn a bonus for a one-point difference or cover a slightly cheaper stranger. |
| The Deal · Blue | Three cardsharps earn more with the same stall. Three others add $4 when they step in at a landing. |
| The Pen · Green | Three forgers offer pardons. The others can take matching cover from a stall with less nerve. |
| The Box · Gold | The clergy can stall for anyone in the racket. Bankers can cover any hook with 1 or 2 less nerve. |
| The Switch · Violet | The officers can slip the cuffs once a trip. The others accept a stall of equal nerve from a rival racket. |

The stall can add to the hook’s take. A ringer replaces the usual stall for the wire and for bonuses. The original play returns after payment.

### Outfits and targets

The second print uses `bell-2` and the original uses `bell-1`. Both use rules edition 4 and share the riverboat artwork. Earlier saves keep their cards, targets, moves, guides and gaffs.

Every route has two leads among the eight visible grifters and at least five people with its featured racket or pose. The rest come from a seeded shuffle. Each route spans all 32 grifters over its 24 trips and uses every permutation of its four wires. All 192 outfits are distinct, even ignoring arrival order.

Run `node scripts/fair.ts > /tmp/fair.json` and `cmp /tmp/fair.json src/fair.json` to reproduce the bank. All 192 seeds are included. For each seed, the planner plays 18 times using the grand saloon and the two visible wires. The best total sets Rank 8. Rank 1 sits $6 below the lowest total or $21 below the best, whichever gives the wider range. The intervening targets divide the difference as evenly as whole dollars allow. Adjacent ranks differ by $3–$10 in this bank.

The generator looks for a winning guide that needs at least one special move and cannot reach Rank 1 on the same line with blank cards. It skips guides containing a forced pass that a gaff could make illegal. This selection leaves both the deal and its targets unchanged. Tests replay every rank, the top guides through the controls and all nine final gaff combinations for a fixed pair of preceding orders per deal.

### Measurements

`node scripts/impact.ts` removes a single shared talent, leaves the personal trick active and replays the same Rank 8 moves. The counts below show how often the line became illegal or fell short among appearances of cards carrying that talent. The first print used different deals and carriers. The comparison measures reliance on the printed rules in these particular wins.

| Talent | First print | Second print | New opportunity |
| --- | ---: | ---: | --- |
| False papers | 18/288 | 133/281 | A match with less nerve can stall or take the fall. |
| Burst in | 21/288 | 111/280 | Add $4 when stepping in at a landing, including as a booked ringer. |
| Slip the cuffs | 36/288 | 155/308 | A hook earns $2 more while their racket or pose fits the wire. The once-only escape remains. |

Use `--first` for the original print and `--whole --detail` to remove both rules on one person at a time. Removing both affected at least one third of the wins featuring each grifter. A player who picked different moves might still win.

`node scripts/benchmark.ts` makes 960 new attempts with the same kind of planner used for calibration. The win rates from Rank 1 to 8 were 98.9%, 96.9%, 91.7%, 78.3%, 60.1%, 39.1%, 20.1% and 7.6%. The 192 sample wins used 319 ringers, including 155 with no more nerve than the hook. These figures describe simulations. Difficulty for human players still needs playtesting.

## Earlier rules and experiments

## The book of guarantees

Four cards start in the purse, four in the market and eight in the hidden source. Acquire once per pick and refill while possible. The next two audit traits are public. The ledger pairs a backer on the left with its ward on the right. A dashed red line means the backer faces the next embargo.

Before committing a pick you may make one adjustment. Release sends a ward to default and frees its backer. Redemption returns a defaulted ward to the purse and defaults a free card worth at least as much. Recourse can relax that price and Salvage can retire a card instead. Reissue spends the adjustment to bring its own card back to the purse without payment once per card. The same ward can be backed again after recovery.

Then commit the pick.

- To **pledge**, choose a free card or an existing backer as the ward. Take another eligible card as backer. It must be higher and share a color or emblem unless one of the cards allows more. Guild lets a backer guarantee a same-color ward up to one point higher. Accord on a ward accepts equal value in a different color. Moving either member from another pledge exposes that old ward. Repair each gap or default. Each new pair locks until the chain ends.
- To **reserve**, name a ward whose backer faces the next embargo. Pick a free substitute that survives it. The substitute must share a color or emblem with the ward **or** be worth at least the ward’s value. A match can cover a higher value. The pledge and the substitute lock immediately, so neither can help elsewhere. There is no fee.
- To **settle**, retire a covered ward for its face value immediately and free its backer. No later payment or redemption is possible for that ward.

When no pledge, settlement or reserve is available, closing the pick earns zero. This fallback prevents a dead end when the available cards are mutually incompatible. A legal contract removes the option.

Audit after picks 3, 6, 9 and 12. A reserved substitute steps in before repairs. Its original backer waits on the sidelines. The substitute stays locked through all other repairs. Each remaining gap needs cover or default. The embargo includes ordinary and emergency substitutes. Shelter can step straight from the purse to a lower exposed ward for one audit, even across traits. This choice releases both cards after payment. Ordinary cover stays in force. Only Coupon and Margin add points without changing a move. A ward may bear the audit trait and still collect. Covered wards pay face value plus applicable bonuses. The statement and any consecutive-payment effects use the actual payer. After payment each reserved substitute returns to the purse and its original backer resumes the pledge. Return Shelter pairs and other sidelined cards to the purse. Win on reaching the target, including by settlement. Fall short after the fourth audit and lose.

The repair panel stays in view while the ledger scrolls. It shows the ward and its ability, base payments at risk, and all eligible replacements. Choosing another exposed serial switches focus. Moving a backer identifies the ward it will expose.

Suppose a Red 8 backs a Red Leaf 4 with two audits left. Red is barred now and both cards are safe next time. Settle for 4 now and free the 8, or reserve a Blue Leaf 2. The 2 shares Leaf, so it can back this payment even at half the value. It returns to the purse, the 8 takes its place again and the same ward can earn another 4. You can also pledge elsewhere and try to repair the gap at audit, when that 2 alone will no longer qualify.

## Shuffles, ranks and runs

The live catalogue has 192 entries. Each shuffles one of eight original card sets and draws from a pool of ten abilities. A local bag draws without replacement. The catalogue is finite and its orders can recur in later cycles. The game saves the deal, starting rank, reward choices and move list. Reloading restores the same game. A fresh attempt draws another order. New ranked saves record edition 4. Earlier saves retain their own catalogue, rules, inscriptions, rewards and guide decisions. Unversioned ranked saves use the first edition. The original practice puzzles remain separate.

In a three-deal run, each new stage adds two ranks up to rank 8. Offers depend on the draw and previous choice. A reward adds an ability to a card serial for the rest of the run. The same recipient cannot receive both rewards, and no reward duplicates the recipient’s print. The reference line stays legal. A reward can bring victory forward.

## How much is a reserve worth?

In the third edition, reserving often paid exactly what settlement paid. The ward and both backers then returned to the purse. The 192 hardest guides reserved only 80 times across 68 deals.

The planner now considers the substitute for this payment and the original backer under the next public embargo. It compares contracts after candidate purchases and looks one repair ahead. It sees the current market and the two public audit traits. It receives no deck seed, solution or target.

### How to reproduce the comparison

1. Run `node scripts/rank.ts > candidate.ts` and compare the result with `src/catalogue.ts`. Every seed from 1 through 192 appears once, in order. For each seed, `scripts/calibrate.ts` uses 18 trials with full card text. Rank 4 starts at the third lowest peak. Rank 8 takes the highest peak. Earlier targets are adjusted to keep all eight strictly increasing. The controls have no part in setting targets or choosing decks.
2. With the deck and targets fixed, the guide must win using at least one move that needs a printed ability. Replaying the same line on a blank deck must also fail to reach Rank 1. The generator looked for a different winning line on eight of the 192 deals. It keeps the original seed and all eight targets or stops with an error. It never selects for a particular move count. Tests replay all 1,536 deal and rank combinations.
3. Run `node scripts/benchmark.ts` for five new decision seeds per shuffle, 960 attempts in all. Each attempt counts against every target it reaches. **Read** plans and plays with text. **Unread** plans with text hidden and resolves moves on live cards. It uses the first legal move if its choice is unavailable (0 substitutions). **Plain** removes all abilities for planning and play. **Previous** uses the third edition’s own rules, planner, deals and targets. **No reserve** keeps the printed cards and removes only reserving from choices and from purchase and adjustment planning.

| Rank | Previous | Read | Unread | Plain | No reserve |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 99.0% | 99.4% | 67.2% | 49.7% | 92.3% |
| 2 | 96.5% | 97.7% | 52.7% | 36.9% | 86.4% |
| 3 | 93.1% | 91.6% | 36.6% | 23.3% | 75.0% |
| 4 | 87.1% | 86.1% | 27.4% | 16.1% | 66.8% |
| 5 | 75.9% | 76.0% | 20.1% | 10.1% | 57.3% |
| 6 | 50.1% | 53.9% | 9.0% | 4.4% | 37.3% |
| 7 | 26.1% | 25.8% | 4.1% | 2.1% | 16.9% |
| 8 | 7.9% | 7.7% | 0.6% | 0.4% | 4.7% |

### Check on separate deals

Run `node scripts/benchmark.ts 5 192 10001` for seeds 10,001 through 10,192. Every deal gets the same target calculation. This run skips the search for a more instructive guide.

| Rank | Read | Unread | Plain | No reserve |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 99.3% | 67.7% | 52.5% | 92.0% |
| 2 | 97.7% | 53.2% | 38.3% | 84.4% |
| 3 | 90.9% | 36.0% | 23.2% | 70.4% |
| 4 | 84.8% | 28.3% | 16.1% | 63.8% |
| 5 | 76.0% | 20.2% | 10.4% | 52.1% |
| 6 | 52.8% | 9.2% | 3.9% | 32.2% |
| 7 | 26.5% | 2.6% | 0.9% | 14.6% |
| 8 | 7.7% | 0.6% | 0.0% | 5.4% |

Turning off decision noise changes the Rank 8 result. The planner won 19 of the 192 catalogue deals and 20 of the 192 separate deals. The same family of planners sets targets and evaluates them. These are simulations with public information. A different strategy or a player with run rewards may do better. An example route that needs a card does not rule out other winning routes.

## What happened in play

The 192 Rank 8 guides made **1,699 pledges, 334 settlements and 271 reserves** in 2,304 picks. Reserving was legal at 478 final contract decisions. The guides took it in 56.7% of those positions and used it in 148 deals. All 271 substitutes backed a payment. Of those, 136 were equal to or below the ward in value. There were 39 final-audit reservations. In 155 cases the original pair remained together and paid again at the very next audit.

The 960 separate planner attempts on the catalogue used 1,190 reserves on 2,161 eligible picks across 712 attempts. All 1,190 covered a payment. The original pair paid again at the next audit 652 times. On the 192 deals outside the catalogue, the highest scoring calibration lines used 278 reserves across 155 deals, before any search for examples.

The guides also used 460 pledges or ordinary repairs outside the usual higher-and-matching rule, 46 returns from default with Reissue and seven emergency Shelter repairs. A deal can still end by settlement before an upcoming audit.

## Extending the cards

Add a named entry with rules text and a typed effect to the book in `src/cards.ts`. The registry supplies the power names and descriptions. Use a predicate on a ward or backer, a payment function, an emergency permission or a recovery action. A payment function sees both cards, the audit trait and whether the pair was repaired or repeated. Combining these effects needs no change to the move engine. A genuinely new type of move still needs legality, resolution and controls. Include new cards in a new print run and version its catalogue before shipping it. Keep old seeds and print runs readable for saves.

## Appendix · Original practice rules

The rest of this document describes the eight fixed studies and the original saved run only. The old printed targets and blank guides belong to that mode.

### Pledges and exposure

The deal has sixteen cards. Four start in the purse, four in the market and eight in the source. Refill the market after each pick until the source empties. The fourth audit follows the twelfth pick.

A pledge joins a guarantor to a lower ward with a shared color or emblem. A card has one job at a time. Choose up to one new pair per pick. Before that, take at most one adjustment. Releasing a pledge puts its ward into default and frees the backer. Redeeming a default exchanges it for a free card of at least the same value.

Either side of a new pledge can be an existing guarantor. Deal with every exposed ward by giving it a free backer, taking another pledge’s backer or accepting default. Protect the newly formed pair and each repaired pair until this chain ends. Each such move settles a ward or removes it. A locked pair cannot be pulled apart again in that chain.

### Audits

Show two audit traits. After every third pick, start a fresh chain and set aside all matching guarantors. Matching free cards cannot serve as replacements during this audit. Resolve all exposures, then collect each surviving ward’s value and any bonuses. Return sidelined guarantors to the purse. Payouts accumulate even if a later pledge fails. Win at the target or lose after the fourth underpaid statement.

In Deal 01, the guided ninth pick takes Green Key 4 away from Blue Key 2 to back Green Key 3. Blue Leaf 5 can cover the 2, leaving Red Leaf 4 exposed. Use Violet Leaf 5, then cover Violet Leaf 4 with Violet Crown 5. The Blue audit takes Blue Leaf 5 out of service. Let the 2 default. The surviving wards pay 22.

### Inscriptions

**Stability** enables Parity, Patron and Coupon. Parity permits an equal number on a shared emblem. Patron permits a card exactly one lower without a shared trait. Coupon adds two if the same physical pair paid at the previous audit.

**Recovery** enables Reissue, Recourse and Salvage. Reissue doubles a ward repaired during the audit. Recourse allows redemption with a smaller matching card. Salvage retires its own free card to recover a default.

In a run, choose Coupon, Patron or Recourse after Deal 01. After Deal 02 you can also trade for Parity and Coupon. Try moving Coupon from Red Crown 7 to Blue Moon 1. You give up the chance to repeatedly collect on a high ward in exchange for more possible backers.

### What to test next

Watch pick nine in the first deal. Does the player anticipate what the next audit will undo? In the later deals, log the first time a guarantor is moved and the reason for moving it.

### Deal catalogue

Each guide is a replayable winning line. The search that supplied it knew the deck order. The guide scores are lower bounds on possible best scores. Human difficulty is unmeasured.

| Deal | Target | Blank guide |
| --- | ---: | ---: |
| 01 | 56 | 70 |
| 02 | 62 | 70 |
| 03 | 74 | 81 |
| 04 | 67 | 74 |
| 05 | 95 | 98 |
| 06 | 102 | 106 |
| 07 | 118 | 120 |
| 08 | 97 | 99 |

The test suite replays each deck blank and with every three-of-six selection. It also checks all nine paths through the reward choices, saved moves and 300 seeded games with inscriptions. Before changing a deck, update its guide and the score assertion together. Card IDs in the code start at zero. Printed serials start at 01.
