// Nine Heavens: Wild Qi — content tables.
// Pure data, no DOM access.

export const SAVE_KEY = 'nine-heavens-wild-qi-save-v1'

export const REALMS = [
  {
    name: 'Qi Condensation', short: 'Qi Condensation', qiMax: 120, hpMult: 1, atkMult: 1, speed: 236,
    aura: '#7fe3d4', glyph: '☯', note: 'The first breath of the heavens.',
  },
  {
    name: 'Foundation Establishment', short: 'Foundation', qiMax: 280, hpMult: 1.38, atkMult: 1.3, speed: 250,
    aura: '#8fd4ff', glyph: '❖', note: 'The body becomes a vessel of spirit qi.',
  },
  {
    name: 'Core Formation', short: 'Core', qiMax: 520, hpMult: 1.76, atkMult: 1.6, speed: 264,
    aura: '#ffe27a', glyph: '✦', note: 'A golden core turns within the dantian.',
  },
  {
    name: 'Nascent Soul', short: 'Nascent Soul', qiMax: 900, hpMult: 2.14, atkMult: 1.9, speed: 278,
    aura: '#c69bff', glyph: '✧', note: 'A soul-embryo walks beside the flesh.',
  },
  {
    name: 'Immortal Ascension', short: 'Immortal', qiMax: 1500, hpMult: 2.52, atkMult: 2.2, speed: 292,
    aura: '#ffb37a', glyph: '☀', note: 'The mortal shell can barely hold the light.',
  },
]

export const ARTS = [
  {
    id: 'azure_slash', name: 'Azure Sword Slash', short: 'Slash', key: '1', cd: 5,
    dmg: 2.2, kind: 'cone', range: 136, arc: 1.95, color: '#8fd4ff', glyph: '⚔',
    desc: 'A crescent of sword qi tears through everything in front of you.',
  },
  {
    id: 'flying_sword', name: 'Flying Sword', short: 'Sword', key: '2', cd: 7,
    dmg: 1.9, kind: 'projectile', speed: 640, range: 660, color: '#c9e8ff', glyph: '➶',
    desc: 'Send your blade flying. It pierces up to three foes.',
  },
  {
    id: 'thunder_palm', name: 'Thunder Palm', short: 'Palm', key: '3', cd: 9.5,
    dmg: 2.7, kind: 'nova', radius: 140, color: '#ffe27a', glyph: '✹',
    desc: 'A thunderous palm shockwave batters and stuns nearby beasts.',
  },
  {
    id: 'spirit_bloom', name: 'Spirit Bloom', short: 'Bloom', key: '4', cd: 13,
    dmg: 0, kind: 'heal', heal: 0.3, qi: 26, color: '#9cf0b5', glyph: '✿',
    desc: 'Draw in ambient qi to mend wounds and restore spirit qi.',
  },
]

export const ITEMS = {
  spirit_herb: { name: 'Spirit Herb', kind: 'herb', heal: 32, qi: 0, color: '#8fd47a', desc: 'Restores 32 HP.' },
  jade_herb: { name: 'Jade Herb', kind: 'herb', heal: 64, qi: 0, color: '#7fe3b0', desc: 'Restores 64 HP.' },
  cloud_lotus: { name: 'Cloud Lotus', kind: 'herb', heal: 0.55, qi: 45, color: '#bfe1ff', desc: 'Restores 55% HP and 45 Qi.' },
  iron_ore: { name: 'Iron Ore', kind: 'mat', color: '#a8adb8', desc: 'Refines into sword steel.' },
  spirit_crystal: { name: 'Spirit Crystal', kind: 'mat', color: '#c9a8ff', desc: 'Hums with refined qi.' },
}

export const SWORDS = [
  { name: 'Bamboo Sword', bonus: 0, desc: 'A humble practice blade.' },
  { name: 'Azure Spirit Sword', bonus: 5, cost: { iron_ore: 3 }, desc: 'Steel quenched in spring qi.' },
  { name: 'Cloudsever Blade', bonus: 12, cost: { iron_ore: 4, spirit_crystal: 2 }, desc: 'It cuts the mist before it forms.' },
  { name: 'Nine Heavens Immortal Blade', bonus: 22, cost: { spirit_crystal: 5, iron_ore: 2 }, desc: 'A sliver of the firmament made edge.' },
]

export const BEASTS = {
  moss_wolf: {
    name: 'Moss Wolf', hp: 46, atk: 7, speed: 98, r: 18, shape: 'wolf',
    color: '#6f9b5e', dark: '#34502f', qi: 10, silver: [2, 6], aggro: 300,
  },
  bamboo_spirit: {
    name: 'Bamboo Spirit', hp: 38, atk: 6, speed: 114, r: 15, shape: 'spirit',
    color: '#7fc98a', dark: '#2f5d3d', qi: 9, silver: [2, 5], aggro: 320,
  },
  stone_drake: {
    name: 'Stone Drake', hp: 78, atk: 10, speed: 78, r: 22, shape: 'drake',
    color: '#8a8f74', dark: '#464a38', qi: 14, silver: [4, 8], aggro: 280,
  },
  blade_shade: {
    name: 'Blade Shade', hp: 96, atk: 13, speed: 106, r: 19, shape: 'wraith',
    color: '#9aa6c8', dark: '#3a4058', qi: 16, silver: [5, 9], aggro: 340,
  },
  iron_golem: {
    name: 'Iron Golem', hp: 152, atk: 15, speed: 64, r: 27, shape: 'golem',
    color: '#8d8f96', dark: '#45464b', qi: 20, silver: [7, 12], aggro: 260,
  },
  stone_sentinel: {
    name: 'Stone Sentinel', hp: 118, atk: 12, speed: 88, r: 22, shape: 'golem',
    color: '#a09a86', dark: '#4d483b', qi: 18, silver: [6, 10], aggro: 300,
  },
  cloud_roc: {
    name: 'Cloud Roc', hp: 162, atk: 18, speed: 122, r: 23, shape: 'roc',
    color: '#cfd9e8', dark: '#5a6474', qi: 24, silver: [8, 13], aggro: 360,
  },
  frost_drake: {
    name: 'Frost Drake', hp: 214, atk: 20, speed: 92, r: 26, shape: 'drake',
    color: '#a8cfe8', dark: '#42647c', qi: 28, silver: [9, 15], aggro: 320,
  },
  storm_spirit: {
    name: 'Storm Spirit', hp: 142, atk: 17, speed: 132, r: 18, shape: 'spirit',
    color: '#b8b3ff', dark: '#4a4370', qi: 22, silver: [8, 12], aggro: 380,
  },
}

export const BOSSES = {
  jade_serpent: {
    name: 'Jade Serpent', hp: 460, atk: 16, speed: 98, r: 34, shape: 'serpent',
    color: '#5fbf8a', dark: '#225c3f', qi: 82, silver: [50, 80], aggro: 470,
    title: 'Guardian of the Jade Spring',
  },
  sword_wraith: {
    name: 'Sword Wraith', hp: 980, atk: 26, speed: 110, r: 36, shape: 'wraith',
    color: '#b9c8f0', dark: '#3b4566', qi: 145, silver: [95, 135], aggro: 540,
    title: 'The Blade That Never Fell',
  },
  sky_roc: {
    name: 'Sky-Splitting Roc', hp: 1660, atk: 36, speed: 120, r: 42, shape: 'roc',
    color: '#e6f1ff', dark: '#6d7f96', qi: 225, silver: [170, 230], aggro: 560,
    title: 'Warden of Cloud Peak',
  },
}

export const ZONES = {
  valley: {
    id: 'valley',
    name: 'Mortal Spirit Valley',
    subtitle: 'Where the first breath of qi is drawn',
    w: 2400, h: 1800, kind: 'valley',
    ground: '#1f3d2a', groundAlt: '#2c5537',
    decal: ['#26492f', '#2f5a3a', '#1b3624', '#356340', '#3d6c48', '#234430'],
    fog: '#08120e', glow: '#8fd47a',
    spawn: { x: 1200, y: 1020 },
    paths: [
      [[1200, 1020], [1520, 980], [1920, 950], [2320, 940]],
      [[1200, 1020], [1170, 620], [1200, 240], [1200, 96]],
      [[1200, 1020], [1400, 880], [1600, 740]],
    ],
    portals: [
      { x: 2328, y: 940, r: 46, to: 'ruin', tx: 180, ty: 930, label: 'Ancient Sword Ruin' },
      { x: 1200, y: 92, r: 46, to: 'peak', tx: 1100, ty: 1462, label: 'Cloud Peak' },
    ],
    shrines: [{ x: 1010, y: 1140, name: 'Valley Wayshrine' }],
    landmarks: [
      { x: 1620, y: 700, r: 150, kind: 'spring', name: 'Jade Spring' },
      { x: 720, y: 1260, r: 140, kind: 'grove', name: 'Whispering Bamboo' },
    ],
    boss: { type: 'jade_serpent', x: 1690, y: 840 },
    nodes: { qi: 5, herb: 9, ore: 3 },
    enemies: ['moss_wolf', 'bamboo_spirit', 'stone_drake'],
    enemyCount: 10,
  },
  ruin: {
    id: 'ruin',
    name: 'Ancient Sword Ruin',
    subtitle: 'A fallen sect, and the blade that outlived it',
    w: 2400, h: 1800, kind: 'ruin',
    ground: '#25242b', groundAlt: '#35333c',
    decal: ['#35323a', '#403c45', '#2c2a31', '#4a4550', '#302d35', '#413d47'],
    fog: '#100e14', glow: '#c9b27a',
    spawn: { x: 180, y: 930 },
    paths: [
      [[180, 930], [640, 900], [1100, 860]],
      [[1100, 860], [1200, 1180], [1040, 1380]],
    ],
    portals: [
      { x: 92, y: 930, r: 46, to: 'valley', tx: 2230, ty: 940, label: 'Mortal Spirit Valley' },
    ],
    shrines: [{ x: 1040, y: 1400, name: 'Broken Wayshrine' }],
    landmarks: [
      { x: 1200, y: 820, r: 195, kind: 'sword', name: 'Ancient Sword Ruin' },
    ],
    boss: { type: 'sword_wraith', x: 1200, y: 1000 },
    nodes: { qi: 4, herb: 6, ore: 7 },
    enemies: ['blade_shade', 'iron_golem', 'stone_sentinel'],
    enemyCount: 12,
  },
  peak: {
    id: 'peak',
    name: 'Cloud Peak',
    subtitle: 'Thin air, thin veils, and the last altar',
    w: 2200, h: 1600, kind: 'peak',
    ground: '#33404f', groundAlt: '#455566',
    decal: ['#455364', '#4f5f72', '#394655', '#5b6b80', '#3e4b5c', '#526177'],
    fog: '#0a121b', glow: '#bfe1ff',
    spawn: { x: 1100, y: 1462 },
    paths: [
      [[1100, 1462], [1100, 1040], [1080, 760]],
    ],
    portals: [
      { x: 1100, y: 1522, r: 46, to: 'valley', tx: 1200, ty: 158, label: 'Mortal Spirit Valley' },
    ],
    shrines: [{ x: 780, y: 980, name: 'Cloud Wayshrine' }],
    landmarks: [
      { x: 1080, y: 570, r: 172, kind: 'altar', name: 'Cloud Peak Altar' },
    ],
    boss: { type: 'sky_roc', x: 1080, y: 720 },
    nodes: { qi: 5, herb: 6, ore: 5 },
    enemies: ['cloud_roc', 'frost_drake', 'storm_spirit'],
    enemyCount: 12,
  },
}

export const ZONE_ORDER = ['valley', 'ruin', 'peak']

export function realmOf(player) {
  return REALMS[Math.max(0, Math.min(REALMS.length - 1, player.realm | 0))]
}

export function nextRealmOf(player) {
  return REALMS[player.realm + 1] || null
}
