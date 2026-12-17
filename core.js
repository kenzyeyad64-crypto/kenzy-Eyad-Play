/* Core: storage, settings, language, audio, progress. Shared through window.KZ */
(function () {
'use strict';
const KZ = window.KZ = window.KZ || {};
const $ = KZ.$ = s => document.querySelector(s);
KZ.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
KZ.lerp = (a, b, t) => a + (b - a) * t;
KZ.rnd = (a, b) => a + Math.random() * (b - a);
KZ.rndInt = (a, b) => Math.floor(KZ.rnd(a, b + 1));
KZ.pick = a => a[(Math.random() * a.length) | 0];
KZ.fmt = n => Number(n).toLocaleString('en-US');
KZ.hooks = { lang: [], cfg: [] };

KZ.store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};

/* ---------- settings (defaults from config.js, overridden by the control panel) ---------- */
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
function merge(a, b) {
  const r = Object.assign({}, a);
  for (const k in b) r[k] = isObj(a[k]) && isObj(b[k]) ? merge(a[k], b[k]) : b[k];
  return r;
}
KZ.clone = o => JSON.parse(JSON.stringify(o));
KZ.defaults = KZ.clone(window.KZ_DEFAULTS);
KZ.loadCfg = function () {
  const s = KZ.store.get('kz_cfg', null);
  let c = KZ.defaults;
  if (isObj(s)) {
    if (s.ver !== KZ.defaults.ver) { delete s.chars; s.ver = KZ.defaults.ver; }   /* old saved characters used the flat pictures */
    c = merge(KZ.defaults, s);
    if (!Array.isArray(c.chars) || !c.chars.length) c.chars = KZ.defaults.chars;
  }
  return KZ.clone(c);
};
KZ.cfg = KZ.loadCfg();
KZ.applyLevels = function () { const l = KZ.cfg.levels; KZ.LEVELS = (Array.isArray(l) && l.length) ? l : KZ.DEFAULT_LEVELS; };
KZ.applyLevels();
KZ.saveCfg = () => KZ.store.set('kz_cfg', KZ.cfg);

/* ---------- player state ---------- */
KZ.S = {
  char: KZ.store.get('kz_char', 'kenzy'),
  party: KZ.store.get('kz_party', 'both'),
  mode: KZ.store.get('kz_mode', 'easy'),
  vehicle: KZ.store.get('kz_veh', 'foot'),
  world: KZ.store.get('kz_world', 'desert'),
  muted: KZ.store.get('kz_muted', false),
  seen: KZ.store.get('kz_seen', false),
  trickSeen: KZ.store.get('kz_trick', false),
  best: Object.assign({ easy: 0, normal: 0, hard: 0, fun: 0 }, KZ.store.get('kz_best', {}))
};
KZ.prog = Object.assign({ unlocked: 1, stars: [] }, KZ.store.get('kz_prog', {}));
KZ.saveProg = () => KZ.store.set('kz_prog', KZ.prog);
KZ.totalStars = () => KZ.prog.stars.reduce((a, b) => a + (b || 0), 0);
KZ.charById = id => KZ.cfg.chars.find(c => c.id === id);
KZ.fixSel = function () {
  const S = KZ.S;
  if (!KZ.charById(S.char)) S.char = KZ.cfg.chars[0].id;
  if (['easy', 'normal', 'hard', 'fun'].indexOf(S.mode) < 0) S.mode = 'easy';
  if (!KZ.VEHICLES[S.vehicle]) S.vehicle = 'foot';
  if (!KZ.WORLDS[S.world]) S.world = 'desert';
};
KZ.fixSel();

/* ---------- language ---------- */
KZ.lang = () => (KZ.cfg.lang === 'en' ? 'en' : 'ar');
KZ.t = function (k, vars) {
  const d = window.KZ_I18N, L = KZ.lang();
  let s = (d[L] && d[L][k] !== undefined) ? d[L][k] : (d.ar[k] !== undefined ? d.ar[k] : k);
  if (vars && typeof s === 'string') for (const v in vars) s = s.replace('{' + v + '}', vars[v]);
  return s;
};
KZ.name = c => (KZ.lang() === 'ar' ? c.ar : c.en) || c.ar || c.en || '';
KZ.applyLang = function () {
  const L = KZ.lang(), rtl = L === 'ar';
  document.documentElement.lang = L;
  document.documentElement.dir = rtl ? 'rtl' : 'ltr';
  const app = $('#app'); app.dir = rtl ? 'rtl' : 'ltr'; app.lang = L;
  document.querySelectorAll('[data-i]').forEach(e => { e.textContent = KZ.t(e.dataset.i); });
  const title = L === 'ar' ? KZ.cfg.titleAr : KZ.cfg.titleEn;
  const h = $('#title'); if (h) h.textContent = title;
  document.title = title;
  $('#bLang').textContent = KZ.t('langBtn');
  $('#nogl').textContent = KZ.t('nogl');
  KZ.hooks.lang.forEach(f => f());
};

/* ---------- toast ---------- */
let toastT = 0;
KZ.toast = function (txt) {
  const el = $('#toast'); el.textContent = txt; el.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 1800);
};
KZ.vibrate = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

/* ---------- audio (all synthesized, no files, works offline) ---------- */
let ac = null, master = null, eng = null;
function vol() { return 0.65 * KZ.clamp(Number(KZ.cfg.game.volume), 0, 1); }
KZ.setVolume = () => { if (master) master.gain.value = vol(); };
KZ.ensureAudio = function () {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = vol(); master.connect(ac.destination);
  } catch (e) { ac = null; }
};
function tone(f, d, type, v, f2, delay) {
  if (!ac || KZ.S.muted) return;
  const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v || .15, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + d + .03);
}
function noise(d, v) {
  if (!ac || KZ.S.muted) return;
  const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = v; s.connect(g); g.connect(master); s.start();
}
/* a "voice": a pitch slide through a band-pass filter, with wobble (vibrato). Used for the funny animal sounds. */
function voice(f0, f1, dur, v, o) {
  if (!ac || KZ.S.muted) return; o = o || {};
  const t = ac.currentTime + (o.delay || 0), osc = ac.createOscillator(), g = ac.createGain(), bp = ac.createBiquadFilter();
  osc.type = o.type || 'sawtooth'; osc.frequency.setValueAtTime(f0, t); osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  bp.type = 'bandpass'; bp.frequency.value = o.bp || 1200; bp.Q.value = o.q || 2.5;
  if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vibHz || 22; lg.gain.value = o.vib; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + .05); }
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime((v || .1) * (o.k || 1), t + .015); g.gain.setValueAtTime((v || .1) * (o.k || 1), t + dur * .7); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  osc.connect(bp); bp.connect(g); g.connect(master); osc.start(t); osc.stop(t + dur + .05);
}
KZ.voice = voice;
KZ.sfx = {
  coin(n) { if (KZ.music && KZ.music.coin(n)) return; const k = Math.pow(1.0595, 2 * Math.min(n || 0, 8)); tone(988 * k, .09, 'square', .06); tone(1319 * k, .16, 'square', .06, 0, .07); },
  land() { tone(170, .12, 'sine', .14, 70); noise(.05, .06); voice(300, 180, .09, .05, { type: 'sine', bp: 500 }); },
  whoosh() { noise(.14, .05); tone(300, .14, 'sine', .03, 700); },
  ach() { [659, 784, 988, 1319, 1568].forEach((f, i) => tone(f, .22, 'triangle', .12, 0, i * .08)); tone(1976, .5, 'sine', .08, 0, .45); },
  voice(base) { const b = base || 420; tone(b, .08, 'triangle', .09, b * 1.25); tone(b * 1.2, .1, 'triangle', .09, b * .95, .09); },
  call(base) { const b = base || 420; tone(b, .16, 'triangle', .1, b * 1.6); tone(b * 1.6, .22, 'triangle', .1, b * 1.3, .14); },
  gem() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, .16, 'triangle', .12, 0, i * .06)); },
  jump() { voice(260, 760, .22, .12, { type: 'triangle', bp: 900, vib: 40, vibHz: 18 }); },
  slide() { voice(1500, 300, .38, .07, { type: 'sine', bp: 1200, q: 1 }); },
  move() { tone(520, .06, 'sine', .05, 380); },
  hit() { tone(240, .2, 'sine', .22, 70); noise(.07, .12); [1318, 1760, 1480].forEach((f, i) => tone(f, .1, 'triangle', .07, f * .9, .14 + i * .08)); },
  yelp() { voice(900, 1500, .12, .12, { type: 'triangle', bp: 1400 }); voice(1500, 600, .22, .12, { type: 'triangle', bp: 1100, delay: .11 }); },
  power() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .14, 'triangle', .11, 0, i * .05)); },
  over() { [[392, 360], [370, 340], [349, 320], [330, 200]].forEach((f, i) => voice(f[0], f[1], i === 3 ? .8 : .3, .13, { type: 'sawtooth', bp: 700, q: 1.5, vib: i === 3 ? 14 : 4, vibHz: 6, delay: i * .36 })); },
  win() { [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => voice(f, f * 1.01, i === 7 ? .5 : .13, .1, { type: 'sawtooth', bp: 1500, q: 1.2, vib: 6, vibHz: 28, delay: i * .12 })); },
  count() { tone(660, .12, 'sine', .12); },
  go() { tone(990, .4, 'triangle', .15); },
  click() { tone(700, .05, 'sine', .08); },
  emote() { tone(600, .1, 'sine', .08, 900); tone(900, .12, 'sine', .08, 1200, .08); },
  bark() {                                   /* three kinds of dog voice so it never gets boring */
    const k = (Math.random() * 3) | 0;
    if (k === 0) [0, .22].forEach(d => { tone(560, .14, 'sawtooth', .34, 240, d); tone(280, .16, 'square', .2, 120, d); noise(.06, .14); });
    else if (k === 1) { tone(330, .3, 'sawtooth', .38, 130); tone(165, .32, 'square', .24, 80); noise(.1, .16); }
    else [0, .13, .26].forEach(d => { tone(900, .09, 'sawtooth', .26, 520, d); tone(450, .1, 'square', .14, 260, d); });
  },
  growl() { tone(95, .5, 'sawtooth', .22, 70); tone(110, .5, 'square', .1, 80, .05); noise(.4, .05); },
  cluck(p, k) { p = p || 1; k = k || 1; [0, .1, .2].forEach((d, i) => voice(700 * p - i * 40, 520 * p, .07, .09, { type: 'square', bp: 1500, q: 3, delay: d, k })); voice(520 * p, 300 * p, .4, .1, { type: 'sawtooth', bp: 1100, q: 3, vib: 90, vibHz: 24, delay: .34, k }); },
  quack(p, k) {
    p = p || 1; k = k || 1;
    if (Math.random() < .22) { voice(1500 * p, 2600 * p, .12, .09, { type: 'sine', bp: 2200, q: 4, k }); voice(2600 * p, 1700 * p, .1, .08, { type: 'sine', bp: 2200, q: 4, delay: .1, k }); return; }
    voice(640 * p, 420 * p, .13, .12, { type: 'sawtooth', bp: 1300, q: 4, vib: 60, vibHz: 30, k }); voice(540 * p, 330 * p, .2, .12, { type: 'sawtooth', bp: 1100, q: 4, vib: 50, vibHz: 26, delay: .15, k });
  },
  boing() { voice(160, 700, .5, .16, { type: 'sine', bp: 700, q: 1, vib: 90, vibHz: 14 }); voice(320, 1000, .4, .07, { type: 'triangle', bp: 1200, q: 1, vib: 60, vibHz: 16, delay: .03 }); },
  gift() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .16, 'triangle', .12, 0, i * .05)); [2093, 2637, 3136].forEach((f, i) => tone(f, .14, 'sine', .05, 0, .3 + i * .06)); },
  zap() { tone(140, .26, 'square', .12, 900); tone(900, .2, 'triangle', .08, 1500, .12); noise(.08, .08); },
  flip() { tone(380, .3, 'triangle', .14, 1250); tone(1250, .22, 'sine', .07, 800, .22); },
  cheer() { noise(.7, .07); [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'triangle', .1, 0, i * .07)); },
  boost() { noise(.45, .1); tone(180, .55, 'sawtooth', .12, 1000); tone(360, .45, 'triangle', .08, 1500, .05); },
  hooray() { tone(900, .16, 'sine', .1, 1500); tone(1200, .22, 'sine', .1, 1900, .14); },
  honk() { voice(330, 300, .2, .1, { type: 'square', bp: 900 }); voice(415, 380, .2, .08, { type: 'square', bp: 900, delay: .06 }); voice(520, 640, .16, .08, { type: 'square', bp: 1100, delay: .24 }); }
};
/* engine hum for car / motorbike */
KZ.tone = tone; KZ.noise = noise; KZ.ac = () => ac; KZ.master = () => master;
KZ.engine = function (on, kind, speed) {
  if (!ac) return;
  if (!on || KZ.S.muted) {
    if (eng) { try { eng.o.stop(); } catch (e) {} eng = null; }
    return;
  }
  if (!eng) {
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = .035;
    o.connect(f); f.connect(g); g.connect(master); o.start(); eng = { o, g };
  }
  const base = ({ bike: 95, scooter: 135, jeep: 50 })[kind] || 62, k = ({ bike: 4.2, scooter: 3.4 })[kind] || 3;
  eng.o.frequency.setTargetAtTime(base + speed * k, ac.currentTime, .1);
};
/* gentle looping melody while playing */
const SCALE = [293.66, 311.13, 369.99, 392, 440, 466.16, 523.25, 587.33];
let mStep = 0, mIdx = 3;
setInterval(() => {
  if (!ac || KZ.S.muted || !KZ.musicOn || KZ.customMusic) return;
  mStep++;
  if (mStep % 8 === 0) tone(73.42, .55, 'triangle', .12);
  if (mStep % 8 === 4) tone(110, .4, 'triangle', .07);
  if (Math.random() < .75) { mIdx = KZ.clamp(mIdx + KZ.pick([-2, -1, -1, 0, 1, 1, 2]), 0, SCALE.length - 1); tone(SCALE[mIdx], .28, 'triangle', .06); }
}, 230);
KZ.musicOn = false;
})();
