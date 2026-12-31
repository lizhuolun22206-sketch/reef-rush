const assert = require('node:assert/strict'),
  W = require('../rules.js'),
  M = require('../missions.js'),
  routes = require('./voyages.json');
for (let n = 1; n <= 15; n++) {
  const g = W.story(n);
  if (g.race) {
    const r = g.race;
    r.started = true;
    for (let i = 0; i < 1800 && g.status === 'play'; i++) {
      let star = r.items.find((o) => o.kind === 'star');
      if (star) r.target = star.x;
      M.raceStep(g, 0.02);
    }
  } else
    for (let [angle, turn, power] of routes[n]) {
      if (power) assert.ok(g.energy >= W.cost(g, power));
      g.power = power;
      let a = W.leg(null, angle),
        b = W.leg(a, turn),
        old = structuredClone(g),
        p = W.plan(g, a, b);
      assert.deepEqual(g, old);
      const r = W.resolve(g, a, b);
      assert.equal(r.kills, p.kills);
      assert.equal(r.taken.length, p.taken.length);
    }
  assert.equal(g.status, 'won', 'Level ' + n);
  assert.equal(M.stars(g), 3, 'Stars on ' + n);
}
const r = W.story(13);
r.race.started = true;
r.race.target = 60;
for (let i = 0; i < 1800 && r.status === 'play'; i++) M.raceStep(r, 0.02);
assert.equal(r.status, 'lost');
const f = W.story(3);
f.foes[0].y = 570;
const a = W.leg(null, 0);
W.resolve(f, a, W.leg(a, 0));
assert.equal(f.status, 'lost');
console.log('15 campaign levels, 45 stars, predictions, race loss and breach loss passed.');
