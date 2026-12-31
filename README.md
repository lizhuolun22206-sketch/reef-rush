# Reef Rush

**[Play Reef Rush](https://lizhuolun22206-sketch.github.io/reef-rush/)**

Drag through three matching sea creatures. See a fourth nearby? Trace a path back to the first one and every friend of that color pops. Or keep going. An open chain of seven or more bursts the tiles around its tip, so you can reach a tricky bubble or drop a trophy.

[![A round of Reef Rush in the sunlit shallows](preview.webp)](https://lizhuolun22206-sketch.github.io/reef-rush/)

## Pick a dive

- **Adventure** has 30 levels across six reefs. Collect the creatures shown, pop bubbles and bring trophies down to the seafloor. Finish with moves to spare for up to three stars.
- **Daily dive** gives everyone the same starting board for 16 moves. A new board arrives at midnight UTC. Replay to beat your best, or copy your result to challenge a friend.
- **Zen** gives you unlimited moves. Leave a chain for later and pick up where you left off.

Open the map to change modes. Progress, best scores and audio settings stay in the current browser.

## A few tricks

- Diagonal links count. Drag back one step to undo a link.
- Chains of five or more and closed loops build a streak. A short chain resets it.
- Save your bomb for a stubborn corner. A shuffle leaves trophies in place. Clear 30 creatures with chains to charge a wave, then pick a color to sweep away. Boosters cost no moves.
- Tap the light bulb to see a path. On a keyboard, Tab to the board, use the arrows to move and Space to link. Backspace undoes a link, Enter clears the chain and Escape cancels it.

## Run locally

Download the repository, extract it and open `index.html` in a modern browser. The game includes all its assets and needs no build step. Audio starts after your first interaction. Pause to switch off the music separately.

Run `node tests/engine.cjs` with Node.js 20 or newer to check the rules and replay a winning route through every level. The browser uses the same deterministic rules in `rules.js`.

## Credits

Reef Rush uses original 3D-style artwork, an instrumental loop and interactive Web Audio effects. [Art direction and production notes](ART.md) cover the assets. [Fredoka](assets/fredoka-LICENSE.txt) and [Nunito](assets/nunito-LICENSE.txt) are bundled under the SIL Open Font License.
