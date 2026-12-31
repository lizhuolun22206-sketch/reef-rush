# Reef Rush · Wake Raiders

[Play in your browser](https://lizhuolun22206-sketch.github.io/reef-rush/)

Your submarine carries one end of a net. Its other end stays at the beacon. Fire twice, bounce off the walls, then watch the tow line snap shut. A narrow pass can hit a raider twice. A wide sweep can trap a whole school and rescue the crew.

[![Second shot with two raiders trapped and two crew members in reach](preview.webp)](https://lizhuolun22206-sketch.github.io/reef-rush/)

## Your first turn

1. Tap toward the upper left snapper, or hold and drag anywhere to preview the bounce. Release to launch. The sub stops at the end of its yellow trail.
2. Aim across the top of the arena. Watch the green mesh, projected knockouts and rescues. **Re-aim** lets you start over before committing.
3. Fire again. The sub returns to the beacon. Each leg deals 2 ram damage, the closing rope deals 1 and the enclosed area deals another 3. Survivors advance toward the red line.

Ramming puffers damages your hull. Bulwarks resist rams but take double net damage. Racers move diagonally. Tap the turn counter to inspect enemies. Spend energy on **Freeze** to stop an advance or a boss pulse, or **Pulse** to deal 3 damage to every enemy.

## Build a crew

Rescue six friends by touching or surrounding their bubbles. Three can serve at a time. Tap **Crew & gear** to switch them. Claw strengthens rams, Inky boosts the net and Pearl charges your powers faster.

Between dives, choose from three gear and route combinations. Ghost tide replays the last net. Chain spark arcs between targets. Depth charge can start an explosion cascade. Take a hazard for extra starting energy or reroll the choices once per voyage.

Defend seven dives with boss encounters on dives 3 and 7. Continue into Endless after winning. The map also offers a daily challenge with a shared starting seed that changes at midnight UTC. Saves and scores stay in this browser.

## Controls and local play

Use a mouse or touch. Keyboard players can use the arrow keys to aim, Shift for fine adjustments, Space to launch and Escape to reset the first leg. The pause menu has a separate music toggle.

Download and extract the repository, then open `index.html`. There are no runtime dependencies. Run `node tests/engine.cjs` with Node 20 or newer for geometry checks, deterministic voyages and combat tests.

## Artwork and audio

The [production notes](ART.md) cover the pre-rendered artwork, original music and effects. Fredoka and Nunito use the SIL Open Font License. Both licenses are included in the assets folder.
