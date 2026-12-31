# Reef Rush · Treasure Tides

[Play in your browser](https://lizhuolun22206-sketch.github.io/reef-rush/)

[![Reef Rush home port](home.webp)](https://lizhuolun22206-sketch.github.io/reef-rush/)

Choose **Play** to leave port. Moss is trapped in a bubble. Tap the glowing **1** to launch your submarine. Tap **2** to turn. Your return line closes a net around Moss and brings him home.

[![A net rescue, a real-time star run and the sunken chest](preview.webp)](https://lizhuolun22206-sketch.github.io/reef-rush/)

## Home port

- Pause and choose **Home port** to dock. **Continue** picks up your run, even between the two shots of a turn. The map, friends, captain’s log and shipyard stay available between dives.
- Earn 35 coins on a first clear, 20 per new star and 10 on a replay win. Check **Goals** for milestones and a daily two-star bounty after level 3. **Gifts** cycles through seven chests at midnight UTC. Skipping a day costs nothing.
- Tap the sub to try on six hulls. Purchases use earned coins and change the look of the sub in every mode. All six handle alike. Friends join the harbor as you clear levels 1, 3, 5, 7, 10 and 12.
- The game keeps a separate save for each mode in this browser. Use **Settings → Export** to back up records, stars, coins, ships, claims and preferences. **Import** replaces those on your destination device and resets active dives after confirmation. There is no automatic cloud sync.

## A tour of the islands

| Island | Levels | What you do |
| --- | --- | --- |
| Shallow waters | 1–5 | Save Moss, collect stars, guard the red line, steer through a current and set off a chain of barrels. |
| Hidden ruins | 6–10 | Thread numbered rings, save the crew from puffers, dodge mines, open a chest and break the squid’s shield. |
| Royal trench | 11–15 | Repel two armored waves, guide a whale calf, race for gold, hold an outpost and face the king. |

The map saves your best stars for each level. Replay a completed level to collect up to 45 stars. In tactical levels, full hull and a fast finish each earn an extra star. In a race, avoid every mine for all three.

## At the helm

**Net dives** give you two shots per turn. Tap a direction or drag and release. The yellow line shows the first leg. The green mesh shows what you will catch when the sub returns. Rescue bubbles by touching or surrounding them. Stars, rings and crystals need direct contact during the two outward legs.

**Star runs** use real-time steering. Slide horizontally or use the arrow keys. Taking a star clears the mines in its row. Pause to switch to Relaxed speed or reduce motion.

**Show me** suggests a path for the current turn. **Re-aim** cancels a first leg. Pause to undo one completed turn per tactical level. You can also retry just the current level. Tap the objective to read the mission again.

**Keyboard** players can use the arrows to aim, Shift for finer turns, Space to fire and Escape to re-aim or pause.

## Extra modes

Open the map for **Voyage** or **Daily**. Choose three of six friends, combine equipment and accept stronger currents or extra enemies for more energy. Defend seven dives and continue into Endless after victory. The daily seed changes at midnight UTC. Switch modes from the port without losing a dive.

## Local play and tests

Extract the repository and open `index.html`. No build or server is needed. The game uses native browser APIs and bundled assets.

With Node.js 20 or newer, run `node tests/campaign.cjs` to verify three-star routes, preview consistency, missed objectives and hull breaches. Run `node tests/engine.cjs` for the original campaign-independent geometry, combat and voyage simulations.

The [production notes](ART.md) cover the artwork, music and effects. Fredoka and Nunito are bundled with their SIL Open Font Licenses.

For the optional browser checks, install Chrome and `playwright-core`, then run `node tests/port.cjs`. The test uses a fresh browser profile. It checks mobile controls, partial turns, purchases, imports, save upgrades and daily bounty payouts.
