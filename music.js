/* Interactive music: a real 4-bar song per world, synthesized live (no audio files).
   It follows the game: layers fade in with speed, it speeds up on a boost, goes "space" on the rocket,
   dips when you get hit, coins play notes of the tune, and tricks / gifts / the finish line play little fanfares. */
(function () {
'use strict';
const KZ = window.KZ; KZ.customMusic = true;
const M = 'M', m = 'm';
/* scale: semitones from root. prog: 4 chords [offset, quality]. A/B: 16-step riffs as scale indexes (null = rest) */
const MOODS = {
  desert: { root: 146.83, scale: [0, 1, 4, 5, 7, 8, 10, 12], bpm: 108, wave: 'triangle', prog: [[0, m], [1, M], [0, m], [10, M]], perc: 'drum',
    A: [4, null, 3, 4, 5, null, 4, 3, 2, null, 1, null, 2, null, 3, null], B: [4, 5, 6, null, 5, 4, 3, null, 2, 1, 2, 3, 4, null, null, null] },
  forest: { root: 196, scale: [0, 2, 4, 7, 9, 12, 14, 16], bpm: 118, wave: 'triangle', prog: [[0, M], [7, M], [9, m], [5, M]], perc: 'tick',
    A: [2, null, 3, null, 4, null, 3, 2, 3, null, 4, null, 5, null, 4, null], B: [5, null, 4, 3, 2, null, 3, null, 4, 3, 2, null, 1, null, 2, null] },
  beach: { root: 220, scale: [0, 2, 4, 7, 9, 12, 14, 16], bpm: 126, wave: 'sine', prog: [[0, M], [5, M], [7, M], [5, M]], perc: 'shaker',
    A: [4, null, 4, 5, null, 4, 3, null, 2, null, 3, 4, null, 3, null, null], B: [5, null, 5, 6, null, 5, 4, null, 3, 4, 3, 2, null, 1, null, null] },
  snow: { root: 261.63, scale: [0, 2, 4, 7, 9, 12, 14, 16], bpm: 96, wave: 'sine', prog: [[0, M], [9, m], [5, M], [7, M]], perc: 'bell',
    A: [4, null, null, 3, null, 2, null, null, 3, null, null, 4, null, 5, null, null], B: [5, null, 4, null, 3, null, 2, null, 3, null, 1, null, 0, null, null, null] },
  candy: { root: 233.08, scale: [0, 2, 4, 5, 7, 9, 11, 12], bpm: 132, wave: 'square', prog: [[0, M], [5, M], [0, M], [7, M]], perc: 'tick',
    A: [4, 2, 4, null, 5, 4, 2, null, 4, 2, 4, null, 6, 5, 4, null], B: [7, null, 6, 5, 4, null, 2, null, 3, 4, 3, 2, 1, null, null, null] },
  night: { root: 130.81, scale: [0, 3, 5, 7, 10, 12, 15, 17], bpm: 100, wave: 'sawtooth', prog: [[0, m], [8, M], [3, M], [10, M]], perc: 'drum',
    A: [3, null, null, 4, null, 3, null, 2, 3, null, null, 4, null, 5, null, null], B: [5, null, 4, null, 3, null, 2, null, 1, null, 2, 3, null, null, null, null] }
};
let mood = MOODS.desert, step = 0, nextT = 0, timer = 0, vol = 1, tempo = 1, lastStepT = 0, lastSpb = .15, hushUntil = 0, bus = null, filt = null;
const semi = n => Math.pow(2, n / 12);
const G = () => KZ.G || {};

function getBus() {
  const ac = KZ.ac(); if (!ac) return null;
  if (!bus || bus.ctx !== ac) { bus = ac.createGain(); filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 9000; bus.connect(filt); filt.connect(KZ.master()); }
  return bus;
}
function note(freq, dur, wave, v, when, lp) {
  const ac = KZ.ac(), b = getBus(); if (!b) return;
  const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
  o.type = wave; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v * vol), t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  if (wave === 'sawtooth' || wave === 'square' || lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp || 1500; o.connect(f); f.connect(g); } else o.connect(g);
  g.connect(b); o.start(t); o.stop(t + dur + .05);
}
function noiseHit(when, dur, v, hp) {
  const ac = KZ.ac(), b = getBus(); if (!b) return;
  const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), a = buf.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 4000;
  s.buffer = buf; g.gain.value = v * vol; s.connect(f); f.connect(g); g.connect(b); s.start(ac.currentTime + when);
}
function kick(when, v) {
  const ac = KZ.ac(), b = getBus(); if (!b) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .14); g.gain.setValueAtTime(v * vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .2);
  o.connect(g); g.connect(b); o.start(t); o.stop(t + .22);
}
const chordFreqs = (c, oct) => { const r = mood.root * oct * semi(c[0]); return [r, r * semi(c[1] === M ? 4 : 3), r * semi(7)]; };
const level = () => {                          /* how busy the music is right now */
  const g = G(), st = g.state;
  if (st === 'playing') return g.jet > 0 ? 3 : g.boost > 0 ? 3 : (g.speed / (g.maxSpeed || 20) > .62 ? 2 : 1);
  if (st === 'countdown') return 1;
  if (st === 'finish' || st === 'win') return 1;
  return 0;
};

function schedule() {
  const ac = KZ.ac(); if (!ac) return;
  const g = G(), lv = level(), jet = g.state === 'playing' && g.jet > 0, boost = g.state === 'playing' && g.boost > 0, low = g.state === 'playing' && g.hearts === 1 && g.maxHearts > 1;
  const want = boost ? 1.25 : jet ? 1.1 : low ? 1.07 : 1; tempo += (want - tempo) * .15;
  const spb = 60 / (mood.bpm * tempo) / 4;                       /* sixteenth note */
  if (nextT < ac.currentTime) nextT = ac.currentTime + .05;
  const nowMute = performance.now() < hushUntil;
  while (nextT < ac.currentTime + .35) {
    const when = nextT - ac.currentTime, i = step % 16, bar = ((step / 16) | 0) % 4, ch = mood.prog[bar], cf = chordFreqs(ch, 1);
    lastStepT = nextT; lastSpb = spb;
    /* drums */
    if (lv >= 1 && i % 4 === 0) kick(when, .2);
    else if (lv === 0 && i === 0) kick(when, .1);
    if (lv >= 1 && (i === 4 || i === 12)) noiseHit(when, .09, .06, 1800);
    if (lv >= 1 && i % 2 === 0) noiseHit(when, .03, mood.perc === 'shaker' ? .035 : .022, 7000);
    if (lv >= 2 && i % 2 === 1) noiseHit(when, .025, .02, 8000);
    if (mood.perc === 'bell' && lv === 0 && i % 8 === 0) note(1568, .6, 'sine', .03, when);
    /* bass follows the chord */
    if ([0, 3, 6, 8, 11, 14].indexOf(i) >= 0 && (lv >= 1 || i === 0 || i === 8)) note(cf[0] / 2, spb * 2.6, 'triangle', .13, when);
    /* chord stabs */
    if ((lv === 0 && i % 8 === 0) || (lv >= 1 && (i === 2 || i === 6 || i === 10 || i === 14))) cf.forEach(f => note(f * (lv ? 1 : .5), spb * (lv ? 1.6 : 7), lv ? 'square' : 'triangle', lv ? .018 : .03, when, 1100));
    /* arpeggio sparkles when it gets exciting */
    if (lv >= 2) { const f = cf[(i >> 1) % 3] * 2; if (i % 2 === 0) note(f, spb * 1.4, 'triangle', .035, when); }
    if (jet && i % 2 === 1) note(cf[(i >> 1) % 3] * 4, spb * 1.2, 'sine', .03, when);
    /* the tune itself */
    if (lv >= 1 && !nowMute) {
      const riff = bar === 3 ? mood.B : mood.A, d = riff[i];
      if (d !== null && d !== undefined) { note(mood.root * 2 * semi(mood.scale[d] + (jet ? 12 : 0)), spb * 2.2, mood.wave, lv >= 2 ? .06 : .05, when); }
    } else if (lv === 0 && i % 4 === 0 && bar % 2 === 0) {
      const d = mood.A[i]; if (d !== null && d !== undefined) note(mood.root * 2 * semi(mood.scale[d]), spb * 3, 'sine', .035, when);
    }
    step++; nextT += spb;
  }
}
function loop() {
  clearTimeout(timer);
  const ac = KZ.ac();
  if (ac && filt) { const dying = G().state === 'dying', target = dying ? 380 : 9000; filt.frequency.setTargetAtTime(target, ac.currentTime, dying ? .08 : .25); }
  if (KZ.musicOn && !KZ.S.muted && ac) schedule();
  timer = setTimeout(loop, 100);
}
const nextGrid = () => { const ac = KZ.ac(); if (!ac) return 0; const now = ac.currentTime, k = Math.ceil((now - lastStepT) / lastSpb - .001); return Math.max(0, lastStepT + Math.max(0, k) * lastSpb - now); };
const playing = () => KZ.ac() && KZ.musicOn && !KZ.S.muted;
KZ.music = {
  setWorld(name) { mood = MOODS[name] || MOODS.desert; step = 0; },
  duck(on) { vol = on ? .35 : 1; },
  /* a coin plays the next note of the tune: collecting a line of coins plays a melody */
  coin(n) {
    if (!playing()) return false; const ac = KZ.ac(); if (!ac) return false;
    const sc = mood.scale, k = (n || 0) % 8, idx = k <= 4 ? k : 8 - k;      /* up and down the scale */
    const w = nextGrid(), f = mood.root * 4 * semi(sc[Math.min(sc.length - 1, idx + 2)]);
    note(f, .22, 'triangle', .09, w); note(f * 2, .14, 'sine', .035, w); return true;
  },
  hit() { hushUntil = performance.now() + 900; if (filt && KZ.ac()) { const t = KZ.ac().currentTime; filt.frequency.cancelScheduledValues(t); filt.frequency.setValueAtTime(260, t); filt.frequency.setTargetAtTime(9000, t + .35, .35); } },
  fx(kind) {                                    /* short fanfares that fit the key */
    if (!playing()) return; const w = nextGrid(), sc = mood.scale, r = mood.root * 4, spb = lastSpb;
    const run = (list, wave, v) => list.forEach((d, i) => note(r * semi(sc[d % sc.length] + (d >= sc.length ? 12 : 0)), spb * 2.2, wave, v, w + i * spb * .75));
    if (kind === 'trick') run([0, 2, 4, 6, 8], 'triangle', .07);
    else if (kind === 'gift' || kind === 'power') run([0, 2, 4, 2, 4, 6, 8, 10], 'triangle', .07);
    else if (kind === 'gem') run([4, 6, 8], 'sine', .08);
    else if (kind === 'boost') run([0, 1, 2, 3, 4, 5, 6, 7], 'sawtooth', .05);
    else if (kind === 'ramp') run([2, 4, 6], 'triangle', .07);
    else if (kind === 'finish') { const cf = chordFreqs(mood.prog[0], 4); cf.forEach((f, i) => { note(f, 1.4, 'triangle', .08, w + i * .05); note(f * 2, 1.2, 'sine', .04, w + .35 + i * .05); }); run([0, 2, 4, 7, 9], 'square', .04); }
  }
};
loop();
})();
