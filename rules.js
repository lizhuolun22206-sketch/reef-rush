// A turn is two reflected runs and one automatic tow back to the beacon.
// Preview, replay and resolution deliberately use the same geometry.
const Wake = (() => {
  const M = typeof module !== 'undefined' ? require('./missions.js') : Missions;
  const HOME = { x: 270, y: 652 },
    LINE = 591,
    W = 540,
    H = 720;
  const types = {
    red: ['Snapper', 3, 74, 1, 32, 'Marches straight down.'],
    dash: ['Racer', 3, 108, 2, 35, 'Sprints diagonally. Costs two hull on a breach.'],
    spike: ['Puffer', 3, 60, 2, 33, 'Each one you ram costs one hull. Net it safely.'],
    iron: ['Bulwark', 5, 47, 2, 38, 'Shrugs off rams. Nets deal double damage.'],
    king: ['Crown Squid', 24, 0, 0, 58, 'Pulses every third turn and summons guards.'],
  };
  const crew = [
    ['Claw', 'Rams deal +1 damage.'],
    ['Sunny', 'Rescuing a crewmate repairs 1 hull.'],
    ['Moss', 'Block 1 hull damage per dive.'],
    ['Blue', 'Every third turn, push swimmers back half a body.'],
    ['Inky', 'Nets deal +1 damage.'],
    ['Pearl', 'Gain 2 extra energy each turn.'],
  ];
  const mods = {
    echo: ['Ghost tide', 'Last turn’s net strikes again for 2.', 'wave'],
    surge: ['Live wire', 'The tow line deals +3 damage.', 1],
    drift: ['Time sink', 'Netted swimmers skip their advance.', 3],
    burn: ['Afterburner', 'Each wall bounce adds 1 ram damage to that leg.', 'sub'],
    zap: ['Chain spark', 'Each rammed foe arcs 2 damage to its nearest neighbor.', 4],
    nova: ['Depth charge', 'Sunk foes explode for 3 damage within two body lengths.', 'bomb'],
    repair: ['Dry dock', 'Repair 4 hull and raise max hull by 2.', 2],
    rage: ['Last stand', 'At half hull or less, all rams and nets deal +2.', 0],
    double: ['Double down', 'Ram the same foe on both legs to deal 6 extra.', 0],
    silk: ['Wider weave', 'Extend the net half a body past the rope.', 5],
    shield: ['Foam shield', 'Ignore all puffer spikes.', 2],
    over: ['Overclock', 'Powers cost 2 less energy.', 1],
    siphon: ['Salvage', 'Repair 1 hull after sinking 3+ in a turn.', 5],
    lens: ['Focus lens', 'Add 2 damage on any turn you hit a boss.', 'king'],
  };
  const hazards = {
    calm: ['Clear water', 'No added hazard.'],
    swift: ['Rip current', 'Swimmers advance an extra quarter body.'],
    fog: ['Heavy armor', 'Enemies start with 1 extra HP.'],
    shoal: ['Ambush', 'Two extra raiders join the dive.'],
    static: ['Static', 'Lose 2 energy at the end of each turn.'],
  };
  const areas = [
    'Sunlit Gate',
    'Puffer Pass',
    'The Usurper',
    'Iron Narrows',
    'Drift Gardens',
    'Riptide Run',
    'The Crown',
  ];
  const clamp = (a, l, h) => Math.max(l, Math.min(a, h));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const at = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  function segment(p, a, b) {
    let u = b.x - a.x,
      v = b.y - a.y;
    return dist(p, at(a, b, clamp(((p.x - a.x) * u + (p.y - a.y) * v) / (u * u + v * v || 1), 0, 1)));
  }
  const touches = (p, path, r) => path.slice(1).some((b, i) => segment(p, path[i], b) <= r);
  function within(p, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i],
        b = poly[j];
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x)
        inside = !inside;
    }
    return inside;
  }
  function reflect(origin, angle, fuel) {
    let p = origin,
      x = Math.cos(angle),
      y = Math.sin(angle),
      path = [origin];
    for (let i = 0; i < 8 && fuel > 1e-6; i++) {
      let tx = Math.abs(x) < 1e-8 ? Infinity : ((x > 0 ? 513 : 27) - p.x) / x;
      let ty = Math.abs(y) < 1e-8 ? Infinity : ((y > 0 ? 657 : 30) - p.y) / y;
      let d = Math.max(0, Math.min(tx, ty, fuel));
      if (d > 1e-6) {
        p = { x: p.x + x * d, y: p.y + y * d };
        path.push(p);
        fuel -= d;
      }
      if (tx <= d + 0.00001) x = -x;
      if (ty <= d + 0.00001) y = -y;
    }
    return path;
  }
  const leg = (first, angle) => reflect(first ? first.at(-1) : HOME, angle, first ? 462 : 602);
  const rand = (g) => (g.rng = (Math.imul(g.rng, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = (g, list) => list[Math.floor(rand(g) * list.length)];
  function draw(g, list) {
    return list.splice(Math.floor(rand(g) * list.length), 1)[0];
  }
  function create(seed = 1, mode = 'voyage') {
    const g = {
      seed,
      mode,
      rng: seed >>> 0,
      hp: 9,
      max: 9,
      stage: 1,
      energy: 4,
      pts: 0,
      kills: 0,
      rescues: 0,
      turns: 0,
      top: 0,
      mods: [],
      crew: [],
      roster: [],
      status: 'play',
      next: 0,
      power: '',
      options: [],
      reroll: 1,
    };
    enter(g, 'calm');
    return g;
  }
  function enemy(g, k, x, y) {
    const [, life, speed, breach, r] = types[k],
      depth = g.mission ? Math.min(4, Math.ceil(g.stage / 4)) : g.stage;
    const hp =
      k === 'king'
        ? depth === 3
          ? 25
          : depth === 7
            ? 56
            : 56 + 6 * (depth - 7)
        : life + Math.floor((depth - 1) * 0.85) + (g.hazard === 'fog' ? 1 : 0);
    return {
      k,
      x,
      y,
      r,
      id: ++g.next,
      hp,
      max: hp,
      dx: k === 'dash' ? (x < 270 ? 62 : -62) : 0,
      speed:
        k === 'king'
          ? 0
          : speed + (depth > 3 ? 14 : 0) + (g.hazard === 'swift' ? 18 : 0) + Math.max(0, depth - 7) * 2,
      breach,
    };
  }
  function slots(g, count, low = 70, high = 112, min = 94) {
    let spots = [];
    for (let n = 0; n < count; n++) {
      let best,
        room = -Infinity;
      for (let t = 0; t < 60; t++) {
        const p = { x: 55 + rand(g) * 430, y: low + rand(g) * (high - low) };
        const space = Math.min(
          ...[...g.foes, ...g.buddies, ...spots].map((e) => dist(e, p) - (e.r || 31)),
        );
        if (space > room) {
          best = p;
          room = space;
        }
        if (space > min - 32) break;
      }
      spots.push(best);
    }
    return spots;
  }
  function enter(g, hazard) {
    const s = g.stage,
      boss = s === 3 || s === 7 || (s > 7 && s % 3 === 1);
    Object.assign(g, {
      foes: [],
      buddies: [],
      waves: [],
      turn: 1,
      shield: g.crew.includes(2) ? 1 : 0,
      hazard,
      boss,
      echo: null,
      power: '',
      status: 'play',
      options: [],
    });
    const add = (k, x, y) => g.foes.push(enemy(g, k, x, y));
    if (s === 1) {
      add('red', 118, 156);
      add('red', 372, 125);
      add('red', 270, 289);
      add('red', 130, 414);
      add('red', 420, 380);
      g.buddies = [
        { id: 0, x: 214, y: 201 },
        { id: 2, x: 341, y: 463 },
      ];
      g.waves = [['red', 'dash']];
      return;
    }
    let pool =
      s === 2
        ? ['red', 'dash', 'spike', 'red']
        : s === 3
          ? ['red', 'dash', 'spike']
          : ['red', 'dash', 'iron', 'spike', 'red', 'iron'];
    if (boss) add('king', 270, 142);
    let initial = boss ? 4 : Math.min(8, 4 + Math.floor(s / 2));
    let kinds = [
      s === 2 ? 'spike' : s >= 4 ? 'iron' : 'red',
      'dash',
      ...Array.from({ length: initial - 2 }, () => pick(g, pool)),
    ];
    const points = slots(g, initial, 84, 370, 109);
    points.forEach((p, i) => add(kinds[i], p.x, p.y));
    const recruits = crew.map((_, i) => i).filter((id) => !g.roster.includes(id));
    g.buddies = slots(g, 2, 110, 450, 97).map((p) => ({
      ...p,
      id: recruits.length ? draw(g, recruits) : 6,
    }));
    const rows = boss ? (s === 3 ? 3 : 5) : Math.min(6, 1 + Math.floor(s * 0.7));
    for (let i = 0; i < rows; i++) g.waves.push([pick(g, pool), pick(g, pool)]);
    if (hazard === 'shoal') g.waves[0].push('red', 'red');
  }
  function cost(g, power) {
    return (power === 'freeze' ? 7 : 9) - (g.mods.includes('over') ? 2 : 0);
  }
  const has = (g, k) => g.mods.includes(k);
  function plan(g, a, b) {
    const full = !!b,
      poly = full ? [...a, ...b.slice(1), HOME] : a;
    const rope = full ? [b.at(-1), HOME] : [];
    const catchable = (p) => full && (within(p, poly) || (has(g, 'silk') && touches(p, poly, 32)));
    const saved = g.buddies.filter((p) => touches(p, poly, 41) || catchable(p));
    const rage = has(g, 'rage') && g.hp * 2 <= g.max ? 2 : 0;
    const hits = g.foes.map((e) => {
      const r = e.r + 15,
        first = touches(e, a, r),
        second = full && touches(e, b, r),
        tow = full && touches(e, rope, e.r + 5);
      const net = catchable(e),
        echo = !!(g.echo && within(e, g.echo));
      const base = 2 + Number(g.crew.includes(0)) + rage;
      const ram = (path) => base + (has(g, 'burn') ? path.length - 2 : 0);
      const spikes = e.k === 'spike' && (first || second) && !has(g, 'shield');
      const arc = first || second;
      let damage = e.k === 'iron' ? 0 : (first ? ram(a) : 0) + (second ? ram(b) : 0);
      if (net) damage += (3 + Number(g.crew.includes(4)) + rage) * (e.k === 'iron' ? 2 : 1);
      if (tow) damage += has(g, 'surge') ? 4 : 1;
      if (first && second && has(g, 'double')) damage += 6;
      if (echo) damage += 2;
      if (full && g.power === 'pulse') damage += 3;
      if (e.k === 'king' && damage && has(g, 'lens')) damage += 2;
      return { id: e.id, damage, first, second, net, echo, tow, spikes, arc, bonus: 0 };
    });
    if (full && has(g, 'zap') && hits.length > 1)
      hits.forEach((h, i) => {
        if (!h.arc) return;
        let j = g.foes
          .map((e, n) => ({ n, d: dist(e, g.foes[i]) }))
          .filter((t) => t.n !== i)
          .sort((a, b) => a.d - b.d)[0].n;
        hits[j].bonus += 2;
      });
    if (full && has(g, 'nova')) {
      const blasted = new Set();
      for (let round = 0; round < hits.length; round++) {
        const i = hits.findIndex((h, n) => !blasted.has(n) && h.damage + h.bonus >= g.foes[n].hp);
        if (i === -1) break;
        blasted.add(i);
        hits.forEach((h, j) => {
          if (i !== j && dist(g.foes[i], g.foes[j]) <= 134) h.bonus += 3;
        });
      }
    }
    for (const h of hits) h.damage += h.bonus;
    const extra = g.mission ? M.extras(g, a, b, hits, within, poly) : {};
    const kills = hits.filter((h, i) => h.damage >= g.foes[i].hp).length;
    return { ...extra, hits, poly, saved, kills, spikes: hits.filter((h) => h.spikes).length };
  }
  function choices(g) {
    const pool = Object.keys(mods).filter((k) => !has(g, k) || k === 'repair');
    const risks = Object.keys(hazards).filter((k) => k !== 'calm');
    g.options = Array.from({ length: 3 }, (_, i) => ({
      mod: pool.length ? draw(g, pool) : 'repair',
      hazard: i === 0 ? 'calm' : draw(g, risks),
      energy: i === 0 ? 0 : 3,
    }));
  }
  function choose(g, i) {
    if (g.status !== 'reward' || !g.options[i]) return false;
    let { mod, hazard, energy } = g.options[i];
    if (mod === 'repair') {
      g.max += 2;
      g.hp = Math.min(g.max, g.hp + 4);
    } else g.mods.push(mod);
    g.stage++;
    g.energy = Math.min(12, g.energy + energy);
    enter(g, hazard);
    return true;
  }
  function resolve(g, a, b) {
    if (g.status !== 'play') return;
    const result = plan(g, a, b),
      { hits, poly, saved, kills, spikes } = result;
    let hurt = 0,
      heal = 0,
      blocked = 0,
      breached = 0;
    const harm = (n) => {
      let shield = Math.min(g.shield, n);
      g.shield -= shield;
      blocked += shield;
      hurt += n - shield;
    };
    const freeze = g.power === 'freeze';
    if (g.power) g.energy -= cost(g, g.power);
    g.foes.forEach((e, i) => {
      e.hp -= hits[i].damage;
    });
    g.foes = g.foes.filter((e) => e.hp > 0);
    for (const p of saved) {
      if (p.id === 6) {
        g.energy += 3;
      } else if (!g.roster.includes(p.id)) {
        g.roster.push(p.id);
        if (g.crew.length < 3) {
          g.crew.push(p.id);
          if (p.id === 2) g.shield++;
        }
      }
    }
    if (g.crew.includes(1)) heal += saved.filter((p) => p.id !== 6).length;
    if (kills >= 3 && has(g, 'siphon')) heal++;
    g.buddies = g.buddies.filter((p) => !saved.includes(p));
    harm(spikes + (result.mines || 0) * 2);
    if (!freeze) {
      for (let e of g.foes) {
        const h = hits.find((t) => t.id === e.id);
        if (e.k === 'king') {
          if (g.turn % 3 === 0) harm(g.stage >= 7 ? 3 : 2);
          e.x = 270 + Math.sin(g.turn * 1.7) * 113;
          continue;
        }
        if (!(has(g, 'drift') && h.net)) e.y += e.speed;
        if (g.crew.includes(3) && g.turn % 3 === 0) e.y = Math.max(64, e.y - 36);
        e.x += e.dx;
        if (e.x < 55 || e.x > 485) {
          e.dx *= -1;
          e.x = clamp(e.x, 55, 485);
        }
        if (e.y >= LINE) {
          harm(e.breach);
          breached++;
        }
      }
    }
    g.foes = g.foes.filter((e) => e.y < LINE);
    if (g.waves.length) {
      const wave = g.waves.shift(),
        points = slots(g, wave.length, 58, 136, 96);
      wave.forEach((k, i) => g.foes.push(enemy(g, k, points[i].x, points[i].y)));
    }
    // Keep crowded attackers readable after a freeze or a boss sidestep.
    for (let pass = 0; pass < 9; pass++) {
      for (let i = 0; i < g.foes.length; i++)
        for (let j = 0; j < i; j++) {
          const e = g.foes[i],
            f = g.foes[j],
            d = dist(e, f),
            overlap = e.r + f.r + 11 - d;
          if (overlap <= 0) continue;
          let dx = ((e.x - f.x) / (d || 1)) * overlap * 0.55,
            dy = ((e.y - f.y) / (d || 1)) * overlap * 0.55;
          for (const [o, s] of [
            [e, 1],
            [f, -1],
          ]) {
            o.x = clamp(o.x + s * dx, 52, 488);
            o.y = clamp(o.y + s * dy, 58, LINE - 2);
          }
        }
    }
    for (const p of g.buddies)
      if (g.foes.some((e) => dist(p, e) < e.r + 29)) Object.assign(p, slots(g, 1, 120, 493, 94)[0]);
    g.hp = clamp(g.hp + heal - hurt, 0, g.max);
    g.turns++;
    g.turn++;
    g.kills += kills;
    g.rescues += saved.length;
    g.top = Math.max(kills, g.top);
    g.pts +=
      kills * 90 +
      Math.max(0, kills - 1) ** 2 * 25 +
      saved.length * 125 +
      hits.filter((h) => h.net).length * 30;
    g.energy = clamp(
      g.energy +
        1 +
        kills +
        saved.length +
        (g.crew.includes(5) ? 2 : 0) -
        (g.hazard === 'static' ? 2 : 0),
      0,
      12,
    );
    g.echo = has(g, 'echo') ? poly : null;
    g.power = '';
    if (g.mission) M.finish(g, { ...result, breached });
    else if (!g.hp) g.status = 'lost';
    else if (!g.foes.length && !g.waves.length) {
      g.pts += g.stage * 125 + g.hp * 25;
      g.status = g.stage === 7 ? 'won' : 'reward';
      choices(g);
    }
    return { ...result, hurt, heal, blocked, breached, freeze };
  }
  return {
    HOME,
    LINE,
    W,
    H,
    crew,
    mods,
    hazards,
    areas,
    types,
    leg,
    dist,
    at,
    create,
    enemy,
    story(n) {
      return M.setup(create(n * 1747, 'story'), n, { enemy });
    },
    plan,
    resolve,
    choose,
    choices,
    cost,
    clamp,
  };
})();
if (typeof module !== 'undefined') module.exports = Wake;
