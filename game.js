'use strict';
const $ = (id) => document.getElementById(id),
  W = Wake,
  sea = $('sea'),
  ctx = sea.getContext('2d'),
  dlg = document.querySelector('dialog'),
  music = $('music');
const systemMotion = matchMedia('(prefers-reduced-motion:reduce)');
const reduced = {
  get matches() {
    return log.calm || systemMotion.matches;
  },
};
const src = (k) => 'assets/' + k + '.webp';
const img = (k) => '<img src="' + src(k) + '" alt="">';
const sprites = {};
for (let key of [
  'calf',
  'crystal',
  'ring',
  'mine',
  'chest',
  'barrel',
  'shuffle',
  'red',
  'dash',
  'spike',
  'iron',
  'king',
  'sub',
  'star',
  'wave',
  'cup',
  'bomb',
  0,
  1,
  2,
  3,
  4,
  5,
]) {
  const o = new Image();
  o.src = src(key);
  sprites[key] = o;
}
const date = () => new Date().toISOString().slice(0, 10);
const seed = () => Math.floor(Math.random() * 2147483647);
const fmt = (n) => n.toLocaleString('en-US');
const key = 'reef-wake-1';
let log = { daily: {}, best: 0, deep: 0, wins: 0, muted: false, quiet: false };
try {
  Object.assign(log, JSON.parse(localStorage.getItem(key)) || {});
} catch {}
document.body.classList.toggle('still', !!log.calm);
log.medals ??= {};
log.unlocked ??= 1;
if (!log.campaign) {
  log.classic = log.run;
  log.oldFirst = log.first;
  log.campaign = true;
  log.run = null;
  log.first = null;
}
let g = log.run || W.story(1),
  first = log.first || null;
let pointer = null,
  anim = null,
  aim = first ? (first.at(-1).x < 270 ? 0.17 : Math.PI - 0.17) : -1.89,
  fx = [],
  timer,
  screen = '',
  audio,
  preview = true;
let guidance = null,
  drift = null;
if (g.race) g.race.started = false;
function position(o, friend = false) {
  if (!drift) return o;
  const list = friend ? drift.friends : drift.foes;
  const old = list.find((e) => e.id === o.id) || { x: o.x, y: -28 };
  const f = W.clamp((sceneTime - drift.start) / 0.38, 0, 1);
  return W.at(old, o, f * f * (3 - 2 * f));
}
let prevTime = 0,
  sceneTime = 0,
  previewCache = null;
const origin = () => (first ? first.at(-1) : W.HOME);
const busy = () => !!anim || g.status !== 'play' || dlg.open;
function persist() {
  log.first = first;
  log.run = g;
  if (!g.mission) {
    log.classic = g;
    log.oldFirst = first;
  }
  if (g.mission) {
    log.story = g;
    log.storyFirst = first;
    if (g.status === 'won') {
      log.medals[g.stage] = Math.max(log.medals[g.stage] || 0, Missions.stars(g));
      log.unlocked = Math.min(15, Math.max(log.unlocked, g.stage + 1));
    }
    try {
      localStorage.setItem(key, JSON.stringify(log));
    } catch {}
    return;
  }
  log.best = Math.max(log.best, g.pts);
  log.deep = Math.max(log.deep, g.stage);
  if (g.mode === 'daily') log.daily[g.date] = Math.max(log.daily[g.date] || 0, g.pts);
  try {
    localStorage.setItem(key, JSON.stringify(log));
  } catch {}
}
for (let i = 0; i < 21; i++) {
  const el = document.createElement('i'),
    n = 6 + Math.random() ** 2 * 25;
  el.style.cssText =
    'width:' +
    n +
    'px;height:' +
    n +
    'px;left:' +
    Math.random() * 100 +
    '%;animation-duration:' +
    (11 + Math.random() * 25) +
    's;animation-delay:-' +
    Math.random() * 34 +
    's';
  $('bubbles').append(el);
}
music.volume = 0.22;
function soundState() {
  $('sound').classList.toggle('muted', log.muted);
  if (log.muted || log.quiet || document.hidden || dlg.open) music.pause();
  else if (music.paused) music.play().catch(() => {});
}
function unlock() {
  if (log.muted) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch {}
  soundState();
}
document.addEventListener('pointerdown', unlock, true);
document.addEventListener('keydown', unlock, true);
function sfx(frequency = 380, end = 1.7, duration = 0.15, vol = 0.06, delay = 0) {
  if (!audio || log.muted) return;
  const osc = audio.createOscillator(),
    amp = audio.createGain(),
    t = audio.currentTime + delay;
  osc.type = frequency < 180 ? 'triangle' : 'sine';
  osc.frequency.setValueAtTime(frequency, t);
  osc.frequency.exponentialRampToValueAtTime(frequency * end, t + duration);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(amp).connect(audio.destination);
  osc.start(t);
  osc.stop(t + duration + 0.01);
}
$('sound').onclick = () => {
  log.muted = !log.muted;
  unlock();
  soundState();
  sfx();
  persist();
};
function tip(text = '', duration = 0) {
  clearTimeout(timer);
  if (g.mission && !text) text = lesson();
  $('tip').innerHTML =
    text ||
    (first
      ? '<b>2 / 2</b> &nbsp; Aim again to close the net'
      : g.stage === 1 && g.turn < 3
        ? '<b>1 / 2</b> &nbsp; Tap to fire or drag to aim'
        : g.turn % 3 === 0 && g.foes.some((e) => e.k === 'king')
          ? '<b>Boss pulse!</b> Freeze or sink the squid'
          : g.hazard !== 'calm' && g.turn === 1
            ? W.hazards[g.hazard][1]
            : g.foes.some((e) => e.k === 'iron')
              ? '<b>1 / 2</b> &nbsp; Net armored fish for double damage'
              : g.foes.some((e) => e.k === 'spike')
                ? '<b>1 / 2</b> &nbsp; Net puffers. Avoid ramming them.'
                : '<b>1 / 2</b> &nbsp; Aim your first ricochet');
  if (duration) timer = setTimeout(() => tip(), duration);
}
function flash(text) {
  $('flash').textContent = text;
  $('flash').animate(
    reduced.matches
      ? [{ opacity: 1 }, { opacity: 0 }]
      : [
          { opacity: 0, transform: 'scale(.5)' },
          { opacity: 1, transform: 'scale(1.05) rotate(-5deg)', offset: 0.22 },
          { opacity: 1, transform: 'translateY(-15%) rotate(-3deg)', offset: 0.74 },
          { opacity: 0, transform: 'translateY(-90%)' },
        ],
    { duration: 960 },
  );
}
function sync() {
  previewCache = null;
  $('stage').textContent = (g.mission ? 'Level ' : 'Dive ') + g.stage;
  $('zone').textContent = W.areas[g.stage - 1] || 'Endless';
  $('hp').textContent = (g.shield ? '◆ ' : '') + g.hp + ' / ' + g.max;
  $('life').firstChild.style.width = (g.hp / g.max) * 100 + '%';
  $('charge').textContent = g.energy + ' / 12';
  $('energy').firstChild.style.width = (g.energy / 12) * 100 + '%';
  $('points').textContent = fmt(g.pts);
  $('team').innerHTML = [0, 1, 2]
    .map((i) => '<i>' + (g.crew[i] !== undefined ? img(g.crew[i]) : '') + '</i>')
    .join('');
  $('turn').textContent = 'Turn ' + g.turn;
  const count = g.foes.length + g.waves.flat().length;
  $('left').textContent = count + (count === 1 ? ' raider' : ' raiders') + ' left';
  $('risk').textContent = g.foes.some((e) => e.k === 'king')
    ? 'Pulse in ' + (3 - ((g.turn - 1) % 3))
    : g.hazard === 'calm'
      ? 'Scout enemies ›'
      : W.hazards[g.hazard][0] + ' ›';
  for (let k of ['pulse', 'freeze']) {
    const btn = $(k),
      cost = W.cost(g, k);
    btn.classList.toggle('dim', g.energy < cost);
    btn.classList.toggle('active', g.power === k);
    btn.querySelector('b').textContent = cost;
    btn.setAttribute('aria-pressed', g.power === k ? 'true' : 'false');
  }
  $('undo').disabled = !first || !!anim;
  missionHUD();
  document.querySelector('.water').style.filter =
    'hue-rotate(' + [0, -14, 34, 14, -26, 30, 55][(g.stage - 1) % 7] + 'deg)';
  tip();
}
function path(p) {
  ctx.beginPath();
  ctx.moveTo(p[0].x, p[0].y);
  for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x, p[i].y);
}
function stroke(p, color, width, dash = [], offset = 0) {
  if (!p?.length) return;
  ctx.save();
  path(p);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.lineDashOffset = offset;
  ctx.stroke();
  ctx.restore();
}
function circle(p, r, fill, border, w = 2) {
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = w;
    ctx.stroke();
  }
}
function label(s, x, y, size = 19, color = 'white', bg) {
  ctx.save();
  ctx.font = '700 ' + size + 'px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (bg) {
    let w = ctx.measureText(s).width + 18;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - size * 0.65, w, size * 1.35, size);
    ctx.fill();
  }
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#00122c88';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
  ctx.restore();
}
function sprite(key, p, size, rot = 0, depth = 8, flip = false) {
  let image = sprites[key];
  if (!image?.naturalWidth) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(rot);
  ctx.scale(flip ? -1 : 1, 1);
  ctx.shadowColor = '#001020a8';
  ctx.shadowBlur = depth * 1.6;
  ctx.shadowOffsetY = depth * 1.6;
  ctx.drawImage(image, -size / 2, -size / 2, size, size);
  ctx.restore();
}
function bubble(p, r) {
  const grad = ctx.createRadialGradient(p.x - r * 0.27, p.y - r * 0.34, 1, p.x, p.y, r);
  grad.addColorStop(0, '#82ffff88');
  grad.addColorStop(0.59, '#139fe744');
  grad.addColorStop(0.92, '#75ffff8c');
  grad.addColorStop(1, '#ffffff');
  circle(p, r, grad, '#a1fff9', 2);
  circle({ x: p.x - r * 0.48, y: p.y - r * 0.6 }, r * 0.13, '#fffe');
}
function spread(p, color, n = 13) {
  if (reduced.matches) return;
  for (let i = 0; i < n; i++) {
    let a = Math.random() * 6.28,
      v = 40 + Math.random() * 140;
    fx.push({
      x: p.x,
      y: p.y,
      color,
      velX: Math.cos(a) * v,
      velY: Math.sin(a) * v - 50,
      start: sceneTime,
      life: 0.38 + Math.random() * 0.48,
      size: 2 + Math.random() * 5,
    });
  }
}
function float(p, text, color = '#ffe667') {
  fx.push({ x: p.x, y: p.y - 22, text, color, velX: 0, velY: -65, start: sceneTime, life: 1 });
}
function outline(poly, fill, border) {
  ctx.save();
  path(poly);
  ctx.fillStyle = fill;
  ctx.fill('evenodd');
  ctx.clip('evenodd');
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (let x = -720; x < 1300; x += 26) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 720, 720);
    ctx.moveTo(x, 0);
    ctx.lineTo(x - 720, 720);
  }
  ctx.stroke();
  ctx.restore();
}
function arrow(p, q, c) {
  let angle = Math.atan2(q.y - p.y, q.x - p.x);
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.lineTo(-11, -6);
  ctx.lineTo(-8, 0);
  ctx.lineTo(-11, 6);
  ctx.fillStyle = c;
  ctx.fill();
  ctx.restore();
}
function predict() {
  if (previewCache && previewCache.angle === aim) return previewCache;
  const next = W.leg(first, aim);
  const plan = W.plan(g, first || next, first ? next : null);
  return (previewCache = { next, plan, angle: aim });
}
function partial(route, f) {
  let d = 0;
  for (let i = 1; i < route.length; i++) d += W.dist(route[i], route[i - 1]);
  let remain = f * d,
    out = [route[0]];
  for (let i = 1; i < route.length; i++) {
    const len = W.dist(route[i - 1], route[i]);
    if (len > remain) {
      out.push(W.at(route[i - 1], route[i], remain / len));
      break;
    }
    remain -= len;
    out.push(route[i]);
  }
  return out;
}
function render(t) {
  const dt = Math.min(0.05, (t - prevTime) / 1000);
  prevTime = t;
  requestAnimationFrame(render);
  if (dlg.open || document.hidden) return;
  sceneTime += dt;
  if (anim) advance(dt);
  if (drift && (sceneTime - drift.start > 0.38 || anim)) drift = null;
  const time = reduced.matches ? 0 : sceneTime;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 540, 720);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 48; i++) {
    const p = {
      x: ((i * 163.54) % 540) + 6 * Math.sin(time + i),
      y: 720 - ((i * 337.5 + time * (4 + (i % 9))) % 730),
    };
    circle(p, (i % 4) * 0.57 + 0.6, '#c4faff55');
  }
  if (g.race) {
    raceFrame(dt, time);
    return;
  }
  const { next, plan } = predict(),
    aiming = preview && !anim;
  const shown = anim ? anim.plan : aiming ? plan : first ? W.plan(g, first, null) : null;
  const polygon = shown?.poly;
  if (g.echo) {
    outline(g.echo, '#cb73ff29', '#d1b4ff3d');
    stroke(g.echo, '#dfa6ff9e', 3, [7, 9]);
  }
  if (first && polygon && polygon.length >= 4 && polygon.at(-1) === W.HOME) {
    outline(polygon, anim?.phase === 'seal' ? '#76fff390' : '#00ffce36', '#8effef3b');
    stroke(polygon, '#38ffcb', 3);
  }
  if (!g.mission || g.foes.length) {
    const floor = ctx.createLinearGradient(0, 586, 0, 705);
    floor.addColorStop(0, '#00bbf52b');
    floor.addColorStop(1, '#00a9ff01');
    ctx.fillStyle = floor;
    ctx.fillRect(0, W.LINE, W.W, 135);
    stroke(
      [
        { x: 12, y: W.LINE },
        { x: 528, y: W.LINE },
      ],
      '#ff928a',
      3,
      [9, 9],
    );
    label('DEFEND', 269, W.LINE, 16, '#ffe1c8', '#ad344a');
  }
  for (let e of g.foes) {
    if (e.k === 'king' || drift) continue;
    let d = { x: e.x + e.dx, y: e.y + e.speed },
      danger = d.y >= W.LINE;
    let c = danger ? '#ff7561' : '#87ddf997';
    if (
      g.power !== 'freeze' &&
      !(g.mods.includes('drift') && shown?.hits.find((h) => h.id === e.id)?.net)
    ) {
      stroke([e, d], c, 2.5, [3, 7]);
      arrow(e, d, c);
    }
  }
  let pos = origin(),
    trail = first;
  if (anim) {
    pos = anim.pos;
    trail = anim.trail;
  }
  if (trail) {
    stroke(trail, '#0c416d', 10);
    stroke(trail, '#ffdf69', 6);
    stroke(trail, '#fffaca', 2, [3, 10], -time * 40);
  }
  if (aiming) {
    stroke(next, '#04255477', 8);
    stroke(next, first ? '#a8fff5' : '#fff9ad', 5, [2, 13], -time * 26);
    if (first) stroke([next.at(-1), W.HOME], '#8affec', 4, [12, 7], -time * 22);
    for (let p of next.slice(1, -1)) circle(p, 9, '#ffe256', '#fff', 2);
    const mark = next.at(-1);
    circle(mark, 14 + Math.sin(time * 4) * 2, '#b0ffff33', 'white', 2.5);
    circle(mark, 5, '#fff74a');
    const end = W.at(next[0], next[1], Math.min(1, 81 / W.dist(next[0], next[1])));
    arrow(next[0], end, 'white');
  }
  if (g.mission) drawObjects(shown, time);
  for (let p of g.buddies) {
    const yes = shown?.saved.includes(p);
    let drawPos = position(p, true);
    let q = { x: drawPos.x, y: drawPos.y + Math.sin(time * 2 + p.x) * 3 };
    if (yes) circle(q, 43, '#47ffc63b', '#96ff93', 3);
    bubble(q, 36);
    sprite(p.id === 6 ? 'star' : p.id, q, 61, Math.sin(time + p.y) * 0.08, 3);
    if (yes) label(p.id === 6 ? '+3' : 'SAVE', q.x, q.y + 32, 15, '#aaffc5', '#015653');
  }
  for (let i = 0; i < g.foes.length; i++) {
    const e = g.foes[i],
      h = shown?.hits[i],
      point = position(e),
      q = { x: point.x, y: point.y + Math.cos(time * 2.2 + e.id) * 2.6 };
    const damage = h?.damage || 0,
      dead = damage >= e.hp,
      danger = e.y + e.speed >= W.LINE;
    const r = e.r;
    if (g.power === 'freeze' && anim?.phase === 'seal') bubble(q, r + 12);
    if (g.power === 'pulse' && anim?.phase === 'seal') circle(q, r + 14, '#ff642990', '#fff081', 4);
    if (h?.spikes) circle(q, r + 9, '#ff66443a', '#ff7446', 4);
    else if (damage) circle(q, r + 6, dead ? '#ffed4036' : '#23fece3d', dead ? '#ffe46c' : '#75faff', 3);
    sprite(e.k, q, r * 2.3, Math.sin(time * 1.7 + e.id) * 0.055, 8, e.x < 270);
    const tag = dead ? 'KO' : damage ? e.hp + ' › ' + (e.hp - damage) : String(e.hp);
    label(
      tag,
      q.x,
      q.y - r + 1,
      19,
      dead ? '#ffef63' : 'white',
      dead ? '#016953' : danger ? '#e32346' : '#b2244b',
    );
    if (h?.spikes) label('−1 hull', q.x, q.y + r * 0.85, 16, '#ffe6af', '#ba2445');
    else if (e.k === 'king')
      label('Pulse · ' + (3 - ((g.turn - 1) % 3)), q.x, q.y + r - 4, 17, '#fff7b0', '#781a88');
    else if (danger && !dead && g.power !== 'freeze')
      label('−' + e.breach, q.x, q.y + r, 17, 'white', '#ce123d');
  }
  if (first || anim) {
    circle(W.HOME, 36, '#61f9ee21', '#8effed', 2);
    circle(W.HOME, 12, '#baffff7e');
  }
  if (!anim) {
    circle(pos, 49 + 3 * Math.sin(time * 3), '#1fdbff11', '#aafdeb8a', 2);
  }
  sprite(
    'sub',
    { x: pos.x, y: pos.y + Math.sin(time * 3) * 2 },
    90,
    anim?.rot ?? Math.cos(aim) * 0.2,
    12,
  );
  if (g.mission && !anim) drawGuide(time);
  if (aiming && first && g.status === 'play') {
    const note =
      (plan.spikes ? '−' + plan.spikes + ' hull  ·  ' : '') +
      plan.kills +
      ' KO' +
      (plan.saved.length ? '  ·  ' + plan.saved.length + ' saved' : '');
    label(
      g.mission ? prediction(plan) : note,
      270,
      30,
      21,
      plan.spikes || plan.mines ? '#ffb4a2' : '#c6ffed',
      '#002947ed',
    );
  }
  if (!first && !anim) {
    label(g.mode === 'daily' ? 'DAILY' : 'LAUNCH', 89, 655, 17, '#ffeb8a', '#003b69ce');
    label(g.power ? g.power.toUpperCase() : fmt(g.pts) + ' pts', 450, 655, 17, '#b5fffe', '#003b69ce');
  }
  fx = fx.filter((f) => {
    let t = sceneTime - f.start,
      v = t / f.life;
    if (v >= 1) return false;
    ctx.globalAlpha = Math.min(1, (1 - v) * 2.2);
    let p = { x: f.x + f.velX * t, y: f.y + f.velY * t + (f.text ? 0 : 105 * t * t) };
    if (f.text) label(f.text, p.x, p.y, 26, f.color, '#012c5fcf');
    else circle(p, f.size * (1 - v * 0.5), f.color, '#e5fffe', 1);
    ctx.globalAlpha = 1;
    return true;
  });
}

function fire() {
  if (busy()) return;
  if (g.race) return;
  const guide = target();
  if (guide) aim = guide.angle;
  previewCache = null;
  const { next, plan } = predict();
  anim = {
    phase: first ? 'second' : 'first',
    plan,
    route: next,
    elapsed: 0,
    trail: first || [W.HOME],
    pos: origin(),
    rot: 0,
    hit: new Set(),
    part: 1,
  };
  sfx(150, 4, 0.32, 0.1);
  tip(first ? 'Closing the net…' : 'First leg launched…');
  $('undo').disabled = true;
}
function advance(dt) {
  const an = anim;
  an.elapsed += dt;
  if (an.phase === 'seal') {
    if (an.elapsed > (reduced.matches ? 0.06 : 0.32)) finishTurn(an.next);
    return;
  }
  const f = Math.min(1, an.elapsed / (reduced.matches ? 0.08 : an.phase === 'tow' ? 0.39 : 0.53));
  const flown = partial(an.route, f);
  an.pos = flown.at(-1);
  an.rot = an.pos.x > flown.at(-2).x ? 0.24 : -0.24;
  an.trail =
    an.phase === 'first'
      ? flown
      : an.phase === 'second'
        ? [...first, ...flown.slice(1)]
        : [...first, ...an.next.slice(1), ...flown.slice(1)];
  if (flown.length > an.part + 1) {
    an.part++;
    sfx(600, 1.7);
    spread(flown.at(-2), '#fff18d');
  }
  if (!reduced.matches && Math.random() < 0.7) spread(an.pos, '#92ffef', 1);
  for (let e of g.foes)
    if (!an.hit.has(e.id) && W.dist(an.pos, e) < e.r + 18) {
      an.hit.add(e.id);
      sfx(170, 0.26, 0.16, 0.12);
      spread(e, '#ffad52', 8);
    }
  if (f < 1) return;
  if (an.phase === 'first') {
    first = an.route;
    anim = null;
    aim = target()?.angle ?? (first.at(-1).x < 270 ? 0.17 : Math.PI - 0.17);
    preview = true;
    sync();
    persist();
    sfx(460, 1.4);
    return;
  }
  if (an.phase === 'second') {
    an.next = an.route;
    an.phase = 'tow';
    an.route = [an.pos, W.HOME];
    an.elapsed = 0;
    sfx(480, 0.33, 0.4);
    return;
  }
  an.phase = 'seal';
  an.elapsed = 0;
  sfx(250, 3, 0.25, 0.08);
}
function finishTurn(second) {
  const foes = g.foes.map((e) => ({ ...e })),
    full = g.energy;
  if (!reduced.matches) drift = { start: sceneTime, foes, friends: g.buddies.map((p) => ({ ...p })) };
  if (g.mission && !g.rewound) log.previous = structuredClone(g);
  const r = W.resolve(g, first, second);
  guidance = null;
  if (g.mission)
    for (let p of r.taken) {
      const blast = p.kind === 'barrel';
      spread(p, p.kind === 'mine' ? '#f56a74' : '#ffdf47', blast ? 30 : 12);
      float(p, p.kind === 'mine' ? '−2 hull' : blast ? 'BOOM!' : p.kind === 'crystal' ? 'Break!' : '+1');
      sfx(blast ? 100 : 450, blast ? 0.24 : 2, 0.25);
    }
  for (let [i, h] of r.hits.entries()) {
    const e = foes[i];
    if (!h.damage) continue;
    const sunk = e.hp <= h.damage;
    spread(e, sunk ? '#ffcf52' : '#6ae2ff', sunk ? 18 : 6);
    float(e, sunk ? 'KO' : '−' + h.damage, sunk ? '#ffed45' : '#a4fffa');
  }
  for (let p of r.saved) {
    spread(p, '#9aff9d');
    float(p, p.id === 6 ? '+3 energy' : W.crew[p.id][0], '#7effbd');
  }
  if (r.saved.length) sfx(680, 2, 0.28, 0.06, 0.12);
  if (r.hurt) {
    sfx(122, 0.33, 0.48, 0.16);
    if (!reduced.matches)
      $('tank').animate(
        [
          { transform: 'translateX(0)' },
          { transform: 'translateX(7px)' },
          { transform: 'translateX(-6px)' },
          { transform: 'none' },
        ],
        { duration: 230 },
      );
  }
  if (!g.mission && g.status === 'won') log.wins++;
  first = null;
  anim = null;
  aim = -1.89;
  preview = false;
  sync();
  persist();
  if (r.kills >= 3) flash(r.kills + ' sunk!');
  else if (r.hurt) flash('−' + r.hurt + ' hull');
  else if (r.blocked) flash('Blocked!');
  else if (r.saved.length) flash('Rescued!');
  if (g.status !== 'play') {
    setTimeout(openState, reduced.matches ? 50 : 840);
    return;
  }
  if (g.mission) {
    if (r.hurt)
      tip(
        r.mines
          ? 'Mine hit! Steer around the spikes.'
          : r.spikes
            ? 'Puffer hit! Surround it instead.'
            : r.breached
              ? 'Raider breached the line!'
              : 'Squid pulse! Freeze blocks the next one.',
        1800,
      );
    else if (r.blasts.length >= 2) flash('Chain blast!');
    return;
  }
  if (r.saved.some((p) => p.id !== 6)) {
    let id = r.saved.find((p) => p.id !== 6).id;
    tip(
      g.crew.includes(id)
        ? W.crew[id][0] + ' · ' + W.crew[id][1]
        : W.crew[id][0] + ' joined! Open Crew to swap.',
      3000,
    );
  } else if (r.hurt)
    tip(
      r.breached
        ? 'Raiders crossed the red line!'
        : r.spikes
          ? 'Spikes hit! Net them from a distance.'
          : 'The Crown Squid released a pulse!',
      2400,
    );
  else if (full < 7 && g.energy >= 7) tip('Freeze ready · Stop their next advance', 2400);
}
function reaim() {
  if (busy()) return;
  first = null;
  guidance = null;
  aim = -1.89;
  preview = true;
  sync();
  persist();
  sfx(300, 0.45);
}
$('undo').onclick = reaim;
function point(e) {
  const box = sea.getBoundingClientRect();
  let x = ((e.clientX - box.left) * 540) / box.width,
    y = ((e.clientY - box.top) * 720) / box.height,
    o = origin();
  if (g.race) {
    if (e.type !== 'pointermove' || pointer !== null) steer(x);
    return false;
  }
  let guide = target();
  if (guide) {
    if (W.dist(guide, { x, y }) < 54) {
      aim = guide.angle;
      preview = true;
      return true;
    }
    if (g.mission && g.stage === 1) {
      if (e.type === 'pointerup')
        tip('Tap the glowing circle marked ' + (first ? '2' : '1') + '.', 1400);
      return false;
    }
    if (e.type === 'pointermove' && pointer === null) return false;
    guidance = null;
  }
  if (Math.hypot(x - o.x, y - o.y) < 15 || x < 0 || x > 540 || y < 0 || y > 720) return false;
  aim = Math.atan2(y - o.y, x - o.x);
  preview = true;
  return true;
}
sea.onpointerdown = (e) => {
  if (busy() || pointer !== null || e.button !== 0) return;
  drift = null;
  pointer = e.pointerId;
  sea.setPointerCapture(pointer);
  point(e);
};
sea.onpointermove = (e) => {
  if (!busy() && (e.pointerId === pointer || (pointer === null && e.pointerType === 'mouse'))) point(e);
};
sea.onpointerup = (e) => {
  if (pointer !== e.pointerId) return;
  pointer = null;
  if (!busy() && point(e)) fire();
};
sea.onlostpointercapture = sea.onpointercancel = (e) => {
  if (pointer === e.pointerId) pointer = null;
};
document.addEventListener('keydown', (e) => {
  if (busy() || pointer !== null || (e.target.tagName === 'BUTTON' && ['Enter', ' '].includes(e.key)))
    return;
  if (g.race && ['ArrowLeft', 'ArrowRight', ' ', 'Enter'].includes(e.key)) {
    e.preventDefault();
    steer(g.race.target + (e.key === 'ArrowLeft' ? -70 : e.key === 'ArrowRight' ? 70 : 0));
    return;
  }
  if (e.key === 'Escape') {
    first ? reaim() : pause();
    return;
  }
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    if (!e.repeat) fire();
  }
  if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    if (g.mission && g.stage === 1) return;
    guidance = null;
    aim += ('ArrowLeft ArrowUp'.includes(e.key) ? -1 : 1) * (e.shiftKey ? 0.012 : 0.07);
    preview = true;
  }
});
for (let k of ['freeze', 'pulse'])
  $(k).onclick = () => {
    if (busy() || pointer !== null) return;
    const cost = W.cost(g, k);
    if (g.energy < cost) {
      tip(
        k === 'pulse'
          ? 'Pulse hits all for 3 · Need ' + cost + ' energy'
          : 'Freeze stops one advance · Need ' + cost + ' energy',
        2600,
      );
      return;
    }
    g.power = g.power === k ? '' : k;
    sfx();
    sync();
    persist();
    if (g.power)
      tip(
        k === 'pulse'
          ? 'Armed · Deal 3 extra damage to every foe'
          : 'Armed · Halt movement and boss pulses',
        2700,
      );
  };
function btn(id, s, gold = false) {
  return '<button class="action' + (gold ? ' gold' : '') + '" id="' + id + '">' + s + '</button>';
}
function row(icon, name, desc) {
  return '<div class="row">' + img(icon) + '<div><strong>' + name + '</strong>' + desc + '</div></div>';
}
function modal(name, html, close = true) {
  if (g.race) g.race.started = false;
  screen = name;
  pointer = null;
  $('pane').innerHTML =
    (close ? '<button class="close" aria-label="Close" id="close">×</button>' : '') + html;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
  if (close) $('close').onclick = resume;
  soundState();
}
function resume() {
  if (g.status !== 'play') return openState();
  screen = '';
  dlg.close();
  sync();
  soundState();
  persist();
}
dlg.oncancel = (e) => {
  e.preventDefault();
  if (g.status === 'play') resume();
};
dlg.onclick = (e) => {
  if (e.target === dlg && g.status === 'play') resume();
};
function start(mode, s, d = date()) {
  guidance = null;
  g = W.create(s ?? (mode === 'daily' ? Number(d.replaceAll('-', '')) : seed()), mode);
  g.date = d;
  first = null;
  aim = -1.89;
  preview = true;
  fx = [];
  drift = null;
  resume();
}
function confirmNew(mode) {
  if (!g.turns && !first) return start(mode);
  modal(
    'confirm',
    '<h1>Leave this run?</h1><p>Starting a new voyage replaces your current dive. Your records stay here.</p>' +
      btn('yes', 'Start fresh', true) +
      btn('back', 'Keep playing'),
  );
  $('yes').onclick = () => start(mode);
  $('back').onclick = resume;
}
function chart() {
  return levelMap();
}
function classicChart() {
  modal(
    'chart',
    '<h1>Voyages</h1>' +
      img('map').replace('<img', '<img class="hero"') +
      '<h2>' +
      fmt(g.pts) +
      ' points · Dive ' +
      g.stage +
      '</h2><p>' +
      (g.mode === 'daily' ? 'Daily · ' + g.date : 'Free voyage') +
      ' · ' +
      g.kills +
      ' sunk · ' +
      g.rescues +
      ' saved</p><small>Best ' +
      fmt(log.best) +
      ' · Deepest dive ' +
      log.deep +
      ' · Wins ' +
      log.wins +
      '</small>' +
      btn('fresh', 'New voyage') +
      btn('today', 'Daily challenge', true) +
      '<p>Everyone gets the same seed each day at midnight UTC. Today’s best is ' +
      fmt(log.daily[date()] || 0) +
      '.</p>' +
      btn('back', 'Resume'),
  );
  $('fresh').onclick = () => confirmNew('voyage');
  $('today').onclick = () => confirmNew('daily');
  $('back').onclick = resume;
}
function help() {
  if (g.mission) return briefing();
  modal(
    'help',
    '<h1>Pilot guide</h1><p>Keep raiders above the red line. Defeat the Crown Squid on dive 7.</p>' +
      row(
        'sub',
        '1 · Fire',
        'Tap a direction, or drag anywhere to aim and release. Walls bounce you. Each leg deals 2 damage per ram.',
      ) +
      row(
        'wave',
        '2 · Turn',
        'Aim again from the new position. The sub returns home automatically. The closing rope deals 1 damage. Everything inside the green net takes 3 more.',
      ) +
      row(
        2,
        'Save a crew',
        'Touch or surround bubbles. The first three friends join your crew. Swap them between shots. Gold stars refill 3 energy.',
      ) +
      row(
        'dash',
        'Hold the line',
        'Arrows show the next advance. Launch twice to finish a turn. Re-aim undoes your first leg for free.',
      ) +
      row(
        'bomb',
        'Use energy',
        'Gain 1 per turn, rescue and kill. Arm Freeze to halt the next advance and boss pulse, or Pulse for 3 damage to all. Tap again to cancel.',
      ) +
      '<small>Keyboard · Arrows to aim, Shift for precision, Space to fire, Esc to re-aim.</small>' +
      btn('back', 'Dive in', true),
  );
  $('back').onclick = resume;
}
function intel() {
  if (g.mission) return briefing();
  modal(
    'intel',
    '<h1>Sonar</h1><p>' +
      g.foes.length +
      ' in range · ' +
      g.waves.flat().length +
      ' incoming</p><small>' +
      W.hazards[g.hazard].join(' · ') +
      '</small>' +
      Object.entries(W.types)
        .map(([k, [name, hp, speed, breach, r, desc]]) =>
          row(
            k,
            name,
            desc +
              ' ' +
              (breach
                ? breach + ' hull per breach.'
                : 'Next pulse in ' + (3 - ((g.turn - 1) % 3)) + ' turns.'),
          ),
        )
        .join('') +
      btn('back', 'Resume', true),
  );
  $('back').onclick = resume;
}

function crew() {
  modal(
    'crew',
    '<h1>Crew & gear</h1><p>' +
      g.crew.length +
      ' / 3 aboard · ' +
      fmt(g.pts) +
      ' points</p><small>' +
      (g.roster.length
        ? 'Tap a crewmate to board or rest. A shield is issued on rescue or at the start of a dive.'
        : 'Rescue friends by ramming their bubbles or trapping them in your net.') +
      '</small>' +
      (g.roster.length
        ? g.roster
            .map(
              (i) =>
                '<button class="pick ' +
                (g.crew.includes(i) ? 'selected' : '') +
                '" data-id="' +
                i +
                '">' +
                img(i) +
                '<div><strong>' +
                W.crew[i][0] +
                (g.crew.includes(i) ? ' · Aboard' : '') +
                '</strong><small>' +
                W.crew[i][1] +
                '</small></div></button>',
            )
            .join('')
        : W.crew.map(([n, d], i) => row(i, n, d)).join('')) +
      (g.mods.length
        ? '<h2>Equipped</h2>' +
          g.mods
            .map((k) => {
              let [n, d, i] = W.mods[k];
              return row(i, n, d);
            })
            .join('')
        : '') +
      btn('back', 'Resume', true),
  );
  for (const b of dlg.querySelectorAll('[data-id]'))
    b.onclick = () => {
      let id = +b.dataset.id;
      if (g.crew.includes(id)) g.crew = g.crew.filter((i) => i !== id);
      else if (g.crew.length < 3) g.crew.push(id);
      else {
        dlg.querySelector('small').textContent = 'Rest one of the three aboard first.';
        dlg.scrollTop = 0;
        return;
      }
      persist();
      crew();
      sfx();
    };
  $('back').onclick = resume;
}
function pause() {
  if (g.mission) return storyPause();
  modal(
    'pause',
    '<h1>Paused</h1><p>Dive ' +
      g.stage +
      ' · ' +
      fmt(g.pts) +
      ' points</p>' +
      btn('back', 'Resume', true) +
      btn('voyages', 'Voyages & daily') +
      btn('quiet', 'Music ' + (log.quiet ? 'off' : 'on')) +
      btn('guide', 'Pilot guide'),
  );
  $('back').onclick = resume;
  $('voyages').onclick = chart;
  $('guide').onclick = help;
  $('quiet').onclick = () => {
    log.quiet = !log.quiet;
    if (!log.quiet) log.muted = false;
    persist();
    soundState();
    pause();
  };
}
function reward() {
  modal(
    'reward',
    '<h1>Dive ' +
      g.stage +
      ' clear!</h1><p>' +
      g.hp +
      ' hull · ' +
      g.energy +
      ' energy · ' +
      fmt(g.pts) +
      ' points</p><small>Pick gear for the rest of your voyage. Riskier routes give 3 energy on entry.</small>' +
      g.options
        .map(({ mod, hazard, energy }, i) => {
          const [name, d, icon] = W.mods[mod];
          return (
            '<button class="pick" data-route="' +
            i +
            '">' +
            img(icon) +
            '<div><strong>' +
            name +
            '</strong><small>' +
            d +
            '</small><em>' +
            W.hazards[hazard][0] +
            (energy ? ' · +3 energy' : '') +
            '<br>' +
            W.hazards[hazard][1] +
            '</em></div></button>'
          );
        })
        .join('') +
      (g.reroll ? btn('reroll', 'Reroll once per voyage') : '') +
      '<small>Next · ' +
      (W.areas[g.stage] || 'Endless') +
      '</small>',
    false,
  );
  if (g.reroll)
    $('reroll').onclick = () => {
      g.reroll = 0;
      W.choices(g);
      persist();
      reward();
    };
  for (let b of dlg.querySelectorAll('[data-route]'))
    b.onclick = () => {
      W.choose(g, Number(b.dataset.route));
      first = null;
      fx = [];
      drift = null;
      preview = true;
      resume();
      sfx(270, 2.6, 0.35);
      flash(W.areas[g.stage - 1] || 'Dive ' + g.stage);
    };
}
function openState() {
  if (g.mission) return summary();
  if (g.status === 'reward') return reward();
  if (g.status === 'play') return;
  const won = g.status === 'won';
  modal(
    'end',
    img(won ? 'cup' : 'sub').replace('<img', '<img class="hero"') +
      '<h1>' +
      (won ? 'Crown reclaimed!' : 'Hull breached') +
      '</h1><h2>' +
      fmt(g.pts) +
      ' points</h2><p>Dive ' +
      g.stage +
      ' · ' +
      g.turns +
      ' turns · ' +
      g.kills +
      ' sunk<br>' +
      g.rescues +
      ' rescues · Best volley ' +
      g.top +
      '</p>' +
      (won ? btn('more', 'Continue into Endless', true) : '') +
      btn('retry', 'Replay this seed', !won) +
      btn('fresh', 'New voyage') +
      btn('copy', 'Copy result'),
    false,
  );
  if (won)
    $('more').onclick = () => {
      g.status = 'reward';
      persist();
      reward();
    };
  const levels = document.createElement('button');
  levels.className = 'action';
  levels.textContent = 'Level map';
  levels.onclick = levelMap;
  $('pane').append(levels);
  $('retry').onclick = () => start(g.mode, g.seed, g.date);
  $('fresh').onclick = () => start('voyage');
  $('copy').onclick = async () => {
    const text =
      'Reef Rush · ' +
      (g.mode === 'daily' ? g.date : 'Voyage') +
      ' · Dive ' +
      g.stage +
      ' · ' +
      fmt(g.pts) +
      ' points · ' +
      g.top +
      ' in one net!\nhttps://lizhuolun22206-sketch.github.io/reef-rush/';
    try {
      await navigator.clipboard.writeText(text);
      $('copy').textContent = 'Copied!';
    } catch {
      window.prompt('Copy your result', text);
    }
  };
}
for (let [id, fn] of Object.entries({ chart, help, crew, intel, pause }))
  $(id).onclick = () => {
    if (!busy() && pointer === null) fn();
  };
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (g.race) persist();
    music.pause();
    pointer = null;
    if (!busy()) pause();
  } else soundState();
});
// QUEST_UI

function level() {
  return Missions.levels[g.stage - 1];
}
function lesson() {
  if (g.race)
    return g.race.started
      ? g.stage === 4
        ? 'Slide left or right to catch stars'
        : 'Catch stars · Dodge black mines'
      : 'Touch and slide to steer · Arrows also work';
  if (g.stage === 1)
    return first
      ? '<b>2</b> Tap the right circle to close your net'
      : '<b>1</b> Tap the glowing circle on the left';
  if (guidance) return first ? 'Tap 2 to finish this turn' : 'Tap 1 to follow the suggested path';
  if (g.stage === 2) return first ? 'Aim at another star. Tap to fly.' : 'Tap a star to fly through it';
  if (g.stage === 3)
    return first ? 'Trap red fish inside the green net' : 'Tap beside a fish to start your net';
  if (g.boss && g.turn % 3 === 0 && g.power !== 'freeze') return 'Boss pulse due · Freeze or finish it';
  if (first) return '<b>2 / 2</b> Aim again · Release to close the net';
  return {
    5: 'Hit a barrel to set off a chain blast',
    6: 'Fly through ring ' + (g.progress + 1) + ' next',
    7: 'Net the bubbles · Avoid orange spikes',
    9:
      g.progress === 3
        ? 'Chest unlocked! Fly through it.'
        : 'Cross ring ' + (g.progress + 1) + ' · Avoid mines',
    10: g.props.length ? 'Fly through both purple crystals' : 'Shield down! Hit the squid',
    11: 'Trap steel fish or hit a red barrel',
    12: 'Keep the whale inside the green net',
    14: 'Survive 5 turns · Watch the red arrows',
    15: g.props.length
      ? 'Ram the purple crystals to break the shield'
      : 'Hit the squid · Freeze stops its pulse',
  }[g.stage];
}
function missionHUD() {
  const on = !!g.mission;
  document.body.classList.toggle('quest', on);
  document.body.classList.toggle('sprint', !!g.race);
  $('goal').hidden = !on;
  $('assist').hidden = !on || !!g.race || g.stage === 1;
  $('restart').hidden = !on || (!g.race && g.stage >= 7 && g.stage !== 9);
  $('undo').hidden = !!g.race || (on && g.stage === 1);
  $('freeze').hidden = on && (g.stage < 7 || g.stage === 9 || !!g.race);
  $('pulse').hidden = on && (g.stage < 10 || !!g.race);
  $('intel').title = on ? 'Mission details' : 'Inspect enemies';
  if (!on) return;
  const l = level();
  $('zone').textContent = l.name;
  $('goal').innerHTML = img(l.icon) + '<span>' + l.title + '</span>';
  $('turn').textContent = g.race
    ? 'Stars'
    : g.stage === 1
      ? 'First net'
      : g.boss
        ? 'Boss'
        : l.type === 'survive'
          ? 'Survive'
          : 'Progress';
  const king = g.foes.find((e) => e.k === 'king');
  $('left').textContent = g.boss
    ? g.props.length
      ? g.props.length + ' crystals left'
      : (king?.hp || 0) + ' HP left'
    : g.stage === 1
      ? 'Save Moss'
      : g.progress + ' / ' + l.total;
  $('risk').textContent = g.race
    ? l.limit - g.race.seen + ' incoming'
    : l.limit
      ? Math.max(0, l.limit - g.turns) + ' turns left'
      : 'How to play ›';
  $('meters').classList.toggle('simple', g.stage < 7 || !!g.race);
  $('meters').classList.toggle('noPower', g.stage === 9);
  $('sea').setAttribute('aria-label', l.title + '. ' + l.rule);
  if (g.stage === 1) {
    preview = true;
    aim = target().angle;
  }
}
function target() {
  if (!g.mission || g.race) return null;
  if (g.stage === 1) {
    let p = first ? { x: 424, y: 143 } : { x: 119, y: 143 };
    return { ...p, angle: Math.atan2(p.y - origin().y, p.x - origin().x) };
  }
  if (!guidance) return null;
  const angle = first ? guidance.b : guidance.a;
  const path = W.leg(first, angle),
    o = origin(),
    end = path[1];
  if (W.dist(o, end) < 110) return { ...W.at(o, path.at(-1), 0.55), angle };
  return { ...W.at(o, end, 0.69), angle };
}
function drawGuide(t) {
  const p = target();
  if (!p || g.status !== 'play') return;
  const r = 35 + 5 * Math.sin(t * 5);
  circle(p, r + 10, '#ffcd2344', '#fff8bd', 3);
  circle(p, 31, '#ffbb13', '#fffce1', 5);
  label(first ? '2' : '1', p.x, p.y, 35, '#053e68');
  if (g.stage === 1) {
    label('TAP HERE', p.x, p.y + 66, 22, '#fffbb0', '#034878');
    if (!first) {
      label('Draw a net around Moss', 270, 44, 25, '#fff6a1', '#02315ecc');
      stroke([{ x: 99, y: 75 }, { x: 444, y: 132 }, W.HOME], '#7cfbe360', 3, [7, 9]);
    }
  }
}
function drawObjects(shown, t) {
  if (g.stage === 1) {
    const p = g.buddies[0];
    if (p) {
      circle(p, 75 + Math.sin(t * 3) * 3, '#2edfff16', '#78f8ff55', 3);
      label('Moss', 270, p.y + 87, 24, '#caff99', '#073c53');
    }
  }
  if (g.stage === 12) {
    const route = Missions.escort.map(([x, y]) => ({ x, y }));
    stroke(route, '#74e7ff8a', 4, [4, 12], -20 * t);
    for (const p of route) circle(p, 7, '#fff6a5');
    label('FINISH', 451, 72, 17, '#fff980', '#07577d');
  }
  for (const o of g.props) {
    const lit = shown?.taken?.includes(o),
      k = o.kind;
    if (k === 'barrel' && lit) circle(o, 175, '#ff9d153b', '#ffbd55a6', 3);
    if (lit)
      circle(o, 43, k === 'mine' ? '#ff472c55' : '#9bfa4e48', k === 'mine' ? '#ff442e' : '#b6ff91', 4);
    if (k === 'ring' && o.order === g.progress + 1)
      circle(o, 43 + Math.sin(t * 4) * 3, '#ffda2636', '#fff7ac', 3);
    sprite(
      k,
      { x: o.x, y: o.y + Math.sin(t * 2 + o.x) * 2 },
      k === 'calf' ? 98 : k === 'ring' ? 91 : 78,
      k === 'ring' ? 0 : 0.04 * Math.sin(t + o.x),
    );
    if (k === 'ring') label(o.order, o.x, o.y, 24, 'white', '#003660');
    if (k === 'chest')
      label(
        g.progress >= 3 || shown?.progress >= 3 ? 'OPEN' : 'LOCKED',
        o.x,
        o.y + 45,
        16,
        '#ffe680',
        '#603510',
      );
    if (k === 'mine' && lit) label('−2 hull', o.x, o.y + 40, 17, 'white', '#aa2543');
  }
  if (g.boss && g.props.length && shown?.shielded !== false) {
    const king = g.foes.find((e) => e.k === 'king');
    if (king) {
      circle(king, 70, '#913bfc40', '#d399ff', 4);
      label('Shield', king.x + 91, king.y - 32, 17, 'white', '#702ab0');
    }
  }
}
function prediction(p) {
  if (g.stage === 1) return 'The green net will save Moss!';
  let n = p.mines
    ? 'Mine hit! −2 hull'
    : p.spikes
      ? 'Puffer hit!'
      : p.blasts.length
        ? p.blasts.length + ' blasts'
        : p.saved.length
          ? p.saved.length + ' rescued'
          : p.progress > g.progress
            ? 'Goal +' + (p.progress - g.progress)
            : p.taken.length
              ? p.taken.length + ' crystals hit'
              : g.foes.length
                ? p.kills + ' KO'
                : 'Aim through the target';
  return n;
}
function suggest() {
  if (busy() || g.race) return;
  let best = -1e6;
  for (let i = 0; i < (first ? 1 : 61); i++) {
    const a = -3.1 + i * 0.05,
      A = first || W.leg(null, a);
    for (let j = 0; j < 80; j++) {
      const b = (j * Math.PI) / 40,
        B = W.leg(A, b),
        p = W.plan(g, A, B);
      let v =
        p.kills * 8 +
        p.saved.length * 50 +
        (p.progress - g.progress) * 80 -
        p.spikes * 14 -
        p.mines * 31;
      v += p.taken.filter((o) => o.kind === 'crystal').length * 45;
      p.hits.forEach((h, i) => {
        const e = g.foes[i];
        v += Math.min(e.hp, h.damage) * (e.k === 'king' ? 3 : 1);
        if (e.hp > h.damage && e.y + e.speed >= W.LINE) v -= 22;
      });
      if (A[1].y > 590 && !first) v -= 6;
      if (W.dist(B[0], B[1]) < 105) v -= 3;
      if (v > best) {
        best = v;
        guidance = { a, b };
      }
    }
  }
  aim = target().angle;
  preview = true;
  previewCache = null;
  tip();
  sfx();
}
function steer(x) {
  const r = g.race;
  r.started = true;
  r.target = W.clamp(x, 55, 485);
  tip();
}
function raceFrame(dt, t) {
  const r = g.race;
  if (r.started && g.status === 'play') {
    let seen = r.seen;
    const events = Missions.raceStep(g, log.slow ? dt * 0.68 : dt);
    for (const o of events) {
      const good = o.kind === 'star';
      sfx(good ? 640 : 135, good ? 1.6 : 0.25, 0.21, 0.08);
      flash(good ? g.progress + ' / ' + level().total : '−1 hull');
    }
    if (seen !== r.seen || events.length || g.status !== 'play') {
      sync();
      persist();
    }
    if (g.status !== 'play') {
      r.started = false;
      setTimeout(summary, 600);
    }
  }
  for (let lane = 0; lane < 5; lane++) {
    let x = 74 + lane * 98;
    stroke(
      [
        { x, y: 62 },
        { x, y: 652 },
      ],
      lane === Math.round((r.x - 74) / 98) ? '#acffff70' : '#93e6ff2e',
      3,
      [14, 21],
      t * 95,
    );
  }
  if (!r.started && g.status === 'play') {
    sprite('star', { x: 270, y: 166 }, 102);
    label(level().title, 270, 261, 34, '#ffec78', '#053567');
    label('Slide left or right', 270, 332, 29);
    label(g.stage === 4 ? 'Catch the falling stars' : 'Dodge the black mines', 270, 378, 22, '#b3ffff');
    if (g.stage !== 4) {
      sprite('mine', { x: 130, y: 165 }, 78);
      sprite('mine', { x: 410, y: 165 }, 78);
    }
    stroke(
      [
        { x: 105, y: 571 },
        { x: 435, y: 571 },
      ],
      '#ffe993',
      4,
      [7, 11],
    );
    arrow({ x: 270, y: 571 }, { x: 105, y: 571 }, '#fff4a2');
    arrow({ x: 270, y: 571 }, { x: 435, y: 571 }, '#fff4a2');
    label(log.slow ? 'Tap to start · Relaxed' : 'Tap to start', 270, 466, 28, '#ffe972', '#035682');
  }
  for (let o of r.items) sprite(o.kind, o, 79, Math.sin(t * 3) * 0.15);
  if (r.hurt > 0) circle({ x: r.x, y: 570 }, 58, '#ff443c88', '#ff5555', 4);
  sprite('sub', { x: r.x, y: 570 }, 101, W.clamp((r.target - r.x) * 0.004, -0.36, 0.36));
  if (g.stage > 4) label('Hull ' + g.hp + ' / ' + g.max, 270, 32, 21, '#ffcd9d', '#60254b');
  label(g.progress + ' / ' + level().total + ' stars', 270, 672, 25, '#ffea89', '#01314b');
}

function launchLevel(n, brief = true) {
  for (const a of $('flash').getAnimations()) a.cancel();
  if (n > log.unlocked || n < 1) return;
  log.previous = null;
  g = W.story(n);
  guidance = null;
  first = null;
  aim = -1.89;
  preview = n === 1;
  anim = null;
  drift = null;
  fx = [];
  resume();
  if (brief && n > 1 && !g.race) briefing(true);
}
function briefing(intro = false) {
  const l = level();
  modal(
    'brief',
    '<h2>Level ' +
      g.stage +
      ' · ' +
      l.name +
      '</h2>' +
      img(l.icon).replace('<img', '<img class="hero"') +
      '<h1>' +
      l.title +
      '</h1><p>' +
      l.rule +
      '</p>' +
      (l.type === 'clear' ? '<small>Letting even one raider through ends this level.</small>' : '') +
      (g.stage === 7 ? '<small>Tap Freeze before you fire to stop the next advance.</small>' : '') +
      (g.boss
        ? '<small>Every third turn the squid attacks. Freeze blocks the attack. Pulse hits all enemies.</small>'
        : '') +
      (g.stage !== 1 && !g.race ? '<small>Tap twice per turn. Use Show me for a route.</small>' : '') +
      btn('go', intro ? 'Play level ' + g.stage : 'Got it', true) +
      (!intro ? btn('levels', 'Level map') : ''),
    !intro,
  );
  $('go').onclick = resume;
  if ($('levels')) $('levels').onclick = levelMap;
}
function levelMap() {
  const total = Object.values(log.medals).reduce((s, n) => s + n, 0);
  const grid = Array.from(
    { length: 3 },
    (_, i) =>
      '<h2>' +
      ['Shallow waters', 'Hidden ruins', 'Royal trench'][i] +
      '</h2><div class="island">' +
      Missions.levels
        .slice(i * 5, i * 5 + 5)
        .map((l) => {
          const locked = l.id > log.unlocked;
          return (
            '<button class="stop ' +
            (l.id === g.stage && g.mission ? 'here' : '') +
            '" data-n="' +
            l.id +
            '" ' +
            (locked ? 'disabled' : '') +
            ' aria-label="Level ' +
            l.id +
            ' ' +
            l.name +
            '">' +
            img(l.icon) +
            '<b>' +
            l.id +
            '</b><small>' +
            (locked ? 'Locked' : log.medals[l.id] ? '★'.repeat(log.medals[l.id]) : 'Play') +
            '</small></button>'
          );
        })
        .join('') +
      '</div>',
  ).join('');
  modal(
    'map',
    '<h1>Treasure Tides</h1><p>' +
      total +
      ' / 45 stars</p>' +
      grid +
      (g.mission ? '' : btn('continueStory', 'Resume campaign', true)) +
      '<div class="pair">' +
      btn('classic', 'Voyage') +
      btn('day', 'Daily') +
      '</div><small>Voyage and Daily share a separate run slot.</small>' +
      btn('back', 'Back'),
    g.status === 'play',
  );
  for (let b of dlg.querySelectorAll('[data-n]'))
    b.onclick = () => {
      let n = +b.dataset.n;
      if (g.mission && n === g.stage && g.status === 'play') {
        resume();
        return;
      }
      launchLevel(n);
    };
  if ($('continueStory'))
    $('continueStory').onclick = () => {
      if (!log.story) return launchLevel(1);
      g = log.story;
      first = log.storyFirst;
      guidance = null;
      fx = [];
      drift = null;
      resume();
    };
  $('classic').onclick = () => {
    if (log.classic) {
      g = log.classic;
      first = log.oldFirst;
      guidance = null;
      drift = null;
      fx = [];
      if (g.status === 'play') {
        resume();
        classicChart();
      } else openState();
    } else {
      start('voyage');
      help();
    }
  };
  $('day').onclick = () => {
    if (log.classic?.mode === 'daily' && log.classic.date === date()) {
      g = log.classic;
      first = log.oldFirst;
      guidance = null;
      fx = [];
      drift = null;
      resume();
      return;
    }
    if (log.classic?.turns && log.classic.status === 'play') {
      modal(
        'replace',
        '<h1>Start Daily?</h1><p>This replaces the active voyage. Campaign stars stay safe.</p>' +
          btn('yes', 'Start daily', true) +
          btn('back', 'Back'),
        false,
      );
      $('yes').onclick = () => start('daily');
      $('back').onclick = levelMap;
    } else start('daily');
  };
  $('back').onclick = resume;
}
function rewind() {
  if (!log.previous || g.rewound) return;
  g = log.previous;
  g.rewound = true;
  log.previous = null;
  anim = null;
  first = null;
  drift = null;
  guidance = null;
  fx = [];
  preview = false;
  resume();
  flash('Rewound!');
}
function storyPause() {
  modal(
    'pause',
    '<h1>Paused</h1><p>Level ' +
      g.stage +
      ' · ' +
      level().name +
      '</p>' +
      btn('back', 'Resume', true) +
      (log.previous && !g.rewound ? btn('rewind', 'Undo last turn · 1 left') : '') +
      btn('levels', 'Level map') +
      btn('again', 'Retry level') +
      btn('pace', 'Race speed · ' + (log.slow ? 'Relaxed' : 'Normal')) +
      btn('motion', 'Motion · ' + (log.calm ? 'Reduced' : 'Full')) +
      btn('quiet', 'Music ' + (log.quiet ? 'off' : 'on')) +
      btn('guide', 'Mission guide'),
  );
  if ($('rewind')) $('rewind').onclick = rewind;
  $('pace').onclick = () => {
    log.slow = !log.slow;
    persist();
    storyPause();
  };
  $('motion').onclick = () => {
    log.calm = !log.calm;
    document.body.classList.toggle('still', log.calm);
    persist();
    storyPause();
  };
  $('back').onclick = resume;
  $('levels').onclick = levelMap;
  $('guide').onclick = () => briefing();
  $('again').onclick = () => launchLevel(g.stage, false);
  $('quiet').onclick = () => {
    log.quiet = !log.quiet;
    if (!log.quiet) log.muted = false;
    persist();
    soundState();
    storyPause();
  };
}
function summary() {
  if (!g.mission || g.status === 'play') return;
  const win = g.status === 'won',
    l = level(),
    stars = Missions.stars(g);
  const next = g.stage + 1;
  modal(
    'result',
    '<h2>Level ' +
      g.stage +
      ' · ' +
      l.name +
      '</h2><h1>' +
      (win
        ? g.stage === 15
          ? 'Crown reclaimed!'
          : l.type === 'rescue'
            ? 'Friends saved!'
            : 'Level clear!'
        : 'Try again') +
      '</h1>' +
      (win
        ? '<div class="medals">' +
          [1, 2, 3]
            .map(
              (i) =>
                '<img src="' + src('star') + '" alt="" style="opacity:' + (i <= stars ? 1 : 0.22) + '">',
            )
            .join('') +
          '</div>'
        : '') +
      '<p>' +
      (win
        ? g.race
          ? g.progress + ' stars · ' + (g.max - g.hp) + ' mine hits'
          : g.turns + (g.turns === 1 ? ' turn' : ' turns') + ' · ' + g.hp + ' / ' + g.max + ' hull'
        : g.reason) +
      '</p>' +
      (win && stars < 3
        ? '<small>' +
          (g.race
            ? 'Avoid every mine for three stars.'
            : 'Finish in ' + l.par + ' turns or fewer with full hull for three stars.') +
          '</small>'
        : '') +
      (win && next <= 15 ? btn('next', 'Next · ' + Missions.levels[next - 1].name, true) : '') +
      (!win && log.previous && !g.rewound ? btn('rewind', 'Undo last turn') : '') +
      btn('again', win ? 'Play again' : 'Retry level', !win) +
      btn('levels', 'Level map', win && next > 15),
    false,
  );
  if ($('rewind')) $('rewind').onclick = rewind;
  if ($('next')) $('next').onclick = () => launchLevel(next);
  $('again').onclick = () => launchLevel(g.stage, false);
  $('levels').onclick = levelMap;
}
$('assist').onclick = suggest;
$('goal').onclick = () => {
  if (!busy()) briefing();
};
$('restart').onclick = () => {
  if (!busy()) launchLevel(g.stage, false);
};
sync();
persist();
requestAnimationFrame(render);
openState();
