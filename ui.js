/* UI: screens, menus, level map, win / game-over, input */
(function () {
'use strict';
const KZ = window.KZ, $ = KZ.$, S = KZ.S, t = KZ.t, sfx = KZ.sfx, clamp = KZ.clamp;
if (KZ.noGL) { $('#nogl').hidden = false; KZ.applyLang(); return; }
const G = KZ.G, SCREENS = ['menu', 'map', 'worlds', 'hud', 'pause', 'win', 'over', 'quests', 'about'];
const showUI = KZ.showUI = list => SCREENS.forEach(id => { const e = $('#' + id); if (e) e.hidden = list.indexOf(id) < 0; });

/* round avatar: face photo crop, or the character color with an initial */
KZ.avatar = function (c, big) {
  const a = document.createElement('span'); a.className = 'av' + (big ? ' big' : '');
  a.style.background = c.color; a.style.display = 'grid'; a.style.placeItems = 'center';
  a.style.fontFamily = 'var(--display)'; a.style.fontSize = big ? '34px' : '20px'; a.style.color = '#fff'; a.style.textShadow = '0 2px 0 rgba(0,0,0,.3)';
  a.textContent = (KZ.name(c) || '?').charAt(0);
  const src = c.face || (c.photo && c.photo.src);
  if (src) KZ.getImg(src).then(img => {
    const cv = c.face ? KZ.faceCanvas(img, 1, 0, 0, 96) : (c.style === 'sprite' ? KZ.faceCanvas(img, 1.5, 0, -1, 96) : KZ.faceCanvas(img, c.photo.zoom, c.photo.ox, c.photo.oy, 96));
    a.style.backgroundImage = 'url(' + cv.toDataURL('image/jpeg', .85) + ')'; a.style.backgroundSize = 'cover'; a.textContent = '';
  }).catch(() => {});
  return a;
};

/* ---------- home ---------- */
function renderChars() {
  const box = $('#chars'); box.innerHTML = '';
  KZ.cfg.chars.forEach(c => {
    const b = document.createElement('button'); b.className = 'choice charcard'; b.setAttribute('aria-pressed', String(S.party === 'solo' && c.id === S.char));
    b.append(KZ.avatar(c)); const n = document.createElement('b'); n.textContent = KZ.name(c); b.append(n);
    b.onclick = () => { KZ.ensureAudio(); sfx.emote(); S.char = c.id; S.party = 'solo'; KZ.store.set('kz_char', c.id); KZ.store.set('kz_party', 'solo'); KZ.updateVisibility(); KZ.startEmote(KZ.heroes[c.id], 'wave'); paintHome(); };
    box.append(b);
  });
  if (KZ.cfg.chars.length > 1) {
    const b = document.createElement('button'); b.className = 'choice charcard'; b.setAttribute('aria-pressed', String(S.party === 'both'));
    const av = document.createElement('span'); av.className = 'duo'; KZ.cfg.chars.slice(0, 2).forEach(c => av.append(KZ.avatar(c))); b.append(av);
    const n = document.createElement('b'); n.textContent = t('both'); b.append(n);
    b.onclick = () => { KZ.ensureAudio(); sfx.emote(); S.party = 'both'; KZ.store.set('kz_party', 'both'); KZ.updateVisibility(); KZ.startEmote(KZ.heroes[S.char], 'cheer'); const o = KZ.compId() && KZ.heroes[KZ.compId()]; if (o) KZ.startEmote(o, 'dance'); paintHome(); };
    box.append(b);
  }
}
function renderVehicles() {
  const box = $('#vehicles'); box.innerHTML = '';
  KZ.VEHICLE_ORDER.forEach(v => {
    const b = document.createElement('button'); b.className = 'choice vbtn'; b.setAttribute('aria-pressed', String(v === S.vehicle));
    b.innerHTML = KZ.ICON[v] + '<span>' + (KZ.lang() === 'ar' ? KZ.VEHICLES[v].ar : KZ.VEHICLES[v].en) + '</span>';
    b.onclick = () => { KZ.ensureAudio(); v === 'foot' ? sfx.click() : sfx.honk(); S.vehicle = v; KZ.store.set('kz_veh', v); KZ.setVehicle(v); KZ.updateVisibility(); paintHome(); };
    box.append(b);
  });
}
function renderModes() {
  const box = $('#modes'); box.innerHTML = '';
  const EM = { easy: '😊', normal: '🙂', hard: '🔥', fun: '🎪' };
  ['easy', 'normal', 'hard', 'fun'].forEach(m => {
    const b = document.createElement('button'); b.className = 'choice modebtn'; b.setAttribute('aria-pressed', String(m === S.mode));
    const g = KZ.cfg.game, hearts = ({ easy: g.heartsEasy + 1, normal: g.heartsEasy, hard: g.heartsHard, fun: g.heartsEasy + 1 })[m];
    b.innerHTML = '<b>' + EM[m] + ' ' + t(m) + '</b>'; b.title = t(m + 'Sub', { n: hearts });
    b.onclick = () => { KZ.ensureAudio(); sfx.click(); S.mode = m; KZ.store.set('kz_mode', m); paintHome(); };
    box.append(b);
  });
}
function paintHome() { renderChars(); renderVehicles(); renderModes(); $('#mBest').textContent = KZ.fmt(S.best[S.mode]); }

/* ---------- level map ---------- */
function renderMap() {
  const grid = $('#mapGrid'); grid.innerHTML = ''; const L = KZ.lang(), cur = Math.min(KZ.prog.unlocked, KZ.LEVELS.length) - 1;
  KZ.LEVELS.forEach((lv, i) => {
    const W = KZ.WORLDS[lv.world], locked = i >= KZ.prog.unlocked, st = KZ.prog.stars[i] || 0;
    const b = document.createElement('button'); b.className = 'lvl' + (locked ? ' locked' : '') + (i === cur && !st ? ' cur' : '');
    b.style.setProperty('--sw', 'linear-gradient(160deg,' + W.swatch[0] + ',' + W.swatch[1] + ')');
    let stars = ''; for (let k = 0; k < 3; k++) stars += KZ.ICON.star.replace('<svg', '<svg class="' + (k < st ? 'on' : '') + '"');
    b.innerHTML = '<div class="house">' + KZ.houseSVG(lv) + '</div><div class="num">' + (i + 1) + '</div><div class="st">' + stars + '</div>' + (locked ? '<div class="lk">' + KZ.ICON.lock + '</div>' : '');
    b.setAttribute('aria-label', t('level', { n: i + 1 }) + ' ' + (L === 'ar' ? lv.ar : lv.en) + (locked ? ' · ' + t('locked') : ''));
    b.onclick = () => { if (locked) { KZ.ensureAudio(); sfx.hit(); return; } KZ.startLevel(i); };
    grid.append(b);
  });
  $('#mapStars').textContent = KZ.totalStars();
}
function renderWorlds() {
  const grid = $('#worldGrid'); grid.innerHTML = '';
  KZ.WORLD_ORDER.forEach(id => {
    const W = KZ.WORLDS[id], b = document.createElement('button'); b.className = 'choice wbtn';
    b.style.setProperty('--a', W.swatch[0]); b.style.setProperty('--b', W.swatch[1]);
    b.innerHTML = '<b>' + (KZ.lang() === 'ar' ? W.ar : W.en) + '</b>'; b.onclick = () => KZ.startEndless(id); grid.append(b);
  });
}

/* ---------- HUD ---------- */
let lastC = -1, lastS = -1;
const countEl = $('#count');
const HEART = '<svg class="heart%C" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
function paintHearts() {
  let s = ''; for (let i = 0; i < G.maxHearts; i++) s += HEART.replace('%C', i < G.hearts ? '' : ' off');
  const h = $('#hHearts'); h.innerHTML = s; h.setAttribute('aria-label', t('hearts', { n: G.hearts }));
}
function paintHud(force) {
  if (force) { lastC = lastS = -1; paintHearts(); const lv = G.kind === 'level'; $('#prog').hidden = !lv; if (lv) $('#progHouse').innerHTML = KZ.houseSVG(KZ.LEVELS[G.level]); }
  const sc = KZ.score();
  if (G.coins !== lastC) { $('#hCoins').textContent = G.coins; lastC = G.coins; }
  if (sc !== lastS) { $('#hScore').textContent = KZ.fmt(sc); lastS = sc; }
  $('#chMagnet').hidden = G.magnet <= 0; if (G.magnet > 0) $('#barMagnet').style.width = (G.magnet / 12 * 100) + '%';
  $('#chShield').hidden = !G.shield;
  $('#chX2').hidden = !(G.x2 > 0); if (G.x2 > 0) $('#barX2').style.width = (G.x2 / 12 * 100) + '%';
  $('#chJet').hidden = !(G.jet > 0); if (G.jet > 0) $('#barJet').style.width = Math.min(100, G.jet / 6 * 100) + '%';
  if (G.kind === 'level') $('#progFill').style.width = clamp(G.dist / G.goal * 100, 0, 100) + '%';
}
function paintSound() { const b = $('#bSound'); b.setAttribute('aria-pressed', String(!S.muted)); b.setAttribute('aria-label', t('sound')); $('#sndWave').style.opacity = S.muted ? 0 : 1; b.style.opacity = S.muted ? .6 : 1; }
let hintT = 0;
function setCount(v) { if (countEl.textContent === v) return; countEl.textContent = v; countEl.classList.remove('pop'); void countEl.offsetWidth; if (v) countEl.classList.add('pop'); }

/* ---------- win / over ---------- */
function levelDone() {
  const i = G.level, ratio = G.possible > 0 ? G.coins / G.possible : 1, stars = 1 + (ratio >= .4 ? 1 : 0) + (ratio >= .65 ? 1 : 0);
  const prev = KZ.prog.stars[i] || 0, before = KZ.prog.unlocked; if (stars > prev) KZ.prog.stars[i] = stars;
  KZ.prog.unlocked = Math.max(KZ.prog.unlocked, Math.min(KZ.LEVELS.length, i + 2)); KZ.saveProg();
  const L = KZ.LEVELS[i], lang = KZ.lang(), last = i === KZ.LEVELS.length - 1, opened = KZ.prog.unlocked > before;
  $('#winHouse').innerHTML = KZ.houseSVG(L); $('#winName').textContent = lang === 'ar' ? L.ar : L.en;
  let s = ''; for (let k = 0; k < 3; k++) s += KZ.ICON.star.replace('<svg', '<svg class="' + (k < stars ? 'on' : '') + '"'); $('#winStars').innerHTML = s;
  $('#winStars').setAttribute('aria-label', stars + ' / 3');
  const note = $('#winNote'); note.hidden = !(opened || last); note.textContent = last ? t('allDone') : t('unlockedNew');
  $('#wCoins').textContent = KZ.fmt(G.coins); $('#wScore').textContent = KZ.fmt(KZ.score()); $('#bNext').hidden = last;
  KZ.quest.event('run', { dist: G.dist, vehicle: S.vehicle, world: L.world, kind: 'level', won: true });
  if (opened) KZ.banter.on('unlock');
  const show = () => showUI(['win']); if (KZ.ads) KZ.ads.maybeInterstitial(show); else show();
  KZ.banter.on('finish');
}
function runOver() {
  const sc = KZ.score(); let rec = false;
  if (G.kind === 'endless' && sc > S.best[S.mode]) { S.best[S.mode] = sc; KZ.store.set('kz_best', S.best); rec = true; }
  $('#oDist').textContent = KZ.fmt(Math.floor(G.dist)) + ' ' + t('meter'); $('#oCoins').textContent = KZ.fmt(G.coins); $('#oScore').textContent = KZ.fmt(sc);
  $('#oBest').textContent = KZ.fmt(S.best[S.mode]); $('#ovRec').hidden = !rec;
  const lv = G.kind === 'level'; $('#bAgain').textContent = t(lv ? 'retry' : 'again'); $('#bMenu').textContent = t(lv ? 'toMap' : 'mainMenu');
  $('#bRevive').hidden = !(KZ.ads && KZ.ads.canReward() && !G.revived);
  KZ.quest.event('run', { dist: G.dist, vehicle: S.vehicle, world: lv ? KZ.LEVELS[G.level].world : S.world, kind: G.kind, won: false });
  KZ.banter.on('over');
  const show = () => showUI(['over']); if (KZ.ads) KZ.ads.maybeInterstitial(show); else show();
}

KZ.ui = {
  showMenu() { paintHome(); showUI(['menu']); setCount(''); $('#hint').hidden = true; KZ.banter.clear(); KZ.updateVisibility(); },
  showMap() { renderMap(); showUI(['map']); KZ.updateVisibility(); },
  showWorlds() { renderWorlds(); KZ.setState('worlds'); showUI(['worlds']); },
  showHud() { showUI(['hud']); }, showPause() { showUI(['hud', 'pause']); },
  setCount, count: () => countEl.textContent, hideCount() { setCount(''); },
  showHint() { const h = $('#hint'); h.hidden = false; clearTimeout(hintT); hintT = setTimeout(() => { h.hidden = true; }, 4500); },
  flash() { const f = $('#flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); },
  paintHud, paintHearts, levelDone, runOver, refresh() { paintHome(); paintSound(); },
  showAbout() { sfx.click(); showUI(['about']); $('#aboutVer').textContent = t('version') + ' ' + (KZ.VERSION || ''); },
  showQuests() { sfx.click(); KZ.quest.render(); showUI(['quests']); }
};
KZ.VERSION = '2.0';

/* ---------- buttons ---------- */
const on = (id, f) => $(id).addEventListener('click', f);
/* install as an app: Android/Chrome prompt, iPhone how-to */
(function () {
  const b = $('#bInstall'); if (!b) return; let dp = null;
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const show = () => { b.hidden = standalone() || !(dp || ios); };
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); dp = e; show(); });
  window.addEventListener('appinstalled', () => { b.hidden = true; KZ.toast(t('installOk')); });
  b.setAttribute('aria-label', t('installApp')); show();
  b.addEventListener('click', () => {
    KZ.ensureAudio(); sfx.click();
    if (dp) { dp.prompt(); dp.userChoice.then(() => { dp = null; show(); }).catch(() => {}); return; }
    let o = document.getElementById('iosHow');
    if (!o) { o = document.createElement('div'); o.id = 'iosHow'; o.className = 'ioshow'; document.body.appendChild(o); o.addEventListener('click', () => { o.hidden = true; }); }
    o.innerHTML = '<div><h3>' + t('installIosTitle') + '</h3><ol><li>' + t('installIos1') + '</li><li>' + t('installIos2') + '</li><li>' + t('installIos3') + '</li><li>' + t('installIos4') + '</li></ol></div>'; o.hidden = false;
  });
})();
on('#bAdv', () => { KZ.ensureAudio(); KZ.toMap(); });
on('#bEndless', () => { KZ.ensureAudio(); sfx.click(); KZ.ui.showWorlds(); });
on('#bWorldsBack', () => KZ.toMenu()); on('#mapBack', () => KZ.toMenu());
on('#bResume', KZ.resumeGame); on('#bPause', KZ.pauseGame); on('#bQuit', () => KZ.toMenu());
on('#bNext', () => KZ.startLevel(Math.min(KZ.LEVELS.length - 1, G.level + 1))); on('#bReplay', () => KZ.restart()); on('#bWinMap', () => KZ.toMap());
on('#bAgain', () => KZ.restart()); on('#bMenu', () => (G.kind === 'level' ? KZ.toMap() : KZ.toMenu()));
on('#bRevive', () => KZ.ads.rewarded(ok => { if (ok) { KZ.toast(t('rewardOk')); KZ.revive(); } }));
on('#bAbout', () => KZ.ui.showAbout()); on('#bAboutBack', () => { sfx.click(); showUI(['menu']); });
on('#bQuests', () => KZ.ui.showQuests()); on('#qBack', () => { sfx.click(); showUI(['menu']); });
on('#bLang', () => { KZ.ensureAudio(); sfx.click(); KZ.cfg.lang = KZ.lang() === 'ar' ? 'en' : 'ar'; KZ.saveCfg(); KZ.applyLang(); });
on('#bSound', () => { S.muted = !S.muted; KZ.store.set('kz_muted', S.muted); paintSound(); KZ.ensureAudio(); if (S.muted) KZ.engine(false); });

/* ---------- swipe + keyboard input ---------- */
const app = $('#app'); let sw = null;
app.addEventListener('pointerdown', e => { if (e.target.closest('button,a,input,select,.panel,.sheet,.mapscr')) return; KZ.ensureAudio(); sw = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false }; });
app.addEventListener('pointermove', e => {
  if (!sw || e.pointerId !== sw.id || G.state !== 'playing') return;
  const dx = e.clientX - sw.x, dy = e.clientY - sw.y, TH = 26;
  if (Math.abs(dx) > TH || Math.abs(dy) > TH) { if (Math.abs(dx) > Math.abs(dy)) (dx > 0 ? KZ.act.right : KZ.act.left)(); else (dy < 0 ? KZ.act.jump : KZ.act.slide)(); sw.x = e.clientX; sw.y = e.clientY; sw.moved = true; }
});
function endSwipe(e) {
  if (sw && e.pointerId === sw.id) {
    if (e.type === 'pointerup' && !sw.moved) { if (G.state === 'playing' && performance.now() - sw.t < 260) KZ.act.jump(); else if (G.state === 'menu') { KZ.menuTap(); KZ.quest.event('dance'); } }
    sw = null;
  }
}
app.addEventListener('pointerup', endSwipe); app.addEventListener('pointercancel', endSwipe);
document.addEventListener('keydown', e => {
  const k = e.key; if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].indexOf(k) >= 0) e.preventDefault(); KZ.ensureAudio();
  if (G.state === 'playing') {
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') KZ.act.left(); else if (k === 'ArrowRight' || k === 'd' || k === 'D') KZ.act.right();
    else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') KZ.act.jump(); else if (k === 'ArrowDown' || k === 's' || k === 'S') KZ.act.slide();
    else if (k === 'p' || k === 'P' || k === 'Escape') KZ.pauseGame();
  } else if (G.state === 'paused') { if (k === 'p' || k === 'P' || k === 'Escape' || k === 'Enter') KZ.resumeGame(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { KZ.pauseGame(); KZ.engine(false); } });

/* ---------- boot ---------- */
KZ.hooks.lang.push(() => { paintHome(); paintSound(); renderMap(); renderWorlds(); if (!$('#quests').hidden) KZ.quest.render(); if (G.state === 'paused' || G.state === 'playing') paintHearts(); });
KZ.boot = function () {
  $('#bSettings').innerHTML = KZ.ICON.gear; $('#bQuests').innerHTML = KZ.ICON.trophy; $('#bAbout').innerHTML = KZ.ICON.info; $('#mapBack').innerHTML = KZ.ICON.back; $('#qBack').innerHTML = KZ.ICON.back;
  KZ.applyLang(); KZ.rebuildHeroes(); KZ.setWorld('desert'); KZ.updateVisibility(); KZ.onResize(); paintHome(); paintSound(); KZ.ui.showMenu(); KZ.startLoop();
  const sp = $('#splash'); if (!sp) return; $('#splTitle').textContent = document.title;
  let fr = 0; const anim = setInterval(() => { fr ^= 1; $('#splK').src = 'img/kenzy_run' + (fr + 1) + '.png'; $('#splE').src = 'img/eyad_run' + (fr + 1) + '.png'; }, 160);
  const srcs = []; KZ.cfg.chars.forEach(c => { if (c.face) srcs.push(c.face); if (c.photo && c.photo.src) srcs.push(c.photo.src); if (c.frames) for (const k in c.frames) if (c.frames[k] && c.frames[k].src) srcs.push(c.frames[k].src); });
  ((KZ.cfg.signs && KZ.cfg.signs.items) || []).forEach(i => { if (i.image) srcs.push(i.image); });
  let done = 0; const bump = () => { done++; $('#splFill').style.width = (done / Math.max(1, srcs.length) * 100) + '%'; };
  Promise.all(srcs.map(s => KZ.getImg(s).then(bump, bump))).then(() => setTimeout(() => { sp.classList.add('off'); setTimeout(() => { clearInterval(anim); sp.remove(); }, 650); }, 700));
};
KZ.boot();
})();
