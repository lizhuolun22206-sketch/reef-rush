'use strict';
const $ = (id) => document.getElementById(id),
  R = Reef;
const board = $('board'),
  tiles = $('tiles'),
  dialog = document.querySelector('dialog'),
  music = $('music');
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const today = () => new Date().toISOString().slice(0, 10);
const art = (i) => 'assets/' + (i === 7 ? 'cup' : i) + '.webp';
const image = (i, alt = '') => '<img draggable="false" src="' + art(i) + '" alt="' + alt + '">';
const fmt = (n) => n.toLocaleString('en-US');
const storage = 'reef-rush-v1';
let save = {
  stars: {},
  scores: {},
  daily: {},
  zen: 0,
  muted: false,
  quiet: false,
  unlocked: 1,
  runs: {},
  mode: 'trip',
};
try {
  Object.assign(save, JSON.parse(localStorage.getItem(storage)) || {});
} catch {}
let g = save.runs[save.mode] || R.create(),
  busy = false,
  tool = '',
  pointer = null,
  path = [],
  cursor = 24,
  keyboard = false,
  guideTimer,
  tipTimer,
  hintAnimation,
  screen = '';
if (g.mode === 'daily' && g.day !== today()) g = R.create(1, 'daily', today());
function persist() {
  save.mode = g.mode;
  save.runs[g.mode] = g;
  try {
    localStorage.setItem(storage, JSON.stringify(save));
  } catch {}
}
for (let i = 0; i < 24; i++) {
  const b = document.createElement('i'),
    size = 5 + Math.random() ** 2 * 30;
  b.style.cssText =
    'left:' +
    Math.random() * 100 +
    '%;width:' +
    size +
    'px;height:' +
    size +
    'px;animation-duration:' +
    (9 + Math.random() * 23) +
    's;animation-delay:-' +
    Math.random() * 33 +
    's';
  document.querySelector('.bubbles').append(b);
}
const tile = R.cells.map((i) => {
  const el = document.createElement('div');
  el.className = 'tile';
  el.innerHTML = image(0) + '<i class="bubble" hidden></i>';
  tiles.append(el);
  return el;
});
const sprite = (i) => tile[i].firstChild;
let context;
music.volume = 0.27;
function audioState() {
  $('sound').classList.toggle('muted', save.muted);
  $('sound').setAttribute('aria-label', save.muted ? 'Enable audio' : 'Mute audio');
  if (save.muted || save.quiet || document.hidden || dialog.open) music.pause();
  else if (music.paused) music.play().catch(() => {});
}
function unlock() {
  if (save.muted) return;
  try {
    context ??= new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') context.resume();
  } catch {}
  audioState();
}
document.addEventListener('pointerdown', unlock, true);
document.addEventListener('keydown', unlock, true);
// Short pitch glides give each link and pop its own tactile sound.
function pop(frequency = 380, duration = 0.11, vol = 0.055, end = 1.8, delay = 0) {
  if (!context || save.muted) return;
  const osc = context.createOscillator(),
    amp = context.createGain(),
    at = context.currentTime + delay;
  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, at);
  osc.frequency.exponentialRampToValueAtTime(frequency * end, at + duration);
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(vol, at + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  osc.connect(amp).connect(context.destination);
  osc.start(at);
  osc.stop(at + duration + 0.01);
}
$('sound').onclick = () => {
  save.muted = !save.muted;
  unlock();
  audioState();
  pop();
  persist();
};
const canvas = $('fx'),
  ctx = canvas.getContext('2d');
let particles = [],
  frame;
function sizeFx() {
  const d = Math.min(devicePixelRatio, 2);
  canvas.width = innerWidth * d;
  canvas.height = innerHeight * d;
  canvas.style.width = innerWidth + 'px';
  canvas.style.height = innerHeight + 'px';
  ctx.setTransform(d, 0, 0, d, 0, 0);
}
sizeFx();
window.addEventListener('resize', sizeFx);
function burst(x, y, color, n = 9, strength = 1) {
  if (reduced.matches) return;
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2,
      s = (40 + Math.random() * 145) * strength;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 80 * strength,
      t: performance.now(),
      life: 400 + Math.random() * 400,
      size: 2 + Math.random() * 6,
      color,
      k: k % 3,
    });
  }
  if (!frame) frame = requestAnimationFrame(drawFx);
}
function drawFx(now) {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  particles = particles.filter((p) => {
    let f = (now - p.t) / p.life,
      t = Math.max(0, now - p.t) / 1000;
    if (f >= 1) return false;
    ctx.save();
    ctx.translate(p.x + p.vx * t, p.y + p.vy * t + 230 * t * t);
    ctx.rotate(t * 6);
    ctx.globalAlpha = Math.min(1, (1 - f) * 2);
    let s = p.size * (1 - f * 0.65);
    ctx.beginPath();
    if (!p.k) {
      ctx.arc(0, 0, s, 0, Math.PI * 2);
      ctx.strokeStyle = '#dbffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4,
          r = j % 2 ? s * 0.38 : s * 1.35;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.fillStyle = p.k === 1 ? '#fff' : p.color;
      ctx.fill();
    }
    ctx.restore();
    return true;
  });
  frame = particles.length ? requestAnimationFrame(drawFx) : 0;
}
function defaultTip() {
  if (tool)
    return tool === 'bomb' ? 'Tap a spot to blast its neighbors' : 'Tap a friend to clear its color';
  if (g.mode === 'daily' && !g.turns) return 'Score as much as you can in 16 moves';
  if (g.board.includes(7) && g.turns % 3 === 0) return 'Clear below trophies to make them sink';
  if (g.foam.length && !g.turns) return 'Clear the friends inside the bubbles';
  if (!g.turns && g.level === 1) return 'Drag to link 3+ matching friends';
  return [
    'Close a loop of 4+ to clear a color',
    'Diagonal links count too',
    'Link 7+ to burst the end of your chain',
    'Clear 30 friends to charge a wave',
    'Tap here for a hint',
  ][g.turns % 5];
}
function tip(t, ms = 0) {
  clearTimeout(tipTimer);
  $('tip').textContent = t || defaultTip();
  if (ms) tipTimer = setTimeout(() => tip(), ms);
}
function shout(t) {
  $('shout').textContent = t;
  $('shout').animate(
    reduced.matches
      ? [{ opacity: 1 }, { opacity: 0 }]
      : [
          { opacity: 0, transform: 'scale(.4)' },
          { opacity: 1, transform: 'scale(1.1) rotate(-6deg)', offset: 0.2 },
          { opacity: 1, transform: 'translateY(-20%) rotate(-4deg)', offset: 0.7 },
          { opacity: 0, transform: 'translateY(-70%)' },
        ],
    { duration: 920, easing: 'ease-out' },
  );
}
function stats() {
  $('level').textContent = g.mode === 'trip' ? 'Level ' + g.level : g.mode === 'daily' ? 'Daily' : 'Zen';
  $('movesBlock').firstChild.textContent = g.mode === 'zen' ? 'Chains' : 'Moves';
  $('moves').textContent = g.moves ?? g.turns;
  $('moves').classList.toggle('low', g.moves !== null && g.moves <= 3);
  $('score').textContent = fmt(g.score);
  $('score').style.fontSize = g.score > 99999 ? '4.5em' : '';
  $('goaltitle').textContent = g.goals.length ? 'Collect' : 'Best';
  $('goalBox').classList.toggle('record', !g.goals.length);
  $('goals').innerHTML = g.goals.length
    ? g.goals
        .map(
          ([id, n]) =>
            '<div class="goal ' +
            (!n ? 'done' : '') +
            '">' +
            (id === 6 ? '<i class="bubble" aria-label="Bubbles"></i>' : image(id, R.names[id])) +
            '<span>' +
            (n || '✓') +
            '</span></div>',
        )
        .join('')
    : '<span class="best">' + fmt(g.mode === 'zen' ? save.zen : save.daily[g.day] || 0) + '</span>';
  for (let [name, count] of [
    ['bomb', g.bombs],
    ['shuffle', g.shuffles],
    ['wave', g.charge],
  ]) {
    let btn = $(name);
    btn.querySelector('b').textContent =
      name === 'wave' ? (count === 30 ? '✓' : Math.floor((count / 30) * 100) + '%') : count;
    btn.classList.toggle('empty', !count && name !== 'wave');
    btn.classList.toggle('charged', name === 'wave' && count === 30);
    btn.classList.toggle('active', name === tool);
    btn.setAttribute('aria-pressed', String(name === tool));
  }
}
function paint() {
  const zone = g.mode === 'trip' ? Math.floor((g.level - 1) / 5) : g.mode === 'daily' ? 4 : 2;
  document.querySelector('.water').style.filter =
    'hue-rotate(' + [0, -15, 12, 25, -25, 41][zone] + 'deg)';
  for (const i of R.cells) {
    sprite(i).src = art(g.board[i]);
    tile[i].lastChild.hidden = !g.foam.includes(i);
    tile[i].className = g.board[i] === 7 ? 'tile treasure' : 'tile';
    sprite(i).alt = R.names[g.board[i]];
  }
  stats();
  tip();
}
function points(p) {
  return p.map((i) => (i % 7) * 100 + 50 + ',' + (Math.floor(i / 7) * 100 + 50)).join(' ');
}
function line(p, demo = false) {
  $('links').classList.toggle('demo', demo);
  for (let name of ['line', 'lit']) $(name).setAttribute('points', points(p));
}
function clearGuide() {
  clearTimeout(guideTimer);
  hintAnimation?.cancel();
  $('guide').style.display = 'none';
  for (let e of tile) e.classList.remove('suggest');
  line([]);
}
function guide(manual = false) {
  if (path.length || busy || dialog.open || tool || g.done) return;
  clearGuide();
  let p =
    g.mode === 'trip' && g.level === 1 && !g.turns && g.shuffles === 2 && g.bombs === 1
      ? [14, 22, 23, 30, 36]
      : R.hint(g);
  if (!manual) p = p.slice(0, 3);
  if (!p.every((i) => g.board[i] === g.board[p[0]])) p = R.hint(g).slice(0, 3);
  for (let i of p) tile[i].classList.add('suggest');
  line(p, true);
  if (!reduced.matches) {
    $('guide').style.display = 'block';
    hintAnimation = $('guide').animate(
      p.map((i) => ({
        left: 1.2 + (97.6 * ((i % 7) + 0.5)) / 7 + '%',
        top: 1.2 + (97.6 * (Math.floor(i / 7) + 0.5)) / 7 + '%',
      })),
      { iterations: Infinity, duration: Math.max(1450, 350 * p.length), easing: 'ease-in-out' },
    );
  }
  if (manual) tip(R.closed(p) ? 'Follow the dots back to the first friend' : 'Trace the dotted path');
}
function schedule() {
  clearTimeout(guideTimer);
  guideTimer = setTimeout(
    () => guide(),
    g.turns === 0 && g.level === 1 && g.mode === 'trip' ? 2100 : 13000,
  );
}
function showPath() {
  const hit = path.length ? R.preview(g, path, tool) : [];
  for (let i of R.cells) {
    tile[i].classList.toggle('mark', path.includes(i));
    tile[i].classList.toggle('hot', hit.includes(i) && !path.includes(i));
    tile[i].classList.toggle('key', keyboard && i === cursor);
  }
  line(path);
  board.classList.toggle('linking', path.length > 0);
  if (path.length && !tool) {
    tip(
      R.closed(path)
        ? 'Loop! Release to clear ' + hit.length
        : path.length < 3
          ? 'Keep going!'
          : path.length + ' linked  ·  ' + (path.length >= 7 ? 'Burst!' : 'Release to clear'),
    );
  }
}
function cancel() {
  pointer = null;
  path = [];
  keyboard = false;
  clearGuide();
  showPath();
  tool = '';
  stats();
  tip();
  schedule();
}
function add(i) {
  if (i < 0 || busy) return;
  if (g.board[i] === 7 && tool !== 'bomb') {
    if (!path.length) tip('Clear below the trophy to make it sink', 2400);
    return;
  }
  if (tool) {
    path = [i];
    showPath();
    return;
  }
  if (!R.extend(g, path, i)) return;
  pop(310 + Math.min(path.length, 15) * 49);
  if (R.closed(path)) pop(900, 0.2);
  showPath();
}
function cellAt(e, initial = false) {
  const r = tiles.getBoundingClientRect(),
    x = ((e.clientX - r.left) * 7) / r.width,
    y = ((e.clientY - r.top) * 7) / r.height;
  if (
    x < 0 ||
    x >= 7 ||
    y < 0 ||
    y >= 7 ||
    (!initial && Math.hypot((x % 1) - 0.5, (y % 1) - 0.5) > 0.46)
  )
    return -1;
  return Math.floor(x) + Math.floor(y) * 7;
}
let prev;
board.onpointerdown = (e) => {
  if (busy || g.done || pointer !== null || e.button !== 0) return;
  const i = cellAt(e, true);
  if (i === -1) return;
  if (g.board[i] === 7 && tool !== 'bomb') {
    tip('Clear below the trophy to make it sink', 2400);
    return;
  }
  clearGuide();
  keyboard = false;
  path = [];
  pointer = e.pointerId;
  prev = e;
  board.setPointerCapture(pointer);
  add(i);
};
function trace(e) {
  if (e.pointerId !== pointer) return;
  const n = Math.min(
    70,
    Math.ceil(
      Math.hypot(e.clientX - prev.clientX, e.clientY - prev.clientY) /
        Math.max(4, tiles.clientWidth / 28),
    ),
  );
  for (let k = 1; k <= n; k++)
    add(
      cellAt({
        clientX: prev.clientX + ((e.clientX - prev.clientX) * k) / n,
        clientY: prev.clientY + ((e.clientY - prev.clientY) * k) / n,
      }),
    );
  prev = e;
}
board.onpointermove = (e) => {
  trace(e);
  if (reduced.matches || e.pointerType !== 'mouse' || busy) return;
  const r = board.getBoundingClientRect();
  $('rim').style.transform =
    'rotateY(' +
    ((e.clientX - r.left) / r.width - 0.5) * 2 +
    'deg) rotateX(' +
    (0.5 - (e.clientY - r.top) / r.height) * 2 +
    'deg)';
};
board.onpointerleave = () => {
  $('rim').style.transform = '';
};
board.onpointerup = (e) => {
  if (e.pointerId !== pointer) return;
  trace(e);
  pointer = null;
  if (tool && cellAt(e, true) < 0) {
    cancel();
    return;
  }
  commit();
};
board.onlostpointercapture = board.onpointercancel = (e) => {
  if (e.pointerId === pointer) cancel();
};
board.onkeydown = (e) => {
  if (busy || dialog.open || g.done) return;
  if (
    !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter', 'Escape', 'Backspace'].includes(
      e.key,
    )
  )
    return;
  e.preventDefault();
  clearGuide();
  keyboard = true;
  if (e.key === 'ArrowLeft' && cursor % 7) cursor--;
  if (e.key === 'ArrowRight' && cursor % 7 < 6) cursor++;
  if (e.key === 'ArrowUp' && cursor >= 7) cursor -= 7;
  if (e.key === 'ArrowDown' && cursor < 42) cursor += 7;
  if (e.key === ' ' && !e.repeat) add(cursor);
  if (e.key === 'Backspace') path.pop();
  if (e.key === 'Escape') return cancel();
  if (e.key === 'Enter') {
    if (tool) path = [cursor];
    return commit();
  }
  showPath();
  $('announce').textContent =
    R.names[g.board[cursor]] +
    ' row ' +
    (1 + Math.floor(cursor / 7)) +
    ', column ' +
    ((cursor % 7) + 1) +
    ', ' +
    path.length +
    ' linked';
};
board.onblur = () => {
  if (keyboard) cancel();
};
$('hint').onclick = () => {
  if (!busy) {
    cancel();
    guide(true);
  }
};
for (const name of ['bomb', 'shuffle', 'wave'])
  $(name).onclick = () => {
    if (busy || dialog.open || pointer !== null) return;
    const was = tool;
    cancel();
    if (name === was) return;
    if (name === 'wave' && g.charge < 30)
      return tip('Clear ' + (30 - g.charge) + ' more to charge the wave', 2300);
    if ((name === 'bomb' && !g.bombs) || (name === 'shuffle' && !g.shuffles))
      return tip('No ' + name + 's left this round', 1800);
    tool = name;
    pop();
    stats();
    tip();
    if (tool === 'shuffle') commit();
  };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, reduced.matches ? 15 : ms));
function record() {
  if (g.done === 'won') {
    save.stars[g.level] = Math.max(R.stars(g), save.stars[g.level] || 0);
    save.scores[g.level] = Math.max(g.score, save.scores[g.level] || 0);
    save.unlocked = Math.max(save.unlocked, Math.min(30, g.level + 1));
  }
  if (g.done === 'daily') save.daily[g.day] = Math.max(g.score, save.daily[g.day] || 0);
  if (g.mode === 'zen') save.zen = Math.max(save.zen, g.score);
  persist();
}
async function commit() {
  if (busy) return;
  if (tool === 'wave' && g.board[path[0]] === 7) {
    tip('Choose a friend instead of a trophy', 2000);
    return;
  }
  const old = g.board.slice(),
    power = tool,
    prevCharge = g.charge;
  const result = R.play(g, path, power);
  if (!result) {
    cancel();
    tip('Drag to link 3+ of the same kind', 2200);
    return;
  }
  busy = true;
  record();
  cancel();
  const { hit, fall, loop, length, gain, shuffled, shuffle } = result;
  if (shuffle) {
    pop(550, 0.4, 0.1, 0.35);
    if (!reduced.matches)
      for (let i of R.cells)
        sprite(i).animate([{ transform: 'none' }, { transform: 'rotate(230deg) scale(.1)' }], {
          duration: 230,
          easing: 'ease-in',
        });
    await wait(225);
  } else {
    const word = result.landed.length
      ? 'Treasure!'
      : loop
        ? 'Reef loop!'
        : power === 'wave'
          ? 'Tidal wave!'
          : power
            ? 'Boom!'
            : length >= 7
              ? 'Super burst!'
              : g.combo > 1
                ? 'Combo ×' + g.combo
                : length >= 5
                  ? 'Splash!'
                  : '';
    shout((word ? word + '  ' : '') + '+' + fmt(gain));
    hit.forEach((i, k) => {
      const r = tile[i].getBoundingClientRect();
      burst(
        r.x + r.width / 2,
        r.y + r.height / 2,
        ['#ff735e', '#ffe508', '#a2ff45', '#62edff', '#de7cff', '#ffaed2', null, '#ffd500'][old[i]],
      );
      if (k < 10) pop(420 + k * 40, 0.17, 0.05, 0.32, k * 0.024);
      if (!reduced.matches)
        sprite(i).animate(
          old[i] === 7
            ? [
                { transform: 'none' },
                { transform: 'translateY(' + (6 - Math.floor(i / 7)) * 106 + '%) scale(.6)' },
              ]
            : [{ scale: '1' }, { scale: '1.18', offset: 0.26 }, { scale: '0', rotate: '24deg' }],
          { duration: 210, fill: 'forwards' },
        );
    });
    await wait(220);
  }
  for (const el of tile) for (const a of el.firstChild.getAnimations()) a.cancel();
  paint();
  if (!reduced.matches)
    for (let [i, n] of shuffle || shuffled ? R.cells.map((i) => [i, 0]) : fall) {
      sprite(i).animate(
        [
          {
            transform: n ? 'translateY(-' + n * 106 + '%)' : 'scale(.15) rotate(-90deg)',
            opacity: 0.55,
          },
          { transform: 'translateY(6%) scaleY(.91)', opacity: 1, offset: 0.74 },
          { transform: 'translateY(-3%)', offset: 0.88 },
          { transform: 'none' },
        ],
        { duration: 270 + 30 * n, easing: 'ease-out' },
      );
    }
  if (shuffled) tip('No chains left. Free shuffle!', 2500);
  else if (prevCharge < 30 && g.charge === 30) tip('Wave ready! Tap it to clear a color', 3000);
  else if (g.mode === 'trip' && g.turns === 1 && g.level === 1)
    tip('Match the crabs and stars to win', 3200);
  $('announce').textContent = 'Score ' + g.score + '. ' + (g.moves ?? 'Unlimited') + ' moves remaining.';
  await wait(365);
  busy = false;
  if (g.done) finish();
  else schedule();
}

function action(id, title, gold = false) {
  return '<button class="action' + (gold ? ' gold' : '') + '" id="' + id + '">' + title + '</button>';
}
function modal(id, html, canClose = true) {
  cancel();
  screen = id;
  $('content').innerHTML =
    (canClose ? '<button class="x" aria-label="Close" id="close">×</button>' : '') + html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  if (canClose) $('close').onclick = resume;
  audioState();
}
function resume() {
  if (g.done) return finish();
  screen = '';
  dialog.close();
  audioState();
  tip();
  schedule();
}
dialog.oncancel = (e) => {
  e.preventDefault();
  if (screen !== 'finish') resume();
};
dialog.onclick = (e) => {
  if (e.target === dialog && screen !== 'finish') resume();
};
function start(level = 1, mode = 'trip', existing = false) {
  g = existing ? save.runs[mode] : R.create(level, mode, today());
  cancel();
  paint();
  persist();
  resume();
  pop(340, 0.28, 0.07, 2.5);
  if (g.mode === 'trip' && [4, 11].includes(g.level) && !g.turns)
    tip(
      g.level === 4 ? 'Pop every bubble by clearing its friend' : 'New friend! Find the pink shells',
      4000,
    );
}
function map() {
  const total = Object.values(save.stars).reduce((a, b) => a + b, 0);
  modal(
    'map',
    '<h1>Reef map</h1><p>' +
      total +
      ' / 90 stars · ' +
      R.regions[Math.floor((save.unlocked - 1) / 5)] +
      '</p><div class="levels">' +
      Array.from({ length: 30 }, (_, i) => {
        const l = i + 1,
          s = save.stars[l] || 0,
          locked = l > save.unlocked;
        return (
          '<button data-level="' +
          l +
          '" aria-label="Level ' +
          l +
          ', ' +
          s +
          ' stars" ' +
          (locked ? 'disabled' : '') +
          ' class="' +
          (l === save.runs.trip?.level ? 'current' : '') +
          '">' +
          l +
          (s ? '<small>' + '★'.repeat(s) + '</small>' : '') +
          '</button>'
        );
      }).join('') +
      '</div><div class="modes">' +
      action('daily', 'Daily dive', true) +
      action('zen', 'Zen mode') +
      '</div><p>Daily gives you 16 moves. Zen has no limit.</p>',
  );
  for (const btn of dialog.querySelectorAll('[data-level]'))
    btn.onclick = () => {
      const l = Number(btn.dataset.level),
        old = save.runs.trip;
      if (old && !old.done && old.level !== l && old.turns)
        return modalConfirm(
          'Start level ' + l + '?',
          'Your current adventure board will be replaced.',
          () => start(l),
          map,
        );
      start(l, 'trip', !!(old && !old.done && old.level === l));
    };
  for (let mode of ['daily', 'zen'])
    $(mode).onclick = () => {
      const old = save.runs[mode];
      start(1, mode, !!(old && !old.done && (mode === 'zen' || old.day === today())));
    };
}
function modalConfirm(title, sub, yes, no) {
  modal(
    'confirm',
    '<h1>' + title + '</h1><p>' + sub + '</p>' + action('yes', 'Start', true) + action('no', 'Go back'),
  );
  $('yes').onclick = yes;
  $('no').onclick = no;
}
function pause() {
  modal(
    'pause',
    '<h1>Paused</h1><p>' +
      (g.mode === 'trip'
        ? R.regions[Math.floor((g.level - 1) / 5)] + ' · Level ' + g.level
        : g.mode === 'zen'
          ? 'Zen mode'
          : 'Daily dive · ' + g.day) +
      '</p>' +
      action('resume', 'Resume', true) +
      action('again', 'Restart round') +
      action('atlas', 'Map & modes') +
      action('quiet', 'Music ' + (save.quiet ? 'off' : 'on')) +
      action('how', 'How to play'),
  );
  $('resume').onclick = resume;
  $('atlas').onclick = map;
  $('again').onclick = () =>
    modalConfirm(
      'Restart?',
      'Your score for this round will reset.',
      () => start(g.level, g.mode),
      pause,
    );
  $('quiet').onclick = () => {
    save.quiet = !save.quiet;
    if (!save.quiet) save.muted = false;
    persist();
    audioState();
    pause();
  };
  $('how').onclick = help;
}
function help() {
  modal(
    'help',
    '<h1>How to play</h1>' +
      [
        [0, 'Drag to link 3+ matching friends, even diagonally. Slide back to undo a link.'],
        [
          1,
          'Return to your first friend after 4 or more to clear that color. An open chain of 7+ bursts its last tile’s neighbors.',
        ],
        [
          2,
          'Collect the targets before moves run out. Clear a friend in a bubble to pop it. More spare moves earn more stars.',
        ],
        [
          'bomb',
          'Tap Bomb, then a tile to clear a 3 × 3 patch. Shuffle mixes the board. Neither costs a move.',
        ],
        ['wave', 'Clear 30 friends with chains to charge a free wave. Aim it at any color.'],
        ['cup', 'From level 8, clear tiles below each trophy to drop it to the bottom.'],
      ]
        .map(([icon, t]) => '<div class="explain">' + image(icon) + '<span>' + t + '</span></div>')
        .join('') +
      '<p>Need a hint? Tap the light bulb.</p><p>Keyboard players can focus the board, move with arrows, select with Space and clear with Enter. Esc cancels.</p>' +
      action('got', 'Got it', true),
  );
  $('got').onclick = resume;
}
function finish() {
  const won = g.done === 'won',
    daily = g.done === 'daily';
  const title = daily
    ? 'Dive complete!'
    : won
      ? g.level === 30
        ? 'Reef complete!'
        : 'Level cleared!'
      : 'Out of moves';
  const earned = R.stars(g);
  const sub = won
    ? g.moves + ' spare moves · ' + fmt(g.moves * 50) + ' bonus points'
    : daily
      ? g.day + ' UTC · Best ' + fmt(save.daily[g.day])
      : 'Try a loop to clear a whole color.';
  modal(
    'finish',
    '<img class="trophy" alt="" src="assets/' +
      (daily || won ? 'cup' : '4') +
      '.webp"><h1>' +
      title +
      '</h1>' +
      (won
        ? '<div class="stars" aria-label="' +
          earned +
          ' stars">' +
          [1, 2, 3]
            .map(
              (i) =>
                '<img alt="" style="opacity:' + (i <= earned ? 1 : 0.22) + '" src="assets/star.webp">',
            )
            .join('') +
          '</div>'
        : '') +
      '<h2>' +
      fmt(g.score) +
      ' points</h2><p>' +
      sub +
      '</p><p>Longest chain ' +
      g.bestChain +
      ' · Loops ' +
      g.loops +
      '</p>' +
      (won && g.level < 30 ? action('next', 'Level ' + (g.level + 1), true) : '') +
      action('retry', won || daily ? 'Play again' : 'Try again', !won || g.level === 30) +
      action('atlas', 'Map & modes') +
      action('share', 'Copy result'),
    false,
  );
  if ($('next')) $('next').onclick = () => start(g.level + 1);
  $('retry').onclick = () => start(g.level, g.mode);
  $('atlas').onclick = map;
  $('share').onclick = async () => {
    const text =
      'Reef Rush · ' +
      (daily ? 'Daily dive ' + g.day : 'Level ' + g.level) +
      ' · ' +
      fmt(g.score) +
      ' points · ' +
      g.loops +
      ' loops\nhttps://lizhuolun22206-sketch.github.io/reef-rush/';
    try {
      await navigator.clipboard.writeText(text);
      $('share').textContent = 'Copied!';
    } catch {
      window.prompt('Copy your score', text);
    }
  };
  if (won || daily) {
    pop(440, 0.35, 0.09, 2.5);
    pop(640, 0.48, 0.08, 2, 0.15);
  } else pop(340, 0.55, 0.09, 0.27);
}
for (let [id, fn] of [
  ['map', map],
  ['pause', pause],
  ['help', help],
])
  $(id).onclick = () => {
    if (!busy) fn();
  };
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    music.pause();
    if (!dialog.open && !busy && !g.done) pause();
  } else audioState();
});
window.addEventListener('keydown', (e) => {
  if (!dialog.open && !busy && e.key === 'Escape' && e.target !== board) {
    if (path.length || tool) cancel();
    else pause();
  }
});
paint();
persist();
if (g.done) finish();
else schedule();
