/* Heroes: 3D bodies with photo faces, vehicles, poses and dance moves */
(function () {
'use strict';
const KZ = window.KZ;
if (KZ.noGL) return;
const THREE = window.THREE, M = KZ.M, box = KZ.box, clamp = KZ.clamp;
const heroes = KZ.heroes = {};
const PI = Math.PI;

/* ---------- photos ---------- */
const imgCache = new Map();
KZ.getImg = function (src) {
  if (!imgCache.has(src)) imgCache.set(src, new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }));
  return imgCache.get(src);
};
/* circular face crop: zoom 1..4, ox/oy -1..1 move the crop window */
KZ.faceCanvas = function (img, zoom, ox, oy, size) {
  const c = document.createElement('canvas'); c.width = c.height = size || 256;
  const x = c.getContext('2d'), w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  const side = Math.min(w, h) / clamp(zoom || 1, 1, 4);
  const sx = (w - side) / 2 + clamp(ox || 0, -1, 1) * (w - side) / 2, sy = (h - side) / 2 + clamp(oy || 0, -1, 1) * (h - side) / 2;
  x.beginPath(); x.arc(c.width / 2, c.height / 2, c.width / 2, 0, PI * 2); x.closePath(); x.clip();
  x.drawImage(img, sx, sy, side, side, 0, 0, c.width, c.height);
  return c;
};

/* ---------- geometry shared by all heroes ---------- */
const G = {
  leg: new THREE.CylinderGeometry(.11, .1, .6, 12).translate(0, -.3, 0), shoe: new THREE.BoxGeometry(.24, .12, .36),
  torso: new THREE.CylinderGeometry(.28, .31, .66, 16), belt: new THREE.CylinderGeometry(.32, .32, .07, 10),
  arm: new THREE.CylinderGeometry(.085, .075, .52, 12).translate(0, -.26, 0), hand: new THREE.SphereGeometry(.09, 8, 6),
  pack: new THREE.BoxGeometry(.42, .5, .22), head: new THREE.SphereGeometry(.3, 28, 20), eye: new THREE.SphereGeometry(.045, 8, 6),
  cheek: new THREE.SphereGeometry(.05, 8, 6), hairCap: new THREE.SphereGeometry(.325, 24, 12, 0, PI * 2, 0, PI / 2),
  hairBack: new THREE.SphereGeometry(.3, 18, 14), band: new THREE.TorusGeometry(.31, .03, 6, 20), flower: new THREE.SphereGeometry(.075, 8, 6),
  visor: new THREE.BoxGeometry(.34, .04, .22), knob: new THREE.SphereGeometry(.045, 8, 6), tuft: new THREE.SphereGeometry(.13, 8, 6),
  shadow: new THREE.CircleGeometry(.55, 12), sole: new THREE.BoxGeometry(.26, .05, .38), vest: new THREE.BoxGeometry(.2, .52, .08)
};
const shadowMat = new THREE.MeshBasicMaterial({ color: 0x2a1a40, transparent: true, opacity: .28, depthWrite: false });
const faceGeo = (function () {            /* spherical cap that faces -z, UVs mapped as a flat disc */
  const R = .308, tm = .95, g = new THREE.SphereGeometry(R, 24, 10, 0, PI * 2, 0, tm);
  g.rotateX(-PI / 2); const p = g.attributes.position, uv = g.attributes.uv, rc = R * Math.sin(tm);
  for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / (2 * rc), .5 + p.getY(i) / (2 * rc));
  return g;
})();

/* ---------- vehicles (colored with the hero's color) ---------- */
const dark = M(0x1c1b2e), glass = new THREE.MeshPhongMaterial({ color: 0x9fe0ff, transparent: true, opacity: .55, shininess: 90 });
const chrome = M(0xdfe3f0), wht = M(0xffffff), seatM = M(0x2a2a45);
const lamp = c => new THREE.MeshBasicMaterial({ color: c });
function sphP(r, mat, x, y, z, sx, sy, sz) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), mat); m.position.set(x, y, z); m.scale.set(sx || 1, sy || 1, sz || 1); return m; }
function cylP(r, h, mat, x, y, z, ax) { const g = new THREE.CylinderGeometry(r, r, h, 12); if (ax === 'z') g.rotateX(PI / 2); else if (ax === 'x') g.rotateZ(PI / 2); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); return m; }
function wheel(r, w, x, y, z, grp, list, hubMat, knobs) {      /* tyre + chrome rim + coloured hub + spokes (they spin) */
  const g = new THREE.Group(); g.position.set(x, y, z);
  const sp = new THREE.Group();
  sp.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 18).rotateZ(PI / 2), dark));
  sp.add(new THREE.Mesh(new THREE.CylinderGeometry(r * .66, r * .66, w + .03, 14).rotateZ(PI / 2), chrome));
  sp.add(new THREE.Mesh(new THREE.CylinderGeometry(r * .26, r * .26, w + .06, 10).rotateZ(PI / 2), hubMat || wht));
  for (let i = 0; i < 3; i++) { const b = box(w + .05, r * .13, r * 1.2, M(0x9aa0b8), 0, 0, 0); b.rotation.x = i * PI / 3; sp.add(b); }
  if (knobs) for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, k = box(w * .9, r * .16, r * .16, dark, 0, Math.cos(a) * r, Math.sin(a) * r); k.rotation.x = -a; sp.add(k); }
  g.add(sp); grp.add(g); list.push(sp);
}
function buildVehicle(kind, color) {
  const g = new THREE.Group(), wheels = [], hex = new THREE.Color(color).getHex(), body = M(hex), light = M(new THREE.Color(color).lerp(new THREE.Color(0xffffff), .35).getHex());
  const hl = lamp(0xfff4b0), tl = lamp(0xff3b30);
  if (kind === 'car') {                         /* open sport car */
    g.add(box(1.62, .34, 3.0, body, 0, .46, 0)); g.add(box(1.4, .3, 1.15, body, 0, .72, -.85)); g.add(box(1.5, .3, .9, body, 0, .74, 1.0));
    g.add(box(1.5, .26, .4, body, 0, .56, -1.5)); g.add(box(1.7, .1, 2.95, dark, 0, .27, 0));
    g.add(box(.3, .025, 1.2, wht, 0, .88, -.85)); g.add(box(.3, .025, .9, wht, 0, .905, 1.0));
    [-1, 1].forEach(x => { g.add(box(.12, .16, 1.15, light, x * .8, .86, .12)); g.add(sphP(.14, hl, x * .5, .7, -1.55, 1, .9, .5)); g.add(box(.34, .14, .06, tl, x * .5, .72, 1.47)); g.add(cylP(.06, .35, chrome, x * .35, .42, 1.55, 'z')); });
    g.add(box(1.7, .1, .14, chrome, 0, .4, -1.62)); g.add(box(1.7, .1, .14, chrome, 0, .4, 1.55));
    g.add(box(1.05, .1, 1.05, seatM, 0, .75, .15)); g.add(box(.95, .52, .14, seatM, 0, .98, .65));
    const ws = box(1.35, .5, .05, glass, 0, 1.02, -.42); ws.rotation.x = -.75; g.add(ws);
    [-.64, .64].forEach(x => g.add(box(.07, .55, .06, chrome, x, 1.0, -.4)));
    [-.62, .62].forEach(x => g.add(box(.08, .3, .08, chrome, x, 1.0, 1.28))); g.add(box(1.5, .07, .5, wht, 0, 1.15, 1.35));      /* spoiler */
    const sw = new THREE.Mesh(new THREE.TorusGeometry(.2, .035, 6, 16), dark); sw.position.set(0, 1.03, -.4); sw.rotation.x = -1.0; g.add(sw);
    g.add(cylP(.03, .5, dark, 0, .9, -.5, 'z').rotateX(0));
    [[-.86, -1.0], [.86, -1.0], [-.86, 1.0], [.86, 1.0]].forEach(p => wheel(.4, .3, p[0], .4, p[1], g, wheels, body));
    g.userData.seat = { y: .3, z: 0 }; g.userData.grip = { x: .22, y: 1.05, z: -.36 }; g.userData.lean = 0; g.userData.legs = 1.15; g.userData.r = .4;
  } else if (kind === 'jeep') {                 /* tall off-road jeep with roll bar and spare tyre */
    g.add(box(1.75, .42, 2.7, body, 0, .75, 0)); g.add(box(1.5, .3, 2.5, dark, 0, .48, 0)); g.add(box(1.5, .4, 1.0, body, 0, 1.0, -.85)); g.add(box(1.75, .45, .95, body, 0, 1.0, .95));
    g.add(box(1.0, .3, .08, dark, 0, .98, -1.36)); [-1, 1].forEach(x => { g.add(sphP(.17, hl, x * .6, 1.02, -1.34, 1, 1, .5)); g.add(box(.2, .12, .06, tl, x * .7, .95, 1.42)); g.add(box(.12, .5, 1.3, light, x * .88, 1.05, .1)); });
    g.add(box(1.9, .15, .22, chrome, 0, .56, -1.46)); g.add(box(1.9, .15, .22, chrome, 0, .56, 1.46));
    g.add(box(1.5, .3, .35, dark, 0, 1.2, -.5));
    [-.8, .8].forEach(x => { g.add(cylP(.05, 1.0, chrome, x, 1.5, -.28)); g.add(cylP(.05, 1.15, chrome, x, 1.65, .85)); });
    g.add(cylP(.05, 1.6, chrome, 0, 2.2, .85, 'x')); g.add(cylP(.05, 1.6, chrome, 0, 2.0, -.28, 'x'));
    const ws = box(1.5, .5, .04, glass, 0, 1.5, -.3); ws.rotation.x = -.15; g.add(ws);
    const spare = cylP(.36, .22, dark, 0, 1.15, 1.6, 'z'); g.add(spare); g.add(cylP(.2, .24, light, 0, 1.15, 1.6, 'z'));
    g.add(box(1.0, .12, .9, seatM, 0, .98, .12)); g.add(box(.95, .55, .14, seatM, 0, 1.25, .6));
    const sw = new THREE.Mesh(new THREE.TorusGeometry(.2, .035, 6, 16), dark); sw.position.set(0, 1.3, -.34); sw.rotation.x = -1.1; g.add(sw);
    [[-.98, -.92], [.98, -.92], [-.98, .92], [.98, .92]].forEach(p => wheel(.54, .42, p[0], .54, p[1], g, wheels, light, true));
    g.userData.seat = { y: .42, z: .08 }; g.userData.grip = { x: .22, y: 1.3, z: -.36 }; g.userData.lean = 0; g.userData.legs = 1.1; g.userData.r = .54;
  } else if (kind === 'bike') {                 /* sport motorbike */
    g.add(box(.2, .22, 1.6, dark, 0, .72, .05)); g.add(box(.42, .42, .56, M(0x9aa0b8), 0, .6, -.05));
    g.add(sphP(.3, body, 0, 1.0, -.3, 1, .8, 1.5)); g.add(box(.34, .1, .8, seatM, 0, .9, .32)); g.add(sphP(.26, body, 0, .92, .85, 1, .8, 1.6));
    const fork = box(.09, .85, .09, chrome, 0, .78, -.82); fork.rotation.x = .32; g.add(fork); g.add(box(.9, .06, .06, dark, 0, 1.18, -.62));
    [-1, 1].forEach(x => { g.add(cylP(.045, .2, M(0x1c1b2e), x * .4, 1.18, -.62, 'x')); g.add(box(.05, .38, .05, chrome, x * .22, .56, -.86)); });
    const ws = box(.5, .36, .04, glass, 0, 1.38, -.78); ws.rotation.x = -.5; g.add(ws);
    g.add(sphP(.17, hl, 0, 1.08, -.95, 1, 1, .7)); g.add(box(.22, .1, .05, tl, 0, 1.0, 1.4));
    g.add(cylP(.07, .9, chrome, .24, .5, .55, 'z')); g.add(box(.5, .06, .22, wht, 0, .96, -.05));
    wheel(.46, .2, 0, .46, -.95, g, wheels, body); wheel(.46, .24, 0, .46, .92, g, wheels, body);
    g.userData.seat = { y: .46, z: .14 }; g.userData.grip = { x: .36, y: 1.2, z: -.5 }; g.userData.lean = -.32; g.userData.legs = 1.0; g.userData.r = .46;
  } else {                                      /* kick scooter with LED deck, basket and bell */
    g.add(box(.5, .09, 1.55, body, 0, .24, .15)); g.add(box(.46, .035, 1.5, lamp(0x6df0ff), 0, .17, .15)); g.add(box(.4, .02, 1.2, wht, 0, .292, .15));
    const stem = cylP(.05, 1.05, chrome, 0, .75, -.58); stem.rotation.x = .12; g.add(stem);
    g.add(cylP(.045, .85, dark, 0, 1.26, -.52, 'x')); [-1, 1].forEach(x => g.add(sphP(.07, M(0xffd23f), x * .42, 1.26, -.52)));
    g.add(sphP(.07, M(0xffd23f), 0, 1.0, -.55)); g.add(box(.42, .24, .3, light, 0, .7, -.78)); g.add(box(.44, .04, .32, wht, 0, .83, -.78));
    g.add(box(.3, .05, .5, body, 0, .5, .9));
    wheel(.24, .12, 0, .24, -.72, g, wheels, body); wheel(.24, .12, 0, .24, .88, g, wheels, body);
    g.userData.seat = { y: .29, z: .12 }; g.userData.grip = { x: .34, y: 1.2, z: -.48 }; g.userData.lean = -.2; g.userData.legs = .05; g.userData.r = .24; g.userData.stand = true;
  }
  g.userData.wheels = wheels;
  return g;
}
KZ.vehShadow = n => ({ car: 2, jeep: 2.1, bike: 1.3, scooter: 1.1 })[n] || 1;
/* work out the arm angles that put each hand ON the steering wheel / handlebar */
function gripAngles(v, side) {
  const bs = .82, u = v.userData, lean = u.lean || 0, L = .54 * bs;
  const sy = u.seat.y + 1.22 * bs * Math.cos(lean), sz = u.seat.z + 1.22 * bs * Math.sin(lean), sx = side * .38 * bs;
  const vx = side * u.grip.x - sx, vy = u.grip.y - sy, vz = u.grip.z - sz;
  return { x: Math.atan2(-vz, -vy) - lean, z: Math.asin(Math.max(-.9, Math.min(.9, vx / L))) };
}

/* ---------- build one hero ---------- */
function buildHero(c) {
  const h = { cfg: c, holder: new THREE.Group(), body: new THREE.Group(), vehName: 'foot', seat: 0, baseRotY: 0, sy: 1, veh: {}, hide: [] };
  h.holder.add(h.body);
  h.shadow = new THREE.Mesh(G.shadow, shadowMat); h.shadow.rotation.x = -PI / 2; h.shadow.position.y = .03; h.holder.add(h.shadow);
  const framesCfg = c.frames || (c.photo && c.photo.src ? { idle: { src: c.photo.src, h: 2.4 }, back: { src: c.photo.src, h: 2.3 }, jump: { src: c.photo.src, h: 2.3 }, slide: { src: c.photo.src, h: 2.3 } } : null);
  const wantSprite = c.style === 'sprite' && framesCfg;
  const hasPhoto = !!(c.photo && c.photo.src);
  if (wantSprite) {
    h.sprite = true; h.single = !c.frames || (c.frames.idle && c.frames.slide && c.frames.idle.src === c.frames.slide.src); h.ft = {};
    h.mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .04, side: THREE.DoubleSide });
    h.plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), h.mat); h.plane.scale.set(.001, .001, 1); h.body.add(h.plane);
    Object.keys(framesCfg).forEach(k => {
      const fc = framesCfg[k]; if (!fc || !fc.src) return; const sz = Number(c.size) || 1;
      KZ.getImg(fc.src).then(img => {
        const tex = new THREE.Texture(img); tex.needsUpdate = true; const ar = (img.naturalWidth || img.width) / (img.naturalHeight || img.height), fh = (fc.h || 2.3) * sz;
        h.ft[k] = { tex, w: clamp(fh * ar, .5, 3.2), h: fh };
        if (k === 'idle' || (k === 'back' && !framesCfg.idle)) {       /* front-facing upper body, shown on vehicles */
          const bt = new THREE.Texture(img); bt.needsUpdate = true; bt.repeat.set(1, .5); bt.offset.set(0, .5);
          h.ft.bust = { tex: bt, w: clamp(fh * ar, .5, 3.2), h: fh * .5 };
        }
        h.curF = null;
      }).catch(() => {});
    });  } else {
    const col = x => new THREE.Color(x).getHex(), skin = M(col(c.skin)), top = M(col(c.color)), acc = M(col(c.shoe)), pants = M(col(c.pants));
    const white = M(0xffffff), ink = M(0x1a1230), vest = M(col(c.vest || c.cap || c.color));
    const mkLeg = x => { const p = new THREE.Group(); p.position.set(x, .62, 0); p.add(new THREE.Mesh(G.leg, pants));
      const s = new THREE.Mesh(G.shoe, acc); s.position.set(0, -.6, -.06); p.add(s);
      const sole = new THREE.Mesh(G.sole, M(col(c.color))); sole.position.set(0, -.67, -.06); p.add(sole); h.body.add(p); return p; };
    h.legL = mkLeg(-.15); h.legR = mkLeg(.15);
    const torso = new THREE.Mesh(G.torso, top); torso.position.y = .98; h.body.add(torso);
    const belt = new THREE.Mesh(G.belt, acc); belt.position.y = .7; h.body.add(belt);
    [-1, 1].forEach(sx => { const v = new THREE.Mesh(G.vest, vest); v.position.set(sx * .17, 1.0, -.2); v.rotation.y = sx * .45; h.body.add(v); });
    const mkArm = x => { const p = new THREE.Group(); p.position.set(x, 1.22, 0); p.add(new THREE.Mesh(G.arm, top));
      const sh = new THREE.Mesh(G.hand, top); sh.scale.setScalar(1.2); p.add(sh);
      const hd = new THREE.Mesh(G.hand, skin); hd.position.y = -.54; p.add(hd); h.body.add(p); return p; };
    h.armL = mkArm(-.38); h.armR = mkArm(.38);
    const pack = new THREE.Mesh(G.pack, M(c.kind === 'girl' ? 0xb86bd6 : 0xf0a020)); pack.position.set(0, 1.0, .3); h.body.add(pack);
    h.head = new THREE.Group(); h.head.position.y = 1.72; h.head.scale.setScalar(1.28); h.body.add(h.head);
    h.head.add(new THREE.Mesh(G.head, skin));
    const add = m => { h.head.add(m); h.hide.push(m); return m; };
    [-1, 1].forEach(s => {
      const w = new THREE.Mesh(G.eye, white); w.scale.set(1.5, 1.8, .6); w.position.set(s * .11, .02, -.275); add(w);
      const e = new THREE.Mesh(G.eye, ink); e.scale.set(.95, 1.25, .6); e.position.set(s * .11, .015, -.292); add(e);
      const gl = new THREE.Mesh(G.eye, white); gl.scale.setScalar(.35); gl.position.set(s * .11 + .015, .04, -.305); add(gl);
      const br = box(.1, .02, .02, M(col(c.hair)), s * .11, .11, -.285); br.rotation.z = s * -.12; add(br);
      const ch = new THREE.Mesh(G.cheek, M(0xf08a7a)); ch.position.set(s * .19, -.07, -.21); ch.scale.set(1, .7, .6); add(ch);
    });
    const nose = new THREE.Mesh(G.eye, M(0xe0a07c)); nose.position.set(0, -.03, -.3); nose.scale.set(.8, .7, .8); add(nose);
    add(box(.1, .022, .02, M(0xa03a3a), 0, -.115, -.29));
    const hair = M(col(c.hair)), capM = M(col(c.cap || c.shoe));
    if (c.kind === 'girl') {
      const back = new THREE.Mesh(G.hairBack, hair); back.scale.set(1.12, 1.9, .75); back.position.set(0, -.34, .14); h.head.add(back);
      const cap = new THREE.Mesh(G.hairCap, hair); cap.position.set(0, .08, .03); add(cap);
      [-1, 1].forEach(s => { const lock = new THREE.Mesh(G.hairBack, hair); lock.scale.set(.32, 1.0, .4); lock.position.set(s * .29, -.2, -.06); h.head.add(lock); });
      const bowM = M(0xff5fa8); [-1, 1].forEach(s => { const w = new THREE.Mesh(G.flower, bowM); w.scale.set(1.6, 1.1, .8); w.position.set(.2 + s * .09, .3, -.08); add(w); });
      const bk = new THREE.Mesh(G.flower, M(0xffffff)); bk.position.set(.2, .3, -.08); bk.scale.setScalar(.7); add(bk);
    } else {
      const cap = new THREE.Mesh(G.hairCap, capM); cap.scale.set(1.04, 1.1, 1.04); cap.position.set(0, .09, .02); add(cap);
      const v = new THREE.Mesh(G.visor, capM); v.position.set(0, .1, -.34); v.rotation.x = .18; add(v);
      const k = new THREE.Mesh(G.knob, acc); k.position.set(0, .43, .02); add(k);
      const tf = new THREE.Mesh(G.tuft, hair); tf.position.set(0, -.02, .28); h.head.add(tf);
      [-1, 1].forEach(sd => { const sb = new THREE.Mesh(G.tuft, hair); sb.scale.set(.5, 1, .8); sb.position.set(sd * .3, -.02, .05); h.head.add(sb); });
    }
    if (hasPhoto) {                 /* real face on the 3D head */
      h.hide.forEach(m => { m.visible = false; });
      h.photoOn = true;
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(c.skin), side: THREE.FrontSide });
      const face = new THREE.Mesh(faceGeo, mat); face.position.set(0, 0, 0); h.head.add(face);
      KZ.getImg(c.photo.src).then(img => {
        const tex = new THREE.CanvasTexture(KZ.faceCanvas(img, c.photo.zoom, c.photo.ox, c.photo.oy, 256));
        mat.map = tex; mat.color.set(0xffffff); mat.transparent = true; mat.needsUpdate = true;
      }).catch(() => {});
    }
  }
  /* vehicles, built once and shown on demand */
  ['car', 'jeep', 'bike', 'scooter'].forEach(k => { const v = buildVehicle(k, c.color); v.visible = false; h.holder.add(v); h.veh[k] = v; });
  return h;
}

KZ.rebuildHeroes = function () {
  for (const id in heroes) { const h = heroes[id]; KZ.scene.remove(h.holder); h.holder.traverse(n => { if (n.material && n.material.map) n.material.map.dispose(); }); delete heroes[id]; }
  KZ.cfg.chars.forEach(c => { const h = buildHero(c); heroes[c.id] = h; KZ.scene.add(h.holder); });
  KZ.setVehicle(KZ.S.vehicle);
};
KZ.setVehicle = function (name) {
  for (const id in heroes) {
    const h = heroes[id]; h.vehName = name;
    for (const k in h.veh) h.veh[k].visible = k === name;
    const v = h.veh[name]; h.seat = v ? v.userData.seat.y : 0; h.seatZ = v ? v.userData.seat.z : 0;
    h.grip = v ? { L: gripAngles(v, -1), R: gripAngles(v, 1), lean: v.userData.lean || 0, legs: v.userData.legs, stand: !!v.userData.stand } : null;
    h.shadow.scale.setScalar(KZ.vehShadow(name));
  }
};
KZ.spinWheels = function (h, dist) {
  const v = h.veh[h.vehName]; if (!v) return;
  v.userData.wheels.forEach(w => { w.rotation.x -= dist / v.userData.r; });
};

/* ---------- poses and moves ---------- */
KZ.EMOTES = ['wave', 'dance', 'spin', 'flip', 'cheer', 'bow'];
KZ.EMOTE_LEN = { wave: 1.7, dance: 2.2, spin: 1.0, flip: .9, cheer: 1.5, bow: 1.4 };
/* o: {dt, t, air, slide, spd, idle, emote, u, lookBack, lean} */
KZ.pose = function (h, o) {
  const veh = h.vehName !== 'foot', k = Math.min(1, o.dt * 16), s = Math.sin;
  const bs = veh ? .82 : 1;
  const squash = o.slide && (!h.sprite || h.single || veh);
  h.sy += (((squash ? .55 : 1) * bs) - h.sy) * k;
  if (h.sprite) {                              /* choose the picture for this moment */
    const key = veh ? 'bust' : (o.slide ? 'slide' : (o.air ? 'jump' : ((o.idle || o.emote) ? 'idle' : 'back')));
    const f = h.ft[key] || h.ft.idle || h.ft.back;
    if (f) { if (h.curF !== f) { h.curF = f; h.mat.map = f.tex; h.mat.needsUpdate = true; } h.plane.scale.set(f.w, f.h, 1); h.plane.position.y = f.h / 2; }
  }
  let py = h.seat || 0, pz = veh ? h.seatZ : 0, rx = 0, ry = h.baseRotY || 0, rz = o.lean || 0;
  let lL = 0, lR = 0, aLx = 0, aRx = 0, aLz = 0, aRz = 0, hr = 0;
  const u = o.u || 0, e = o.emote, trick = e === 'flip' || e === 'spin', airy = (o.y || 0) > .05;
  let flipA = 0, spinA = 0; if (e === 'flip') flipA = u * PI * 2; else if (e === 'spin' && veh) spinA = u * PI * 2;
  if (e && !(veh && trick)) {
    const w = u * PI * 2;
    if (e === 'wave') { aRx = 2.9; aRz = s(u * 22) * .55; rz += s(u * 8) * .06; }
    else if (e === 'dance') { const b = s(u * 28); py += Math.abs(b) * .16; rz += b * .2; aLx = 1.2 + b * 1.3; aRx = 1.2 - b * 1.3; lL = b * .5; lR = -b * .5; hr = b * .3; }
    else if (e === 'spin') { ry += u * PI * 4; py += s(u * PI) * (airy ? .2 : .5); aLz = -1.4; aRz = 1.4; lL = .3; lR = -.3; }
    else if (e === 'flip') { py += s(u * PI) * (airy ? .25 : 1.1); lL = lR = 1.4 * s(u * PI); aLx = aRx = 2.6 * s(u * PI); }
    else if (e === 'cheer') { py += Math.abs(s(u * PI * 3)) * .6; aLx = aRx = 3.05; aLz = -.35; aRz = .35; lL = .3; lR = -.3; }
    else if (e === 'bow') { rx = -s(u * PI) * .9; aLx = aRx = -.3; }
  } else if (veh && h.grip) {                  /* riding: hands on the wheel / handlebar, body sits in the vehicle */
    const gr = h.grip; lL = lR = gr.legs; aLx = gr.L.x; aRx = gr.R.x; aLz = gr.L.z; aRz = gr.R.z; rx = gr.lean;
    if (gr.stand) { lL = .05 + s(o.t * 8) * .12; lR = .05 - s(o.t * 8) * .12; }
    py += s(o.t * 22) * .012;
    if (o.slide) { rx -= .4; py -= .12; }
    else if (o.air) { rx -= .08; }
  }
  else if (o.slide) { lL = lR = 1.3; aLx = aRx = 1.1; }
  else if (o.air) { lL = .9; lR = -.5; aLx = aRx = 2.3; }
  else if (o.idle) { py += s(o.t * 2.5) * .02; aLx = s(o.t * 2.5) * .06; aRx = -aLx; }
  else if (h.sprite) { const f = o.t * (9 + (o.spd || 0) * .22), sn = s(f); py += Math.abs(sn) * .13; rz += sn * .07; }
  else { const f = o.t * (9 + (o.spd || 0) * .22), sn = s(f); rx = -.1; lL = sn * .9; lR = -sn * .9; aLx = -sn * .8; aRx = sn * .8; py += Math.abs(sn) * .07; }

  let bx = 0, by = py + (o.y || 0), bz = pz, brx = rx, bry = ry, vy = o.y || 0, vz = 0, vry = 0, vxr = 0;
  if (flipA) {                                  /* backflip: rider and vehicle turn together around one centre */
    const cy = (o.y || 0) + (veh ? .75 : .9), c = Math.cos(flipA), sn = Math.sin(flipA), dy = by - cy, vdy = vy - cy;
    by = cy + dy * c - bz * sn; bz = dy * sn + bz * c; brx = rx + flipA; vy = cy + vdy * c; vz = vdy * sn; vxr = flipA;
  }
  if (spinA) { bx = pz * Math.sin(spinA); bz = pz * Math.cos(spinA); bry += spinA; vry = spinA; }
  h.body.position.set(bx, by, bz); h.body.rotation.set(brx, bry, rz);
  if (veh) { const v = h.veh[h.vehName]; if (v) { h.vrx = (h.vrx || 0) + ((((o.air ? .12 : 0) - (o.slide ? .04 : 0))) - (h.vrx || 0)) * Math.min(1, o.dt * 10); v.position.set(0, vy, vz); v.rotation.set(h.vrx + vxr, vry, rz * 1.1); } }
  else { for (const k in h.veh) { h.veh[k].position.y = 0; } }
  const wx = bs * (squash ? 1.1 : 1); h.body.scale.set(wx, h.sy, wx);
  if (h.sprite) return;
  h.legL.rotation.x = lL; h.legR.rotation.x = lR;
  h.armL.rotation.x = aLx; h.armR.rotation.x = aRx; h.armL.rotation.z = aLz; h.armR.rotation.z = aRz;
  const want = (o.lookBack && h.photoOn) ? PI * .86 : hr;   /* face turns to the camera while running */
  h.head.rotation.y += (want - h.head.rotation.y) * Math.min(1, o.dt * 8);
};
})();
