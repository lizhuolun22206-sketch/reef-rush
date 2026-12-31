# Reef Rush · Treasure Tides

[Play in your browser](https://lizhuolun22206-sketch.github.io/reef-rush/)

Moss is trapped in a bubble. Tap the glowing **1** to launch your submarine. Tap **2** to turn. Your return line closes a net around Moss and brings him home.

[![A net rescue, a real-time star run and the sunken chest](preview.webp)](https://lizhuolun22206-sketch.github.io/reef-rush/)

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

Open the map for **Voyage** or **Daily**. Choose three of six friends, combine equipment and accept stronger currents or extra enemies for more energy. Defend seven dives and continue into Endless after victory. The daily seed changes at midnight UTC. These modes share a save slot separate from the campaign. Progress and sound settings stay in your browser.

## Local play and tests

Extract the repository and open `index.html`. No build or server is needed. The game uses native browser APIs and bundled assets.

With Node.js 20 or newer, run `node tests/campaign.cjs` to verify three-star routes, preview consistency, missed objectives and hull breaches. Run `node tests/engine.cjs` for the original campaign-independent geometry, combat and voyage simulations.

The [production notes](ART.md) cover the artwork, music and effects. Fredoka and Nunito are bundled with their SIL Open Font Licenses.
