/* Game logic: runs, levels, houses, collisions, main loop */
(function () {
'use strict';
const KZ = window.KZ;
if (KZ.noGL) return;
const THREE = window.THREE, S = KZ.S, cfg = () => KZ.cfg, clamp = KZ.clamp, lerp = KZ.lerp, rnd = KZ.rnd, pick = KZ.pick;
const sfx = KZ.sfx, LANES = KZ.LANES, PI = Math.PI;
const G = KZ.run = KZ.G = { state: 'menu', kind: 'endless', level: 0, goal: 0, diff: 0, dist: 0, coins: 0, speed: 0, hearts: 3, maxHearts: 3, lane: 1,
  possible: 0, pk: 300, shield: false, magnet: 0, invuln: 0, t: 0, shake: 0, houseZ: 0, house: null, gate: null, gateZ: 0, finStage: 0, gh: 0, boost: 0, x2: 0, quiet: 0, jet: 0 };
const P = KZ.P = { x: 0, y: 0, vy: 0, slide: 0 };
const Q = (e, v) => { if (KZ.quest) KZ.quest.event(e, v); }, BN = (e, v) => { if (KZ.banter) KZ.banter.on(e, v); };
const HIST = [], GRAV = 28, JUMP_V = 10, HOUSE_GAP = 32, EVENTS = ['coins', 'chick', 'ducks', 'gifts', 'ramps', 'boost']; let A = 0;
const bubble = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 12), new THREE.MeshBasicMaterial({ color: 0x6fd3ff, transparent: true, opacity: .26, depthWrite: false }));
bubble.position.y = .95; bubble.visible = false; KZ.scene.add(bubble);

/* ---------- helpers ---------- */
const mainHero = () => KZ.heroes[S.char];
KZ.compId = function () {
  const c = cfg().companion;
  if (c === 'none' || S.party === 'solo') return null;
  if (c !== 'auto' && c !== S.char && KZ.heroes[c]) return c;
  const o = cfg().chars.find(x => x.id !== S.char); return o ? o.id : null;
};
const compHero = () => { const id = KZ.compId(); return id ? KZ.heroes[id] : null; };
function setState(s) {
  G.state = s;
  KZ.musicOn = s === 'playing' || s === 'countdown' || s === 'finish' || s === 'win' || s === 'menu' || s === 'map' || s === 'worlds';
  KZ.setState = setState; if (KZ.quest) KZ.quest.event('state', s);
  if (s !== 'playing') KZ.engine(false);
  KZ.snapCam = KZ.snapCam || false;
}
KZ.setState = setState;
KZ.view = () => {
  const st = G.state;
  if (st === 'finish' && G.finStage < 0) return 'run';                       /* still running to the house */
  if (st === 'finish' || st === 'win') return 'finish';
  if (st === 'menu' || st === 'map' || st === 'worlds') return 'menu';
  return (st === 'playing' && G.jet > 0) ? 'sky' : 'run';                    /* rocket: camera from above to see the coins */
};
KZ.startEmote = function (h, name) { if (!h) return; h.em = { name, t: 0, len: KZ.EMOTE_LEN[name] || 1.5 }; };
function stepEmote(h, dt) {
  if (!h || !h.em) return null;
  h.em.t += dt; const u = h.em.t / h.em.len;
  if (u >= 1) { h.em = null; return null; }
  return { emote: h.em.name, u };
}
function face(h, view) {       /* which way a hero faces for each camera view */
  if (view === 'menu') { h.holder.rotation.y = 0; h.baseRotY = h.sprite ? PI : 0; }
  else if (view === 'finish') { h.holder.rotation.y = PI; h.baseRotY = h.sprite ? PI : 0; }
  else { h.holder.rotation.y = 0; h.baseRotY = 0; }
}
KZ.updateVisibility = function () {
  const m = S.char, c = KZ.compId();
  for (const id in KZ.heroes) KZ.heroes[id].holder.visible = id === m || id === c;
};

/* ---------- starting a run ---------- */
const MODES = {   /* the four road types */
  easy: { max: 20, start: 11.5, acc: .13, gap: 1.35, hearts: c => c.heartsEasy + 1 },
  normal: { max: 24.5, start: 13, acc: .19, gap: 1.15, hearts: c => c.heartsEasy },
  hard: { max: 30, start: 15, acc: .28, gap: .95, hearts: c => c.heartsHard },
  fun: { max: 22, start: 12.5, acc: .15, gap: 1.25, hearts: c => c.heartsEasy + 1 }
};
function resetRun(kind, world) {
  clearHouse();
  const M = MODES[S.mode] || MODES.easy, sp = clamp(Number(cfg().game.speed) || 1, .5, 1.6);
  const scale = kind === 'level' ? .9 + G.diff * .14 : 1;
  Object.assign(G, { kind, dist: 0, coins: 0, speed: 0, t: 0, deadT: 0, finT: 0, mile: 500, go: false, revived: false, possible: 0, house: null, houseZ: 0, gate: null, gateZ: 0, finStage: 0, gh: 0, onRamp: false, tricked: null, boost: 0, x2: 0, quiet: 0, lastBark: -9,
    maxSpeed: M.max * sp * scale, startSpeed: M.start * sp, accel: M.acc * sp,
    maxHearts: Math.max(1, Math.round(M.hearts(cfg().game))), gapTime: M.gap,
    lane: 1, sinceRow: 0, gap: 16, invuln: 0, magnet: 0, shield: false, pk: rnd(120, 220), slideQ: false, emoteT: rnd(6, 10) });
  G.hearts = G.maxHearts;
  Object.assign(P, { x: 0, y: 0, vy: 0, slide: 0 }); HIST.length = 0;
  KZ.clearItems(); KZ.setWorld(world); bubble.visible = false;
  for (const id in KZ.heroes) { const h = KZ.heroes[id]; h.em = null; h.sy = 1; h.holder.position.set(0, 0, 0); face(h, 'run'); h.body.visible = true; if (h.head) h.head.rotation.y = 0; }
  KZ.menuScenery(false); KZ.updateVisibility(); KZ.setVehicle(S.vehicle);
  G.jet = 0; G.rocketGiven = false; G.half = false;
  KZ.ui.paintHud(true); KZ.fun.reset();
  /* three surprise events per level (never twice the same), one every ~350 m in endless */
  const pool = EVENTS.slice().sort(() => Math.random() - .5);
  G.evPlan = kind === 'level' ? [.2, .46, .72].map((f, i) => ({ at: G.goal * f, k: pool[i] })) : [];
  G.nextEv = kind === 'level' ? 0 : 240;
  if (kind === 'level') {                    /* finish line first, the house stands behind it (built once, before the run: no hitch later) */
    G.gate = KZ.buildGate(); G.gateZ = -G.goal; G.gate.position.set(0, 0, G.gateZ); KZ.scene.add(G.gate);
    G.house = KZ.buildHouse(KZ.LEVELS[G.level]); G.houseZ = -G.goal - HOUSE_GAP; G.house.position.set(0, 0, G.houseZ); KZ.scene.add(G.house);
  }
}
function beginCountdown() {
  G.cd = 3.4; setState('countdown'); KZ.ui.showHud(); KZ.ui.setCount('3'); sfx.count();
  if (!S.seen) { S.seen = true; KZ.store.set('kz_seen', true); KZ.ui.showHint(); }
  if (G.kind === 'level') { const L = KZ.LEVELS[G.level]; KZ.toast(KZ.t('level', { n: G.level + 1 }) + ' · ' + (KZ.lang() === 'ar' ? L.ar : L.en)); }
}
KZ.startLevel = function (i) {
  KZ.ensureAudio(); sfx.click(); G.level = i; G.diff = KZ.levelDiff(i); G.goal = KZ.levelGoal(i);
  KZ.snapCam = true; resetRun('level', KZ.LEVELS[i].world); beginCountdown();
};
KZ.startEndless = function (world) {
  KZ.ensureAudio(); sfx.click(); S.world = world; KZ.store.set('kz_world', world); G.diff = 0; G.goal = 0;
  KZ.snapCam = true; resetRun('endless', world); beginCountdown();
};
KZ.restart = () => (G.kind === 'level' ? KZ.startLevel(G.level) : KZ.startEndless(S.world));
KZ.pauseGame = function () { if (G.state !== 'playing') return; setState('paused'); KZ.ui.showPause(); };
KZ.resumeGame = function () { if (G.state !== 'paused') return; sfx.click(); setState('playing'); KZ.ui.showHud(); };
KZ.toMenu = function () {
  sfx.click(); KZ.clearItems(); clearHouse(); bubble.visible = false; setState('menu');
  KZ.setWorld('desert'); KZ.moveReset && KZ.moveReset(); KZ.ui.showMenu(); KZ.snapCam = true;
};
KZ.toMap = function () {
  sfx.click(); KZ.clearItems(); clearHouse(); bubble.visible = false; setState('map'); KZ.setWorld('desert'); KZ.ui.showMap(); KZ.snapCam = true;
};
function disposeObj(o) { KZ.scene.remove(o); o.traverse(n => { if (n.geometry) n.geometry.dispose(); const m = n.material; if (m && m.map && m.map.own) { m.map.dispose(); m.dispose(); } }); }
function clearHouse() { if (G.house) { disposeObj(G.house); G.house = null; } if (G.gate) { disposeObj(G.gate); G.gate = null; } }

/* ---------- player actions ---------- */
const veh = () => S.vehicle !== 'foot';
function moveLane(d) { const n = clamp(G.lane + d, 0, 2); if (n === G.lane) return; G.lane = n; sfx.move(); sfx.whoosh(); KZ.fx.tRoll = (n - 1 === 0 ? 0 : 0); KZ.fx.roll += (d > 0 ? -.045 : .045); }
function airLeft() { const d = P.vy * P.vy + 2 * GRAV * Math.max(0, P.y - G.gh); return Math.max(.35, (P.vy + Math.sqrt(d)) / GRAV); }
function isTrick(h) { return h && h.em && (h.em.name === 'flip' || h.em.name === 'spin'); }
function doTrick(name) {                     /* backflip or spin in the air, finishing right when we land */
  const m = mainHero(); if (!m || G.jet > 0 || isTrick(m)) return false;
  m.em = { name: name || pick(['flip', 'flip', 'spin']), t: 0, len: Math.min(1.15, airLeft()) }; G.tricked = m.em.name; sfx.flip(); if (KZ.music) KZ.music.fx('trick'); KZ.fx.pulse = Math.max(KZ.fx.pulse, 1.6); return true;
}
function jump() {
  if (G.state !== 'playing') return;
  if (P.y <= G.gh + .06 && P.vy <= 0) { P.vy = JUMP_V; P.slide = 0; G.slideQ = false; veh() ? sfx.honk() : sfx.jump(); Q('jump'); if (!S.trickSeen && G.t > 3) { S.trickSeen = true; KZ.store.set('kz_trick', 1); setTimeout(() => KZ.toast(KZ.t('trickHint')), 500); } }
  else if (P.y > G.gh + .5 && G.jet <= 0) doTrick();
}
function slide() { if (P.y > G.gh + .05) { P.vy = Math.min(P.vy, -16); G.slideQ = true; return; } if (P.slide <= 0) { P.slide = .8; sfx.slide(); Q('slide'); } }
KZ.act = { left: () => moveLane(-1), right: () => moveLane(1), jump, slide };
function land() {
  KZ.fx.dip = -.3; sfx.land(); if (G.slideQ) { G.slideQ = false; P.slide = .7; sfx.slide(); } KZ.burst(P.x, .1, 0, 0xe9c585, 4, 1.6, G.speed * .6);
  const m = mainHero();
  if (G.tricked) {                           /* nailed the landing */
    const full = m && m.em && m.em.t >= m.em.len * .8, name = G.tricked; G.tricked = null; if (m && m.em && isTrick(m)) m.em = null;
    if (full || !m || !m.em) { G.coins += 3; sfx.ach(); KZ.toast(KZ.t(name === 'flip' ? 'trickFlip' : 'trickSpin')); KZ.burst(P.x, 1.2, 0, [0xffc531, 0xff6fae, 0x38e0ff, 0xffffff], 14, 4, 0); BN('gem'); if (G.t - G.lastBark > 3) { G.lastBark = G.t; KZ.fun.bark(); } }
  }
}

/* ---------- hits and pickups ---------- */
function startJet() {
  G.jet = 6; sfx.power(); if (KZ.music) KZ.music.fx('boost'); sfx.whoosh(); KZ.fx.pulse = 4; KZ.toast(KZ.t('jetToast')); BN('power'); Q('power', 'jet');
  const rem = G.kind === 'level' ? G.goal - G.dist : 1e9;
  if (G.kind === 'level') G.jet = clamp((rem - 70) / Math.max(G.speed, 8), 1.5, 6);
  const len = Math.min(G.speed * G.jet, 400);                  /* a trail of sky coins for the whole flight */
  for (let z = -5, k = 0; z > -len; z -= 2.6, k++) KZ.addItem('coin', LANES[1 + Math.round(Math.sin(k * .45) * 1.2 * .83)] , 5.5 + Math.sin(k * .8) * .5, z, { bonus: true });
  for (let z = -22, k = 0; z > -len; z -= 17, k++) KZ.addItem('gem', LANES[k % 3], 5.6, z, { bonus: true });
}
function onHit(it) {
  it.hit = true; if (KZ.music) KZ.music.hit();
  if (G.shield) { G.shield = false; G.invuln = 1; KZ.ui.flash(); sfx.power(); KZ.burst(0, 1, 0, 0x7fd8ff, 10, 3.5, G.speed * .8); KZ.vibrate(30); return; }
  KZ.fun.bite(); G.hearts--; G.shake = .5; Q('hit'); BN('hit'); KZ.ui.flash(); sfx.hit(); KZ.vibrate(90); KZ.burst(P.x, 1, 0, 0xffc531, 10, 3.5, G.speed * .8);
  KZ.ui.paintHearts();
  if (G.hearts <= 0) { setState('dying'); G.deadT = 0; KZ.ui.setCount(''); } else G.invuln = 1.8;
}
function collect(it) {
  it.dead = true; const h = mainHero(), t = KZ.t;
  if (it.kind === 'coin') { G.combo = G.comboT > 0 ? G.combo + 1 : 0; G.comboT = 1.1; G.coins += G.x2 > 0 ? 2 : 1; sfx.coin(G.combo); KZ.fx.pulse = Math.max(KZ.fx.pulse, .9); KZ.burst(it.x, it.y, 0, [0xffc531, 0xfff2a0, 0xffffff], 5, 2.4, G.speed * .8); Q('coin', 1); BN('coin', G.coins); }
  else if (it.kind === 'gem') { G.coins += G.x2 > 0 ? 10 : 5; sfx.gem(); if (KZ.music) KZ.music.fx('gem'); KZ.fx.pulse = 4; KZ.burst(it.x, it.y, 0, [0x38e0ff, 0xffffff, 0x9be8ff], 18, 4, G.speed * .8); Q('gem', 1); BN('gem'); KZ.toast(t('gemToast')); if (h && !h.em) KZ.startEmote(h, veh() ? 'wave' : 'cheer'); }
  else if (it.kind === 'jet') { startJet(); }
  else if (it.kind === 'magnet') { giveMagnet(it); }
  else if (it.kind === 'gift') { openGift(it); }
  else { G.shield = true; sfx.power(); Q('power', 'shield'); BN('power'); KZ.burst(it.x, it.y, 0, 0x7fd8ff, 8, 3, G.speed * .8); KZ.toast(t('shieldToast')); }
}
function giveMagnet(it) { G.magnet = 12; sfx.zap(); if (KZ.music) KZ.music.fx('power'); Q('power', 'magnet'); BN('power'); KZ.burst(it.x, it.y, 0, [0xff4d4d, 0xffffff], 10, 3, G.speed * .8); KZ.toast(KZ.t('magnetToast')); }
function openGift(it) {                      /* a surprise: one of several rewards */
  sfx.gift(); if (KZ.music) KZ.music.fx('gift'); KZ.fx.pulse = 4; KZ.burst(it.x, it.y, 0, [0xb04dff, 0xffd23f, 0xff6fae, 0x38e0ff, 0xffffff], 26, 5, G.speed * .6); KZ.vibrate(30);
  const rem = G.kind === 'level' ? G.goal - G.dist : 1e9, t = KZ.t;
  const r = KZ.weighted({ coins: 3, magnet: 2, shield: G.shield ? 0 : 2, x2: 2.2, jet: rem > 330 ? 1 : 0, heart: G.hearts < G.maxHearts ? 2 : 0 });
  if (r === 'coins') { G.coins += 25; KZ.toast(t('giftCoins')); } else if (r === 'magnet') { G.magnet = 12; KZ.toast(t('giftMagnet')); }
  else if (r === 'shield') { G.shield = true; KZ.toast(t('giftShield')); } else if (r === 'x2') { G.x2 = 12; KZ.toast(t('giftX2')); }
  else if (r === 'heart') { G.hearts++; KZ.ui.paintHearts(); KZ.toast(t('giftHeart')); } else { startJet(); KZ.toast(t('giftJet')); }
  BN('gem'); Q('power', 'gift'); KZ.fun.happy();
}
function startBoost() {
  G.boost = 1.6; sfx.boost(); if (KZ.music) KZ.music.fx('boost'); KZ.toast(KZ.t('boostToast')); KZ.fx.pulse = 5; KZ.vibrate(40); KZ.fun.happy();
}
function tickItems(dz, dt, collide) {
  const items = KZ.items;
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i]; it.z += dz;
    if (KZ.isTerrain(it.kind)) {
      it.o.position.z = it.z;
      if (it.kind === 'boost' && collide && !it.used && Math.abs(it.z) < 1.7 && Math.abs(it.x - P.x) < 1.1 && P.y < .8 && G.boost <= 0) { it.used = true; startBoost(); }
    } else if (KZ.isPick(it.kind)) {
      if (G.magnet > 0 && (it.kind === 'coin' || it.kind === 'gem' || it.kind === 'gift') && it.z > -30 && it.z < 2) { const k = Math.min(1, dt * 7); it.x += (P.x - it.x) * k; it.y += ((P.y + .9) - it.y) * k; }
      it.o.rotation.y += dt * 4; it.o.position.set(it.x, it.y + Math.sin(A * 4 + it.z) * .06, it.z);
      if (collide && !it.dead && Math.abs(it.z) < .95 && Math.abs(it.x - P.x) < .9) { if (Math.abs((P.y + (P.slide > 0 ? .45 : .9)) - it.y) < 1.05) collect(it); }
    } else {
      it.o.position.z = it.z;
      if (collide && !it.hit && G.invuln <= 0 && !(G.jet > 0) && !(G.boost > 0) && Math.abs(it.z) < it.hd + (veh() ? .8 : .35) && Math.abs(P.x - it.x) < it.hw + (veh() ? .5 : .28)) {
        const h = P.slide > 0 ? (veh() ? 1.05 : .85) : (veh() ? 1.9 : 1.8); let bad;
        if (it.kind === 'block') bad = P.y < (veh() ? .9 : .78); else if (it.kind === 'beam') bad = (P.y + h > 1.2 && P.y < 1.7); else bad = P.y < (veh() ? 2.0 : 1.9);
        if (bad) onHit(it);
      }
    }
    if (it.dead || it.z > 10) { KZ.scene.remove(it.o); items.splice(i, 1); }
  }
}
function moveAll(dz, dt, collide) {
  KZ.moveWorld(dz); tickItems(dz, dt, collide); KZ.fun.chickens(dz, dt, G.state === 'playing');
  if (G.house) { G.houseZ += dz; G.house.position.z = G.houseZ; }
  if (G.gate) { G.gateZ += dz; G.gate.position.z = G.gateZ; G.gate.visible = G.gateZ < 7 && G.finStage < 0; }
  const m = mainHero(), c = compHero(); if (m) KZ.spinWheels(m, dz); if (c) KZ.spinWheels(c, dz);
}

/* ---------- heroes during a run ---------- */
function placeRunHeroes(dt, freeze) {
  const m = mainHero(), c = compHero(), air = P.y > .05, sl = P.slide > 0;
  if (m) {
    m.holder.position.set(P.x, 0, 0);
    const em = stepEmote(m, dt) || {};
    KZ.pose(m, { dt, t: G.t, air, slide: sl, spd: G.speed, y: P.y, lean: -(LANES[G.lane] - P.x) * .18, lookBack: true, emote: em.emote, u: em.u });
    m.shadow.scale.setScalar((veh() ? KZ.vehShadow(S.vehicle) : 1) * (1 - clamp(P.y / 3.2, 0, .5)));
    m.body.visible = !(G.invuln > 0 && Math.floor(G.t * 14) % 2 === 0);
  }
  if (c) {
    const target = G.t - 2.4 / Math.max(G.speed, 6); let s = null;
    for (let i = HIST.length - 1; i >= 0; i--) if (HIST[i].t <= target) { s = HIST[i]; break; }
    if (!s) s = HIST[0] || { x: 0, y: 0, s: 0 };
    const off = !veh() ? 1.15 : (S.vehicle === 'car' || S.vehicle === 'jeep' ? 1.9 : 1.45);
    c.holder.position.set(s.x + (s.x >= 0 ? -off : off), 0, veh() ? 2.6 : 1.9);
    if (!c.em) { c.emoteT = (c.emoteT === undefined ? rnd(4, 8) : c.emoteT) - dt; if (c.emoteT <= 0 && !s.s && s.y < .05) { KZ.startEmote(c, pick(veh() ? ['wave', 'cheer'] : ['wave', 'dance', 'flip', 'cheer', 'spin'])); c.emoteT = rnd(6, 11); } }
    if (isTrick(m) && s.y > .3 && !isTrick(c)) c.em = { name: m.em.name, t: 0, len: Math.max(.4, m.em.len - m.em.t + .1) };
    const em = stepEmote(c, dt) || {};
    KZ.pose(c, { dt, t: G.t + .4, air: s.y > .05, slide: !!s.s, spd: G.speed, y: s.y, lookBack: true, emote: em.emote, u: em.u });
    c.shadow.scale.setScalar((veh() ? KZ.vehShadow(S.vehicle) : 1) * (1 - clamp(s.y / 3.2, 0, .5)));
  }
  KZ.fun.dog('run', dt, G.t, P.x, G.speed); KZ.pulseSigns(G.t);
}

/* ---------- state ticks ---------- */
function countTick(dt) {
  G.cd -= dt; G.t += dt; G.speed = lerp(G.speed, 6, Math.min(1, dt * 3));
  moveAll(G.speed * dt, dt, false);
  P.x += (LANES[G.lane] - P.x) * Math.min(1, dt * 14); HIST.push({ t: G.t, x: P.x, y: 0, s: 0 });
  const n = Math.ceil(G.cd - .4);
  if (G.cd > .4) { const t = String(n); if (KZ.ui.count() !== t) { KZ.ui.setCount(t); sfx.count(); } }
  else if (!G.go) { G.go = true; KZ.ui.setCount(KZ.t('ready_go')); sfx.go(); BN(G.kind === 'level' ? 'level' : 'start', G.level + 1); }
  if (G.cd <= 0) { setState('playing'); G.speed = G.startSpeed; setTimeout(() => { if (G.state === 'playing' || G.state === 'paused') KZ.ui.setCount(''); }, 450); }
  placeRunHeroes(dt);
}
function groundAt() {                        /* height of the ramp / hill under the hero */
  let h = 0;
  for (const it of KZ.items) {
    const k = it.kind; if (k !== 'ramp' && k !== 'hill') continue;
    const half = k === 'ramp' ? 3.5 : 3; if (it.z < -half || it.z > half || Math.abs(it.x - P.x) > 1.1) continue;
    const u = (it.z + half) / (2 * half), y = k === 'ramp' ? 1.5 * u : Math.sin(Math.PI * u); if (y > h) h = y;
  }
  return h;
}
function startEvent(k) {
  const z0 = -108, L = KZ.LANES, cl = KZ.coinLine, T = KZ.t, ln = () => (Math.random() * 3) | 0;
  sfx.hooray(); KZ.toast(T({ coins: 'evCoins', chick: 'evChick', ducks: 'evDucks', gifts: 'evGifts', ramps: 'evRamps', boost: 'evBoost' }[k])); BN('power');
  const m = mainHero(); if (m && !m.em) KZ.startEmote(m, veh() ? 'wave' : 'cheer');
  G.quiet = 85;
  if (k === 'coins') { const zig = [1, 0, 1, 2, 1, 0, 1, 2, 1]; zig.forEach((l, i) => { cl(l, z0 - i * 8, 5); if (i % 3 === 2) KZ.addItem('gem', L[l], 1, z0 - i * 8 - 9); }); KZ.addItem('gift', L[1], 1, z0 - 76); }
  else if (k === 'chick') { KZ.fun.crowd('chicken', 7); [0, 1, 2, 1, 0].forEach((l, i) => cl(l, z0 - i * 14, 4)); KZ.addItem('gift', L[ln()], 1, z0 - 72); }
  else if (k === 'ducks') { KZ.fun.crowd('duck', 6); [2, 1, 0, 1, 2].forEach((l, i) => cl(l, z0 - i * 14, 4)); KZ.addItem('gift', L[ln()], 1, z0 - 72); }
  else if (k === 'gifts') { [0, 2, 1, 0, 2].forEach((l, i) => { KZ.addItem('gift', L[l], 1, z0 - i * 15); cl(l, z0 - i * 15 - 4, 3); }); }
  else if (k === 'ramps') { [1, 0, 2].forEach((l, i) => { const z = z0 - i * 26; KZ.addItem('ramp', L[l], 0, z, { lane: l }); KZ.rampCoins(l, z); }); }
  else { [0, 2].forEach((l, i) => { const z = z0 - i * 34; KZ.addItem('boost', L[l], 0, z, { lane: l }); cl(l, z - 4, 8); }); KZ.addItem('hill', L[1], 0, z0 - 20, { lane: 1 }); KZ.hillCoins(1, z0 - 20); }
}
function playTick(dt) {
  G.t += dt; G.speed = Math.min(G.maxSpeed, G.speed + G.accel * dt);
  const dz = G.speed * dt * (G.boost > 0 ? 1.55 : 1); G.dist += dz;
  P.x += (LANES[G.lane] - P.x) * Math.min(1, dt * 14);
  const gh = G.gh = groundAt();
  if (G.jet > 0) {                           /* rocket pack: fly high and collect the sky coins */
    G.jet -= dt; P.vy = 0; P.slide = 0; P.y += (4.6 - P.y) * Math.min(1, dt * 4); G.flame = (G.flame || 0) - dt;
    if (G.flame <= 0) { G.flame = .05; KZ.burst(P.x, P.y + .1, .3, [0xffa21f, 0xffe066, 0xff5a3c], 2, 2.2, G.speed * .5); }
    if (G.jet <= 0) { G.jet = 0; G.invuln = 1.6; KZ.toast(KZ.t('jetEnd')); }
  } else {
    if (G.onRamp && gh < .05 && P.y > 1.1 && P.vy <= 0) {         /* off the end of a ramp: launch! */
      P.vy = 8.8; sfx.boing(); if (KZ.music) KZ.music.fx('ramp'); KZ.fx.pulse = 3; KZ.burst(P.x, 1.5, 0, [0xffd23f, 0xffffff], 8, 3, G.speed * .5);
      if (!isTrick(mainHero())) doTrick(); if (G.t - G.lastBark > 3) { G.lastBark = G.t; KZ.fun.bark(); }
    }
    if (P.y > gh + .001 || P.vy > 0) {
      P.vy -= GRAV * dt; P.y += P.vy * dt;
      if (P.y <= gh && P.vy <= 0) { const fall = P.vy; P.y = gh; P.vy = 0; if (fall < -6) land(); else G.tricked = null; }
    } else { P.y = gh; P.vy = 0; }
    G.onRamp = gh > 1.0 && P.y <= gh + .05;
  }
  if (G.boost > 0) { G.boost -= dt; KZ.burst(P.x, .6, 1.2, [0xff4d4d, 0xffc531, 0x7fe36a, 0x38e0ff, 0xb04dff], 3, 2.5, G.speed * .9); }
  if (G.comboT > 0) G.comboT -= dt; KZ.fx.tFov = (G.speed / G.maxSpeed) * 7 + (G.jet > 0 ? 6 : 0) + (G.boost > 0 ? 10 : 0);
  if (P.slide > 0) P.slide -= dt; if (G.invuln > 0) G.invuln -= dt; if (G.magnet > 0) G.magnet -= dt; if (G.x2 > 0) G.x2 -= dt;
  const remaining = G.kind === 'level' ? G.goal - G.dist : 1e9;
  if (G.jet > 0 && remaining < 60) G.jet = Math.min(G.jet, .01);       /* land well before the line */
  if (G.boost > 0 && remaining < 40) G.boost = 0;
  G.sinceRow += dz; if (G.quiet > 0) G.quiet -= dz;
  if (G.kind === 'level' && !G.rocketGiven && remaining <= 235) { G.rocketGiven = true; KZ.addItem('jet', 0, 1.1, -40); KZ.toast(KZ.t('rocketHint')); BN('power'); }
  if (G.kind === 'level' && !G.half && G.dist > G.goal * .5) { G.half = true; KZ.toast(KZ.t('halfway')); sfx.ach(); }
  if (G.jet <= 0) {                                                    /* scheduled surprise events */
    if (G.kind === 'level') { const e = G.evPlan[0]; if (e && G.dist >= e.at) { G.evPlan.shift(); if (remaining > 260) startEvent(e.k); } }
    else if (G.dist >= G.nextEv) { G.nextEv = G.dist + rnd(330, 460); startEvent(pick(EVENTS)); }
  }
  if (G.sinceRow >= G.gap && remaining > 150 && G.quiet <= 0 && !(G.jet > 0)) {
    G.sinceRow = 0; G.gap = clamp(G.speed * G.gapTime, 13, 40);
    const d = G.kind === 'level' ? clamp(G.diff * .65 + (G.dist / G.goal) * .35, 0, 1) : clamp(G.dist / 1800, 0, 1);
    KZ.spawnRow(-104, d, S.mode === 'hard', G.gap);
  }
  moveAll(dz, dt, true);
  HIST.push({ t: G.t, x: P.x, y: P.y, s: P.slide > 0 ? 1 : 0 }); while (HIST.length && HIST[0].t < G.t - 2.5) HIST.shift();
  if (G.kind === 'endless' && G.dist >= G.mile) { KZ.toast(pick(KZ.t('mile'))); G.mile += 500; }
  placeRunHeroes(dt);
  bubble.visible = G.shield; bubble.position.set(P.x, P.y + .95, 0);
  KZ.engine(veh(), S.vehicle, G.speed * (G.boost > 0 ? 1.4 : 1)); KZ.ui.paintHud();
  if (G.kind === 'level' && G.dist >= G.goal) startFinish();
}
function startFinish() {
  G.jet = 0; G.boost = 0; P.y = 0; P.vy = 0; P.slide = 0; G.gh = 0; for (const it of KZ.items) if (it.bonus) it.dead = true;
  KZ.signsVisible(false); setState('finish'); G.finT = 0; G.finStage = -1; KZ.ui.hideCount(); bubble.visible = false;
  sfx.hooray(); sfx.cheer(); if (KZ.music) KZ.music.fx('finish'); KZ.toast(KZ.t('arrived')); BN('finish');
  KZ.burst(0, 4, -1, [0xffc531, 0xff6a5b, 0x12b8a6, 0x8a5cf0, 0xffffff], 40, 6, 0); KZ.burst(-4, 5, -1, [0xffc531, 0xffffff], 14, 4, 0); KZ.burst(4, 5, -1, [0xff6fae, 0xffffff], 14, 4, 0);
}
function finishTick(dt) {
  G.finT += dt; G.t += dt;
  if (G.finStage < 0) {                      /* just past the line: keep running to the house, slowing down smoothly */
    const left = -8 - G.houseZ, v = clamp(left * 1.6, 3, 11);
    G.speed = lerp(G.speed, v, Math.min(1, dt * 4)); moveAll(G.speed * dt, dt, false); placeRunHeroes(dt);
    KZ.engine(veh(), S.vehicle, G.speed); if (Math.floor(G.finT * 5) !== Math.floor((G.finT - dt) * 5)) KZ.burst(rnd(-3, 3), 4.5, rnd(-3, 0), [0xffc531, 0xff6a5b, 0x12b8a6, 0x8a5cf0], 4, 3, 0);
    if (left <= .25) { G.finStage = 0; G.finT = .9; KZ.engine(false); }
    return;
  }
  G.speed = G.speed * Math.max(0, 1 - dt * 5); moveAll(G.speed * dt, dt, false);
  const m = mainHero(), c = compHero();
  if (G.finT < .9) { placeRunHeroes(dt); return; }
  if (G.finStage === 0) {                   /* turn to the camera, open the door, celebrate */
    G.finStage = 1; KZ.snapCam = false; sfx.win();
    [m, c].forEach(h => { if (h) h.em = null; });
    KZ.burst(0, 3, -1, [0xffc531, 0xff6a5b, 0x12b8a6, 0x8a5cf0, 0xffffff], 40, 5, 0);
    KZ.startEmote(m, 'cheer'); if (c) KZ.startEmote(c, 'dance'); if (veh()) sfx.honk();
  }
  [[m, c ? -1.2 : 0], [c, 1.2]].forEach(a => { const h = a[0]; if (!h) return; const k = Math.min(1, dt * 4), p = h.holder.position;   /* glide into place, no teleport */
    p.x += (a[1] - p.x) * k; p.z += (0 - p.z) * k; h.holder.rotation.y += (PI - h.holder.rotation.y) * k; });
  KZ.fun.dog('finish', dt, G.t, 0, 0);
  if (G.house) { const u = G.house.userData; u.open = Math.min(1, u.open + dt * .8); u.pivot.rotation.y = -1.6 * u.open; }
  [m, c].forEach((h, i) => {
    if (!h) return; if (!h.em) KZ.startEmote(h, pick(i ? ['dance', 'spin', 'wave'] : ['cheer', 'flip', 'spin', 'dance']));
    const em = stepEmote(h, dt) || {}; KZ.pose(h, { dt, t: G.t, idle: true, emote: em.emote, u: em.u, spd: 0 });
    h.body.visible = true; h.shadow.scale.setScalar(veh() ? KZ.vehShadow(S.vehicle) : 1);
  });
  if (Math.floor(G.finT * 2) !== Math.floor((G.finT - dt) * 2)) KZ.burst(rnd(-2.5, 2.5), 4, rnd(-2, 1), [0xffc531, 0xff6a5b, 0x12b8a6, 0x8a5cf0], 8, 4, 0);
  if (G.finT > 4.2 && G.state === 'finish') { setState('win'); KZ.ui.levelDone(); }   /* once! (it used to repeat every frame = the buzzing sound) */
}
function dyingTick(dt) {
  G.deadT += dt; G.t += dt; G.speed = Math.max(0, G.speed - G.speed * Math.min(1, dt * 5));
  moveAll(G.speed * dt, dt, false);
  const m = mainHero(), k = Math.min(1, dt * 9);
  if (m) { m.body.visible = true; if (m.sprite) m.body.rotation.z = lerp(m.body.rotation.z, 1.5, k); else m.body.rotation.x = lerp(m.body.rotation.x, -1.45, k); m.body.position.y = lerp(m.body.position.y, .15 + (m.seat || 0), k); }
  KZ.fun.dog('catch', dt, G.t, P.x, 0); bubble.visible = false; KZ.engine(false);
  if (G.deadT > 1.1) { setState('over'); sfx.over(); KZ.ui.runOver(); }
}
KZ.revive = function () {
  G.revived = true; G.hearts = 1; G.invuln = 2.6; KZ.ui.paintHearts();
  KZ.items.filter(it => it.z > -26).forEach(it => { KZ.scene.remove(it.o); KZ.items.splice(KZ.items.indexOf(it), 1); });
  const m = mainHero(); if (m) { m.body.rotation.set(0, 0, 0); m.sy = 1; }
  P.y = 0; P.vy = 0; P.slide = 0; G.cd = 2.4; G.go = false; setState('countdown'); KZ.ui.showHud(); KZ.ui.setCount('3');
};
KZ.score = () => Math.floor(G.dist) + G.coins * 10;

/* ---------- menu scene: heroes show off ---------- */
function menuTick(dt) {
  KZ.fun.dog('off');
  KZ.moveWorld(dt * 4); KZ.menuScenery(true); const m = S.char, c = KZ.compId(); G.t += dt;
  [[m, c ? -1.05 : 0, true], [c, 1.05, false]].forEach((a, i) => {
    const h = a[0] && KZ.heroes[a[0]]; if (!h) return;
    face(h, 'menu'); h.holder.rotation.y = Math.sin(A * 1.1 + i * 1.4) * .3;
    h.holder.position.x += (a[1] - h.holder.position.x) * .2; h.holder.position.z = veh() ? (i ? -.3 : .3) : 0;
    if (!h.em) { h.emoteT = (h.emoteT === undefined ? rnd(.8, 2.5) + i : h.emoteT) - dt; if (h.emoteT <= 0) { KZ.startEmote(h, pick(veh() ? ['wave', 'cheer', 'bow'] : KZ.EMOTES)); h.emoteT = rnd(2.2, 4.5); } }
    const em = stepEmote(h, dt) || {};
    KZ.pose(h, { dt, t: A + i, idle: true, emote: em.emote, u: em.u, spd: 0 });
    h.body.visible = true; h.body.scale.multiplyScalar(a[2] ? 1.05 : 1);
    h.shadow.scale.setScalar(veh() ? KZ.vehShadow(S.vehicle) : 1);
    if (veh()) KZ.spinWheels(h, dt * 3);
  });
}
KZ.menuTap = function () {   /* tap the heroes: they dance */
  if (G.state !== 'menu') return; KZ.ensureAudio(); sfx.emote();
  const m = KZ.heroes[S.char], c = KZ.compId() && KZ.heroes[KZ.compId()];
  KZ.startEmote(m, pick(KZ.EMOTES)); if (c) KZ.startEmote(c, pick(KZ.EMOTES));
};

/* ---------- main loop ---------- */
let last = performance.now(), ft = 0, fn = 0; KZ.maxPR = KZ.pr;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; A += dt;
  const st = G.state; if (st !== 'playing') KZ.fx.tFov = 0;
  if (st === 'menu' || st === 'map' || st === 'worlds') menuTick(dt);
  else if (st === 'countdown') countTick(dt); else if (st === 'playing') playTick(dt);
  else if (st === 'dying') dyingTick(dt); else if (st === 'finish') finishTick(dt);
  else if (st === 'win') finishTick(dt);
  KZ.tickParticles(dt);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt);
  KZ.camTick(dt, KZ.view(), P.x, G.shake);
  KZ.renderer.render(KZ.scene, KZ.camera);
  /* adaptive resolution: if frames are slow, render fewer pixels */
  if (st === 'playing') { ft += dt; fn++; if (fn >= 90) { const avg = ft / fn; if (avg > .036 && KZ.pr > .96) KZ.setPR(KZ.pr - .15); else if (avg < .02 && KZ.pr < KZ.maxPR - .01) KZ.setPR(KZ.pr + .1); ft = 0; fn = 0; } } else { ft = 0; fn = 0; }
}
KZ.startLoop = function () { last = performance.now(); requestAnimationFrame(frame); };
})();
