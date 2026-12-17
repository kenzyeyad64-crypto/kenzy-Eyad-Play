/* Kenzy and Eyad talk to each other: short messages with cute voice blips */
(function () {
'use strict';
const KZ = window.KZ, $ = KZ.$, S = KZ.S;
let lastAt = 0, idle = 0, holder = null;
const lines = () => window.KZ_TALK[KZ.lang()] || window.KZ_TALK.ar;
const pickLine = (k) => KZ.pick(lines()[k] || ['']);
function voiceBase(c) { return c.kind === 'girl' ? 520 : 380; }
function say(from, to, key, n, force) {
  if (!from || !to) return;
  const now = performance.now(); if (!force && now - lastAt < 4200) return; lastAt = now;
  if (!holder) holder = $('#bubbles'); if (!holder) return;
  const txt = pickLine(key).replace('{a}', KZ.name(to)).replace('{n}', n === undefined ? '' : n);
  const el = document.createElement('div'); el.className = 'bubble ' + (from.id === S.char ? 'me' : 'pal');
  const av = KZ.avatar ? KZ.avatar(from) : document.createElement('span');
  const box = document.createElement('div'); const b = document.createElement('b'); b.textContent = KZ.name(from);
  const p = document.createElement('p'); p.textContent = txt; box.append(b, p); el.append(av, box);
  while (holder.children.length > 1) holder.firstChild.remove();
  holder.append(el);
  (key === 'call' || key === 'finish' ? KZ.sfx.call : KZ.sfx.voice)(voiceBase(from));
  setTimeout(() => el.classList.add('out'), 2500); setTimeout(() => el.remove(), 3000);
}
function pair() {
  const m = KZ.charById(S.char), cid = KZ.compId && KZ.compId(), c = cid && KZ.charById(cid);
  return c ? { m, c } : null;
}
KZ.banter = {
  on(ev, v) {
    const p = pair(); if (!p) return; idle = 0;
    if (ev === 'start') say(p.c, p.m, 'start');
    else if (ev === 'level') say(p.c, p.m, 'level', v);
    else if (ev === 'coin') { if (v > 0 && v % 25 === 0) say(p.c, p.m, 'coin'); }
    else if (ev === 'gem') say(Math.random() < .5 ? p.c : p.m, Math.random() < .5 ? p.m : p.c, 'gem');
    else if (ev === 'power') say(p.c, p.m, 'power');
    else if (ev === 'hit') say(Math.random() < .5 ? p.c : p.m, p.m, 'hit');
    else if (ev === 'finish') { say(p.m, p.c, 'finish', 0, true); setTimeout(() => say(p.c, p.m, 'finish', 0, true), 1500); }
    else if (ev === 'unlock') setTimeout(() => say(p.c, p.m, 'unlock', 0, true), 2600);
    else if (ev === 'over') say(p.c, p.m, 'over', 0, true);
  },
  clear() { if (holder) holder.innerHTML = ''; }
};
setInterval(() => {                         /* now and then they call each other */
  if (!KZ.G || KZ.G.state !== 'playing') { idle = 0; return; }
  idle++; if (idle >= 14 + (Math.random() * 6 | 0)) { idle = 0; const p = pair(); if (p) say(Math.random() < .6 ? p.c : p.m, Math.random() < .6 ? p.m : p.c, 'call'); }
}, 1000);
})();
