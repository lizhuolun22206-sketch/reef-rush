const assert = require('node:assert/strict');
const R = require('../rules.js');

function value(g, path, tool) {
  const hit = R.preview(g, path, tool);
  return g.goals.reduce((total, [id, n]) => {
    if (id === 7)
      return (
        total + hit.filter((i) => g.board.some((v, j) => v === 7 && j < i && i % 7 === j % 7)).length * 3
      );
    const matching = hit.filter((i) => (id === 6 ? g.foam.includes(i) : g.board[i] === id));
    return total + Math.min(n, matching.length) * (id === 6 ? 3 : 1);
  }, 0);
}
function step(g) {
  const p = R.hint(g);
  const best = (tool) =>
    R.cells
      .filter((i) => g.board[i] !== 7)
      .map((i) => [i])
      .sort((a, b) => value(g, b, tool) - value(g, a, tool))[0];
  if (g.charge === 30 && value(g, best('wave'), 'wave')) return R.play(g, best('wave'), 'wave');
  if (g.bombs && g.moves <= 4 && value(g, best('bomb'), 'bomb')) return R.play(g, best('bomb'), 'bomb');
  if (!value(g, p) && g.shuffles) return R.play(g, [], 'shuffle');
  return R.play(g, p);
}
function check(g) {
  assert.equal(g.board.length, 49);
  assert.ok(g.board.every((i) => Number.isInteger(i) && ((i >= 0 && i < g.colors) || i === 7)));
  assert.equal(g.foam.length, g.goals.find(([id]) => id === 6)?.[1] || 0);
  assert.equal(g.board.filter((i) => i === 7).length, g.goals.find(([id]) => id === 7)?.[1] || 0);
  assert.ok(g.done || R.possible(g));
}
for (let level = 1; level <= 30; level++) {
  const g = R.create(level);
  check(g);
  for (let n = 0; !g.done && n < 40; n++) {
    assert.ok(step(g));
    check(g);
  }
  assert.equal(g.done, 'won', 'Solve level ' + level);
}
const g = R.create(),
  before = structuredClone(g);
for (const p of [[], [1], [14, 22], [1, 2, 3], [14, 22, 14], [14, 22, 23, 14], [1, 100, 88]])
  assert.equal(R.play(g, p), undefined);
assert.deepEqual(g, before);
g.board.fill(1);
assert.equal(R.play(g, [0, 1, 8, 7, 0]).hit.length, 49);
assert.equal(g.loops, 1);
assert.equal(g.charge, 30);
assert.ok(R.play(g, [0], 'wave'));
assert.equal(g.charge, 0);
const daily = R.create(1, 'daily', '2026-12-31');
assert.deepEqual(daily, R.create(1, 'daily', '2026-12-31'));
while (!daily.done) {
  R.play(daily, R.hint(daily));
  check(daily);
}
assert.equal(daily.turns, 16);
assert.equal(daily.done, 'daily');
const zen = R.create(1, 'zen');
for (let n = 0; n < 100; n++) {
  R.play(zen, R.hint(zen));
  check(zen);
}
assert.equal(zen.done, '');
const lose = R.create(8);
lose.moves = 1;
R.play(lose, R.hint(lose));
assert.equal(lose.done, 'lost');
console.log('Passed 30 adventure routes, invalid paths, loops, wave, daily, Zen and loss.');
