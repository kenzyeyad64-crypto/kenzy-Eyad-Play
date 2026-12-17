/* Control panel: every setting, characters with real photos, ads, PIN, data tools */
(function () {
'use strict';
const KZ = window.KZ, $ = KZ.$, t = KZ.t;
if (KZ.noGL) return;
let draft = null, confirmKey = '', confirmT = 0, pending = null;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getP = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const setP = (o, p, v) => { const ks = p.split('.'), last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; };

/* ---------- html helpers ---------- */
const field = (l, inner) => '<label class="field"><span>' + l + '</span>' + inner + '</label>';
const txt = p => '<input type="text" data-p="' + p + '" value="' + esc(getP(draft, p)) + '" autocomplete="off">';
const num = (p, a, b, s) => '<input type="number" data-p="' + p + '" value="' + esc(getP(draft, p)) + '" min="' + a + '" max="' + b + '" step="' + (s || 1) + '" inputmode="decimal">';
const rng = (p, a, b, s) => '<input type="range" data-p="' + p + '" value="' + esc(getP(draft, p) || 0) + '" min="' + a + '" max="' + b + '" step="' + s + '">';
const col = p => '<input type="color" data-p="' + p + '" value="' + esc(getP(draft, p) || '#888888') + '">';
const tog = (p, l) => '<label class="tog"><span>' + l + '</span><input type="checkbox" data-p="' + p + '"' + (getP(draft, p) ? ' checked' : '') + '></label>';
const sel = (p, opts) => '<select data-p="' + p + '">' + opts.map(o => '<option value="' + esc(o[0]) + '"' + (String(getP(draft, p)) === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
const btn = (act, label, cls, k) => '<button type="button" class="btn small ' + (cls || '') + '" data-act="' + act + '"' + (k !== undefined ? ' data-k="' + k + '"' : '') + '>' + label + '</button>';

const SLOT_H = { idle: 2.4, back: 2.3, jump: 1.8, slide: 1.35 };
function slotSrc(c, key) { return key === 'face' ? c.face : (c.frames && c.frames[key] && c.frames[key].src); }
function slots(c, i) {
  let h = '<p class="note">' + t('s.slotsNote') + '</p><div class="slots">';
  ['face', 'idle', 'back', 'jump', 'slide'].forEach(k => {
    const src = slotSrc(c, k);
    h += '<div class="slot"><img alt="" ' + (src ? 'src="' + esc(src) + '"' : '') + '><small>' + t('s.slot' + k.charAt(0).toUpperCase() + k.slice(1)) + '</small><div class="row">' +
      btn('slot', '&#8593;', '', i + ':' + k) + (src ? btn('clearslot', '&#215;', 'alt', i + ':' + k) : '') + '</div></div>';
  });
  return h + '</div>';
}
function charCard(c, i) {
  const photo = c.photo && c.photo.src;
  return '<div class="card inner">' +
    '<div class="photo-ed"><canvas id="pv' + i + '" width="192" height="192"></canvas><div class="row">' + field(t('s.nameAr'), txt('chars.' + i + '.ar')) + field(t('s.nameEn'), txt('chars.' + i + '.en')) + '</div></div>' +
    '<div class="row">' + field(t('s.top'), col('chars.' + i + '.color')) + field(t('s.pants'), col('chars.' + i + '.pants')) + field(t('s.hair'), col('chars.' + i + '.hair')) + field(t('s.skin'), col('chars.' + i + '.skin')) + '</div>' +
    '<div class="row">' + field(t('s.look'), sel('chars.' + i + '.kind', [['girl', t('s.girl')], ['boy', t('s.boy')]])) +
      field(t('s.style'), sel('chars.' + i + '.style', [['body', t('s.styleBody')], ['sprite', t('s.styleSprite')]])) + '</div>' +
    (c.style === 'sprite' ? slots(c, i) + field(t('s.size') + ': ' + (c.size || 1), rng('chars.' + i + '.size', .6, 1.5, .05)) :
      '<div class="row">' + btn('photo', t('s.upload'), '', i) + (photo ? btn('rmphoto', t('s.removePhoto'), 'alt', i) : '') + '<input type="file" accept="image/*" hidden id="pf' + i + '" data-k="' + i + '"></div>' +
      (photo ? field(t('s.zoom'), rng('chars.' + i + '.photo.zoom', 1, 4, .05)) + field(t('s.ox'), rng('chars.' + i + '.photo.ox', -1, 1, .05)) + field(t('s.oy'), rng('chars.' + i + '.photo.oy', -1, 1, .05)) : '')) +
    (draft.chars.length > 1 ? btn('delchar', t('s.delChar'), 'danger', i) : '') + '</div>';
}
function render() {
  const d = draft, body = $('#setBody'), keep = body.scrollTop; let h = '<p class="note mgr">' + t('managerNote') + '</p><input type="file" accept="image/*" hidden id="anyf">';
  h += '<section class="card"><h3>' + t('s.general') + '</h3><div class="row">' +
    field(t('s.lang'), sel('lang', [['ar', 'العربية'], ['en', 'English']])) + '</div><div class="row">' +
    field(t('s.titleAr'), txt('titleAr')) + field(t('s.titleEn'), txt('titleEn')) + '</div>' +
    field(t('s.speed') + ': ' + d.game.speed, rng('game.speed', .7, 1.5, .05)) + field(t('s.volume') + ': ' + d.game.volume, rng('game.volume', 0, 1, .05)) +
    '<div class="row">' + field(t('s.heartsEasy'), num('game.heartsEasy', 1, 9)) + field(t('s.heartsHard'), num('game.heartsHard', 1, 9)) + '</div></section>';
  h += '<section class="card"><h3>' + t('s.chars') + '</h3><p class="note">' + t('s.charsNote') + '</p>' + d.chars.map(charCard).join('') +
    btn('addchar', t('s.addChar')) +
    field(t('s.companion'), sel('companion', [['auto', t('s.auto')], ['none', t('s.none')]].concat(d.chars.map(c => [c.id, KZ.name(c)])))) + '</section>';
  h += '<section class="card"><h3>' + t('s.signs') + '</h3><p class="note">' + t('s.signsNote') + '</p>' + tog('signs.enabled', t('s.signsOn')) +
    field(t('s.signEvery'), sel('signs.every', [['2', t('s.many')], ['4', t('s.medium')], ['7', t('s.few')]])) +
    d.signs.items.map((it, j) => '<div class="card inner"><div class="signrow"><img class="signthumb" alt="" src="' + esc(it.image) + '"><div class="signf">' +
      field(t('s.caption') + ' (AR)', txt('signs.items.' + j + '.ar')) + field(t('s.caption') + ' (EN)', txt('signs.items.' + j + '.en')) + '</div></div>' +
      tog('signs.items.' + j + '.on', t('s.signOn')) + '<div class="row">' + btn('signimg', t('s.replaceImg'), 'alt', j) + btn('delsign', t('s.clear'), 'danger', j) + '</div></div>').join('') +
    btn('addsign', t('s.addSign')) + '</section>';
  d.flag = Object.assign({ enabled: true, code: 'EG', image: '' }, d.flag);
  h += '<section class="card"><h3>' + t('s.flag') + '</h3><p class="note">' + t('s.flagNote') + '</p>' + tog('flag.enabled', t('s.flagOn')) +
    field(t('s.flagCountry'), sel('flag.code', KZ.FLAGS.map(f => [f[0], KZ.lang() === 'ar' ? f[1] : f[2]]))) +
    (d.flag.image ? '<img class="flagprev" alt="" src="' + esc(d.flag.image) + '">' : '') +
    '<div class="row">' + btn('flagimg', t('s.flagUpload'), 'alt') + (d.flag.image ? btn('flagclear', t('s.flagClear'), 'danger') : '') + '</div></section>';
  const LV = d.levels.length ? d.levels : KZ.DEFAULT_LEVELS, wopts = KZ.WORLD_ORDER.map(w => [w, KZ.WORLDS[w][KZ.lang()]]), sopts = ['classic', 'cabin', 'dome', 'castle', 'mushroom', 'tree'].map(x => [x, t('s.shape.' + x)]);
  const lvF = (j, k, inner) => inner.replace('data-p="levels.' + j + '.' + k + '"', 'data-p="levels.' + j + '.' + k + '"');
  h += '<section class="card"><h3>' + t('s.levels') + '</h3><p class="note">' + t('s.levelsNote') + '</p>' + LV.map((L, j) => {
    const g = (k, v) => ' data-p="levels.' + j + '.' + k + '"';
    return '<div class="card inner"><b>' + (j + 1) + '</b><div class="row">' +
      field(t('s.nameAr'), '<input type="text"' + g('ar') + ' value="' + esc(L.ar) + '">') + field(t('s.nameEn'), '<input type="text"' + g('en') + ' value="' + esc(L.en) + '">') + '</div><div class="row">' +
      field(t('s.world'), '<select' + g('world') + '>' + wopts.map(o => '<option value="' + o[0] + '"' + (L.world === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>') +
      field(t('s.goal'), '<input type="number"' + g('goal') + ' value="' + (L.goal || KZ.levelGoalDefault(j)) + '" min="150" max="5000" step="10">') +
      field(t('s.shape'), '<select' + g('shape') + '>' + sopts.map(o => '<option value="' + o[0] + '"' + (L.shape === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>') + '</div><div class="row">' +
      field(t('s.wall'), '<input type="color"' + g('wall') + ' value="' + L.wall + '">') + field(t('s.roof'), '<input type="color"' + g('roof') + ' value="' + L.roof + '">') + field(t('s.door'), '<input type="color"' + g('door') + ' value="' + L.door + '">') + '</div></div>';
  }).join('') + '<div class="row">' + btn('addlevel', t('s.addLevel')) + btn('dellevel', t('s.delLevel'), 'danger') + btn('deflevels', t('s.defLevels'), 'alt') + '</div></section>';
  const A = d.ads;
  h += '<section class="card"><h3>' + t('s.ads') + '</h3><p class="note">' + t('s.adsNote') + '</p>' + tog('ads.enabled', t('s.adsOn')) +
    field(t('s.provider'), sel('ads.provider', [['house', t('s.house')], ['admob', t('s.admob')]])) + tog('ads.banner', t('s.banner')) + tog('ads.rewarded', t('s.rewarded')) +
    field(t('s.inter'), num('ads.interstitialEvery', 0, 20)) + '<div class="row">' + btn('adupload', t('s.adUpload')) + (A.houseImage ? btn('adremove', t('s.adRemove'), 'alt') : '') +
    '<input type="file" accept="image/*" hidden id="adf"></div>' + (A.houseImage ? '<img src="' + A.houseImage + '" alt="" style="max-width:100%;max-height:120px;border-radius:12px;object-fit:contain">' : '') +
    field(t('s.adLink'), txt('ads.houseLink')) + tog('ads.admob.testing', t('s.testing')) +
    field(t('s.idBanner'), txt('ads.admob.banner')) + field(t('s.idInter'), txt('ads.admob.interstitial')) + field(t('s.idReward'), txt('ads.admob.rewarded')) + '</section>';
  h += '<section class="card"><h3>' + t('s.security') + '</h3>' + field(t('s.pin'), '<input type="text" inputmode="numeric" maxlength="8" data-p="pin" value="' + esc(d.pin) + '" autocomplete="off">') + '<p class="note">' + t('s.pinNote') + '</p></section>';
  h += '<section class="card"><h3>' + t('s.data') + '</h3><div class="row">' + btn('export', t('s.export')) + btn('import', t('s.import'), 'alt') + '<input type="file" accept="application/json,.json" hidden id="impf"></div>' +
    '<div class="row">' + btn('unlockAll', t('s.unlockAll'), 'alt') + btn('resetProgress', t('s.resetProgress'), 'danger') + btn('resetScores', t('s.resetScores'), 'danger') + btn('resetQuests', t('s.resetQuests'), 'danger') + btn('resetAll', t('s.resetAll'), 'danger') + '</div></section>';
  body.innerHTML = h; body.scrollTop = keep; draft.chars.forEach((_, i) => preview(i));
}

/* ---------- photos ---------- */
function preview(i) {
  const cv = $('#pv' + i), c = draft.chars[i]; if (!cv) return; const x = cv.getContext('2d'), S = cv.width;
  x.clearRect(0, 0, S, S); x.save(); x.beginPath(); x.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); x.clip(); x.fillStyle = c.color; x.fillRect(0, 0, S, S);
  const psrc = c.face || (c.style === 'sprite' && c.frames && c.frames.idle && c.frames.idle.src) || (c.photo && c.photo.src);
  if (psrc) {
    KZ.getImg(psrc).then(img => {
      x.save(); x.beginPath(); x.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); x.clip(); x.fillStyle = c.color; x.fillRect(0, 0, S, S);
      if (c.face) x.drawImage(KZ.faceCanvas(img, 1, 0, 0, S), 0, 0);
      else if (c.style === 'sprite') { const r = Math.min(S / img.width, S / img.height); x.drawImage(img, (S - img.width * r) / 2, (S - img.height * r) / 2, img.width * r, img.height * r); }
      else x.drawImage(KZ.faceCanvas(img, c.photo.zoom, c.photo.ox, c.photo.oy, S), 0, 0);
      x.restore();
    }).catch(() => {});
  } else { x.fillStyle = '#fff'; x.font = '90px Lalezar, Cairo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((KZ.name(c) || '?').charAt(0), S / 2, S / 2 + 6); }
  x.restore();
}
function readSign(file) {          /* billboards are exactly 1200x512 (ratio 2.34:1): crop any picture to fill it */
  return new Promise((res, rej) => {
    const fr = new FileReader(); fr.onerror = rej;
    fr.onload = () => { const im = new Image(); im.onerror = rej; im.onload = () => {
      const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 512; const x = cv.getContext('2d');
      const k = Math.max(1200 / im.width, 512 / im.height), w = im.width * k, h = im.height * k; x.fillStyle = '#fff'; x.fillRect(0, 0, 1200, 512); x.drawImage(im, (1200 - w) / 2, (512 - h) / 2, w, h);
      res(cv.toDataURL('image/jpeg', .84)); }; im.src = fr.result; };
    fr.readAsDataURL(file);
  });
}
function readImage(file, max, png) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onerror = rej;
    fr.onload = () => { const im = new Image(); im.onerror = rej; im.onload = () => {
      const r = Math.min(1, max / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * r)), h = Math.max(1, Math.round(im.height * r));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
      if (!png) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); } x.drawImage(im, 0, 0, w, h);
      res(cv.toDataURL(png ? 'image/webp' : 'image/jpeg', .86)); }; im.src = fr.result; };
    fr.readAsDataURL(file);
  });
}

/* ---------- events ---------- */
function onField(e) {
  const el = e.target, p = el.dataset && el.dataset.p; if (!p) return;
  if (/^levels\./.test(p) && !draft.levels.length) draft.levels = KZ.clone(KZ.DEFAULT_LEVELS);
  let v = el.type === 'checkbox' ? el.checked : (el.type === 'number' || el.type === 'range') ? parseFloat(el.value) : el.value;
  if ((el.type === 'number' || el.type === 'range') && isNaN(v)) return;
  setP(draft, p, v);
  const m = p.match(/^chars\.(\d+)\.(.+)$/);
  if (m) { preview(+m[1]); if (m[2] === 'style' || m[2] === 'kind') render(); }
  if (p === 'signs.every') draft.signs.every = parseInt(v, 10) || 4;
  if (/\.size$/.test(p) || p === 'game.speed' || p === 'game.volume') { const sp = el.parentElement.querySelector('span'); if (sp) sp.textContent = sp.textContent.replace(/:.*$/, ': ' + v); }
}
async function onFile(e) {
  const el = e.target, f = el.files && el.files[0]; if (!f) return; el.value = '';
  try {
    if (el.id === 'impf') return importFile(f);
    if (el.id === 'anyf' && pending) {
      const T = pending; pending = null;
      if (T.type === 'slot') { const c = draft.chars[T.i]; if (T.key === 'face') c.face = await readImage(f, 384, false);
        else { c.frames = c.frames || {}; const src = await readImage(f, 440, true); c.frames[T.key] = { src, h: SLOT_H[T.key] };
          if (T.key === 'idle') ['back', 'jump', 'slide'].forEach(k => { if (!c.frames[k]) c.frames[k] = { src, h: SLOT_H[k] }; }); } return render(); }
      if (T.type === 'flag') { draft.flag = Object.assign({ enabled: true, code: 'EG' }, draft.flag, { image: await readImage(f, 600, false) }); return render(); }
      if (T.type === 'sign') { const src = await readSign(f); if (T.j == null) draft.signs.items.push({ id: 's' + Date.now().toString(36), image: src, ar: '', en: '', on: true }); else draft.signs.items[T.j].image = src; return render(); }
    }
    if (el.id === 'adf') { draft.ads.houseImage = await readImage(f, 1024, false); return render(); }
    const i = +el.dataset.k, c = draft.chars[i], sprite = c.style === 'sprite';
    c.photo = { src: await readImage(f, 512, sprite), zoom: 1, ox: 0, oy: 0 }; render();
  } catch (err) { KZ.toast(t('s.photoFail')); }
}
function needConfirm(key, btnEl) {
  if (confirmKey === key) { clearTimeout(confirmT); confirmKey = ''; return true; }
  confirmKey = key; const old = btnEl.textContent; btnEl.textContent = t('s.confirm');
  clearTimeout(confirmT); confirmT = setTimeout(() => { confirmKey = ''; btnEl.textContent = old; }, 3000); return false;
}
function onClick(e) {
  const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, k = +b.dataset.k; KZ.ensureAudio(); KZ.sfx.click();
  const kk = String(b.dataset.k || '').split(':'), ci = +kk[0], key = kk[1];
  if (a === 'slot') { pending = { type: 'slot', i: ci, key }; $('#anyf').click(); }
  else if (a === 'clearslot') { const c = draft.chars[ci]; if (key === 'face') c.face = null; else if (c.frames) delete c.frames[key]; render(); }
  else if (a === 'signimg') { pending = { type: 'sign', j: k }; $('#anyf').click(); }
  else if (a === 'flagimg') { pending = { type: 'flag' }; $('#anyf').click(); }
  else if (a === 'flagclear') { draft.flag.image = ''; render(); }
  else if (a === 'addsign') { pending = { type: 'sign', j: null }; $('#anyf').click(); }
  else if (a === 'delsign') { if (needConfirm('ds' + k, b)) { draft.signs.items.splice(k, 1); render(); } }
  else if (a === 'addlevel') { if (!draft.levels.length) draft.levels = KZ.clone(KZ.DEFAULT_LEVELS); const last = draft.levels[draft.levels.length - 1]; draft.levels.push({ world: last.world, shape: 'classic', wall: '#f5e1b5', roof: '#d9544a', door: '#8a5528', ar: 'بيت جديد', en: 'New house', goal: (Number(last.goal) || 400) + 85 }); render(); }
  else if (a === 'dellevel') { if (!draft.levels.length) draft.levels = KZ.clone(KZ.DEFAULT_LEVELS); if (draft.levels.length > 1) draft.levels.pop(); render(); }
  else if (a === 'deflevels') { draft.levels = []; render(); }
  else if (a === 'photo') $('#pf' + k).click();
  else if (a === 'rmphoto') { draft.chars[k].photo = null; render(); }
  else if (a === 'delchar') { if (needConfirm('del' + k, b)) { const id = draft.chars[k].id; draft.chars.splice(k, 1); if (draft.companion === id) draft.companion = 'auto'; render(); } }
  else if (a === 'addchar') { const n = draft.chars.length + 1; draft.chars.push({ id: 'c' + Date.now().toString(36), ar: 'بطل ' + n, en: 'Hero ' + n, color: KZ.pick(['#12b8a6', '#ff7a3d', '#8a5cf0', '#ff6fae', '#3d8bff']), pants: '#2b3a8f', shoe: '#ffc531', hair: '#2a1a12', skin: '#d9a074', cap: '#ffc531', kind: Math.random() < .5 ? 'girl' : 'boy', style: 'body', photo: null }); render(); }
  else if (a === 'adupload') $('#adf').click();
  else if (a === 'adremove') { draft.ads.houseImage = null; render(); }
  else if (a === 'export') exportCfg();
  else if (a === 'import') $('#impf').click();
  else if (a === 'unlockAll') { KZ.prog.unlocked = KZ.LEVELS.length; KZ.saveProg(); KZ.toast(t('s.unlocked')); }
  else if (a === 'resetProgress') { if (needConfirm('rp', b)) { KZ.prog.unlocked = 1; KZ.prog.stars = []; KZ.saveProg(); KZ.toast(t('s.progressReset')); } }
  else if (a === 'resetScores') { if (needConfirm('rs', b)) { KZ.S.best = { easy: 0, normal: 0, hard: 0, fun: 0 }; KZ.store.set('kz_best', KZ.S.best); KZ.toast(t('s.scoresReset')); } }
  else if (a === 'resetQuests') { if (needConfirm('rq', b)) { KZ.quest.reset(); KZ.toast(t('s.questsReset')); } }
  else if (a === 'resetAll') { if (needConfirm('ra', b)) { KZ.store.del('kz_cfg'); draft = KZ.clone(KZ.defaults); render(); } }
}
function exportCfg() {
  const json = JSON.stringify(draft, null, 1);
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = 'kenzy-eyad-settings.json'; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {}
  try { navigator.clipboard.writeText(json).catch(() => {}); } catch (e) {}
  KZ.toast(t('s.exported'));
}
function importFile(f) {
  const fr = new FileReader();
  fr.onload = () => { try { const o = JSON.parse(fr.result); if (!o || !Array.isArray(o.chars) || !o.chars.length) throw 0; draft = Object.assign(KZ.clone(KZ.defaults), o); draft.game = Object.assign({}, KZ.defaults.game, o.game); draft.ads = Object.assign({}, KZ.defaults.ads, o.ads); draft.ads.admob = Object.assign({}, KZ.defaults.ads.admob, (o.ads || {}).admob); render(); KZ.toast(t('s.imported')); } catch (e) { KZ.toast(t('s.badFile')); } };
  fr.readAsText(f);
}

/* ---------- open / save / close ---------- */
function save() {
  const d = draft, n = (v, a, b, def) => { v = Number(v); return isNaN(v) ? def : Math.min(b, Math.max(a, v)); };
  d.pin = String(d.pin || '').replace(/\D/g, '').slice(0, 8);
  d.game.speed = n(d.game.speed, .7, 1.5, 1); d.game.volume = n(d.game.volume, 0, 1, .8);
  d.game.heartsEasy = Math.round(n(d.game.heartsEasy, 1, 9, 3)); d.game.heartsHard = Math.round(n(d.game.heartsHard, 1, 9, 2));
  d.ads.interstitialEvery = Math.round(n(d.ads.interstitialEvery, 0, 20, 3));
  d.chars.forEach(c => { if (!c.ar && !c.en) { c.ar = c.en = c.id; } if (!c.ar) c.ar = c.en; if (!c.en) c.en = c.ar; });
  KZ.cfg = d; const ok = KZ.saveCfg(); KZ.fixSel(); KZ.applyLevels(); KZ.prog.unlocked = Math.min(KZ.prog.unlocked, KZ.LEVELS.length);
  KZ.applyLang(); KZ.rebuildHeroes(); KZ.updateVisibility(); KZ.setVolume(); KZ.rebuildScenery(); KZ.ui.refresh(); KZ.hooks.cfg.forEach(f => f());
  KZ.toast(ok ? t('s.saved') : t('s.quota')); closeSettings();
}
function openSettings() { draft = KZ.clone(KZ.cfg); render(); $('#settings').hidden = false; }
function closeSettings() { $('#settings').hidden = true; draft = null; confirmKey = ''; }
function openPin() { const b = $('#pinBox'); $('#pinIn').value = ''; $('#pinErr').textContent = ''; b.hidden = false; setTimeout(() => $('#pinIn').focus(), 50); }
function tryPin() { if ($('#pinIn').value === KZ.cfg.pin) { $('#pinBox').hidden = true; openSettings(); } else { $('#pinErr').textContent = t('pinWrong'); KZ.sfx.hit(); } }

const body = $('#setBody');
body.addEventListener('input', onField); body.addEventListener('change', e => { if (e.target.type === 'file') onFile(e); else onField(e); });
body.addEventListener('click', onClick);
$('#bSettings').addEventListener('click', () => { KZ.ensureAudio(); KZ.sfx.click(); KZ.cfg.pin ? openPin() : openSettings(); });
$('#bSetSave').addEventListener('click', save); $('#bSetClose').addEventListener('click', () => { KZ.sfx.click(); closeSettings(); });
$('#bPinOk').addEventListener('click', tryPin); $('#bPinNo').addEventListener('click', () => { $('#pinBox').hidden = true; });
$('#pinIn').addEventListener('keydown', e => { if (e.key === 'Enter') tryPin(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#settings').hidden) closeSettings(); });
KZ.hooks.lang.push(() => { if (draft && !$('#settings').hidden) render(); });
KZ.ads && KZ.ads.paint();
})();
