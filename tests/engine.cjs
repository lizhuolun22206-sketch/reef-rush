const W = require('../rules.js');
function bot(g, n, style) {
  let best = -1e4,
    a,
    b;
  for (let i = 0; i < n; i++) {
    const A = W.leg(null, -Math.PI * 0.94 + (Math.PI * 0.89 * i) / n);
    for (let j = 0; j < n * 2; j++) {
      const B = W.leg(A, (Math.PI * j) / n),
        p = W.plan(g, A, B);
      let v = p.kills * 2 + p.saved.length * (style === 'rescue' ? 10 : 3) - p.spikes * 7;
      p.hits.forEach((h, k) => {
        let e = g.foes[k];
        v +=
          Math.min(e.hp, h.damage) *
          (style === 'ram' ? (h.arc ? 1 : 0.4) : style === 'net' ? (h.net ? 1 : 0.5) : 1);
        if (e.hp > h.damage && e.y + e.speed > W.LINE) v -= 8;
      });
      if (v > best) {
        best = v;
        a = A;
        b = B;
      }
    }
  }
  return [a, b];
}

const assert = require('node:assert/strict');
for (let i = 0; i < 500; i++) {
  const a = W.leg(null, (i * Math.PI) / 250),
    b = W.leg(a, i * 0.7561);
  for (const [path, fuel] of [
    [a, 602],
    [b, 462],
  ]) {
    const length = path.slice(1).reduce((s, p, k) => s + W.dist(p, path[k]), 0);
    assert.ok(Math.abs(length - fuel) < 0.001);
    for (let p of path) assert.ok(p.x >= 26.999 && p.x <= 513.001 && p.y >= 29.999 && p.y <= 657.001);
  }
}
for (let [n, style, choice] of [
  [6, 'net', 0],
  [4, 'ram', 1],
  [9, 'rescue', 2],
]) {
  const g = W.create(42);
  for (let t = 0; t < 80; t++) {
    if (g.status !== 'play' && !W.choose(g, choice)) break;
    const [a, b] = bot(g, n, style),
      before = structuredClone(g),
      p = W.plan(g, a, b);
    assert.deepEqual(g, before);
    const r = W.resolve(g, a, b);
    assert.equal(p.kills, r.kills);
    assert.equal(p.saved.length, r.saved.length);
    assert.ok(g.energy >= 0 && g.energy <= 12 && g.crew.length <= 3 && g.hp <= g.max);
  }
  assert.equal(g.status, 'won');
  console.log(style, g.pts, 'points, hull', g.hp);
}
const daily = W.create(20261231, 'daily');
assert.deepEqual(daily, W.create(20261231, 'daily'));
const a = W.leg(null, -1.9),
  b = W.leg(a, 0.2);
daily.energy = 12;
daily.power = 'pulse';
assert.ok(W.plan(daily, a, b).hits.every((hit) => hit.damage >= 3));
W.resolve(daily, a, b);
assert.equal(daily.power, '');
const freeze = W.create(91);
freeze.waves = []; freeze.buddies = [];
freeze.foes = [{ ...freeze.foes[0], k: 'king', hp: 100 }];
freeze.turn = 3;
freeze.energy = 12;
freeze.power = 'freeze';
W.resolve(freeze, a, b);
assert.equal(freeze.hp, 9);
freeze.turn = 6;
W.resolve(freeze, a, b);
assert.equal(freeze.hp, 7);
const lose = W.create(77);
lose.foes.forEach((e) => {
  e.y = 580;
  e.hp = 50;
  e.breach = 2;
});
W.resolve(lose, a, b);
assert.equal(lose.status, 'lost');
console.log('Geometry, three complete voyages, previews, daily seed, powers, boss and loss passed.');

