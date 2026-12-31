/* Deterministic board rules. A cell is row * 7 + column. */
const Reef = (() => {
  const N = 7,
    cells = Array.from({ length: N * N }, (_, i) => i);
  const row = (i) => Math.floor(i / N),
    col = (i) => i % N;
  const adjacent = (a, b) => a !== b && Math.abs(row(a) - row(b)) <= 1 && Math.abs(col(a) - col(b)) <= 1;
  const near = cells.map((i) => cells.filter((j) => adjacent(i, j)));
  const names = ['Crab', 'Starfish', 'Turtle', 'Whale', 'Octopus', 'Shell', 'Bubble', 'Treasure'];
  const regions = [
    'Sunlit Shoals',
    'Turtle Gardens',
    'Whale Canyon',
    'Pearl Lagoon',
    'Violet Trench',
    'Moonlit Reef',
  ];
  const random = (g) => {
    g.seed = (Math.imul(1664525, g.seed) + 1013904223) >>> 0;
    return g.seed / 4294967296;
  };
  function mix(g, a) {
    for (let i = a.length - 1; i > 0; i--) {
      let j = Math.floor(random(g) * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const spawn = (g) => Math.floor(random(g) * g.colors);
  function create(level = 1, mode = 'trip', day = '') {
    const daily = mode === 'daily',
      zen = mode === 'zen';
    const zone = Math.floor((level - 1) / 5),
      step = (level - 1) % 5;
    const g = {
      level,
      mode,
      day,
      seed: daily ? Number(day.replaceAll('-', '')) : zen ? Date.now() >>> 0 : level * 5049 + 37,
      colors: daily ? 6 : zen ? 5 : level < 11 ? 5 : 6,
      board: [],
      foam: [],
      goals: [],
      score: 0,
      moves: zen ? null : daily ? 16 : 14 + zone + Math.floor(step / 2),
      bombs: 1,
      shuffles: 2,
      charge: 0,
      turns: 0,
      combo: 0,
      bestChain: 0,
      loops: 0,
      done: '',
    };
    g.board = cells.map(() => spawn(g));
    if (!daily && !zen) {
      if (level === 1) {
        g.board = '2031403 1340310 0231124 3001240 4103002 1024131 3210324'
          .replaceAll(' ', '')
          .split('')
          .map(Number);
        g.goals = [
          [0, 10],
          [1, 10],
        ];
      } else {
        const order = mix(
          g,
          Array.from({ length: g.colors }, (_, i) => i),
        );
        const treasure = level >= 8 && [2, 4].includes(step) ? (zone >= 3 ? 2 : 1) : 0;
        const foam =
          level < 4 ? 0 : step === 4 ? 6 + zone * 2 : step === 1 ? 4 + zone : step === 3 ? 5 + zone : 0;
        const count = treasure ? (foam ? 1 : 2) : foam ? (step === 1 ? 1 : 2) : level < 5 ? 2 : 3;
        g.goals = order
          .slice(0, count)
          .map((id, i) => [id, 10 + zone + step + (count === 1 ? 6 : 0) - i * 2]);
        if (foam) {
          g.foam = mix(g, cells.slice()).slice(0, foam);
          g.goals.push([6, foam]);
        }
        if (treasure) {
          g.board[15] = 7;
          if (treasure === 2) g.board[12] = 7;
          g.goals.push([7, treasure]);
          g.moves += 2;
        }
      }
    }
    g.targets = g.goals.map((p) => p.slice());
    g.startMoves = g.moves;
    ensure(g);
    return g;
  }
  function possible(g) {
    return cells.some((i) => near[i].filter((j) => g.board[j] === g.board[i]).length >= 2);
  }
  function ensure(g, force = false) {
    if (!force && possible(g)) return false;
    const friends = g.board.filter((k) => k !== 7);
    for (let n = 0; n < 20; n++) {
      let j = 0;
      mix(g, friends);
      g.board = g.board.map((k) => (k === 7 ? 7 : friends[j++]));
      if (possible(g)) return true;
    }
    // Even a pathological shuffle must leave at least one legal chain.
    const kind = g.board.find((k) => g.board.filter((v) => v === k).length >= 3);
    for (let n = 0; n < 3; n++) {
      const j = g.board.indexOf(kind, n);
      [g.board[n], g.board[j]] = [g.board[j], g.board[n]];
    }
    return true;
  }
  function extend(g, path, i) {
    const n = path.length;
    if (!cells.includes(i) || g.board[i] === 7 || i === path[n - 1]) return false;
    if (n > 1 && i === path[n - 2]) {
      path.pop();
      return true;
    }
    if (n && (g.board[path[0]] !== g.board[i] || !adjacent(i, path[n - 1]) || closed(path)))
      return false;
    if (path.includes(i) && !(i === path[0] && n >= 4)) return false;
    path.push(i);
    return true;
  }
  const closed = (p) => p.length >= 5 && p[0] === p[p.length - 1];
  function preview(g, p, tool = '') {
    const start = p[0],
      t = g.board[start],
      loop = closed(p);
    if (tool === 'bomb') return [start, ...near[start]].filter((i) => g.board[i] !== 7);
    if (tool === 'wave' || loop) return cells.filter((i) => g.board[i] === t);
    const hit = new Set(p);
    // A long, open chain also bursts the neighbors of its final tile.
    if (p.length >= 7) near[p[p.length - 1]].forEach((i) => hit.add(i));
    return [...hit].filter((i) => g.board[i] !== 7);
  }
  function play(g, p, tool = '') {
    if (g.done || !Array.isArray(p)) return;
    if (tool === 'shuffle') {
      if (!g.shuffles) return;
      g.shuffles--;
      ensure(g, true);
      return { shuffle: true };
    }
    let checked = [];
    if (tool) {
      if (
        !['bomb', 'wave'].includes(tool) ||
        p.length !== 1 ||
        !cells.includes(p[0]) ||
        (tool === 'wave' && g.board[p[0]] === 7)
      )
        return;
      if (tool === 'bomb') {
        if (g.bombs <= 0) return;
        g.bombs--;
      } else {
        if (g.charge < 30) return;
        g.charge = 0;
      }
    } else {
      for (let i of p) if (!extend(g, checked, i)) return;
      if (p.length < 3 || checked.length !== p.length) return;
    }
    const hit = preview(g, p, tool),
      loop = closed(p),
      length = p.length - Number(loop);
    // The lowest surviving piece in a column drops to the floor.
    const treasures = cells.filter((i) => g.board[i] === 7);
    const landed = treasures.filter((i) =>
      cells.every((j) => j <= i || col(j) !== col(i) || hit.includes(j)),
    );
    hit.push(...landed);
    const foam = g.foam.filter((i) => hit.includes(i));
    g.foam = g.foam.filter((i) => !hit.includes(i));
    for (const goal of g.goals) {
      goal[1] = Math.max(
        0,
        goal[1] - (goal[0] === 6 ? foam.length : hit.filter((i) => g.board[i] === goal[0]).length),
      );
    }
    if (!tool) {
      if (g.moves !== null) g.moves--;
      g.turns++;
      if (loop) g.loops++;
      g.bestChain = Math.max(length, g.bestChain);
      g.combo = length >= 5 || loop ? Math.min(5, g.combo + 1) : 0;
      g.charge = Math.min(30, g.charge + hit.length);
    }
    const gain =
      hit.length * 10 +
      (tool ? 0 : (length - 3) ** 2 * 5 + g.combo * 20 + (loop ? 60 : 0)) +
      foam.length * 25 +
      landed.length * 200;
    g.score += gain;
    const fall = [];
    for (let x = 0; x < N; x++) {
      let dest = 42 + x;
      for (let i = 42 + x; i >= 0; i -= N) {
        if (hit.includes(i)) continue;
        if (i !== dest) fall.push([dest, (dest - i) / N]);
        g.board[dest] = g.board[i];
        dest -= N;
      }
      const distance = row(dest) + 1;
      for (let j = dest; j >= 0; j -= N) {
        g.board[j] = spawn(g);
        fall.push([j, distance]);
      }
    }
    if (g.mode === 'trip' && g.goals.every((a) => a[1] === 0)) {
      g.done = 'won';
      g.score += g.moves * 50;
    } else if (g.moves === 0) g.done = g.mode === 'daily' ? 'daily' : 'lost';
    const shuffled = !g.done && ensure(g);
    return { hit, fall, gain, loop, length, shuffled, foam, landed };
  }
  function hints(g) {
    const paths = [];
    for (const start of cells) {
      if (g.board[start] === 7) continue;
      let budget = 80;
      function visit(p) {
        const end = p[p.length - 1];
        if (p.length >= 3) paths.push(p);
        if (closed(p) || p.length > 10 || --budget < 0) return;
        for (const i of near[end]) {
          if (i === p[p.length - 2]) continue;
          const next = p.slice();
          if (extend(g, next, i)) visit(next);
        }
      }
      visit([start]);
    }
    return paths;
  }
  function hint(g) {
    let best,
      score = -1;
    for (const p of hints(g)) {
      const hit = preview(g, p);
      const value =
        hit.length +
        p.length * 0.35 +
        g.goals.reduce(
          (s, [id, n]) =>
            s +
            (id === 7
              ? hit.filter((i) => g.board.some((v, j) => v === 7 && j < i && col(i) === col(j))).length *
                6
              : Math.min(
                  n,
                  hit.filter((i) => (id === 6 ? g.foam.includes(i) : g.board[i] === id)).length,
                ) * (id === 6 ? 6 : 2)),
          0,
        );
      if (value > score) {
        best = p;
        score = value;
      }
    }
    return best;
  }
  const stars = (g) =>
    g.done !== 'won' ? 0 : g.moves >= Math.ceil(g.startMoves * 0.38) ? 3 : g.moves >= 2 ? 2 : 1;
  return {
    create,
    play,
    extend,
    preview,
    closed,
    adjacent,
    hints,
    hint,
    cells,
    names,
    regions,
    stars,
    possible,
  };
})();
if (typeof module !== 'undefined') module.exports = Reef;
