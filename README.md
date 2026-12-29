# The Fourth Bell

*The Fair of Stolen Saints* · [Play](https://hamorjoshua.github.io/UNDERWRITE/)

Recruit thieves at a crowded fair and collect the target in crowns by the fourth bell. The watch bans a different coat or act every three picks.

**Make a pair.** Tap a free thief or a movable decoy. The decoy on the left usually needs a higher price and a shared coat or act with the worker on the right. Each covered worker earns crowns at the bell. Moving a decoy exposes the old worker.

**Flip a card.** A decoy performs for the crowd. The worker flips over to reveal how they steal the crowns. Tap a portrait, then **View** to inspect the card. Tap the large card to flip between roles without changing your move. You can also flip cards under **Deals → Meet the cast**.

**Book an understudy** to stand in for a threatened decoy at the next bell. The original pair returns after payment. **Turn in a worker** to take their price now and lose them forever. An arrest pays nothing and leaves the worker in jail until rescued.

## Play

Tap the deal name to reread its story or a portrait to learn about the character. At a bell the watch arrives, understudies take their places and payments count up. The result stays on screen until you tap or click anywhere, or press Escape. You can do this during the reveal, too. Open **Rules** to turn these sequences off. They also respect reduced motion. After losing a standalone deal you can retry the same order and rank. A lost run still ends.

Tap **Tips** for a walkthrough of your own board. Use **Next** and **Back** or play a move at any time. New tips appear as you encounter new situations. **Skip tips** turns them off. Tap **Tips** to revisit the current position or open **Rules** to turn automatic tips back on or restart them. Players with a game already underway can opt in there. Tip preferences are separate from your moves and saves.

Labels on the pairing buttons distinguish covered work from earnings at risk. **One bell** marks a temporary arrangement. Permanent losses and jail are marked separately. The receipt lists the actual decoys and bonuses, followed by the next watch.

**Preview a recruit.** Tap a portrait at the fair to see jobs with the crew you already have. Solid gold outlines mark partners and dashed ones mark understudies. Only **Recruit** takes the thief. Tap the bell forecast to see who can earn, what is at risk and which bonuses depend on the decoy. The potential total values threatened pairs before repairs. A change of decoy can change that total.

Portrait marks show ready actions, passive effects, scoring bonuses, effects awaiting a trigger and spent actions. Tap a portrait for the full text or open **Rules** for the key.

Open **Deals** to set a rank or meet the 32 thieves by company. Each thief has a shared talent and a personal trick. Nella can work behind any 5. Kit costs 5 and adds 3 when covering a 4. Pair them and Nella takes 12 crowns at the bell, provided the watch allows Kit.

Each of the 192 tested orders has a different crew of 16. The two leads in the opening note are already at the fair or in the back room. The rest of the company changes from night to night. Each rank adds at least three crowns to the target. Undo stops at new information and the end of a live deal.

**New run** draws three orders. Each win offers three ribbons. Choose one to add a talent to the same position for the rest of the run, alongside the character’s own print. The rank rises by two per stage, up to 8.

**Practice** retains the original eight puzzles, optional inscriptions and full undo. Classic studies and saved decks from earlier editions keep their original guides. Choose a new deal or run to play the new cast.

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

- `src/companies.ts` defines the current prices, shared talents and personal tricks. `src/fair.json` stores the new crews, targets and winning moves. `src/cast.json` supplies the shared names, artwork and stories as well as the first print. Its original deals remain in `src/orders.json`.
- `src/print.ts` assigns each print a local position. `src/session.ts` manages the bag, ranks, rewards and restore checks. `src/cards.ts` selects the correct rules for each print. `src/game.ts` counts the worker and the actual decoy when quoting a payment.
- `src/tips.ts` chooses examples from visible cards and legal moves. `src/tour.ts` places the tips and tracks which ones have appeared.
- `src/main.ts` handles the shell. `src/stage.ts`, `src/faces.ts` and `src/world.css` draw the board using images in `public/art/`. Each `worker-N.webp` has the same grid and cast order as the public acts in `N.webp`. `src/motion.ts` follows a face when it changes places.
- `src/stock.ts`, `src/view.ts`, past catalogues and guide policies remain for earlier saves, practice and comparisons. Never regenerate an existing set in place.
- `src/fonts` holds the digits 0–9 from Gelasio, with even heights and Georgia’s line metrics. They stand ahead of Georgia in `--serif`, whose own digits hang below the line. Gelasio is under the SIL Open Font License in the same folder.
- The [shared frame](src/frame/README.md) handles installation, updates, safe areas and offline assets. The game keeps its own saves under `underwrite:v1:` on the shared origin.

For an offline check, serve the production build, open it online and play one move. Wait for the worker to activate, go offline and reload. Verify the same position, then start a new deal while offline. On iPhone, check the installed app in portrait and landscape, including after reopening an update.
