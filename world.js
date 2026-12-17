/* World: renderer, scene, themed path and scenery, houses */
(function () {
'use strict';
const KZ = window.KZ, $ = KZ.$, rnd = KZ.rnd;
if (!window.THREE) { KZ.noGL = true; return; }
const THREE = window.THREE;
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance', stencil: false });
} catch (e) { KZ.noGL = true; return; }
KZ.pr = Math.min(window.devicePixelRatio || 1, 2); renderer.setPixelRatio(KZ.pr);
KZ.renderer = renderer;

const scene = KZ.scene = new THREE.Scene();
const camera = KZ.camera = new THREE.PerspectiveCamera(55, 1, .5, 150);
const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, .78); scene.add(hemi);
const sunL = new THREE.DirectionalLight(0xfff0c8, 1.0); sunL.position.set(-6, 12, 8); scene.add(sunL);
const fillL = new THREE.DirectionalLight(0xffffff, .55); fillL.position.set(3, 6, -10); scene.add(fillL);   /* lights the heroes' faces in the menu */

const matCache = {};
const M = KZ.M = c => matCache[c] || (matCache[c] = new THREE.MeshLambertMaterial({ color: c }));
const box = KZ.box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x || 0, y || 0, z || 0); return m; };
const cyl = (rt, rb, h, seg, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x || 0, y || 0, z || 0); return m; };
const sph = (r, mat, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat); m.position.set(x || 0, y || 0, z || 0); m.scale.set(sx || 1, sy || 1, sz || 1); return m; };
const cone = (r, h, seg, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat); m.position.set(x || 0, y || 0, z || 0); return m; };

/* Bake a group's plain-coloured meshes into ONE mesh (vertex colours + a little baked darkening near the ground).
   Far fewer draw calls = smooth on phones. Meshes with special materials stay separate. */
const VCMAT = new THREE.MeshLambertMaterial({ vertexColors: THREE.VertexColors });
KZ.merge = function (grp, skip) {
  grp.updateMatrixWorld(true);
  const P = [], N = [], C = [], take = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
  grp.traverse(m => {
    if (!m.isMesh || m === grp || !m.material || !(m.material.isMeshLambertMaterial || m.material.isMeshBasicMaterial) || m.material.map || m.material.transparent || (skip && skip(m))) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, pa = g.attributes.position, na = g.attributes.normal, c = m.material.color; if (!na) return;
    nm.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld); P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
    }
    const base = P.length / 3 - pa.count;
    for (let i = 0; i < pa.count; i++) { const f = .76 + .24 * Math.min(1, Math.max(0, P[(base + i) * 3 + 1] / 2.2)); C.push(c.r * f, c.g * f, c.b * f); }
    take.push(m);
  });
  if (!take.length) return grp;
  take.forEach(m => { if (m.parent) m.parent.remove(m); if (m.geometry.index === null) m.geometry.dispose(); });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  grp.add(new THREE.Mesh(g, VCMAT)); return grp;
};

/* ground, sun, mountains, stars */
const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), M(0xe0a95c));
ground.position.y = -.12; scene.add(ground);
const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(9, 20), new THREE.MeshBasicMaterial({ color: 0xfff0b8, fog: false }));
const halo = new THREE.Mesh(new THREE.CircleGeometry(17, 20), new THREE.MeshBasicMaterial({ color: 0xffd08a, fog: false, transparent: true, opacity: .28, depthWrite: false }));
scene.add(sunDisc, halo);
const mountains = new THREE.Group(); scene.add(mountains);
const starPts = (function () {
  const n = 320, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const th = rnd(0, Math.PI * 2), ph = rnd(.15, 1.2), r = 200;
    a[i * 3] = Math.cos(th) * Math.cos(ph) * r; a[i * 3 + 1] = Math.sin(ph) * r * .6 + 8; a[i * 3 + 2] = -Math.abs(Math.sin(th) * Math.cos(ph)) * r;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.8, sizeAttenuation: false, fog: false }));
  p.visible = false; scene.add(p); return p;
})();

function skyTex(stops) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  stops.forEach(s => g.addColorStop(s[0], s[1]));
  x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  return new THREE.CanvasTexture(c);
}
function disposeTree(o) { o.traverse(n => { if (n.geometry) n.geometry.dispose(); }); }

/* path */
const PI = Math.PI;
const SEG_LEN = 20, SEG_N = 9; let segs = [];
function buildSegs(W) {
  segs.forEach(s => { scene.remove(s); disposeTree(s); }); segs = [];
  for (let i = 0; i < SEG_N; i++) {
    const g = new THREE.Group();
    g.add(box(6.6, .2, SEG_LEN, M(i % 2 ? W.pathA : W.pathB), 0, -.1, 0));
    g.add(box(.4, .34, SEG_LEN, M(W.curb), -3.5, 0, 0)); g.add(box(.4, .34, SEG_LEN, M(W.curb), 3.5, 0, 0));
    [-.95, .95].forEach(x => [-5, 5].forEach(z => g.add(box(.12, .02, 3.2, M(W.line), x, .011, z))));
    KZ.merge(g); g.position.z = 80 - i * SEG_LEN; scene.add(g); segs.push(g);
  }
}

/* scenery builders */
const B = {
  palm() { const g = new THREE.Group(), t = cyl(.17, .28, 5, 6, M(0x8a5a33), 0, 2.5, 0); t.rotation.z = rnd(-.12, .12); g.add(t);
    const lg = new THREE.BoxGeometry(.4, .07, 2.2).translate(0, 0, 1.1);
    for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(lg, M(i % 2 ? 0x2fa66a : 0x1f8f5a)); l.position.y = 5; l.rotation.y = i * Math.PI * 2 / 5; l.rotation.x = .45; g.add(l); } return g; },
  bush(W) { const g = new THREE.Group(), m = M(W.mount); [[0, .5, 0, .9], [.7, .4, .2, .65], [-.6, .35, -.2, .6]].forEach(p => { const b = new THREE.Mesh(new THREE.SphereGeometry(p[3], 10, 8), m); b.position.set(p[0], p[1], p[2]); g.add(b); }); const f = M(0xff5fa8); [[.3, .95, .3], [-.4, .8, .4], [.5, .7, -.4]].forEach(p => { const b = new THREE.Mesh(new THREE.SphereGeometry(.14, 6, 5), f); b.position.set(p[0], p[1], p[2]); g.add(b); }); return g; },
  rock(W) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2, 0), M(W.rock)); m.position.y = .5; m.scale.set(1, .7, 1); g.add(m); return g; },
  pillar() { const g = new THREE.Group(), h = rnd(2.2, 4); g.add(cyl(.55, .65, h, 8, M(0xe8c78d), 0, h / 2, 0)); if (Math.random() < .6) g.add(box(1.5, .4, 1.5, M(0xd9b277), 0, h + .2, 0)); return g; },
  pine() { const g = new THREE.Group(); g.add(cyl(.2, .3, 1.4, 6, M(0x6b4423), 0, .7, 0));
    [[2, 2.4, 1.8], [1.6, 2.2, 3.3], [1.2, 2, 4.6]].forEach(a => g.add(cone(a[0], a[1], 7, M(0x2f8f4a), 0, a[2], 0))); return g; },
  round() { const g = new THREE.Group(); g.add(cyl(.28, .38, 2.4, 6, M(0x7a4f2a), 0, 1.2, 0)); g.add(sph(1.7, M(0x4fbf5a), 0, 3.4, 0)); g.add(sph(1.1, M(0x6fd36a), .9, 2.9, .4)); return g; },
  mushroom() { const g = new THREE.Group(), c = KZ.pick([0xe8453c, 0xffb347, 0xb98aff]);
    g.add(cyl(.45, .6, 1.5, 8, M(0xfff3dc), 0, .75, 0));
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(c)); cap.position.y = 1.4; g.add(cap);
    [[.7, 2.5, .5], [-.6, 2.4, .8], [0, 2.9, -.4]].forEach(p => g.add(sph(.2, M(0xffffff), p[0], p[1], p[2]))); return g; },
  umbrella() { const g = new THREE.Group(); g.add(cyl(.06, .06, 3, 5, M(0xffffff), 0, 1.5, 0));
    const t = new THREE.Mesh(new THREE.ConeGeometry(1.8, .8, 8), M(KZ.pick([0xff6a5b, 0xffc531, 0x12b8a6]))); t.position.y = 3.1; g.add(t); return g; },
  snowpine() { const g = new THREE.Group(); g.add(cyl(.2, .3, 1.2, 6, M(0x6b4423), 0, .6, 0));
    [[2, 2.4, 1.7], [1.6, 2.2, 3.1], [1.2, 2, 4.4]].forEach(a => { g.add(cone(a[0], a[1], 7, M(0x2f7f58), 0, a[2], 0)); g.add(cone(a[0] * .72, a[1] * .55, 7, M(0xffffff), 0, a[2] + a[1] * .22, 0)); }); return g; },
  snowman() { const g = new THREE.Group(), w = M(0xffffff);
    g.add(sph(1.1, w, 0, 1, 0)); g.add(sph(.8, w, 0, 2.4, 0)); g.add(sph(.55, w, 0, 3.35, 0));
    g.add(cone(.1, .5, 6, M(0xff8a3d), 0, 3.35, .55).rotateX(Math.PI / 2)); [-.2, .2].forEach(x => g.add(sph(.07, M(0x1a1230), x, 3.5, .5)));
    g.add(cyl(.45, .45, .5, 8, M(0x2a2a50), 0, 3.95, 0)); g.add(box(1.2, .22, .3, M(0xff6a5b), 0, 2.85, .5)); return g; },
  lolli() { const g = new THREE.Group(); g.add(cyl(.1, .1, 3, 6, M(0xffffff), 0, 1.5, 0));
    const c = KZ.pick([0xff6fae, 0x8a5cf0, 0x12b8a6, 0xffc531]);
    const d = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, .3, 20).rotateX(Math.PI / 2), M(c)); d.position.y = 3.6; g.add(d);
    const t = new THREE.Mesh(new THREE.TorusGeometry(.6, .12, 6, 16), M(0xffffff)); t.position.y = 3.6; t.position.z = .17; g.add(t); return g; },
  gumdrop() { const g = new THREE.Group(), c = KZ.pick([0xff6fae, 0x7fe0a8, 0xffd23f, 0xa98aff]);
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(c)); m.scale.y = 1.2; g.add(m); g.add(sph(.14, M(0xffffff), 0, 1.58, 0)); return g; },
  crystal() { const g = new THREE.Group(), c = KZ.pick([0x7a6cff, 0x38e0ff, 0xff7ad9]), mat = new THREE.MeshPhongMaterial({ color: c, emissive: c, emissiveIntensity: .45, shininess: 90 });
    [[0, 0, 2.6, 0], [.8, .3, 1.7, .25], [-.7, -.2, 1.4, -.3]].forEach(a => { const m = new THREE.Mesh(new THREE.ConeGeometry(.5, a[2], 5), mat); m.position.set(a[0], a[2] / 2, a[1]); m.rotation.z = a[3]; g.add(m); }); return g; }
};
/* flower beds along both sides of the road */
const FL_COLS = [0xff5fa8, 0xffd23f, 0xff6a5b, 0xffffff, 0xb98aff, 0x4fc3ff, 0xff9a3d];
function flowerPatch() {
  const g = new THREE.Group(), leaf = M(0x2f9e4f), ctr = M(0xffb300), pet = new THREE.OctahedronGeometry(.1).scale(1, .45, 1);
  for (let i = 0; i < 8; i++) {
    const x = rnd(-1.1, 1.1), z = rnd(-.8, .8), h = rnd(.3, .65), col = M(KZ.pick(FL_COLS));
    g.add(box(.045, h, .045, leaf, x, h / 2, z)); if (i % 2) g.add(box(.22, .03, .09, leaf, x + .09, h * .45, z));
    const head = new THREE.Group(); head.position.set(x, h, z); head.rotation.x = .55; g.add(head);
    for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5, q = new THREE.Mesh(pet, col); q.position.set(Math.cos(a) * .11, 0, Math.sin(a) * .11); q.rotation.y = -a; head.add(q); }
    head.add(box(.08, .07, .08, ctr, 0, .02, 0));
  }
  return g;
}
function placeFlower(it, z) { it.z = z; it.o.position.set(it.side * rnd(4.3, 5.4), 0, z); it.o.rotation.y = rnd(0, 6.28); it.o.scale.setScalar(1.7); }
const SCN = []; let curW = null;
function placeScn(it, z) {
  it.z = z; const side = Math.random() < .5 ? -1 : 1;
  it.o.position.set(side * rnd(5.6, 15), 0, z); it.o.rotation.y = rnd(0, 6.28);
  const s = rnd(.8, 1.3); it.o.scale.set(s, s, s);
}
/* ---------- street billboards (images + captions chosen in the control panel) ---------- */
const signCache = new Map(); let signN = 0;
function signItems() { const S = KZ.cfg.signs; return (S && S.enabled) ? (S.items || []).filter(i => i && i.on !== false && i.image) : []; }
function signTexture(it) {
  const L = KZ.lang(), key = it.id + '|' + it.image.length + '|' + L + '|' + (it.ar || '') + (it.en || '');
  if (!signCache.has(key)) {
    const font = (document.fonts && document.fonts.load) ? document.fonts.load('700 40px Cairo').catch(() => 0) : Promise.resolve();
    signCache.set(key, Promise.all([KZ.getImg(it.image), font]).then(r => {
      /* board texture 1260x572 = a 30px lit frame around a 1200x512 picture (that is the size to design your ads at) */
      const img = r[0], c = document.createElement('canvas'); c.width = 1260; c.height = 572; const x = c.getContext('2d');
      x.fillStyle = '#10102a'; x.fillRect(0, 0, 1260, 572);
      const k = Math.max(1200 / img.width, 512 / img.height), w = img.width * k, h = img.height * k;
      x.save(); x.beginPath(); x.rect(30, 30, 1200, 512); x.clip(); x.drawImage(img, 30 + (1200 - w) / 2, 30 + (512 - h) / 2, w, h); x.restore();
      x.strokeStyle = '#ffd23f'; x.lineWidth = 8; x.strokeRect(14, 14, 1232, 544);
      for (let i = 0; i < 40; i++) { const px = 30 + i * (1200 / 39); [8, 564].forEach(py => { x.fillStyle = i % 2 ? '#fff6b0' : '#ff7ad0'; x.beginPath(); x.arc(px, py, 6, 0, 7); x.fill(); }); }
      for (let i = 0; i < 18; i++) { const py = 30 + i * (512 / 17); [8, 1252].forEach(px => { x.fillStyle = i % 2 ? '#ff7ad0' : '#fff6b0'; x.beginPath(); x.arc(px, py, 6, 0, 7); x.fill(); }); }
      const cap = L === 'ar' ? it.ar : it.en;
      if (cap) { x.fillStyle = 'rgba(22,26,74,.82)'; x.fillRect(30, 452, 1200, 90); x.fillStyle = '#fff'; x.font = '700 56px Cairo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = L === 'ar' ? 'rtl' : 'ltr'; x.fillText(cap, 630, 499, 1120); }
      return new THREE.CanvasTexture(c);
    }).catch(() => null));
  }
  return signCache.get(key);
}
let glowTex = null;
function makeSign() {                       /* a lit billboard on a gantry over the road: always in view, never in the way */
  const g = new THREE.Group(), pm = M(0x4b5072);
  [-4.6, 4.6].forEach(x => g.add(cyl(.2, .26, 6.2, 8, pm, x, 3.1, 0)));
  g.add(box(9.6, .35, .5, pm, 0, 5.9, -.05));
  g.add(box(8.9, 4.2, .3, M(0x10102a), 0, 7.9, 0));
  [-3.6, 0, 3.6].forEach(x => g.add(box(.5, .22, .7, M(0xfff2a0), x, 6.05, .3)));      /* three spot lamps */
  KZ.merge(g);
  const mat = new THREE.MeshBasicMaterial({ color: 0x555566, fog: false }), pl = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 3.9), mat); pl.position.set(0, 7.9, .17); g.add(pl);
  if (!glowTex) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, 'rgba(255,240,170,.9)'); gr.addColorStop(1, 'rgba(255,240,170,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); glowTex = new THREE.CanvasTexture(c); }
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(13, 7.5), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: .55 }));
  glow.position.set(0, 7.9, -.1); g.add(glow); g.userData.glow = glow.material;
  g.userData.mat = mat; return g;
}
function placeSign(it, z) {
  it.z = z; const items = signItems();
  it.o.position.set(0, 0, z); it.o.rotation.y = 0; it.o.scale.set(1, 1, 1);
  if (!items.length) { it.o.visible = false; return; }
  it.o.visible = true; const item = items[signN++ % items.length], mat = it.o.userData.mat;
  signTexture(item).then(t => { if (t) { mat.map = t; mat.color.set(0xffffff); mat.needsUpdate = true; } });
}

/* ---------- flags (drawn in code so they look the same on every phone) + finish gate ---------- */
KZ.FLAGS = [['EG', 'مصر', 'Egypt'], ['SA', 'السعودية', 'Saudi Arabia'], ['AE', 'الإمارات', 'UAE'], ['BH', 'البحرين', 'Bahrain'], ['KW', 'الكويت', 'Kuwait'], ['QA', 'قطر', 'Qatar'],
  ['OM', 'عُمان', 'Oman'], ['JO', 'الأردن', 'Jordan'], ['PS', 'فلسطين', 'Palestine'], ['IQ', 'العراق', 'Iraq'], ['MA', 'المغرب', 'Morocco'], ['TN', 'تونس', 'Tunisia'], ['DZ', 'الجزائر', 'Algeria'],
  ['TR', 'تركيا', 'Turkey'], ['US', 'أمريكا', 'USA'], ['GB', 'بريطانيا', 'UK'], ['FR', 'فرنسا', 'France'], ['DE', 'ألمانيا', 'Germany'], ['IT', 'إيطاليا', 'Italy']];
function drawFlag(x, code) {
  const W = 300, H = 200, R = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  const SH = (cs, x0) => cs.forEach((c, i) => R(c, x0 || 0, i * H / cs.length, W - (x0 || 0), H / cs.length + 1)), SV = cs => cs.forEach((c, i) => R(c, i * W / cs.length, 0, W / cs.length + 1, H));
  const poly = (c, pts) => { x.fillStyle = c; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); };
  const star = (cx, cy, r, c) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .4 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); };
  const circ = (c, cx, cy, r) => { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const txt = (s, c, px, cx, cy) => { x.fillStyle = c; x.font = '700 ' + px + 'px Cairo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, cx, cy); };
  switch (code) {
    case 'EG': SH(['#ce1126', '#ffffff', '#000000']); circ('#c09300', 150, 100, 15); R('#c09300', 140, 112, 20, 10); break;
    case 'SA': R('#006c35', 0, 0, W, H); txt('لا إله إلا الله محمد رسول الله', '#fff', 22, 150, 78); R('#fff', 60, 128, 180, 6); R('#fff', 66, 120, 10, 22); break;
    case 'AE': SH(['#00732f', '#ffffff', '#000000'], 75); R('#ff0000', 0, 0, 75, H); break;
    case 'BH': R('#ce1126', 0, 0, W, H); R('#fff', 0, 0, 95, H); for (let i = 0; i < 5; i++) poly('#fff', [[95, i * 40], [125, i * 40 + 20], [95, i * 40 + 40]]); break;
    case 'KW': SH(['#007a3d', '#ffffff', '#ce1126']); poly('#000', [[0, 0], [75, 67], [75, 133], [0, 200]]); break;
    case 'QA': R('#8a1538', 0, 0, W, H); R('#fff', 0, 0, 85, H); for (let i = 0; i < 9; i++) poly('#fff', [[85, i * 22.2], [115, i * 22.2 + 11.1], [85, (i + 1) * 22.2]]); break;
    case 'OM': SH(['#ffffff', '#db161b', '#008000'], 75); R('#db161b', 0, 0, 75, H); break;
    case 'JO': SH(['#000000', '#ffffff', '#007a3d']); poly('#ce1126', [[0, 0], [150, 100], [0, 200]]); star(45, 100, 16, '#fff'); break;
    case 'PS': SH(['#000000', '#ffffff', '#007a3d']); poly('#ce1126', [[0, 0], [100, 100], [0, 200]]); break;
    case 'IQ': SH(['#ce1126', '#ffffff', '#000000']); txt('الله أكبر', '#007a3d', 34, 150, 100); break;
    case 'MA': R('#c1272d', 0, 0, W, H); x.strokeStyle = '#006233'; x.lineWidth = 7; x.beginPath(); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * 4 * Math.PI / 5; x.lineTo(150 + Math.cos(a) * 55, 100 + Math.sin(a) * 55); } x.stroke(); break;
    case 'TR': R('#e30a17', 0, 0, W, H); circ('#fff', 115, 100, 50); circ('#e30a17', 130, 100, 40); star(178, 100, 22, '#fff'); break;
    case 'TN': R('#e70013', 0, 0, W, H); circ('#fff', 150, 100, 55); circ('#e70013', 150, 100, 40); circ('#fff', 158, 100, 32); star(158, 100, 18, '#e70013'); break;
    case 'DZ': R('#006633', 0, 0, 150, H); R('#fff', 150, 0, 150, H); circ('#d21034', 150, 100, 45); circ('#fff', 160, 100, 36); star(165, 100, 20, '#d21034'); break;
    case 'US': for (let i = 0; i < 13; i++) R(i % 2 ? '#fff' : '#b22234', 0, i * H / 13, W, H / 13 + 1); R('#3c3b6e', 0, 0, 125, 108); for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) circ('#fff', 14 + c * 24, 16 + r * 25, 4); break;
    case 'GB': R('#012169', 0, 0, W, H); x.lineCap = 'butt'; [['#fff', 40], ['#c8102e', 16]].forEach(a => { x.strokeStyle = a[0]; x.lineWidth = a[1]; x.beginPath(); x.moveTo(0, 0); x.lineTo(W, H); x.moveTo(W, 0); x.lineTo(0, H); x.stroke(); });
      R('#fff', 0, 72, W, 56); R('#fff', 122, 0, 56, H); R('#c8102e', 0, 84, W, 32); R('#c8102e', 134, 0, 32, H); break;
    case 'FR': SV(['#0055a4', '#ffffff', '#ef4135']); break;
    case 'DE': SH(['#000000', '#dd0000', '#ffce00']); break;
    case 'IT': SV(['#009246', '#ffffff', '#ce2b37']); break;
    default: R('#7a5cff', 0, 0, W, H); star(150, 100, 60, '#ffd23f');
  }
}
const flagCache = {};
KZ.flagTexture = function () {
  const f = KZ.cfg.flag || {}, key = (f.image ? 'img' + f.image.length : f.code || 'EG');
  if (flagCache[key]) return flagCache[key];
  const c = document.createElement('canvas'); c.width = 300; c.height = 200; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c);
  if (f.image) { x.fillStyle = '#fff'; x.fillRect(0, 0, 300, 200); KZ.getImg(f.image).then(im => { const k = Math.max(300 / im.width, 200 / im.height); x.drawImage(im, (300 - im.width * k) / 2, (200 - im.height * k) / 2, im.width * k, im.height * k); tex.needsUpdate = true; }).catch(() => {}); }
  else { drawFlag(x, f.code || 'EG'); const fl = document.fonts && document.fonts.load ? document.fonts.load('700 22px Cairo') : null; if (fl) fl.then(() => { drawFlag(x, f.code || 'EG'); tex.needsUpdate = true; }).catch(() => {}); }
  return (flagCache[key] = tex);
};
KZ.flagOn = () => !!(KZ.cfg.flag && KZ.cfg.flag.enabled);
function makeFlagPole(h) {
  const g = new THREE.Group(), pm = M(0xe8ebf5);
  g.add(cyl(.08, .1, h, 8, pm, 0, h / 2, 0)); g.add(new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), M(0xffc531)).translateY(h + .05));
  KZ.merge(g);
  const piv = new THREE.Group(); piv.position.set(0, h - .9, 0); g.add(piv);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.4), new THREE.MeshBasicMaterial({ map: KZ.flagTexture(), side: THREE.DoubleSide })); cloth.position.set(1.05, 0, 0); piv.add(cloth);
  g.userData.cloth = piv; return g;
}
function placeFlag(it, z) { it.z = z; const side = Math.random() < .5 ? -1 : 1; it.o.position.set(side * rnd(4.7, 5.6), 0, z); it.o.rotation.y = side > 0 ? 0 : PI; it.o.scale.setScalar(1.3); }
KZ.flagsTick = function (t) { for (const it of SCN) if (it.flag) it.o.userData.cloth.rotation.y = Math.sin(t * 4 + it.z * .3) * .28; };
KZ.buildGate = function (goalLabel) {         /* the finish line: a checkered arch the heroes run through */
  const g = new THREE.Group(), pm = M(0xffffff), red = M(0xe8453c);
  [-4.3, 4.3].forEach(x => { g.add(cyl(.22, .26, 6.2, 10, pm, x, 3.1, 0)); g.add(cyl(.26, .26, .5, 10, red, x, .6, 0)); g.add(cyl(.26, .26, .5, 10, red, x, 2.2, 0)); g.add(cyl(.26, .26, .5, 10, red, x, 3.8, 0)); });
  g.add(box(9.2, .5, .5, red, 0, 6.1, 0)); KZ.merge(g);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d');
  for (let i = 0; i < 32; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#10102a' : '#ffffff'; x.fillRect(i * 32, j * 32, 32, 32); }
  x.fillStyle = 'rgba(16,16,42,.88)'; x.fillRect(120, 60, 784, 136); x.strokeStyle = '#ffd23f'; x.lineWidth = 8; x.strokeRect(124, 64, 776, 128);
  x.fillStyle = '#ffd23f'; x.font = '900 96px Cairo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = KZ.lang() === 'ar' ? 'rtl' : 'ltr'; x.fillText(KZ.t('finishLine'), 512, 134);
  const tex = new THREE.CanvasTexture(c); tex.own = true; const pl = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 2.15), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); pl.position.set(0, 7.4, .05); g.add(pl);
  if (document.fonts && document.fonts.load) document.fonts.load('900 96px Cairo').then(() => { /* redraw once the font is ready */
    x.fillStyle = 'rgba(16,16,42,.88)'; x.fillRect(120, 60, 784, 136); x.strokeStyle = '#ffd23f'; x.strokeRect(124, 64, 776, 128); x.fillStyle = '#ffd23f'; x.fillText(KZ.t('finishLine'), 512, 134); tex.needsUpdate = true; }).catch(() => {});
  if (KZ.flagOn()) [-1, 1].forEach(s => { const f = makeFlagPole(8.2); f.position.set(s * 5.6, 0, 0); f.rotation.y = s > 0 ? 0 : PI; g.add(f); g.userData.flags = (g.userData.flags || []).concat(f); });
  return g;
};
let buildTok = 0;
function buildScenery(W) {                  /* built in small chunks so a world change never freezes the game */
  SCN.forEach(it => { scene.remove(it.o); disposeTree(it.o); }); SCN.length = 0;
  const tok = ++buildTok, N = 34; let i = 0;
  (function step() {
    if (tok !== buildTok) return;
    const end = Math.min(N, i + 5);
    for (; i < end; i++) { const o = KZ.merge(B[KZ.pick(W.scenery)](W)); scene.add(o); const it = { o }; SCN.push(it); placeScn(it, 90 - (i / N) * 235 + rnd(-2, 2)); }
    if (i < N) { setTimeout(step, 0); return; }
    const gap = Math.max(1, (KZ.cfg.signs && KZ.cfg.signs.every) || 4) * 24, n = signItems().length ? Math.min(5, Math.floor(235 / gap) + 1) : 0;
    for (let k = 0; k < 26; k++) { const o = KZ.merge(flowerPatch()); scene.add(o); const it = { o, flower: true, side: k % 2 ? 1 : -1 }; SCN.push(it); placeFlower(it, 90 - k * 9 + rnd(-2, 2)); }
    if (KZ.flagOn()) for (let k = 0; k < 6; k++) { const o = makeFlagPole(5.2); scene.add(o); const it = { o, flag: true }; SCN.push(it); placeFlag(it, 80 - k * 40); }
    for (let k = 0; k < n; k++) { const o = makeSign(); scene.add(o); const it = { o, sign: true }; SCN.push(it); placeSign(it, 70 - k * gap); }
  })();
}
KZ.pulseSigns = function (t) { KZ.flagsTick(t); for (const it of SCN) if (it.sign && it.o.visible) it.o.userData.glow.opacity = .5 + .16 * Math.sin(t * 3 + it.z * .05); };
KZ.signsVisible = function (on) { for (const it of SCN) if (it.sign) it.o.visible = on && signItems().length > 0; };
KZ.rebuildScenery = function () { if (curW) buildScenery(KZ.WORLDS[curW]); };
KZ.setWorld = function (name) {
  const W = KZ.WORLDS[name] || KZ.WORLDS.desert; if (curW === name) return; curW = name;
  scene.background = skyTex(W.sky);
  scene.fog = new THREE.Fog(W.fog, 30, 105);
  ground.material = M(W.ground);
  hemi.color.setHex(W.hemi[0]); hemi.groundColor.setHex(W.hemi[1]);
  sunDisc.material.color.setHex(W.sun); halo.material.color.setHex(W.halo);
  sunDisc.position.set(W.sunPos[0], W.sunPos[1], W.sunPos[2]); halo.position.set(W.sunPos[0], W.sunPos[1], W.sunPos[2] - 1);
  starPts.visible = !!W.stars;
  while (mountains.children.length) { const c = mountains.children.pop(); c.geometry.dispose(); }
  [[-50, -100, 18, 20], [56, -116, 24, 27], [-95, -135, 20, 22]].forEach(p => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(p[2], p[3], 4), M(W.mount)); m.rotation.y = Math.PI / 4; m.position.set(p[0], p[3] / 2 - .2, p[1]); mountains.add(m);
  });
  buildSegs(W); buildScenery(W);
  if (KZ.music) KZ.music.setWorld(name);
};
KZ.menuScenery = function (on) { for (const it of SCN) { if (it.sign) { it.o.visible = !on && signItems().length > 0; continue; } it.o.visible = !(on && it.z < -3 && it.z > -36 && Math.abs(it.o.position.x) < 9); } };
KZ.moveWorld = function (dz) {
  for (const s of segs) { s.position.z += dz; if (s.position.z > 100) s.position.z -= SEG_LEN * SEG_N; }
  for (const it of SCN) { it.z += dz; if (it.z > 95) (it.sign ? placeSign : it.flag ? placeFlag : it.flower ? placeFlower : placeScn)(it, it.z - 235); else it.o.position.z = it.z; }
};

/* ---------- houses (the goal of every level) ---------- */
KZ.buildHouse = function (L) {
  const g = new THREE.Group(), wall = M(new THREE.Color(L.wall).getHex()), roof = M(new THREE.Color(L.roof).getHex()), door = M(new THREE.Color(L.door).getHex());
  const win = new THREE.MeshPhongMaterial({ color: 0x8fd6ff, emissive: 0x2a6a9a });
  let frontZ = 0, doorX = 0, doorY = 1.6, depth = 7;
  const windows = (y, xs, z) => xs.forEach(x => { g.add(box(1.4, 1.4, .15, win, x, y, z)); g.add(box(1.7, .18, .2, M(0xffffff), x, y - .8, z + .02)); });
  switch (L.shape) {
    case 'cabin':
      depth = 6; g.add(box(10, 4.6, 6, wall, 0, 2.3, -3)); frontZ = 0;
      [-1, 1].forEach(s => { const r = box(11, .4, 4.2, roof, 0, 6.2, -3 + s * 1.8); r.rotation.x = s * .62; g.add(r); });
      windows(2.6, [-3.2, 3.2], .05); break;
    case 'dome': {
      const d = new THREE.Mesh(new THREE.SphereGeometry(5, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), wall); d.position.set(0, 0, -5); g.add(d);
      g.add(box(3.4, 3, 3, wall, 0, 1.5, -.2)); depth = 10; frontZ = 1.32; doorY = 1.4; break; }
    case 'castle':
      depth = 7; g.add(box(7, 7, 6, wall, 0, 3.5, -3));
      g.add(cone(5, 3.4, 4, roof, 0, 8.7, -3).rotateY(Math.PI / 4));
      [-4.6, 4.6].forEach(x => { g.add(cyl(1.7, 1.8, 10, 12, wall, x, 5, -3)); g.add(cone(2.2, 3.4, 12, roof, x, 11.7, -3)); g.add(box(.5, 1, .2, win, x, 7, -1.2)); });
      windows(4.8, [-2], .05); windows(4.8, [2], .05); break;
    case 'mushroom': {
      depth = 6; g.add(cyl(2.6, 3, 4.4, 14, wall, 0, 2.2, -3));
      const cap = new THREE.Mesh(new THREE.SphereGeometry(5.4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), roof); cap.position.set(0, 4, -3); cap.scale.y = .75; g.add(cap);
      [[-2.4, 7, -.5], [2.6, 6.4, -1.2], [0, 7.9, -3.5], [-1, 7.6, -1.5]].forEach(p => g.add(sph(.55, M(0xffffff), p[0], p[1], p[2])));
      frontZ = -3 + 2.9; doorY = 1.4; break; }
    case 'tree':
      depth = 6; g.add(cyl(1.3, 1.6, 6, 10, M(0x7a4a24), 0, 3, -3));
      g.add(box(7.5, 4, 6, wall, 0, 8, -3)); g.add(cone(6, 3, 4, roof, 0, 11.5, -3).rotateY(Math.PI / 4));
      [-5, 5].forEach(x => g.add(sph(2.4, roof, x, 5.5, -3)));
      windows(8.2, [-2], 0.05); windows(8.2, [2], 0.05); frontZ = -3 + 1.45; doorY = 1.6; break;
    default:
      depth = 7; g.add(box(9, 5.5, 7, wall, 0, 2.75, -3.5)); g.add(cone(7.4, 3.4, 4, roof, 0, 7.2, -3.5).rotateY(Math.PI / 4));
      g.add(box(1, 2.4, 1, M(0x8a6a5a), 2.6, 7.6, -4)); windows(3, [-3, 3], .05);
  }
  /* door with recess and a pivot to open it */
  g.add(box(2.4, 3.4, .12, M(0x1a1230), doorX, doorY, frontZ));
  const pivot = new THREE.Group(); pivot.position.set(doorX - 1.15, 0, frontZ + .08);
  const panel = box(2.3, 3.3, .14, door, 1.15, doorY, 0); pivot.add(panel); pivot.add(sph(.12, M(0xffd23f), 1.9, doorY, .12)); g.add(pivot);
  /* flag + finish arch */
  const fy = L.shape === 'castle' ? 13.6 : (L.shape === 'tree' ? 14.2 : (L.shape === 'mushroom' ? 9 : 10.2));
  g.add(cyl(.06, .06, 3, 5, M(0xffffff), 0, fy, -3.5));
  g.add(box(1.4, .8, .08, M(0xff4d4d), .75, fy + 1, -3.5));
  const arch = new THREE.Group(); arch.position.z = Math.max(frontZ, 0) + 5;
  [-3.8, 3.8].forEach(x => arch.add(cyl(.18, .18, 5, 8, M(0xffffff), x, 2.5, 0)));
  for (let i = 0; i < 8; i++) arch.add(box(.95, .6, .15, M(i % 2 ? 0x161a4a : 0xffffff), -3.3 + i * .95, 5, 0));
  g.add(arch);
  KZ.merge(g, m => m.parent === pivot);
  g.scale.setScalar(.75); g.userData = { pivot, depth, frontZ, open: 0 };
  return g;
};

/* ---------- camera + resize ---------- */
const VFOV = 55; let aspect = 1; KZ.snapCam = true;
KZ.onResize = function () {
  const w = window.innerWidth || 1, h = window.innerHeight || 1;
  renderer.setSize(w, h, false); aspect = w / h; camera.aspect = aspect; camera.fov = VFOV; camera.updateProjectionMatrix(); KZ.snapCam = true;
};
window.addEventListener('resize', KZ.onResize);
KZ.setPR = function (r) { r = Math.max(.9, Math.min(2, r)); if (Math.abs(r - KZ.pr) < .01) return; KZ.pr = r; renderer.setPixelRatio(r); KZ.onResize(); };
KZ.fx = { fov: 0, tFov: 0, roll: 0, tRoll: 0, pulse: 0, dip: 0 };
const _tp = new THREE.Vector3(), _tl = new THREE.Vector3();
const cam = { pos: new THREE.Vector3(0, 6, 12), look: new THREE.Vector3(0, 1, -6) };
/* view: 'menu' (front of the heroes), 'run' (behind), 'finish' (front of the house) */
KZ.camTick = function (dt, view, px, shake) {
  const tf = Math.tan(VFOV * Math.PI / 360) * aspect; let tp, tl;
  if (view === 'menu') { const d = KZ.clamp(2.7 / tf, 5, 11); tp = _tp.set(d * .22, 1.8 + d * .1, -d); tl = _tl.set(0, -.8, 0); }
  else if (view === 'sky') { tp = _tp.set(px * .3, 11, 6.5); tl = _tl.set(px * .3, 2.5, -10); }
  else if (view === 'finish') { const d = KZ.clamp(3.4 / tf, 7, 13); tp = _tp.set(3.2, 4.2, d * 1.05); tl = _tl.set(0, 2.3, -5); }
  else { const d = KZ.clamp(2.7 / tf, 6.5, 14); tp = _tp.set(px * .35, 2.3 + d * .28, d); tl = _tl.set(px * .6, 1, -6); }
  const k = KZ.snapCam ? 1 : 1 - Math.exp(-dt * 3.5); KZ.snapCam = false;
  cam.pos.lerp(tp, k); cam.look.lerp(tl, k);
  const sx = shake > 0 ? rnd(-1, 1) * shake * .5 : 0, sy = shake > 0 ? rnd(-1, 1) * shake * .4 : 0;
  const fx = KZ.fx, kk = Math.min(1, dt * 4);
  fx.fov += (fx.tFov + fx.pulse - fx.fov) * kk; fx.roll += (fx.tRoll - fx.roll) * Math.min(1, dt * 6);
  fx.pulse *= Math.max(0, 1 - dt * 5); fx.dip *= Math.max(0, 1 - dt * 7);
  const nf = VFOV + fx.fov; if (Math.abs(camera.fov - nf) > .02) { camera.fov = nf; camera.updateProjectionMatrix(); }
  camera.position.set(cam.pos.x + sx, cam.pos.y + sy + fx.dip, cam.pos.z); camera.lookAt(cam.look); if (view === 'run') camera.rotateZ(fx.roll);
};
})();
