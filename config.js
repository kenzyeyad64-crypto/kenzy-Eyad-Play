/*
 * إعدادات اللعبة الافتراضية — Default game settings
 * ---------------------------------------------------------------
 * يمكنك تعديل هذا الملف مباشرة، أو استخدام لوحة التحكم داخل اللعبة (زر الترس في القائمة).
 * ما تحفظه من لوحة التحكم يتقدّم على هذا الملف.
 *
 * To use a photo bundled with the app: put the image in the img/ folder and set
 *   photo: { src:'img/kenzy.png', zoom:1, ox:0, oy:0 }
 *   (zoom 1..4, ox/oy -1..1 move the face crop)
 * style: 'body'   = 3D body with the real face photo on the head
 *        'sprite' = the whole photo (use a PNG with a transparent background)
 */
window.KZ_DEFAULTS = {
  ver: 3,                        // bump to discard older saved character settings
  titleAr: 'كنزي وإياد',
  titleEn: 'Kenzy & Eyad',
  lang: 'ar',                    // 'ar' | 'en'
  companion: 'auto',             // 'auto' | 'none' | a character id
  pin: '',                       // parent PIN for the settings panel ('' = none), e.g. '1234'

  /* Characters. style 'sprite' = the real cartoon art (frames), 'body' = 3D body with a face photo on the head.
     frames: idle (menu + finish), back (running), jump, slide.  h = height in game units. */
  chars: [
    { id: 'kenzy', ar: 'كنزي', en: 'Kenzy', color: '#ff5fa8', pants: '#e0488f', shoe: '#ffffff', hair: '#8a5a2a', skin: '#f0bd96', cap: '#ff5fa8', kind: 'girl',
      style: 'body', photo: null, face: 'img/kenzy_face.jpg', vest: '#ff9ccb',
      frames: { idle: { src: 'img/kenzy_idle.png', h: 2.45 }, back: { src: 'img/kenzy_back.png', h: 2.3 }, jump: { src: 'img/kenzy_jump.png', h: 1.7 }, slide: { src: 'img/kenzy_slide.png', h: 1.36 } } },
    { id: 'eyad', ar: 'إياد', en: 'Eyad', color: '#2f5fd0', pants: '#2b3a8f', shoe: '#fff8e7', hair: '#3a2216', skin: '#f0bd96', cap: '#2f5fd0', kind: 'boy',
      style: 'body', photo: null, face: 'img/eyad_face.jpg', vest: '#ffc531',
      frames: { idle: { src: 'img/eyad_idle.png', h: 2.35 }, back: { src: 'img/eyad_back.png', h: 2.25 }, jump: { src: 'img/eyad_jump.png', h: 1.85 }, slide: { src: 'img/eyad_slide.png', h: 1.34 } } }
  ],

  /* Street billboards along the road. Add your own pictures from the control panel (Billboards).
     every: how many road pieces between boards (smaller = more boards). */
  flag: { enabled: true, code: 'EG', image: '' },   // flags on poles along the road and on the finish gate (any country code from KZ.FLAGS, or your own image)
  signs: {
    enabled: true,
    every: 4,
    items: [
      { id: 's1', image: 'img/sign1.jpg', ar: 'كنزي وإياد', en: 'Kenzy & Eyad', on: true },
      { id: 's2', image: 'img/sign2.jpg', ar: 'اجمع الكنوز!', en: 'Collect the treasure!', on: true },
      { id: 's3', image: 'img/sign3.jpg', ar: 'انزلق تحت الأقواس', en: 'Slide under the arches', on: true }
    ]
  },

  /* Leave empty to use the built-in 12 houses. The control panel (Levels) fills this when you edit a level. */
  levels: [],

  game: {
    speed: 1,          // overall speed multiplier (0.7 – 1.5)
    heartsEasy: 3,
    heartsHard: 2,
    volume: 0.8        // 0 – 1
  },

  ads: {
    enabled: false,            // master switch. Keep OFF until you have your own ads / AdMob account.
    provider: 'house',         // 'house' = your own image + link (works everywhere)
                               // 'admob' = Google AdMob (works only inside the installed Android/iOS app)
    banner: true,              // banner on the main menu
    interstitialEvery: 3,      // full-screen ad after every N finished runs (0 = never)
    rewarded: true,            // "continue with an extra heart" button after game over
    houseImage: null,          // e.g. 'img/ad.jpg' (or upload from the settings panel)
    houseLink: '',             // where the ad opens, e.g. 'https://example.com'
    admob: {
      testing: true,           // MUST stay true while developing
      // Google's public TEST ids — replace with your own ids from admob.google.com before publishing
      banner:       'ca-app-pub-3940256099942544/6300978111',
      interstitial: 'ca-app-pub-3940256099942544/1033173712',
      rewarded:     'ca-app-pub-3940256099942544/5224354917'
    }
  }
};
