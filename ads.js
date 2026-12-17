/* Ads: your own house ad (image + link) everywhere, Google AdMob inside the installed app.
   Everything is OFF until you enable it in the control panel. */
(function () {
'use strict';
const KZ = window.KZ, $ = KZ.$, t = KZ.t;
let runs = 0, bannerOn = false;
const A = () => KZ.cfg.ads;
const AM = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob;
const admob = () => A().provider === 'admob' && AM();
const hasHouse = () => !!A().houseImage;
const safeLink = u => (/^https?:\/\//i.test(u || '') ? u : '');

function overlay(seconds, reward, cb) {
  const ov = $('#adOv'), img = $('#adImg'), note = $('#adNote'), btn = $('#bAdClose'); let left = seconds, tm = 0;
  img.src = A().houseImage; btn.disabled = true; ov.hidden = false;
  const paint = () => { note.textContent = left > 0 ? t(reward ? 'adReward' : 'adWait', { n: left }) : ''; };
  paint();
  tm = setInterval(() => { left--; paint(); if (left <= 0) { clearInterval(tm); btn.disabled = false; } }, 1000);
  btn.onclick = () => { if (left > 0) return; ov.hidden = true; img.removeAttribute('src'); cb(true); };
}
async function nativeAd(kind) {                 /* AdMob via the Capacitor plugin (installed app only) */
  const P = AM(), cfg = A().admob, opt = { adId: cfg[kind], isTesting: !!cfg.testing };
  if (kind === 'interstitial') { await P.prepareInterstitial(opt); await P.showInterstitial(); return true; }
  await P.prepareRewardVideoAd(opt); const r = await P.showRewardVideoAd(); return !!r;
}
KZ.ads = {
  canReward() { return !!A().enabled && !!A().rewarded && (!!admob() || hasHouse()); },
  maybeInterstitial(cb) {
    const a = A(); if (!a.enabled || !(a.interstitialEvery > 0)) return cb();
    runs++; if (runs % a.interstitialEvery !== 0) return cb();
    if (admob()) { nativeAd('interstitial').then(() => cb(), () => cb()); return; }
    if (hasHouse()) overlay(3, false, () => cb()); else cb();
  },
  rewarded(cb) {
    if (admob()) { nativeAd('rewarded').then(ok => cb(ok), () => cb(false)); return; }
    if (hasHouse()) overlay(5, true, ok => cb(ok)); else cb(false);
  },
  paint() {                                      /* menu banner */
    const a = A(), el = $('#adBanner'), show = a.enabled && a.banner && a.provider !== 'admob' && hasHouse();
    el.hidden = !show; if (!show) return;
    $('#adBannerImg').src = a.houseImage; const l = safeLink(a.houseLink);
    if (l) { el.href = l; el.style.pointerEvents = 'auto'; } else { el.removeAttribute('href'); el.style.pointerEvents = 'none'; }
  }
};
KZ.hooks.cfg.push(() => KZ.ads.paint());
KZ.hooks.lang.push(() => KZ.ads.paint());
setInterval(async () => {                        /* AdMob banner only while the home screen is open */
  const P = AM(), a = A(); if (!P || a.provider !== 'admob') return;
  const want = a.enabled && a.banner && KZ.G && KZ.G.state === 'menu';
  try {
    if (want && !bannerOn) { bannerOn = true; await P.initialize({ initializeForTesting: !!a.admob.testing }); await P.showBanner({ adId: a.admob.banner, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', isTesting: !!a.admob.testing }); }
    else if (!want && bannerOn) { bannerOn = false; await P.removeBanner(); }
  } catch (e) { bannerOn = false; }
}, 900);
})();
