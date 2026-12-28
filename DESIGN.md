# Underwrite design notes

## The book of guarantees

Four cards start in the purse, four in the market and eight in the hidden source. Acquire once per pick and refill while possible. The next two audit traits are public. The ledger pairs a backer on the left with its ward on the right. A dashed red line means the backer faces the next embargo.

Before committing a pick you may make one adjustment. Release sends a ward to default and frees its backer. Redemption returns a defaulted ward to the purse and defaults a free card worth at least as much. Recourse can relax that price and Salvage can retire a card instead. Reissue spends the adjustment to bring its own card back to the purse without payment once per card. The same ward can be backed again after recovery.

Then commit the pick.

- To **pledge**, choose a free card or an existing backer as the ward. Take another eligible card as backer. It must be higher and share a color or emblem unless one of the cards allows more. Guild lets a backer guarantee a same-color ward up to one point higher. Accord on a ward accepts equal value in a different color. Moving either member from another pledge exposes that old ward. Repair each gap or default. Each new pair locks until the chain ends.
- To **reserve**, name a covered ward whose backer bears the upcoming audit trait. Commit a higher free card that survives this audit. It may cross both traits. The original pledge and substitute lock immediately. At audit the reserve automatically takes over and then returns to the purse with the ward after payment. The sidelined original backer also returns. There is no fee.
- To **settle**, retire a covered ward for its face value immediately and free its backer. No later payment or redemption is possible for that ward.

When no pledge, settlement or reserve is available, closing the pick earns zero. This fallback prevents a dead end when the available cards are mutually incompatible. A legal contract removes the option.

Audit after picks 3, 6, 9 and 12. Sidelined backers open a fresh repair chain. The embargo includes ordinary and emergency substitutes. Shelter can step straight from the purse to a lower exposed ward for one audit, even across traits. This choice releases both cards after payment. Ordinary cover stays in force. Only Coupon and Margin add points without changing a move. A ward may bear the audit trait and still collect. Covered wards pay face value plus applicable bonuses. Return emergency pairs and sidelined cards to the purse. Win on reaching the target, including by settlement. Fall short after the fourth audit and lose.

The repair panel stays in view while the ledger scrolls. It shows the ward and its ability, base payments at risk, and all eligible replacements. Choosing another exposed serial switches focus. Moving a backer identifies the ward it will expose.

A 4 backed by an at-risk 8 with two audits remaining illustrates the choice. Settle for 4 now, risk the 8 and make a repair for a possible 8 in base payments, or release it and forgo those payments until recovery. The warning quotes base exposure, excluding conditional bonuses.

## Shuffles, ranks and runs

The live catalogue has 192 entries. Each shuffles one of eight original card sets and assigns printed abilities from a pool of ten abilities. A local bag draws without replacement. The catalogue is finite and its orders can recur in later cycles. The game saves the deal, starting rank, reward choices and move list. Reloading restores the same game. A fresh attempt draws another order. New ranked saves record edition 3. Earlier saves retain their own catalogue, rules, inscriptions, rewards and guide decisions. Unversioned ranked saves use the first edition. The original practice puzzles remain separate.

In a three-deal run, each new stage adds two ranks up to rank 8. Offers depend on the draw and previous choice. A reward adds an ability to a card serial for the rest of the run. The same recipient cannot receive both rewards, and no reward duplicates the recipient’s print. The reference line stays legal. A reward can bring victory forward.

## Difficulty and card text

The planner evaluates a contract after each candidate purchase. It compares payments under both public risks, including automatic reserve cover and the cost of exposing an existing ward. It can look one repair ahead. Its market projection ends at the last revealed card. The decision function receives a new public projection on each move. It has no deck seed, solution or threshold.

To regenerate the catalogue run `node scripts/rank.ts > candidate.ts` and compare with `src/catalogue.ts`. The generator uses 14 trials of the earlier policy to anchor the opening and 18 trials of the planner to set the upper targets. Rank 8 takes the demonstrated peak. Targets increase strictly across at least 14 points. Reject a guide if its exact line still wins Rank 1 when all inscriptions are removed. Each selected guide must finish without a forced zero-payment closure.

Tests replay winning guides for every shuffle at all eight ranks (1,536 combinations). For each of the 192 Rank 8 guides, at least one move becomes illegal if you remove the print from the very same position. This checks a change to legal play separately from the effect on score.

Run `node scripts/benchmark.ts` for five different decision seeds per shuffle, excluded from catalogue generation. Each row includes 960 attempts. **Previous** plays the second edition with its own decks and targets. **Read** uses the new rules and print. **Unread** plans on a blank public position and resolves moves with effects active. If the chosen move is unavailable, it uses the first legal move. This happened 0 times. **Plain** removes the effects entirely. **Earlier policy** plays the third edition with the simpler heuristic.

| Rank | Previous | Read | Unread | Plain | Earlier policy |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 98.3% | 99.0% | 83.0% | 68.2% | 88.6% |
| 2 | 96.3% | 96.5% | 67.0% | 50.0% | 75.8% |
| 3 | 92.7% | 93.1% | 53.4% | 37.8% | 63.6% |
| 4 | 87.9% | 87.1% | 33.5% | 20.3% | 40.0% |
| 5 | 77.7% | 75.9% | 20.1% | 11.7% | 27.5% |
| 6 | 50.3% | 50.1% | 9.4% | 4.5% | 16.3% |
| 7 | 21.9% | 26.1% | 3.2% | 1.5% | 7.6% |
| 8 | 8.0% | 7.9% | 1.4% | 0.6% | 2.9% |

With decision noise removed, the planner won 19 of 192 previous Rank 8 deals and 23 of 192 current deals. This check shows how sensitive the result is to the way the planner chooses between moves.

## What happened in play

In the 192 Rank 8 guides, 2,304 picks led to **1,809 pledges, 415 settlements and 80 reserves**. All 80 substitutes covered their named wards. The previous guides used 1,803 pledges, 321 settlements and 180 reserves.

The new guides used 499 pledges or ordinary repairs that violated the usual higher-and-matching condition. This includes both existing and new permissions. There were also 48 returns from default with Reissue and 13 one-audit Shelter repairs. The separate 960 attempts used 2,431 exceptions, 167 reissues, 44 Shelter repairs and 308 activated reserves. A deal can still end by settlement before the next audit.

The selector sees completed games. The benchmark includes wins and losses on the same selected catalogue, using other decision seeds within the same family of planners. Human players, independent bots and players with run rewards may perform differently. The test of a particular route leaves open the possibility of other winning lines.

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
