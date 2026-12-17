/* Items: obstacles, treasure, power-ups, row spawning, particles */
(function () {
'use strict';
const KZ = window.KZ;
if (KZ.noGL) return;
const THREE = window.THREE, M = KZ.M, box = KZ.box, scene = KZ.scene, rnd = KZ.rnd, pick = KZ.pick, clamp = KZ.clamp;

const GEO = {
  coin: new THREE.CylinderGeometry(.38, .38, .12, 14).rotateZ(Math.PI / 2), coinIn: new THREE.CylinderGeometry(.25, .25, .13, 20).rotateZ(Math.PI / 2),
  gem: new THREE.OctahedronGeometry(.42), spark: new THREE.TetrahedronGeometry(.13)
};
const MAT = {
  coin: new THREE.MeshLambertMaterial({ color: 0xffc531, emissive: 0x9a6a00 }),
  coinIn: new THREE.MeshPhongMaterial({ color: 0xffe27a, emissive: 0x7a5200, shininess: 90 }),
  gem: new THREE.MeshLambertMaterial({ color: 0x38e0ff, emissive: 0x0a6a7a })
};
const PROTO = {};
(function () {
  const blk = new THREE.Group();
  blk.add(box(1.5, .8, .9, M(0xc4823f), 0, .4, 0), box(1.54, .09, .94, M(0x8a5528), 0, .16, 0), box(1.54, .09, .94, M(0x8a5528), 0, .64, 0), box(1.38, .05, .78, M(0xd99a55), 0, .82, 0));
  PROTO.block = KZ.merge(blk);
  const bm = new THREE.Group();
  bm.add(box(.24, 2.2, .3, M(0x8a5528), -.85, 1.1, 0), box(.24, 2.2, .3, M(0x8a5528), .85, 1.1, 0), box(2.0, .42, .34, M(0xff6a5b), 0, 1.45, 0));
  [-.75, -.25, .25, .75].forEach(x => bm.add(box(.25, .43, .352, M(0xfff8e7), x, 1.45, 0)));
  PROTO.beam = KZ.merge(bm);
  const rk = new THREE.Group(), r1 = new THREE.Mesh(new THREE.IcosahedronGeometry(.95, 0), M(0x77709a)); r1.scale.set(1, 1.15, .95); r1.position.y = .95; rk.add(r1);
  const r2 = new THREE.Mesh(new THREE.IcosahedronGeometry(.5, 0), M(0x8f88b4)); r2.position.set(.55, .4, .35); rk.add(r2); PROTO.rock = KZ.merge(rk);
  PROTO.coin = new THREE.Mesh(GEO.coin, MAT.coin);
  const gm = new THREE.Mesh(GEO.gem, MAT.gem); gm.scale.y = 1.3; PROTO.gem = gm;
  const mg = new THREE.Group(), arc = new THREE.Mesh(new THREE.TorusGeometry(.32, .11, 8, 16, Math.PI), M(0xff4d4d)); mg.add(arc);
  [-.32, .32].forEach(x => mg.add(box(.22, .2, .22, M(0xfff8e7), x, -.06, 0))); PROTO.magnet = KZ.merge(mg);
  const sh = new THREE.Group();
  sh.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.42, 1), new THREE.MeshPhongMaterial({ color: 0x5ac8ff, emissive: 0x0a4a7a, shininess: 90 })));
  sh.add(new THREE.Mesh(new THREE.TorusGeometry(.55, .04, 6, 24), new THREE.MeshBasicMaterial({ color: 0xbfeaff }))); PROTO.shield = sh;
})();

(function () {   /* fun road pieces: a launch ramp, a rolling hill, a speed pad, a gift box */
  const ext = (pts, depth) => { const sh = new THREE.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]));
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); g.rotateY(-Math.PI / 2); return g; };
  const rp = new THREE.Group(), RL = 3.5, RH = 1.5, ang = Math.atan2(RH, 2 * RL);
  rp.add(new THREE.Mesh(ext([[-RL, 0], [RL, 0], [-RL, RH]], 1.9), M(0xff8a3d)));
  for (let i = 0; i < 4; i++) { const u = .16 + i * .22, z = RL - u * 2 * RL, y = RH * u, st = box(1.9, .05, .5, M(i % 2 ? 0xffffff : 0xffd23f), 0, 0, 0); st.position.set(0, y * 1 + .02, z); st.rotation.x = -ang * -1; rp.add(st); }
  [-.95, .95].forEach(x => rp.add(box(.12, RH + .1, .12, M(0xe8453c), x, (RH + .1) / 2, -RL + .06)));
  PROTO.ramp = KZ.merge(rp);
  const hl = new THREE.Group(), HL = 3, HH = 1.0, pts = [[-HL, 0]];
  for (let i = 1; i <= 13; i++) { const u = i / 14; pts.push([-HL + u * 2 * HL, HH * Math.sin(Math.PI * u) + .001]); } pts.push([HL, 0]);
  hl.add(new THREE.Mesh(ext(pts, 1.9), M(0xff6fae)));
  [-1.7, -.6, .6, 1.7].forEach(z => { const u = (z + HL) / (2 * HL), y = HH * Math.sin(Math.PI * u), sl = Math.cos(Math.PI * u) * HH * Math.PI / (2 * HL);
    const st = box(1.9, .05, .42, M(0xfff1a8), 0, y + .02, z); st.rotation.x = Math.atan(sl); hl.add(st); });
  PROTO.hill = KZ.merge(hl);
  const bp = new THREE.Group(); bp.add(box(1.9, .07, 3.6, M(0x2f3cff), 0, .035, 0), box(2.1, .05, 3.8, M(0xffffff), 0, .02, 0));
  for (let i = 0; i < 3; i++) { const z = 1.0 - i * 1.0; [[1, -.59], [-1, .59]].forEach(a => { const ar = box(.78, .05, .2, M(0xffe14a), a[0] * .3, .09, z - .1); ar.rotation.y = a[1]; bp.add(ar); }); }
  PROTO.boost = KZ.merge(bp);
  const gf = new THREE.Group(), rb = M(0xffd23f);
  gf.add(box(.78, .7, .78, M(0xb04dff), 0, .35, 0), box(.82, .16, .82, M(0x9a2ee0), 0, .7, 0), box(.16, .72, .84, rb, 0, .36, 0), box(.84, .72, .16, rb, 0, .36, 0));
  [-1, 1].forEach(x => { const lp = new THREE.Mesh(new THREE.TorusGeometry(.13, .045, 6, 12), rb); lp.position.set(x * .13, .86, 0); lp.rotation.y = Math.PI / 2 * 0; gf.add(lp); });
  PROTO.gift = KZ.merge(gf); PROTO.gift.scale.setScalar(1.15);
})();

const OBS = { block: { hw: .78, hd: .5 }, beam: { hw: .95, hd: .25 }, rock: { hw: .95, hd: .9 } };
const ITEMS = KZ.items = [];
const LANES = KZ.LANES = [-1.9, 0, 1.9];
(function () {   /* rocket pack pick-up: fly over everything and grab the coins in the sky */
  const g = new THREE.Group(), red = M(0xff3d5a), wh = M(0xffffff), bl = M(0x2f7bff), gold = M(0xffc531);
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .8, 14), red));
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.24, .4, 14), wh); nose.position.y = .6; g.add(nose);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, .08, 14), gold); ring.position.y = .2; g.add(ring);
  const win = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 8), M(0x7fe8ff)); win.position.set(0, .05, -.22); g.add(win);
  [0, 2.094, 4.188].forEach(a => { const f = box(.06, .34, .26, bl, Math.sin(a) * .3, -.4, Math.cos(a) * .3); f.rotation.y = a; g.add(f); });
  g.position.y = 0; PROTO.jet = KZ.merge(g); PROTO.jet.scale.setScalar(1.5);
})();
KZ.isTerrain = k => k === 'ramp' || k === 'hill' || k === 'boost';
const isPick = KZ.isPick = k => k === 'coin' || k === 'gem' || k === 'magnet' || k === 'shield' || k === 'jet' || k === 'gift';

KZ.addItem = function (kind, x, y, z, extra) {
  const o = PROTO[kind].clone(); o.position.set(x, y, z); scene.add(o);
  const it = Object.assign({ kind, o, x, y, z, dead: false, hit: false, hw: .7, hd: .4 }, OBS[kind] || {}, extra || {});
  ITEMS.push(it);
  if (extra && extra.bonus) { /* sky coins are a bonus: they don't change the star score */ } else if (kind === 'coin') KZ.run.possible += 1; else if (kind === 'gem') KZ.run.possible += 5;
  return it;
};
KZ.clearItems = function () { for (const it of ITEMS) scene.remove(it.o); ITEMS.length = 0; };

/* spawn a row ahead; `d` is difficulty 0..1 */
const coinLine = KZ.coinLine = function (l, z, n) { for (let i = 0; i < n; i++) KZ.addItem('coin', LANES[l], .9, z - i * 1.6); };
const coinArc = KZ.coinArc = function (l, z) { const ys = [.9, 1.7, 2.3, 1.7, .9]; for (let i = -2; i <= 2; i++) KZ.addItem('coin', LANES[l], ys[i + 2], z + i * 1.5); };
const weighted = KZ.weighted = function (o) { let s = 0; for (const k in o) s += o[k]; let r = Math.random() * s; for (const k in o) { r -= o[k]; if (r <= 0) return k; } return Object.keys(o)[0]; };
const hillY = zr => 1.0 * Math.sin(Math.PI * (zr + 3) / 6);
KZ.rampCoins = function (l, z) {            /* coins that follow the jump after a ramp */
  for (let i = 0; i < 8; i++) { const d = 3 + i * 1.6, t = d / 18, y = 1.5 + 8.5 * t - 14 * t * t + .9; KZ.addItem('coin', LANES[l], Math.max(1, y), z - 3.5 - d); }
};
KZ.hillCoins = function (l, z) { for (let zr = -2.4; zr <= 2.41; zr += .8) KZ.addItem('coin', LANES[l], hillY(zr) + .9, z + zr); };
const MODEK = {            /* how much of each thing every road type has */
  easy: { obs: .75, ramp: .8, hill: .9, boost: .4, gift: .06, d: .65 }, normal: { obs: 1, ramp: .9, hill: .8, boost: .5, gift: .06, d: 1 },
  hard: { obs: 1.1, ramp: .7, hill: .5, boost: .4, gift: .05, d: 1 }, fun: { obs: .4, ramp: 3, hill: 2.6, boost: 1.4, gift: .14, d: .7 }
};
KZ.spawnRow = function (z, d, hard, gap) {
  const R = KZ.run, lanes = [0, 1, 2], types = ['block', 'beam', 'rock'], rl = () => (Math.random() * 3) | 0, K = MODEK[KZ.S.mode] || MODEK.normal;
  d *= K.d;
  const pat = weighted({ coins: 2.8 - d * 1.5, block: 3 * K.obs, beam: 2.4 * K.obs, rock: (hard ? 3 : 2) * K.obs, mixed: (.6 + d * 2.6 + (hard ? .8 : 0)) * K.obs, wall: ((hard ? .7 : .2) + d) * K.obs, ramp: K.ramp, hill: K.hill, boost: K.boost });
  let free = [];
  if (pat === 'coins') {
    const l = rl(); coinLine(l, z, KZ.rndInt(6, 9)); free = lanes.filter(x => x !== l);
    if (Math.random() < .4) coinLine(pick(free), z - 2, 5);
  } else if (pat === 'ramp') {
    const l = rl(); KZ.addItem('ramp', LANES[l], 0, z, { lane: l }); KZ.rampCoins(l, z); free = lanes.filter(x => x !== l); coinLine(pick(free), z, 5);
  } else if (pat === 'hill') {
    const l = rl(); KZ.addItem('hill', LANES[l], 0, z, { lane: l }); KZ.hillCoins(l, z); free = lanes.filter(x => x !== l); coinLine(pick(free), z + 1, 5);
  } else if (pat === 'boost') {
    const l = rl(); KZ.addItem('boost', LANES[l], 0, z, { lane: l }); coinLine(l, z - 4, 8); free = lanes.filter(x => x !== l); coinLine(pick(free), z, 4);
  } else if (pat === 'block' || pat === 'beam' || pat === 'rock') {
    const l = rl(); KZ.addItem(pat, LANES[l], 0, z, { lane: l }); free = lanes.filter(x => x !== l);
    if (pat === 'block') coinArc(l, z); else if (pat === 'beam') coinLine(l, z + 1.5, 3);
    if (hard && Math.random() < .45) { const l2 = pick(free); KZ.addItem(pick(types), LANES[l2], 0, z, { lane: l2 }); free = free.filter(x => x !== l2); }
    coinLine(pick(free), z + 3, 5);
  } else if (pat === 'mixed') {
    const fl = rl(); free = [fl];
    lanes.filter(x => x !== fl).forEach(l => KZ.addItem(pick(types), LANES[l], 0, z, { lane: l }));
    coinLine(fl, z + 4, 6);
  } else {
    const t = Math.random() < .65 ? 'block' : 'beam';
    lanes.forEach(l => KZ.addItem(t, LANES[l], 0, z, { lane: l }));
    if (t === 'block') coinArc(1, z); else coinLine(1, z + 1.5, 3);
  }
  if (free.length) {
    R.pk -= gap;
    if (R.pk <= 0) {                                  /* magnets are common now; the rocket only when there is road left */
      const roomy = R.kind !== 'level' || (R.goal - R.dist) > 330;
      KZ.addItem(weighted({ magnet: 3, shield: R.shield ? 0 : 2, jet: roomy ? 1.2 : 0 }), LANES[pick(free)], 1, z - 5); R.pk = rnd(150, 260);
    } else if (Math.random() < K.gift) KZ.addItem('gift', LANES[pick(free)], 1, z - 6);
    else if (Math.random() < .12) KZ.addItem('gem', LANES[pick(free)], 1, z - 5);
  }
};

/* ---------- particles (sparks and confetti) ---------- */
const PART = [];
for (let i = 0; i < 70; i++) {
  const m = new THREE.Mesh(GEO.spark, new THREE.MeshBasicMaterial({ color: 0xffc531 })); m.visible = false; scene.add(m);
  PART.push({ m, life: 0, vx: 0, vy: 0, vz: 0 });
}
KZ.burst = function (x, y, z, color, n, power, fwd) {
  for (let i = 0; i < n; i++) {
    const p = PART.find(q => q.life <= 0); if (!p) return;
    p.life = rnd(.4, .9); p.m.visible = true; p.m.material.color.setHex(Array.isArray(color) ? pick(color) : color);
    p.m.position.set(x, y, z); p.vx = rnd(-1, 1) * power; p.vy = rnd(.5, 1.6) * power; p.vz = (fwd || 0) + rnd(-1, 1) * power * .6;
  }
};
KZ.tickParticles = function (dt) {
  for (const p of PART) {
    if (p.life <= 0) continue; p.life -= dt;
    if (p.life <= 0) { p.m.visible = false; continue; }
    p.vy -= 14 * dt; p.m.position.x += p.vx * dt; p.m.position.y = Math.max(.05, p.m.position.y + p.vy * dt); p.m.position.z += p.vz * dt;
    p.m.rotation.x += dt * 8; p.m.rotation.y += dt * 6;
  }
};
})();
