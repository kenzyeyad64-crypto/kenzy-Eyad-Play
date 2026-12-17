/* Daily missions + achievements. Progress is stored on this device. */
(function () {
'use strict';
const KZ = window.KZ, $ = KZ.$, store = KZ.store;
const DEF_STATS = { coins: 0, gems: 0, dist: 0, runs: 0, jumps: 0, slides: 0, hits: 0, powers: 0, dance: 0, car: 0, bike: 0, worlds: {} };
let stats = Object.assign({}, DEF_STATS, store.get('kz_stats', {}));
let ach = store.get('kz_ach', {});
let daily = store.get('kz_daily', { day: '', p: {}, done: {}, ids: [] });

/* name templates use {n} for the target */
const POOL = [
  { id: 'coins', key: 'coins', t: [60, 120, 200], ar: 'اجمع {n} كنز', en: 'Collect {n} treasures' },
  { id: 'gems', key: 'gems', t: [2, 3, 5], ar: 'اجمع {n} جواهر', en: 'Collect {n} gems' },
  { id: 'jumps', key: 'jumps', t: [20, 30, 45], ar: 'اقفز {n} مرة', en: 'Jump {n} times' },
  { id: 'slides', key: 'slides', t: [10, 15, 25], ar: 'انزلق {n} مرة', en: 'Slide {n} times' },
  { id: 'runs', key: 'runs', t: [3, 4, 5], ar: 'العب {n} جولات', en: 'Play {n} runs' },
  { id: 'dist', key: 'dist', t: [1200, 2000, 3000], ar: 'اجرِ {n} متر', en: 'Run {n} meters' },
  { id: 'wins', key: 'wins', t: [1, 1, 2], ar: 'أوصل {n} بيت', en: 'Reach {n} house(es)' },
  { id: 'powers', key: 'powers', t: [2, 3, 4], ar: 'التقط {n} قدرات', en: 'Pick up {n} power-ups' }
];
const ACH = [
  { id: 'run1', ar: 'أول انطلاقة', en: 'First run', s: 'runs', n: 1 },
  { id: 'coins100', ar: 'جامع الكنوز', en: 'Treasure collector', s: 'coins', n: 100 },
  { id: 'coins500', ar: 'صائد الذهب', en: 'Gold hunter', s: 'coins', n: 500 },
  { id: 'coins2000', ar: 'ملك الكنوز', en: 'Treasure king', s: 'coins', n: 2000 },
  { id: 'gems10', ar: 'عاشق الجواهر', en: 'Gem lover', s: 'gems', n: 10 },
  { id: 'dist1k', ar: 'ألف متر', en: 'One thousand meters', s: 'dist', n: 1000 },
  { id: 'dist10k', ar: 'عدّاء ماهر', en: 'Great runner', s: 'dist', n: 10000 },
  { id: 'house1', ar: 'وصلنا البيت الأول', en: 'First house reached', s: 'houses', n: 1 },
  { id: 'house6', ar: 'نصف الطريق', en: 'Halfway home', s: 'houses', n: 6 },
  { id: 'house12', ar: 'كل البيوت', en: 'Every house', s: 'houses', n: 12 },
  { id: 'stars18', ar: 'نجوم كثيرة', en: 'Lots of stars', s: 'starsTotal', n: 18 },
  { id: 'stars36', ar: 'ثلاث نجوم في كل بيت', en: 'Three stars everywhere', s: 'starsTotal', n: 36 },
  { id: 'car', ar: 'سائق السيارة', en: 'Car driver', s: 'car', n: 1 },
  { id: 'bike', ar: 'راكب الموتوسيكل', en: 'Biker', s: 'bike', n: 1 },
  { id: 'dance', ar: 'راقص ماهر', en: 'Great dancer', s: 'dance', n: 10 },
  { id: 'worlds6', ar: 'رحّالة العوالم', en: 'World traveler', s: 'worldsN', n: 6 }
];
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function seedPick(day) {
  let h = 0; for (let i = 0; i < day.length; i++) h = (h * 31 + day.charCodeAt(i)) >>> 0;
  const ids = POOL.map((_, i) => i), out = [];
  while (out.length < 3) { h = (h * 1664525 + 1013904223) >>> 0; out.push(ids.splice(h % ids.length, 1)[0]); }
  return out.map((i, k) => ({ i, lv: (h >>> (k * 3)) % 3 }));
}
function ensureDay() {
  const d = today();
  if (daily.day !== d) { daily = { day: d, p: {}, done: {}, ids: seedPick(d) }; store.set('kz_daily', daily); }
}
const val = s => s === 'houses' ? KZ.prog.stars.filter(Boolean).length : s === 'starsTotal' ? KZ.totalStars() : s === 'worldsN' ? Object.keys(stats.worlds || {}).length : (stats[s] || 0);
const dailyList = () => { ensureDay(); return daily.ids.map(x => { const q = POOL[x.i]; return { id: q.id, key: q.key, n: q.t[x.lv], ar: q.ar, en: q.en }; }); };
KZ.quest = { dailyList, ACH };
KZ.medals = () => Object.keys(ach).length + Object.keys(daily.done || {}).length;

let dirty = false, saveT = 0;
function save() { store.set('kz_stats', stats); store.set('kz_ach', ach); store.set('kz_daily', daily); }
function bump(key, n) { ensureDay(); daily.p[key] = (daily.p[key] || 0) + n; }
function check() {
  dirty = false; ensureDay();
  dailyList().forEach(q => { if (!daily.done[q.id] && (daily.p[q.key] || 0) >= q.n) { daily.done[q.id] = true; reward(KZ.t('mission.done') + ' ', (KZ.lang() === 'ar' ? q.ar : q.en).replace('{n}', q.n)); } });
  ACH.forEach(a => { if (!ach[a.id] && val(a.s) >= a.n) { ach[a.id] = Date.now(); reward(KZ.t('ach.new') + ' ', KZ.lang() === 'ar' ? a.ar : a.en); } });
  save();
}
function reward(pre, name) {
  KZ.sfx.ach(); if (KZ.music) { KZ.music.duck(true); setTimeout(() => KZ.music.duck(false), 1800); }
  KZ.toast(pre + name); KZ.vibrate(40);
}
KZ.quest.event = function (e, v) {
  if (e === 'coin') { stats.coins += v; bump('coins', v); }
  else if (e === 'gem') { stats.gems++; bump('gems', 1); }
  else if (e === 'jump') { stats.jumps++; bump('jumps', 1); }
  else if (e === 'slide') { stats.slides++; bump('slides', 1); }
  else if (e === 'hit') stats.hits++;
  else if (e === 'power') { stats.powers++; bump('powers', 1); }
  else if (e === 'dance') stats.dance++;
  else if (e === 'run') {                                 /* v: {dist, vehicle, world, won} */
    stats.runs++; stats.dist += Math.floor(v.dist); bump('runs', 1); bump('dist', Math.floor(v.dist));
    if (v.vehicle === 'car' || v.vehicle === 'jeep') stats.car++; if (v.vehicle === 'bike' || v.vehicle === 'scooter') stats.bike++;
    if (v.kind === 'endless') { stats.worlds = stats.worlds || {}; stats.worlds[v.world] = 1; }
    if (v.won) bump('wins', 1);
  } else return;
  dirty = true; clearTimeout(saveT); saveT = setTimeout(check, 350);
};
KZ.quest.reset = function () { stats = Object.assign({}, DEF_STATS, { worlds: {} }); ach = {}; daily = { day: '', p: {}, done: {}, ids: [] }; save(); };

/* ---------- screen ---------- */
KZ.quest.render = function () {
  ensureDay(); const L = KZ.lang(), body = $('#qBody'); $('#qMedals').textContent = KZ.medals();
  let h = '<h3 class="qh">' + KZ.t('dailyTitle') + '</h3>';
  dailyList().forEach(q => {
    const p = Math.min(q.n, daily.p[q.key] || 0), done = !!daily.done[q.id], name = (L === 'ar' ? q.ar : q.en).replace('{n}', KZ.fmt(q.n));
    h += '<div class="qcard' + (done ? ' done' : '') + '"><div class="qrow"><b>' + name + '</b><span>' + (done ? '✓' : KZ.fmt(p) + '/' + KZ.fmt(q.n)) + '</span></div><div class="qbar"><i style="width:' + (p / q.n * 100) + '%"></i></div></div>';
  });
  h += '<h3 class="qh">' + KZ.t('achTitle') + '</h3><div class="agrid">';
  ACH.forEach(a => {
    const got = !!ach[a.id], p = Math.min(a.n, val(a.s));
    h += '<div class="acard' + (got ? ' got' : '') + '"><div class="medal">' + (got ? KZ.ICON.star : KZ.ICON.lock) + '</div><b>' + (L === 'ar' ? a.ar : a.en) + '</b><small>' + (got ? '✓' : KZ.fmt(p) + '/' + KZ.fmt(a.n)) + '</small></div>';
  });
  body.innerHTML = h + '</div>';
};
})();
