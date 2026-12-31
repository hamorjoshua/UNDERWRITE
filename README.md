# Ahead of the Wire

*Mississippi River, 1885* · [Play](https://hamorjoshua.github.io/UNDERWRITE/)

You owe your backer a tidy sum. Put together an outfit of grifters aboard a luxury steamboat and make the nut by New Orleans. Every third pick brings another landing and a telegram warning the authorities who to look for.

**Recruit a grifter.** Tap a portrait in the grand saloon to preview plays with the people you already have. Solid gold outlines mark partners and dashed ones mark ringers. Only **Recruit** commits the pick.

**Set up a play.** A stall on the left draws the mark’s attention while a hook on the right takes the money. The stall usually needs more nerve and a shared racket or pose. Moving a stall exposes the old hook.

**Read the wire.** Grifters who fit the wire can still work as hooks at the next landing. They need someone else to stall. Book a ringer to cover one landing and the original play resumes after payment. A hook can also go ashore for their nerve in dollars and leave the outfit for good. Anyone pinched earns nothing until freed.

**Flip a card.** Tap a portrait to open the full card. Tap the painting to switch between Stall and Hook. Scroll down or tap the play count to see your options. Close the card or tap outside it to return without spending a move. Open **Trips → The rogues’ gallery** to see all 32 grifters grouped by racket.

## Play

Tap the trip name to reread the story. Tap the projected take to see what’s covered, what’s at risk and which bonuses depend on the stall. A hook earns their nerve in dollars plus any bonuses for each landing they’re covered. For example, Nella Nines earns $4, plus $5 for a Close shave behind a stall with 5 nerve. Kit Collateral adds another $3 when covering a 4. Together they take $12 if Kit is clear of the wire.

At a landing the ringers step in and the payments count up. Tap, click or press Escape to dismiss the result, even during the reveal. You can turn these sequences off in **Rules**. They also respect reduced motion.

Tap **Tips** for a walkthrough of your own board. Use **Next** and **Back** or play a move at any time. New tips appear as you encounter new situations. **Skip tips** turns them off. Tap **Tips** to revisit the current position or open **Rules** to turn automatic tips back on or restart them. Players with a game already underway can opt in there. Tip preferences are separate from your moves and saves.

Portrait marks show ready actions, passive effects, scoring bonuses, effects awaiting a trigger and spent actions. Tap a portrait for the full text or open **Rules** for the key.

**Trips** offers eight ranks. Each of the 192 trips has a different outfit of 16. Each rank adds at least $3 to the nut. Undo stops at new information or the end of a live trip. After losing a single trip you can retry the same order and rank.

**New circuit** draws three trips. Each win offers three gaffs. Pick one to give the occupant of a berth an extra talent for the rest of the circuit. The rank rises by two each trip, up to 8. A loss ends the circuit.

**Practice** retains the original eight puzzles, optional inscriptions and full undo. Classic studies and saved decks from earlier editions keep their original guides.

See the [design notes](DESIGN.md) for the release criteria and earlier experiments.

## Running it

Node 22.18 or newer.

| Command | What it does |
| --- | --- |
| `npm ci` | Installs what the build needs |
| `npm run dev` | Serves the game while it is being worked on, without the offline parts |
| `npm test` | Replays the guides at all eight ranks and runs the rule, save and frame tests |
| `node scripts/benchmark.ts` | Measures the cast with printed, ignored and blank abilities |
| `node scripts/impact.ts` | Replays Rank 8 guides without one shared talent at a time. Use `--whole` to remove its personal trick too, or `--first` for the first print |
| `node scripts/fair.ts > /tmp/fair.json` | Rebuilds the second print for comparison with `src/fair.json` |
| `node scripts/benchmark.ts 5 192 --archive` | Repeats the previous generated-deck benchmark |
| `npm run frame -- check` | Verifies the shared frame is unchanged |
| `npm run build` | Checks the types and builds into `dist/` |
| `npm run preview` | Serves that build, offline parts included |

Anything merged into `main` is tested, built and published at <https://hamorjoshua.github.io/UNDERWRITE/>.

## Maintenance

- `src/companies.ts` defines the current nerve values, shared talents and personal tricks. `src/fair.json` stores the new crews, targets and winning moves. `src/cast.json` supplies the shared names, artwork and stories as well as the first print. Its original deals remain in `src/orders.json`.
- `src/print.ts` assigns each print a local position. `src/session.ts` manages the bag, ranks, rewards and restore checks. `src/cards.ts` selects the correct rules for each print. `src/game.ts` counts the hook and whoever actually stalls when quoting a payment.
- `src/tips.ts` chooses examples from visible cards and legal moves. `src/tour.ts` places the tips and tracks which ones have appeared.
- `src/main.ts` handles the shell. `src/stage.ts`, `src/faces.ts` and `src/world.css` draw the board using images in `public/art/`. Each `worker-N.webp` has the same grid and cast order as the stalls in `N.webp`. `src/motion.ts` follows a face when it changes places.
- `src/stock.ts`, `src/view.ts`, past catalogues and guide policies remain for earlier saves, practice and comparisons. Never regenerate an existing set in place.
- `src/fonts` holds the digits 0–9 from Gelasio, with even heights and Georgia’s line metrics. They stand ahead of Georgia in `--serif`, whose own digits hang below the line. Gelasio is under the SIL Open Font License in the same folder.
- The [shared frame](src/frame/README.md) handles installation, updates, safe areas and offline assets. The game keeps its own saves under `underwrite:v1:` on the shared origin.

For an offline check, serve the production build, open it online and play one move. Wait for the worker to activate, go offline and reload. Verify the same position, then start a new trip while offline. On iPhone, check the installed app in portrait and landscape, including after reopening an update.
