'use strict';
const hulls = [
  ['Sunbeam', 0],
  ['Purriscope', 100],
  ['Reef Rider', 180],
  ['Rocket Red', 280],
  ['Blackfin', 420],
  ['Royal Pearl', 600],
];
const milestones = [
  [1, 2],
  [3, 1],
  [5, 4],
  [7, 0],
  [10, 5],
  [12, 3],
];
const starsTotal = () => Object.values(log.medals).reduce((sum, n) => sum + n, 0);
const clears = () => Object.values(log.medals).filter(Boolean).length;
const ranks = [
  ['Deckhand', 0],
  ['Explorer', 3],
  ['Navigator', 10],
  ['Skipper', 20],
  ['Captain', 30],
  ['Admiral', 45],
];
const rank = () => ranks.findLastIndex(([, n]) => starsTotal() >= n);
const coins = (n) => `<span class="money"><i aria-hidden="true">★</i> ${fmt(n)}</span>`;
const active = (run) =>
  run && ['play', 'reward', 'won'].includes(run.status) && (run.mode !== 'daily' || run.date === date());
const friendAt = (n) => milestones.find(([l]) => l === n)?.[1];
let saved = true;
log.sails ??= {};
if (log.classic && !log.sails[log.classic.mode])
  log.sails[log.classic.mode] = { g: log.classic, first: log.oldFirst };
if (!log.port) {
  log.port = {
    balance: 40 + 35 * clears() + 20 * starsTotal(),
    owned: [0],
    ship: 0,
    claims: [],
    gifts: 0,
    dives: 0,
  };
  if (g.status === 'won' || g.status === 'reward') g.paidDive = g.stage;
}
const port = log.port;
function saveLog() {
  try {
    if (localStorage.getItem(key) !== previousSave) {
      saved = false;
      $('saveInfo').textContent = 'Save changed in another tab. Reload to sync.';
      return;
    }
    const data = JSON.stringify(log);
    localStorage.setItem(key, data);
    previousSave = data;
    saved = true;
  } catch {
    saved = false;
  }
  $('saveInfo').textContent = saved ? '' : 'Storage full or blocked. Export in Settings.';
}
function chime() {
  sfx(690, 1.6, 0.14);
  sfx(980, 1.4, 0.2, 0.055, 0.1);
}
// A port bounty uses today's first visit to pick from previously cleared levels.
function bounty() {
  if (clears() < 3) return null;
  if (port.bounty?.day !== date()) {
    const stage = 1 + (Math.floor(Date.now() / 86400000) % clears());
    port.bounty = { day: date(), stage, done: false, paid: false };
    saveLog();
  }
  return port.bounty;
}
function settle() {
  if (g.paidDive === g.stage || !['won', 'reward'].includes(g.status)) return;
  // Bind the daily level before the payout changes this run.
  const b = g.mission ? bounty() : null;
  g.paidDive = g.stage;
  if (g.mission) {
    if (b?.stage === g.stage && Missions.stars(g) >= 2 && !b.done) {
      b.done = true;
      g.bounty = true;
    }
    const old = log.medals[g.stage] || 0;
    g.earned = (old ? 10 : 35) + 20 * Math.max(0, Missions.stars(g) - old);
    if (!old) g.guest = friendAt(g.stage);
  } else {
    g.earned = g.status === 'won' ? 80 : 25;
    port.dives++;
  }
  port.balance += g.earned;
  chime();
}
function receipt() {
  return `<div id="payment">+${coins(g.earned)}${g.bounty ? 'Bounty ready in Goals!' : g.guest != null ? img(g.guest) + W.crew[g.guest][0] + ' joined your port!' : ''}</div>`;
}
function tasks() {
  return [
    ['first', 'Bring Moss home', 2, clears(), 1, 40],
    ['trio', 'Clear five levels', 'map', clears(), 5, 80],
    [
      'perfect',
      'Get three stars on 5 levels',
      'star',
      Object.values(log.medals).filter((n) => n === 3).length,
      5,
      100,
    ],
    ['dive', 'Clear a Voyage or Daily dive', 'wave', port.dives, 1, 60],
    ['fleet', 'Collect three submarines', 'ship3', port.owned.length, 3, 80],
    ['rush', 'Beat all three star runs', 'ring', [4, 8, 13].filter((n) => log.medals[n]).length, 3, 100],
    ['king', 'Defeat the king in level 15', 'king', Number(!!log.medals[15]), 1, 150],
    ['all', 'Collect every star', 'cup', starsTotal(), 45, 200],
  ];
}
const available = ([id, , , count, need]) => count >= need && !port.claims.includes(id);
function updateBay() {
  const n = rank(),
    last = log.story,
    continuing = last?.status === 'play',
    stage = continuing ? last.stage : last?.status === 'lost' ? last.stage : log.unlocked;
  const sailing = !g.mission && active(g);
  const label = sailing
    ? (g.mode === 'daily' ? 'Daily' : 'Voyage') + ' · Dive ' + g.stage
    : 'Level ' + stage + ' · ' + Missions.levels[stage - 1].name;
  const onboard = continuing && (stage > 1 || log.storyFirst || last.turns || last.race?.seen);
  const action =
    sailing || onboard
      ? 'Continue'
      : last?.status === 'lost'
        ? 'Retry'
        : clears() === 15
          ? 'Replay'
          : 'Play';
  $('play').innerHTML = `<strong>${action}</strong><span>${label}</span>`;
  $('play').onclick = () => (sailing ? playMode(g.mode) : campaign(stage));
  $('captain').innerHTML =
    img('ship' + port.ship) +
    `<div>${ranks[n][0]}<span>★ ${starsTotal()} / ${ranks[n + 1]?.[1] || 45}</span></div>`;
  $('wallet').innerHTML = coins(port.balance);
  $('wallet').setAttribute('aria-label', port.balance + ' coins. Visit shipyard');
  $('flagship').innerHTML = img('ship' + port.ship);
  sprites.sub.src = src('ship' + port.ship);
  $('friends').innerHTML = milestones
    .map(([l, id], i) =>
      log.medals[l]
        ? `<button style="--i:${i}" class="pal pal${i}" aria-label="${W.crew[id][0]}">${img(id)}</button>`
        : '',
    )
    .join('');
  for (const b of $('friends').children) b.onclick = friends;
  $('gift').classList.toggle('notice', port.last !== date());
  const b = bounty();
  $('jobs').classList.toggle('notice', tasks().some(available) || !!(b?.done && !b.paid));
}
function showHome() {
  if (!atHome) persist();
  atHome = true;
  dlg.close();
  screen = '';
  pointer = null;
  document.querySelector('main').hidden = true;
  $('harbor').hidden = false;
  updateBay();
  soundState();
}
function enterGame() {
  atHome = false;
  $('harbor').hidden = true;
  document.querySelector('main').hidden = false;
}
function restore(run, leg) {
  enterGame();
  g = run;
  first = leg || null;
  if (g.race) g.race.started = false;
  guidance = drift = anim = pointer = previewCache = null;
  fx = [];
  preview = true;
  aim = target()?.angle ?? (first ? (first.at(-1).x < 270 ? 0.17 : Math.PI - 0.17) : -1.89);
  sync();
  persist();
  resume();
}
function campaign(n) {
  const old = log.story;
  n ??= old?.status === 'play' ? old.stage : log.unlocked;
  if (old?.stage === n && old.status === 'play') return restore(old, log.storyFirst);
  if (old?.status === 'play' && (log.storyFirst || old.turns || old.race?.seen)) {
    modal(
      'replace',
      '<h1>Switch levels?</h1><p>This restarts level ' +
        old.stage +
        ' next time. Your stars and coins are safe.</p>' +
        btn('yes', 'Play level ' + n, true) +
        btn('back', 'Back'),
    );
    $('yes').onclick = () => launchLevel(n);
    $('back').onclick = levelMap;
  } else launchLevel(n);
}
function playMode(mode) {
  const slot = log.sails[mode];
  if (active(slot?.g)) return restore(slot.g, slot.first);
  start(mode);
  help();
}
function modes() {
  const modeButton = (mode, title) =>
    btn(mode, (active(log.sails[mode]?.g) ? 'Resume ' : 'Play ') + title, mode === 'story');
  modal(
    'modes',
    '<h1>Choose a mode</h1>' +
      btn('story', 'Treasure Tides', true) +
      '<p>15 levels · ' +
      clears() +
      ' cleared · ' +
      starsTotal() +
      ' stars</p>' +
      modeButton('voyage', 'Voyage') +
      '<p>Build a crew and choose gear over seven dives. Beat the boss to sail into Endless.</p>' +
      modeButton('daily', 'Daily') +
      '<p>One shared route each day. Best today · ' +
      fmt(log.daily[date()] || 0) +
      '</p><small>Daily resets at midnight UTC. Each mode saves separately.</small>',
  );
  $('story').onclick = () => campaign();
  for (const mode of ['voyage', 'daily']) $(mode).onclick = () => playMode(mode);
}
function shipyard(id = port.ship) {
  const [name, price] = hulls[id],
    owned = port.owned.includes(id),
    equipped = port.ship === id,
    short = price - port.balance;
  modal(
    'shop',
    `<h1>Shipyard</h1><div class="funds">${coins(port.balance)} available</div>
 <div class="showcase">${img('ship' + id)}</div><h2>${name}</h2>
 <div class="fleet">${hulls.map(([title, cost], i) => `<button aria-label="${title}" aria-pressed="${id === i}" data-hull="${i}">${img('ship' + i)}${i === port.ship ? 'In use' : port.owned.includes(i) ? 'Owned' : coins(cost)}</button>`).join('')}</div>` +
      btn(
        'buy',
        equipped
          ? 'Equipped'
          : owned
            ? 'Equip'
            : short > 0
              ? 'Need ' + short + ' more coins'
              : 'Buy & equip · ' + price,
        true,
      ) +
      '<small>Looks only. All subs handle the same.</small>' +
      btn('earn', 'How to earn coins'),
  );
  for (const b of dlg.querySelectorAll('[data-hull]')) b.onclick = () => shipyard(+b.dataset.hull);
  $('earn').onclick = () => goals(true);
  $('buy').disabled = equipped || (!owned && short > 0);
  $('buy').onclick = () => {
    if (!port.owned.includes(id)) {
      if (price > port.balance) return;
      port.balance -= price;
      port.owned.push(id);
    }
    port.ship = id;
    chime();
    saveLog();
    updateBay();
    shipyard(id);
  };
}

function goals(fromShop = false) {
  const b = bounty();
  const offer = b
    ? '<div class="contract bounty">' +
      img(Missions.levels[b.stage - 1].icon) +
      '<div>Daily bounty · Level ' +
      b.stage +
      '<small>Earn 2+ stars today for 60 coins</small></div>' +
      btn('bounty', b.paid ? 'Done' : b.done ? 'Claim' : 'Play', true) +
      '</div>'
    : '<small>Daily bounties unlock after level 3.</small>';
  const list = tasks().sort(
    (a, b) =>
      Number(available(b)) - Number(available(a)) ||
      Number(port.claims.includes(a[0])) - Number(port.claims.includes(b[0])),
  );
  modal(
    'goals',
    '<h1>Goals</h1><p>Earn 35 coins for a first clear, 20 per new star and 10 per replay win. Voyage and Daily pay 25 per dive and 80 for the crown.</p>' +
      (fromShop ? btn('shopBack', 'Back to shipyard') : '') +
      offer +
      list
        .map(
          ([id, title, icon, n, need, value]) =>
            `<div class="contract">${img(icon)}<div>${title}<small>${Math.min(n, need)} / ${need}</small></div><button class="action gold" data-task="${id}" ${n < need || port.claims.includes(id) ? 'disabled' : ''}>${port.claims.includes(id) ? 'Done' : (n >= need ? 'Claim ' : '') + coins(value)}</button></div>`,
        )
        .join(''),
  );
  if (b) {
    $('bounty').disabled = b.paid;
    $('bounty').onclick = () => {
      if (b.day !== date()) return goals(fromShop);
      if (!b.done) return campaign(b.stage);
      if (b.paid) return;
      port.balance += 60;
      b.paid = true;
      saveLog();
      updateBay();
      chime();
      goals(fromShop);
    };
  }
  if (fromShop) $('shopBack').onclick = () => shipyard();
  for (const b of dlg.querySelectorAll('[data-task]'))
    b.onclick = () => {
      const task = tasks().find((t) => t[0] === b.dataset.task);
      if (!available(task)) return;
      port.claims.push(task[0]);
      port.balance += task[5];
      saveLog();
      updateBay();
      chime();
      goals(fromShop);
    };
}
function gifts() {
  const taken = port.last === date(),
    index = (port.gifts - (taken ? 1 : 0)) % 7;
  const days = [25, 30, 35, 40, 45, 50, 100];
  modal(
    'gift',
    '<h1>Daily treasure</h1>' +
      img('chest').replace('<img', '<img class="hero"') +
      '<div class="days">' +
      days
        .map(
          (v, i) =>
            `<div class="${i === index ? 'today' : ''}">Day ${i + 1}<br>${i < index || (i === index && taken) ? '✓' : coins(v)}</div>`,
        )
        .join('') +
      '</div>' +
      btn(
        'collect',
        taken ? 'Collected · ' + days[index] + ' coins' : 'Claim ' + days[index] + ' coins',
        true,
      ) +
      '<small>One gift per day at midnight UTC. Miss a day and keep your place. The chest refills after day 7.</small>' +
      btn('toShop', 'Shipyard'),
  );
  $('collect').disabled = taken;
  $('collect').onclick = () => {
    if (port.last === date()) return;
    port.balance += days[port.gifts % 7];
    port.gifts++;
    port.last = date();
    saveLog();
    updateBay();
    chime();
    gifts();
  };
  $('toShop').onclick = () => shipyard();
}
function friends() {
  modal(
    'album',
    '<h1>Reef friends</h1><p>Clear their levels to bring friends home. In Voyage and Daily, rescue them again to gain their skills.</p>' +
      milestones
        .map(
          ([l, i]) =>
            `<div class="contract ${log.medals[l] ? '' : 'away'}">${img(i)}<div>${W.crew[i][0]} · ${log.medals[l] ? 'At home' : 'Level ' + l}<small>${W.crew[i][1]}</small></div></div>`,
        )
        .join('') +
      btn('toMap', 'Level map', true),
  );
  $('toMap').onclick = levelMap;
}
function captain() {
  const r = rank();
  modal(
    'captain',
    '<h1>Captain’s log</h1>' +
      img('ship' + port.ship).replace('<img', '<img class="hero"') +
      '<h2>' +
      ranks[r][0] +
      '</h2><p>' +
      starsTotal() +
      ' / 45 stars · ' +
      (r < 5 ? ranks[r + 1][1] - starsTotal() + ' more to reach ' + ranks[r + 1][0] : 'Top rank') +
      '</p>' +
      row(
        'map',
        'Treasure Tides',
        clears() + ' / 15 levels · ' + milestones.filter(([l]) => log.medals[l]).length + ' / 6 friends',
      ) +
      row(
        'cup',
        'Voyage & Daily',
        fmt(log.best) + ' best score · Dive ' + log.deep + ' reached · ' + log.wins + ' wins',
      ) +
      row('ship4', 'Shipyard', port.owned.length + ' / 6 submarines') +
      btn('toGoals', 'View goals', true) +
      btn('backup', 'Settings & saves'),
  );
  $('toGoals').onclick = () => goals();
  $('backup').onclick = settings;
}
const switches = [
  ['muted', 'Sound', 'Off', 'On'],
  ['quiet', 'Music', 'Off', 'On'],
  ['calm', 'Motion', 'Reduced', 'Full'],
  ['slow', 'Race speed', 'Relaxed', 'Normal'],
];
function settings() {
  modal(
    'settings',
    '<h1>Settings</h1>' +
      switches
        .map(([id, title, yes, no]) =>
          btn(
            'set-' + id,
            title +
              ' · ' +
              (log[id] || (id === 'quiet' && log.muted) || (id === 'calm' && systemMotion.matches)
                ? yes
                : no),
          ),
        )
        .join('') +
      '<h2>Save data</h2><p>' +
      (saved ? 'Autosaved on this device.' : 'Storage blocked. Export before leaving.') +
      ' Backups transfer coins, ships, records, stars and settings. Active dives stay on this device.</p><div class="pair">' +
      btn('export', 'Export') +
      btn('import', 'Import') +
      '</div><input hidden type="file" accept=".json" id="file"><small role="status" id="report"></small>',
  );
  for (const [id] of switches)
    $('set-' + id).onclick = () => {
      if (id === 'quiet' && log.muted) {
        log.muted = false;
        log.quiet = false;
      } else log[id] = !log[id];
      document.body.classList.toggle('still', !!log.calm);
      unlock();
      saveLog();
      settings();
    };
  $('export').onclick = () => {
    const data = {
      reef: 1,
      port,
      medals: log.medals,
      settings: Object.fromEntries(switches.map(([k]) => [k, !!log[k]])),
      best: log.best,
      deep: log.deep,
      wins: log.wins,
      daily: log.daily,
    };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    a.download = 'Reef-Rush-' + date() + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  $('import').onclick = () => $('file').click();
  $('file').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      if (f.size > 500000) throw Error();
      const data = decodeSave(JSON.parse(await f.text()));
      if (screen !== 'settings') return;
      modal(
        'restore',
        '<h1>Restore backup?</h1><p>' +
          Object.keys(data.medals).length +
          ' levels cleared · ' +
          fmt(data.port.balance) +
          ' coins · ' +
          data.port.owned.length +
          ' ships</p><p>Replaces local progress and ends active dives.</p>' +
          btn('restore', 'Restore', true) +
          btn('cancel', 'Cancel'),
      );
      $('cancel').onclick = settings;
      $('restore').onclick = () => {
        try {
          localStorage.setItem(key, JSON.stringify(data));
          location.reload();
        } catch {
          $('restore').textContent = 'Storage unavailable';
        }
      };
    } catch {
      if ($('report')) $('report').textContent = 'Choose a valid Reef Rush backup.';
    }
  };
}
function decodeSave(d) {
  const check = (x) => {
    if (!x) throw Error('Invalid save');
  };
  const count = (x, max = Number.MAX_SAFE_INTEGER) => {
    check(Number.isSafeInteger(x) && x >= 0 && x <= max);
    return x;
  };
  const day = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
  const p = d.port,
    medals = {},
    daily = {};
  check(d.reef === 1 && Array.isArray(p.owned) && Array.isArray(p.claims));
  const owned = [...new Set(p.owned.map((x) => count(x, 5)))];
  check(owned.includes(0) && owned.includes(p.ship) && (!p.last || day(p.last)));
  for (const [k, v] of Object.entries(d.medals)) {
    check(/^(?:[1-9]|1[0-5])$/.test(k) && count(v, 3) > 0);
    medals[k] = v;
  }
  for (const [k, v] of Object.entries(d.daily)) {
    check(day(k));
    daily[k] = count(v);
  }
  const unlocked = Math.min(15, Object.keys(medals).length + 1);
  for (let i = 1; i <= Object.keys(medals).length; i++) check(medals[i]);
  return {
    campaign: true,
    medals,
    daily,
    unlocked,
    run: W.story(unlocked),
    best: count(d.best),
    wins: count(d.wins),
    deep: count(d.deep),
    ...Object.fromEntries(switches.map(([k]) => [k, !!d.settings[k]])),
    port: {
      bounty:
        day(p.bounty?.day) && p.bounty.stage > 0 && p.bounty.stage <= Object.keys(medals).length
          ? {
              stage: count(p.bounty.stage, 15),
              day: p.bounty.day,
              done: !!p.bounty.done,
              paid: !!p.bounty.paid,
            }
          : null,
      balance: count(p.balance),
      ship: p.ship,
      owned,
      claims: tasks()
        .map((t) => t[0])
        .filter((id) => p.claims.includes(id)),
      gifts: count(p.gifts),
      dives: count(p.dives),
      last: p.last || '',
    },
  };
}
for (const [id, fn] of Object.entries({
  captain,
  settings,
  wallet: shipyard,
  flagship: shipyard,
  gift: gifts,
  jobs: goals,
  atlas: levelMap,
  yard: shipyard,
  album: friends,
  modes,
})) {
  $(id).onclick = () => {
    sfx(370, 1.4, 0.09);
    fn();
  };
}
document.addEventListener('visibilitychange', () => {
  if (atHome && !document.hidden) updateBay();
});
window.addEventListener('pagehide', () => {
  if (!atHome) persist();
});

document.addEventListener('keydown', (e) => {
  if (!atHome || dlg.open || e.repeat || e.target.tagName === 'BUTTON') return;
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    $('play').click();
  }
});
sync();
persist();
showHome();
requestAnimationFrame(render);
