// Campaign scenarios reuse the combat simulation. Each dive has its own win condition.
const Missions = (() => {
  const levels = [
    [
      'First catch',
      2,
      'Save the turtle',
      'Tap the two glowing markers to draw a net around the turtle.',
      1,
      0,
      'rescue',
      1,
    ],
    [
      'Star trail',
      'star',
      'Touch all 3 stars',
      'Fly through stars on either shot. The closing rope does not collect them.',
      3,
      5,
      'stars',
      2,
    ],
    [
      'Red alert',
      'red',
      'Sink 3 snappers',
      'Trap the red fish in the green net. Stop them before they cross the red line.',
      3,
      5,
      'clear',
      2,
    ],
    [
      'Slipstream',
      'sub',
      'Catch 5 stars',
      'Steer left and right in real time. Catch falling stars before they pass.',
      5,
      10,
      'rush',
      0,
    ],
    [
      'Chain reaction',
      'barrel',
      'Sink 5 raiders',
      'Hit a red barrel with the sub. Its blast sets off nearby barrels. Look for the gold circles.',
      5,
      5,
      'clear',
      2,
    ],
    [
      'Ring rally',
      'ring',
      'Cross rings 1 to 4',
      'Fly through the rings in number order. You can chain several in a single flight.',
      4,
      6,
      'rings',
      3,
    ],
    [
      'Thorn reef',
      0,
      'Rescue 3 friends',
      'Catch the bubbles in your net. Do not ram the orange puffers. Freeze can stop their advance.',
      3,
      5,
      'rescue',
      2,
    ],
    [
      'Mine run',
      'mine',
      'Catch 8 stars',
      'Steer between the mines. Catch eight stars before the last wave passes.',
      8,
      13,
      'rush',
      0,
    ],
    [
      'Sunken gold',
      'chest',
      'Unlock the chest',
      'Cross rings 1 to 3 in order, then touch the chest with the sub. Dodge both mines.',
      4,
      6,
      'rings',
      3,
    ],
    [
      'Crystal guard',
      'crystal',
      'Defeat the squid',
      'Ram both purple crystals to drop the shield. Then surround the king. Freeze stops its pulse.',
      1,
      8,
      'boss',
      5,
    ],
    [
      'Iron fleet',
      'iron',
      'Stop two waves',
      'Sink all 9 raiders. Net steel fish for double damage. Save a barrel or Pulse for the second wave.',
      9,
      6,
      'clear',
      3,
    ],
    [
      'Whale crossing',
      'calf',
      'Escort the calf',
      'Enclose the gold whale in the green net to move it one stop. Bring it to the flag in four steps.',
      4,
      6,
      'escort',
      4,
    ],
    [
      'Golden rush',
      'star',
      'Catch 11 stars',
      'Fast currents! Collect eleven stars and avoid paired mines. A miss is fine. Keep steering.',
      11,
      16,
      'rush',
      0,
    ],
    [
      'Last outpost',
      'wave',
      'Hold for 5 turns',
      'Keep your hull above zero for five turns. Freeze stops movement. Pulse hits every foe.',
      5,
      5,
      'survive',
      5,
    ],
    [
      'Crown trench',
      'king',
      'Defeat the king',
      'Break three purple crystals. Hit the king with both shots and trap it. Watch the pulse countdown.',
      1,
      11,
      'boss',
      7,
    ],
  ].map(([name, icon, title, rule, total, limit, type, par], i) => ({
    id: i + 1,
    name,
    icon,
    title,
    rule,
    total,
    limit,
    type,
    par,
  }));
  const escort = [
    [104, 328],
    [219, 213],
    [335, 364],
    [420, 214],
    [464, 112],
  ];
  const classOf = (g) => levels[g.stage - 1];
  function setup(g, n, W) {
    let L = levels[n - 1];
    Object.assign(g, {
      stage: n,
      mission: true,
      turn: 1,
      hp: n < 5 ? 5 : n === 14 ? 6 : 8,
      max: n < 5 ? 5 : n === 14 ? 6 : 8,
      buddies: [],
      props: [],
      foes: [],
      waves: [],
      progress: 0,
      energy: n >= 7 ? 9 : 0,
      boss: L.type === 'boss',
      reason: '',
      breaches: 0,
    });
    function add(k, x, y, hp, speed) {
      const e = W.enemy(g, k, x, y);
      Object.assign(e, { hp, max: hp, speed, dx: k === 'dash' ? e.dx : 0 });
      g.foes.push(e);
    }
    function place(kind, coords) {
      coords.forEach(([x, y], i) => g.props.push({ kind, x, y, order: i + 1 }));
    }
    function save(...list) {
      g.buddies = list.map(([x, y, id]) => ({ x, y, id }));
    }
    switch (n) {
      case 1:
        save([270, 318, 2]);
        break;
      case 2:
        place('star', [
          [191, 431],
          [113, 212],
          [386, 105],
        ]);
        break;
      case 3:
        add('red', 176, 204, 3, 56);
        add('red', 356, 214, 3, 56);
        add('red', 269, 395, 3, 54);
        break;
      case 5:
        place('barrel', [
          [121, 342],
          [257, 284],
          [396, 222],
        ]);
        [
          [92, 224],
          [210, 405],
          [248, 122],
          [422, 355],
          [446, 109],
        ].forEach(([x, y]) => add('red', x, y, 4, 58));
        break;
      case 6:
        place('ring', [
          [380, 433],
          [463, 260],
          [179, 132],
          [89, 375],
        ]);
        break;
      case 7:
        save([123, 198, 0], [387, 257, 1], [282, 452, 4]);
        add('spike', 249, 113, 4, 61);
        add('spike', 120, 345, 4, 61);
        add('spike', 444, 404, 4, 61);
        break;
      case 9:
        place('ring', [
          [140, 419],
          [413, 304],
          [112, 152],
        ]);
        place('mine', [
          [272, 240],
          [388, 485],
        ]);
        place('chest', [[428, 123]]);
        break;
      case 10:
      case 15:
        place(
          'crystal',
          n === 10
            ? [
                [100, 314],
                [431, 314],
              ]
            : [
                [81, 180],
                [287, 414],
                [456, 198],
              ],
        );
        add('king', 270, 143, n === 10 ? 15 : 31, 0);
        add('red', 172, 343, 4, 62);
        add('red', 378, 360, 4, 62);
        if (n === 15) {
          add('spike', 125, 456, 4, 58);
          add('dash', 419, 468, 4, 81);
          g.waves = [['red'], ['dash'], ['iron'], ['red', 'red'], ['spike']];
        }
        break;
      case 11:
        place('barrel', [
          [152, 276],
          [384, 404],
        ]);
        add('iron', 118, 136, 7, 61);
        add('iron', 249, 233, 7, 58);
        add('iron', 430, 275, 7, 60);
        add('iron', 161, 411, 7, 52);
        add('dash', 395, 106, 4, 93);
        add('red', 276, 406, 5, 63);
        break;
      case 12:
        place('calf', [escort[0]]);
        add('spike', 270, 271, 4, 51);
        add('dash', 406, 129, 5, 100);
        g.waves = [['red'], ['spike'], ['red']];
        break;
      case 14:
        add('dash', 145, 381, 5, 104);
        add('dash', 426, 363, 5, 104);
        add('iron', 279, 248, 7, 66);
        add('red', 91, 165, 5, 86);
        add('red', 392, 125, 5, 86);
        g.waves = [
          ['dash', 'red'],
          ['dash', 'iron'],
          ['red', 'dash'],
          ['dash', 'dash'],
        ];
        g.energy = 10;
        break;
    }
    if (L.type === 'rush')
      g.race = { time: 0, x: 270, target: 270, started: false, items: [], seen: 0, hurt: 0 };
    if (n === 11) g.waves = [['iron', 'dash', 'iron']];
    if (n === 7) g.buddies[2].x = 95;
    return g;
  }
  // Order contacts by distance travelled, ignoring the automatic closing rope.
  function contact(o, flight) {
    let d = 0;
    for (let i = 1; i < flight.length; i++) {
      const a = flight[i - 1],
        b = flight[i],
        x = b.x - a.x,
        y = b.y - a.y,
        len = Math.hypot(x, y);
      let t = Math.max(0, Math.min(1, ((o.x - a.x) * x + (o.y - a.y) * y) / (len * len || 1)));
      if (Math.hypot(a.x + t * x - o.x, a.y + t * y - o.y) <= 44) return d + t * len;
      d += len;
    }
    return Infinity;
  }
  function extras(g, a, b, hits, within, poly) {
    const flight = b ? [...a, ...b.slice(1)] : a;
    const all = g.props.map((o) => ({ o, at: contact(o, flight) })).sort((u, v) => u.at - v.at);
    const taken = [],
      blasts = [];
    let progress = g.progress,
      mines = 0;
    for (const { o, at } of all) {
      if (o.kind === 'calf') {
        if (b && within(o, poly)) {
          progress++;
          taken.push(o);
        }
        continue;
      }
      if (!isFinite(at)) continue;
      if ((o.kind === 'ring' && o.order !== progress + 1) || (o.kind === 'chest' && progress !== 3))
        continue;
      if (o.kind === 'barrel') blasts.push(o);
      if (o.kind === 'mine') mines++;
      if (['ring', 'star', 'chest'].includes(o.kind)) progress++;
      taken.push(o);
    }
    for (const barrel of blasts)
      for (const o of g.props)
        if (
          o.kind === 'barrel' &&
          !taken.includes(o) &&
          Math.hypot(o.x - barrel.x, o.y - barrel.y) <= 175
        ) {
          taken.push(o);
          blasts.push(o);
        }
    const shielded = g.props.some((o) => o.kind === 'crystal' && !taken.includes(o));
    for (let i = 0; i < hits.length; i++) {
      let e = g.foes[i];
      if (shielded && e.k === 'king') hits[i].damage = 0;
      for (const o of blasts) if (Math.hypot(e.x - o.x, e.y - o.y) <= 175) hits[i].damage += 6;
    }
    return { taken, progress, mines, blasts, shielded };
  }
  function finish(g, r) {
    const l = classOf(g),
      prev = g.progress;
    g.progress = r.progress;
    g.breaches += r.breached;
    g.props = g.props.filter((o) => !r.taken.includes(o));
    if (l.type === 'rescue') g.progress = g.rescues;
    if (l.type === 'clear') g.progress = g.kills;
    if (l.type === 'survive') g.progress = g.turns;
    if (l.type === 'boss') g.progress = Number(!g.foes.some((e) => e.k === 'king'));
    if (l.type === 'escort' && g.progress < 4 && !g.props.length) {
      const [x, y] = escort[g.progress];
      g.props.push({ kind: 'calf', x, y });
    }
    g.pts += Math.max(0, g.progress - prev) * 50;
    g.status = 'play';
    if (!g.hp) {
      g.status = 'lost';
      g.reason = 'Hull breached. Watch the red arrows.';
    } else if (l.type === 'clear' && g.breaches) {
      g.status = 'lost';
      g.reason = 'A raider crossed the red line. Stop the lowest one first.';
    } else if (g.progress >= l.total) g.status = 'won';
    else if (l.limit && g.turns >= l.limit) {
      g.status = 'lost';
      g.reason = 'Out of turns. Try a different route.';
    }
    g.options = [];
  }
  function stars(g) {
    if (g.status !== 'won') return 0;
    const l = classOf(g);
    if (l.type === 'rush') return g.hp === g.max ? 3 : g.hp >= g.max - 2 ? 2 : 1;
    return 1 + Number(g.turns <= l.par) + Number(g.hp === g.max);
  }
  function raceStep(g, dt) {
    const r = g.race,
      L = classOf(g);
    if (!r.started || g.status !== 'play') return [];
    const events = [],
      speed = g.stage === 4 ? 170 : g.stage === 8 ? 212 : 254;
    r.time += dt;
    r.x += Math.max(-530 * dt, Math.min(530 * dt, r.target - r.x));
    const spacing = g.stage === 4 ? 1.26 : g.stage === 8 ? 1.08 : 0.93;
    if (r.seen < L.limit && r.time >= r.seen * spacing) {
      const i = r.seen++,
        lane = [2, 1, 3, 2, 4, 3, 1, 0, 2, 3, 1, 2, 4, 3, 2, 0][i];
      const item = (k, l) => r.items.push({ kind: k, x: 74 + l * 98, y: -34, row: i });
      item('star', lane);
      if (g.stage > 4) {
        item('mine', (lane + 2) % 5);
        if (g.stage === 13) item('mine', (lane + 4) % 5);
      }
    }
    for (let o of r.items) {
      if (o.done) continue;
      o.y += speed * dt;
      if (Math.hypot(o.x - r.x, o.y - 570) < 52) {
        events.push({ ...o });
        o.done = true;
        if (o.kind === 'star') {
          g.progress++;
          g.pts += 100;
          for (const peer of r.items) if (peer.row === o.row) peer.done = true;
        } else {
          g.hp--;
          r.hurt = 0.45;
        }
      } else if (o.y > 664) o.done = true;
    }
    r.hurt = Math.max(0, r.hurt - dt);
    r.items = r.items.filter((o) => !o.done);
    if (g.hp <= 0 || (r.seen === L.limit && !r.items.length && g.progress < L.total)) {
      g.status = 'lost';
      g.reason =
        g.hp <= 0
          ? 'Too many mines. Steer through the gaps.'
          : 'The last star passed. Follow the gold trail.';
    } else if (g.progress >= L.total) g.status = 'won';
    return events;
  }
  return { levels, setup, extras, finish, stars, raceStep, escort };
})();
if (typeof module !== 'undefined') module.exports = Missions;
