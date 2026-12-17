/* World themes, levels (houses) and vehicles. Edit freely: add a level by adding a line to LEVELS. */
window.KZ = window.KZ || {};

KZ.WORLDS = {
  desert: { ar: 'الصحراء', en: 'Desert',
    sky: [[0,'#4a2fd0'],[.12,'#b24fe0'],[.24,'#ff7a8a'],[.34,'#ffb35c'],[1,'#ffe08a']],
    fog: 0xffb35c, ground: 0xf59a3a, pathA: 0xffd24d, pathB: 0xffc533, curb: 0xff5a2e, line: 0xffe9a0,
    mount: 0xe86f3a, rock: 0xd9663a, sun: 0xfff0b8, halo: 0xffd08a, sunPos: [-30, 40, -175],
    hemi: [0xfff1d6, 0x6a4f9a], scenery: ['palm', 'rock', 'pillar', 'palm', 'bush'], swatch: ['#ff7a8a', '#f59a3a'] },
  forest: { ar: 'الغابة', en: 'Forest',
    sky: [[0,'#1f8fff'],[.25,'#5cc8ff'],[.5,'#b8ecff'],[1,'#f0fdff']],
    fog: 0xb8ecff, ground: 0x3ddc5a, pathA: 0xffe08a, pathB: 0xffd36b, curb: 0x8a4fe0, line: 0xfff3c4,
    mount: 0x23b36b, rock: 0x9a8fe0, sun: 0xfffbe0, halo: 0xfff3b0, sunPos: [30, 45, -175],
    hemi: [0xffffff, 0x4f8f4a], scenery: ['pine', 'round', 'bush', 'mushroom', 'round', 'pine', 'bush'], swatch: ['#5cc8ff', '#3ddc5a'] },
  beach: { ar: 'الشاطئ', en: 'Beach',
    sky: [[0,'#2d8fe0'],[.3,'#6cc4f5'],[.6,'#bfe9fa'],[1,'#fff4d6']],
    fog: 0xbfe9fa, ground: 0x14b8ff, pathA: 0xffeaa6, pathB: 0xffdc7e, curb: 0xff7a3d, line: 0xfff6d0,
    mount: 0x20c4ff, rock: 0xff9a6a, sun: 0xfffbe0, halo: 0xffeaa0, sunPos: [20, 50, -175],
    hemi: [0xffffff, 0x2f90c0], scenery: ['palm', 'umbrella', 'bush', 'palm'], swatch: ['#14b8ff', '#ffeaa6'] },
  snow: { ar: 'الثلج', en: 'Snow',
    sky: [[0,'#6f8fd8'],[.3,'#a9c4f0'],[.6,'#dce9fa'],[1,'#f7fbff']],
    fog: 0xdce9fa, ground: 0xe6f4ff, pathA: 0xbfe6ff, pathB: 0xa8dbff, curb: 0x2f9cff, line: 0xe8f7ff,
    mount: 0x9fd0ff, rock: 0x7fa8e0, sun: 0xffffff, halo: 0xe8f1ff, sunPos: [-20, 40, -175],
    hemi: [0xffffff, 0x8fa8d0], scenery: ['snowpine', 'snowman', 'snowpine', 'bush'], swatch: ['#2f9cff', '#e6f4ff'] },
  candy: { ar: 'عالم الحلوى', en: 'Candy land',
    sky: [[0,'#a46cf0'],[.3,'#ff9fd6'],[.6,'#ffd0e8'],[1,'#fff0f6']],
    fog: 0xffd0e8, ground: 0xff6fc0, pathA: 0xfff2fb, pathB: 0xffd6ee, curb: 0x7a4cff, line: 0x42e0d0,
    mount: 0xc65cff, rock: 0xff8ad0, sun: 0xfff6c2, halo: 0xffe0f0, sunPos: [25, 45, -175],
    hemi: [0xfff0fa, 0xc070b0], scenery: ['lolli', 'gumdrop', 'lolli', 'gumdrop', 'mushroom', 'bush'], swatch: ['#ff6fc0', '#fff2fb'] },
  night: { ar: 'ليل النجوم', en: 'Starry night', stars: true,
    sky: [[0,'#0a0a2e'],[.3,'#1b1a5a'],[.6,'#3a2a8a'],[1,'#7a4fb8']],
    fog: 0x2a2468, ground: 0x16205e, pathA: 0x4a5bf0, pathB: 0x3d4ede, curb: 0xff4fd8, line: 0x7dffef,
    mount: 0x3a2fb0, rock: 0x6a5cff, sun: 0xf4f1ff, halo: 0x9a90ff, sunPos: [-25, 45, -175],
    hemi: [0x9ea8ff, 0x2a2468], scenery: ['crystal', 'rock', 'crystal', 'mushroom', 'bush'], swatch: ['#3a2fb0', '#ff4fd8'] }
};
KZ.WORLD_ORDER = ['desert', 'forest', 'beach', 'snow', 'candy', 'night'];

/* House shapes: classic, cabin, dome, castle, mushroom, tree */
KZ.LEVELS = [
  { world: 'desert', shape: 'classic',  wall: '#f5e1b5', roof: '#d9544a', door: '#8a5528', ar: 'بيت الواحة',   en: 'Oasis house' },
  { world: 'desert', shape: 'castle',   wall: '#ecc98a', roof: '#c4673a', door: '#6b3f1c', ar: 'قلعة الرمال',  en: 'Sand castle' },
  { world: 'forest', shape: 'mushroom', wall: '#fff3dc', roof: '#e8453c', door: '#8a5528', ar: 'بيت الفطر',    en: 'Mushroom cottage' },
  { world: 'forest', shape: 'tree',     wall: '#c58a50', roof: '#3fa56a', door: '#5a3418', ar: 'بيت الشجرة',   en: 'Treehouse' },
  { world: 'beach',  shape: 'classic',  wall: '#ffffff', roof: '#1d9be0', door: '#ff8a3d', ar: 'فيلا الشاطئ',  en: 'Beach villa' },
  { world: 'beach',  shape: 'cabin',    wall: '#ffd36b', roof: '#ff6a5b', door: '#1d6fa8', ar: 'كوخ الصدف',    en: 'Shell hut' },
  { world: 'snow',   shape: 'dome',     wall: '#f4fbff', roof: '#cfe4f7', door: '#5a7fa8', ar: 'بيت الإيغلو',  en: 'Igloo' },
  { world: 'snow',   shape: 'cabin',    wall: '#a8683a', roof: '#f4fbff', door: '#4a2a14', ar: 'كوخ الثلج',    en: 'Snow cabin' },
  { world: 'candy',  shape: 'classic',  wall: '#c98a56', roof: '#fff6f0', door: '#ff6fae', ar: 'بيت الزنجبيل', en: 'Gingerbread house' },
  { world: 'candy',  shape: 'castle',   wall: '#ffb3d9', roof: '#8a5cf0', door: '#fff6c2', ar: 'قصر الحلوى',   en: 'Candy castle' },
  { world: 'night',  shape: 'dome',     wall: '#dfe3ff', roof: '#8a7cff', door: '#2a2468', ar: 'قاعدة القمر',  en: 'Moon base' },
  { world: 'night',  shape: 'castle',   wall: '#b9a8ff', roof: '#ffd23f', door: '#2a2468', ar: 'قصر النجوم',   en: 'Star palace' }
];
KZ.DEFAULT_LEVELS = JSON.parse(JSON.stringify(KZ.LEVELS));
KZ.levelGoalDefault = i => 520 + i * 110;
KZ.levelGoal = i => (KZ.LEVELS[i] && Number(KZ.LEVELS[i].goal)) || KZ.levelGoalDefault(i);          // distance in meters to reach the house
KZ.levelDiff = i => i / (KZ.LEVELS.length - 1);

KZ.VEHICLES = {
  foot: { ar: 'جري', en: 'On foot' },
  car:  { ar: 'سيارة', en: 'Car' },
  jeep: { ar: 'جيب', en: 'Jeep' },
  bike: { ar: 'موتوسيكل', en: 'Motorbike' },
  scooter: { ar: 'سكوتر', en: 'Scooter' }
};
KZ.VEHICLE_ORDER = ['foot', 'car', 'jeep', 'bike', 'scooter'];

/* Small inline SVG icons (no external files, work offline) */
KZ.ICON = {
  get jeep() { return KZ.ICON.car; }, get scooter() { return KZ.ICON.bike; },
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5A1.5 1.5 0 0 1 20 11.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5v-8A1.5 1.5 0 0 1 5.5 10H7zm2 0h6V7a3 3 0 0 0-6 0v3z" fill="currentColor"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9L12 2.6z"/></svg>',
  foot: '<svg viewBox="0 0 32 24" aria-hidden="true"><circle cx="19" cy="4.5" r="3" fill="currentColor"/><path d="M17 9l-4 3-3-1.5M17 9l2 5-4 3 1 5M19 14l4 2M13 12l-1 5-5 3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  car: '<svg viewBox="0 0 32 24" aria-hidden="true"><path d="M3 15l2.2-5.2A3 3 0 0 1 8 8h11a3 3 0 0 1 2.4 1.2L25 13l3.2.8A2 2 0 0 1 30 15.7V18a1.5 1.5 0 0 1-1.5 1.5H3.5A1.5 1.5 0 0 1 2 18v-1.5A1.5 1.5 0 0 1 3 15z" fill="currentColor"/><circle cx="9" cy="19.5" r="3.2" fill="#161a4a" stroke="currentColor" stroke-width="1.6"/><circle cx="23" cy="19.5" r="3.2" fill="#161a4a" stroke="currentColor" stroke-width="1.6"/></svg>',
  bike: '<svg viewBox="0 0 32 24" aria-hidden="true"><circle cx="7" cy="17" r="4.2" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="25" cy="17" r="4.2" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M7 17l5-7h7l6 7M12 10l-2-3h-3M19 10l2-3h3M13 17h7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 3h10v2h3v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 14.9V17h3v2H8v-2h3v-2.1A5 5 0 0 1 8.3 12H8a4 4 0 0 1-4-4V5h3V3zm-1 4v1a2 2 0 0 0 1 1.7V7H6zm12 0h-1v3.7A2 2 0 0 0 18 8V7z"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M12 10.5v6M12 7.2v1.6" stroke="#161a4a" stroke-width="2.4" stroke-linecap="round"/></svg>',
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6a.5.5 0 0 0 .1-.6l-2-3.5a.5.5 0 0 0-.6-.2l-2.5 1a7.4 7.4 0 0 0-1.7-1l-.4-2.6a.5.5 0 0 0-.5-.4h-4a.5.5 0 0 0-.5.4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.5-1a.5.5 0 0 0-.6.2l-2 3.5a.5.5 0 0 0 .1.6L4.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6a.5.5 0 0 0-.1.6l2 3.5c.1.2.4.3.6.2l2.5-1c.5.4 1.1.7 1.7 1l.4 2.6c0 .2.2.4.5.4h4c.2 0 .5-.2.5-.4l.4-2.6c.6-.3 1.2-.6 1.7-1l2.5 1c.2.1.5 0 .6-.2l2-3.5a.5.5 0 0 0-.1-.6L19.4 13zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>'
};

/* House icon for the level map and win screen */
KZ.houseSVG = function (L) {
  const w = L.wall, r = L.roof, d = L.door;
  const body = {
    classic: `<rect x="14" y="30" width="44" height="32" rx="2" fill="${w}"/><path d="M8 32L36 8l28 24z" fill="${r}"/><rect x="31" y="44" width="11" height="18" rx="2" fill="${d}"/><rect x="18" y="38" width="8" height="8" rx="1.5" fill="#8fd6ff"/><rect x="47" y="38" width="8" height="8" rx="1.5" fill="#8fd6ff"/>`,
    cabin: `<rect x="10" y="32" width="52" height="30" rx="2" fill="${w}"/><path d="M4 34L36 14l32 20z" fill="${r}"/><rect x="30" y="44" width="12" height="18" rx="2" fill="${d}"/><rect x="14" y="40" width="9" height="9" rx="1.5" fill="#8fd6ff"/><rect x="49" y="40" width="9" height="9" rx="1.5" fill="#8fd6ff"/>`,
    dome: `<path d="M8 62a28 28 0 0 1 56 0z" fill="${w}"/><path d="M8 62a28 28 0 0 1 8-19h40a28 28 0 0 1 8 19" fill="none" stroke="${r}" stroke-width="3"/><path d="M26 62v-9a10 10 0 0 1 20 0v9z" fill="${d}"/>`,
    castle: `<rect x="20" y="28" width="32" height="34" fill="${w}"/><rect x="8" y="22" width="14" height="40" fill="${w}"/><rect x="50" y="22" width="14" height="40" fill="${w}"/><path d="M5 24l10-16 10 16zM47 24l10-16 10 16z" fill="${r}"/><path d="M20 28l16-14 16 14z" fill="${r}"/><path d="M30 62v-10a6 6 0 0 1 12 0v10z" fill="${d}"/>`,
    mushroom: `<rect x="26" y="34" width="20" height="28" rx="4" fill="${w}"/><path d="M6 40a30 26 0 0 1 60 0z" fill="${r}"/><circle cx="22" cy="30" r="4" fill="#fff"/><circle cx="38" cy="22" r="4.5" fill="#fff"/><circle cx="52" cy="32" r="3.5" fill="#fff"/><path d="M32 62v-9a4 4 0 0 1 8 0v9z" fill="${d}"/>`,
    tree: `<rect x="31" y="34" width="10" height="28" fill="#7a4a24"/><rect x="14" y="14" width="44" height="28" rx="3" fill="${w}"/><path d="M8 16L36 2l28 14z" fill="${r}"/><rect x="31" y="24" width="10" height="18" rx="2" fill="${d}"/><circle cx="12" cy="40" r="9" fill="${r}"/><circle cx="60" cy="40" r="9" fill="${r}"/>`
  }[L.shape] || '';
  return `<svg viewBox="0 0 72 66" aria-hidden="true">${body}</svg>`;
};
