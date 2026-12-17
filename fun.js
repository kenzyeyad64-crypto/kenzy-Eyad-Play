/* Funny extras: a dog that chases the heroes, and chickens that run across the road */
(function () {
'use strict';
const KZ = window.KZ;
if (KZ.noGL) return;
const THREE = window.THREE, M = KZ.M, box = KZ.box, rnd = KZ.rnd, clamp = KZ.clamp, PI = Math.PI, s = Math.sin;
const sph = (r, mat, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat); m.position.set(x || 0, y || 0, z || 0); m.scale.set(sx || 1, sy || 1, sz || 1); return m; };
const cyl = (rt, rb, h, mat) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 8).translate(0, -h / 2, 0), mat);

/* ---------- the dog (faces -z like the heroes) ---------- */
const D = { g: new THREE.Group(), body: new THREE.Group(), legs: [], x: 0, z: 6, bite: 0, hop: 0, bark: 8, mode: 'off' };
(function () {
  const fur = M(0xffffff), dark = M(0x1a1230), white = M(0xffffff), ink = M(0x1a1230), pink = M(0xff6f8f), red = M(0xe8203c), gold = M(0xffc531);
  const b = D.body; D.g.add(b);
  b.add(box(.52, .44, .95, fur, 0, .66, 0)); b.add(box(.54, .3, .34, white, 0, .58, -.3));
  [[.1, .885, .15], [-.13, .885, -.1], [.06, .885, .36], [-.1, .885, .4], [.12, .885, -.25]].forEach(p => b.add(sph(.095, ink, p[0], p[1], p[2], 1, .35, 1)));
  [[.268, .72, .12], [.268, .6, -.22], [.268, .62, .34]].forEach(p => { b.add(sph(.09, ink, p[0], p[1], p[2], .35, 1, 1)); b.add(sph(.09, ink, -p[0], p[1], p[2], .35, 1, 1)); });
  b.add(box(.58, .16, .24, red, 0, .86, -.42));                         /* big red scarf: easy to spot on any road */
  b.add(box(.1, .1, .08, gold, 0, .76, -.56));
  const head = D.head = new THREE.Group(); head.position.set(0, .98, -.62); b.add(head);
  head.add(sph(.29, fur)); head.add(sph(.09, ink, .17, .1, -.2, 1, 1, .6));   /* eye patch */
  head.add(box(.24, .17, .26, white, 0, -.07, -.26)); head.add(sph(.075, ink, 0, .0, -.4));
  [-1, 1].forEach(x => {
    head.add(sph(.075, M(0xffffff), x * .11, .08, -.22, 1, 1.15, .6)); head.add(sph(.04, ink, x * .11, .08, -.27, 1, 1.2, .6));
    const ear = box(.13, .32, .1, dark, x * .24, .12, .06); ear.rotation.z = x * -.35; head.add(ear);
  });
  D.tongue = box(.09, .02, .17, pink, 0, -.17, -.34); head.add(D.tongue);
  D.tail = new THREE.Group(); D.tail.position.set(0, .8, .48); const tl = box(.08, .08, .38, fur, 0, .1, .18); tl.rotation.x = -.5; D.tail.add(tl); b.add(D.tail);
  [[-.17, -.3], [.17, -.3], [-.17, .3], [.17, .3]].forEach(p => {
    const leg = new THREE.Group(); leg.position.set(p[0], .5, p[1]); leg.add(cyl(.075, .06, .48, fur)); const paw = sph(.09, white, 0, -.48, -.03, 1, .7, 1.2); leg.add(paw); leg.add(sph(.05, ink, p[0] > 0 ? .06 : -.06, -.2, 0)); b.add(leg); D.legs.push(leg);
  });
  D.g.scale.setScalar(.9); D.g.visible = false; KZ.scene.add(D.g);
})();
const sh = new THREE.Mesh(new THREE.CircleGeometry(.6, 12), new THREE.MeshBasicMaterial({ color: 0x2a1a40, transparent: true, opacity: .28, depthWrite: false }));
sh.rotation.x = -PI / 2; sh.position.y = .03; D.g.add(sh);

let sayEl = null, sayT = 0, say2El = null, say2T = 0;
function say2(txt) {                  /* a second small bubble for animal jokes, near the top */
  if (!say2El) { say2El = document.createElement('div'); say2El.style.cssText = 'position:fixed;left:50%;top:calc(30% + env(safe-area-inset-top,0px));transform:translateX(-50%) scale(.6);opacity:0;z-index:5;pointer-events:none;background:rgba(255,255,255,.92);color:#1c1b2e;font:900 17px Cairo,sans-serif;padding:4px 14px;border-radius:18px;transition:all .18s;white-space:nowrap'; document.body.appendChild(say2El); }
  say2El.textContent = txt; say2El.style.opacity = 1; say2El.style.transform = 'translateX(-50%) scale(1)';
  clearTimeout(say2T); say2T = setTimeout(() => { say2El.style.opacity = 0; say2El.style.transform = 'translateX(-50%) scale(.6)'; }, 1100);
}
const JOKES = { duck: { ar: ['🦆 كواك كواك!', '🦆 أنا الأول!', '🦆 انتظروني!', '🦆 كواااك!'], en: ['🦆 Quack quack!', '🦆 I am first!', '🦆 Wait for me!', '🦆 Quaaack!'] }, chicken: { ar: ['🐔 كاااك كاك!', '🐔 النجدة! الكلب!', '🐔 جري جري!'], en: ['🐔 Bawk bawk!', '🐔 Run run run!', '🐔 Help!'] } };
const WOOF = { ar: ['هاو هاو!', 'هوف هوف!', 'واو واو!', 'هاااو!'], en: ['Woof woof!', 'Arf arf!', 'Bow wow!', 'Ruff!'] };
function say() {                      /* a small speech bubble low on the screen, so it never hides the road */
  if (!sayEl) { sayEl = document.createElement('div'); sayEl.style.cssText = 'position:fixed;left:50%;bottom:calc(7% + env(safe-area-inset-bottom,0px));transform:translateX(-50%) scale(.6);opacity:0;z-index:5;pointer-events:none;background:rgba(255,255,255,.92);color:#1c1b2e;font:900 17px Cairo,sans-serif;padding:5px 14px;border-radius:18px;box-shadow:0 4px 0 rgba(0,0,0,.16);transition:all .18s;white-space:nowrap'; document.body.appendChild(sayEl); }
  sayEl.textContent = '🐶 ' + KZ.pick(WOOF[KZ.lang()] || WOOF.ar); sayEl.style.opacity = 1; sayEl.style.transform = 'translateX(-50%) scale(1)';
  clearTimeout(sayT); sayT = setTimeout(() => { sayEl.style.opacity = 0; sayEl.style.transform = 'translateX(-50%) scale(.6)'; }, 1000);
}
KZ.fun = {
  reset() { D.bite = 0; D.hop = 0; D.bark = 4; D.z = 6; D.x = 0; AN.forEach(c => { c.on = false; c.g.visible = false; }); chT = rnd(4, 7); if (sayEl) sayEl.style.opacity = 0; },
  bark() { KZ.sfx.bark(); D.hop = .5; say(); },
  bite() { D.bite = 1.5; KZ.sfx.yelp(); setTimeout(() => KZ.sfx.bark(), 260); say(); },
  say: (txt) => say2(txt),
  happy() { D.hop = .6; },
  /* mode: 'run' (behind the heroes), 'catch' (caught up), 'finish' (celebrating), 'off' */
  dog(mode, dt, t, hx, speed) {
    D.mode = mode; if (mode === 'off') { D.g.visible = false; return; }
    D.g.visible = true; D.bite = Math.max(0, D.bite - dt); D.hop = Math.max(0, D.hop - dt);
    let tx = hx, tz = 3.9 + s(t * .7) * .3 - (D.bite > 0 ? 1.4 : 0), ry = 0, jump = 0;
    if (mode === 'catch') { tz = 1.6; jump = Math.abs(s(t * 9)) * .5; }
    if (mode === 'finish') { tx = .2; tz = 3.4; ry = PI; jump = Math.abs(s(t * 7)) * .35; }
    const k = Math.min(1, dt * (mode === 'run' ? 5 : 3.5));
    D.x += (tx - D.x) * k; D.z += (tz - D.z) * k; D.g.position.set(D.x, 0, D.z);
    D.g.rotation.y += (ry - D.g.rotation.y) * Math.min(1, dt * 5);
    const f = t * (mode === 'run' || mode === 'catch' ? 15 : 6), sw = (mode === 'finish' ? .25 : 1) * .9;
    D.legs.forEach((l, i) => { l.rotation.x = s(f + (i === 1 || i === 2 ? PI : 0)) * sw; });
    D.body.position.y = Math.abs(s(f)) * .09 + jump + (D.hop > 0 ? s(D.hop * 6) * .15 : 0); D.body.rotation.z = s(f * .5) * .04;
    D.tail.rotation.y = s(t * 22) * .7; D.tongue.rotation.x = s(t * 15) * .25; D.head.rotation.x = s(f) * .06 + (D.hop > 0 ? -.25 : 0);
    if (mode === 'run' && (D.bark -= dt) < 0) { D.bark = rnd(3.5, 6.5); KZ.sfx.bark(); D.hop = .5; say(); }
    if (mode === 'finish' && (D.bark -= dt) < 0) { D.bark = rnd(1.2, 2); KZ.sfx.bark(); D.hop = .5; say(); }
  }
};

/* ---------- chickens and ducks crossing the road (harmless fun) ---------- */
const AN = []; let chT = 6, sfxCool = 0;
function buildChicken() {
  const g = new THREE.Group(), w = M(0xffffff), r = M(0xe03a3a), o = M(0xffa21f), ink = M(0x1a1230);
  const body = new THREE.Group(); g.add(body);
  body.add(sph(.34, w, 0, .55, 0, 1, .95, 1.25)); body.add(sph(.2, w, 0, .95, -.34)); body.add(sph(.07, r, 0, 1.17, -.36, 1, 1.6, 1.4)); body.add(sph(.05, r, 0, .78, -.47, .8, 1.6, .8));
  const beak = new THREE.Mesh(new THREE.ConeGeometry(.07, .2, 6).rotateX(-PI / 2), o); beak.position.set(0, .95, -.58); body.add(beak);
  [-1, 1].forEach(x => { body.add(sph(.035, ink, x * .1, 1.0, -.47)); const wg = box(.05, .28, .4, w, x * .34, .6, .04); wg.rotation.z = x * .2; body.add(wg); });
  body.add(sph(.2, w, 0, .62, .4, .9, 1.2, 1));
  const legs = [-1, 1].map(x => { const l = new THREE.Group(); l.position.set(x * .12, .3, 0); l.add(cyl(.025, .025, .3, o)); l.add(box(.14, .03, .2, o, 0, -.3, -.05)); g.add(l); return l; });
  g.scale.setScalar(1.5); g.visible = false; KZ.scene.add(g);
  return { g, body, legs, type: 'chicken', on: false, go: false, x: 0, z: 0, dir: 1, t: 0 };
}
function buildDuck() {
  const g = new THREE.Group(), y = M(0xffd23f), o = M(0xff8a1f), ink = M(0x1a1230), wh = M(0xffffff);
  const body = new THREE.Group(); g.add(body);
  body.add(sph(.36, y, 0, .5, .05, 1, .85, 1.3)); body.add(sph(.22, y, 0, .98, -.3)); body.add(sph(.15, y, 0, .62, .46, .8, 1, 1));
  const bill = box(.2, .06, .22, o, 0, .93, -.55); body.add(bill); body.add(box(.16, .04, .14, o, 0, .9, -.62));
  [-1, 1].forEach(x => { body.add(sph(.04, ink, x * .11, 1.04, -.44)); body.add(sph(.014, wh, x * .11 + .01, 1.06, -.47)); const wg = box(.05, .22, .36, M(0xffe27a), x * .34, .52, .08); wg.rotation.z = x * .25; body.add(wg); });
  const legs = [-1, 1].map(x => { const l = new THREE.Group(); l.position.set(x * .13, .22, 0); l.add(cyl(.03, .03, .22, o)); l.add(box(.16, .03, .22, o, 0, -.22, -.05)); g.add(l); return l; });
  g.scale.setScalar(1.45); g.visible = false; KZ.scene.add(g);
  return { g, body, legs, type: 'duck', on: false, go: false, x: 0, z: 0, dir: 1, t: 0 };
}
for (let i = 0; i < 8; i++) AN.push(buildChicken());
for (let i = 0; i < 8; i++) AN.push(buildDuck());
function launch(type, z, dir, trig, spd) {
  const c = AN.find(q => !q.on && q.type === type); if (!c) return null;
  c.on = true; c.go = false; c.qt = rnd(.1, .5); c.pit = c.type === 'duck' ? rnd(.8, 1.45) : rnd(.95, 1.4); c.joke = 0; c.dir = dir; c.x = -dir * 9.2; c.z = z; c.t = rnd(0, 6); c.trig = trig; c.spd = spd; c.g.visible = true; c.g.rotation.y = -dir * PI / 2; return c;
}
KZ.fun.crowd = function (type, n) {              /* a herd: used by the road events */
  const dir = Math.random() < .5 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    if (type === 'duck') launch('duck', -86 - i * 2.2, dir, -62, 4.6);
    else launch('chicken', -88 - i * 5.2, Math.random() < .5 ? -1 : 1, -60, rnd(6, 7.5));
  }
};
KZ.fun.chickens = function (dz, dt, active) {
  sfxCool -= dt;
  if (active && (chT -= dt) < 0) { chT = rnd(7, 12); launch(Math.random() < .5 ? 'chicken' : 'duck', -88, Math.random() < .5 ? -1 : 1, -52, 5.5); }
  for (const c of AN) {
    if (!c.on) continue; c.t += dt; c.z += dz;
    if (!c.go) { if (c.z > c.trig) { c.go = true; if (c.type === 'chicken') KZ.burst(c.x, 1, c.z, 0xffffff, 5, 2, 0); } }
    else c.x += c.dir * c.spd * dt;
    if (c.go && c.z > -75 && (c.qt -= dt) < 0) {                 /* they keep calling while they cross: each one with its own funny voice */
      c.qt = c.type === 'duck' ? rnd(.55, 1) : rnd(.7, 1.3); const k = clamp(1 - Math.abs(c.z) / 90, .25, 1);
      if (sfxCool <= 0) { sfxCool = .12; c.type === 'duck' ? KZ.sfx.quack(c.pit, k) : KZ.sfx.cluck(c.pit, k); }
      if (!c.joke && Math.random() < .35 && k > .5) { c.joke = 1; const J = JOKES[c.type][KZ.lang()] || JOKES[c.type].ar; KZ.fun.say(KZ.pick(J)); }
    }
    const duck = c.type === 'duck', f = c.go ? (duck ? 10 : 15) : 3;
    c.g.position.set(c.x, (duck ? Math.abs(s(c.t * f)) * .1 : Math.abs(s(c.t * f)) * (c.go ? .24 : .03)), c.z);
    c.body.rotation.z = s(c.t * f) * (duck ? .2 : .08); c.body.rotation.x = duck ? 0 : (c.go ? -.12 : 0);
    c.legs.forEach((l, i) => { l.rotation.x = c.go ? s(c.t * (duck ? 11 : 18) + i * PI) * .8 : 0; });
    if ((c.go && Math.abs(c.x) > 11) || c.z > 8) { c.on = false; c.g.visible = false; }
  }
};
})();
