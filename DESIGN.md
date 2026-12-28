# Underwrite design notes

## The book of guarantees

Four cards start in the purse, four in the market and eight in the hidden source. Acquire once per pick and refill while possible. The next two audit traits are public. The ledger pairs a backer on the left with its ward on the right. A dashed red line means the backer faces the next embargo.

Before committing a pick you may make one adjustment. Release sends a ward to default and frees its backer. Redemption returns a defaulted ward to the purse and defaults a free card worth at least as much. Recourse can relax that price and Salvage can retire a card instead. The same ward can be backed again after redemption.

Then commit the pick in one of three ways.

- **Pledge.** Choose a free card or an existing backer as the ward. Take another eligible card as backer. It must be higher and share a color or emblem unless its ability allows more. Moving either member from another pledge exposes that old ward. Repair each gap or default. Each new pair locks until the chain ends.
- **Reserve.** Commit a free card until the audit. A non-barred reserve can back any lower ward for this audit, even across both traits. The ward and reserve then return to the purse. Each safe unused reserve earns 2 if any pledge pays. A barred reserve earns nothing.
- **Settle.** Retire a covered ward for its face value immediately and free its backer. No later payment or redemption is possible for that ward.

Audit after picks 3, 6, 9 and 12. Sidelined backers open a fresh repair chain. The embargo includes ordinary and emergency substitutes. A ward may bear the audit trait and still collect. Covered wards pay face value plus applicable bonuses. Return unused reserves, emergency pairs and sidelined cards to the purse. Win on reaching the target, including by settlement. Fall short after the fourth audit and lose.

A 4 backed by an at-risk 8 with two audits remaining illustrates the choice. Settle for 4 now, risk the 8 and make a repair for a possible 8 in base payments, or release it and forgo those payments until redemption. The warning quotes base exposure, excluding conditional bonuses.

## Shuffles, ranks and runs

The live catalogue has 192 entries. Each shuffles one of eight original card sets and assigns printed abilities from a ten-ability edition. A local bag draws without replacement. The catalogue is finite and its orders can recur in later cycles. The game saves the deal, starting rank, reward choices and move list. Reloading restores the same game. A fresh attempt draws another order.

In a three-deal run, each new stage adds two ranks up to rank 8. Offers depend on the draw and previous choice. A reward adds a scoring ability to a card serial for the rest of the run. The same recipient cannot receive both rewards, and no reward duplicates the recipient’s print. The reference line stays legal. A reward can bring victory forward.

## What the bot can establish

The planner estimates current and next-audit payments, deducts the cost of exposing a pledge and considers settlements and reserves. Its card projection includes the purse, market and cards already taken, along with the public risks.

To regenerate the bank run `node scripts/rank.ts > candidate.ts` outside the app and compare with `src/catalogue.ts`. For each seed the script samples 30 trials with different decision seeds, ranks their peak scores and sets targets near the 8th through 78th percentiles in ten-point steps. Each target must exceed the last and the total span must be at least eight points. Reject a deal if the hardest threshold exceeds the best demonstrated score or if the best line can still beat the lowest threshold without text. The test suite replays a legal winning guide at all 1,536 shuffle and rank combinations.

Run `node scripts/benchmark.ts` for ten other decision seeds per shuffle. Each of the 1,920 trials contributes to all eight thresholds. **Read** uses the legal moves and values on the printed cards. **Unread** replays decisions planned on plain faces, with the real card text still resolving. **Plain** disables abilities for both planning and scoring. Targets stay fixed throughout.

| Rank | Read | Unread | Plain |
| ---: | ---: | ---: | ---: |
| 1 | 91.3% | 44.7% | 9% |
| 2 | 83.5% | 31.9% | 4.8% |
| 3 | 75% | 24.2% | 2.3% |
| 4 | 64.9% | 18.4% | 1.4% |
| 5 | 55.3% | 13.8% | 0.7% |
| 6 | 44.8% | 10.3% | 0.2% |
| 7 | 34% | 7.8% | 0.1% |
| 8 | 25.3% | 4.9% | 0% |

Across the 192 rank 8 guides, 2,304 acquisitions led to 1,466 pledges, 570 reserves and 268 settlements. Of the reserves, 516 earned fees, 40 rescued a ward and 14 were barred. A zero-return commitment remains possible. The original eight guides used 33 passes in 96 picks.

The guide selector sees the complete trial results. The benchmark uses the same shuffles and planner family with different decision seeds. Filtering explicitly favors guides that rely on text. These comparisons measure this policy on this bank. They cannot establish human difficulty, prove that every winning route requires an ability or predict results for another bot. A run with extra abilities can be easier.

## Extending the cards

Add a named entry with rules text and a typed effect to the book in `src/cards.ts`. The registry supplies the power names and descriptions. Use a coverage predicate, a payment function or a redemption permission. A payment function sees both cards, the audit trait and whether the pair was repaired or repeated. Combining these effects needs no change to the move engine. A genuinely new type of move still needs legality, resolution and controls. Include new cards in a new print run and version its catalogue before shipping it. Keep old seeds and print runs readable for saves.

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
