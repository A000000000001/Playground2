// Nine Heavens: Wild Qi — content tables.
// Pure data, no DOM access.

export const SAVE_KEY = 'nine-heavens-wild-qi-save-v1'
export const SAVE_VERSION = 2
export const MUTE_KEY = 'nine-heavens-wild-qi-muted'
export const STAGES = ['Early', 'Mid', 'Peak']

// ── 14 realms ────────────────────────────────────────────────────────────────
// Realm flavour, speed, cooldowns, and auras live here. Combat stats come from
// the breakthrough growth curve in state.js: every minor breakthrough adds
// +10%, every major realm breakthrough adds +25%, and growth never resets.

export const REALMS = [
  {
    name: 'Initiate', short: 'Initiate', glyph: '☯', speed: 236,
    atk: 1, hp: 1, qi: 1, art: 1, cd: 1, gather: 1,
    aura: '#7fe3d4', auraPower: 0.34,
    note: 'The first breath of the heavens.',
    perk: 'The journey begins. Draw qi, temper the body, and walk the mortal road.',
  },
  {
    name: 'Adept', short: 'Adept', glyph: '❖', speed: 240,
    atk: 1.35, hp: 1.35, qi: 1.25, art: 1.05, cd: 1, gather: 1,
    aura: '#8fd4ff', auraPower: 0.42,
    note: 'The body becomes a vessel of spirit qi.',
    perk: 'Spirit Qi Absorption +25% from springs, herbs, and kills.',
  },
  {
    name: 'Master', short: 'Master', glyph: '✦', speed: 246,
    atk: 1.8, hp: 1.85, qi: 1.5, art: 1.1, cd: 1, gather: 1,
    aura: '#ffe27a', auraPower: 0.5,
    note: 'A golden core turns within the dantian.',
    perk: 'Spirit Sword Flight — toggle +45% movement speed with a glowing sword trail.',
  },
  {
    name: 'Grandmaster', short: 'Grandmaster', glyph: '✧', speed: 252,
    atk: 2.4, hp: 2.5, qi: 1.8, art: 1.375, cd: 0.85, gather: 1,
    aura: '#ffb37a', auraPower: 0.58,
    note: 'A soul-embryo walks beside the flesh.',
    perk: 'Cultivation Art damage +25% and Art cooldowns 15% faster.',
  },
  {
    name: 'Ascendant', short: 'Ascendant', glyph: '☀', speed: 258,
    atk: 3.2, hp: 3.35, qi: 2.15, art: 1.55, cd: 0.83, gather: 1.1,
    aura: '#c69bff', auraPower: 0.64,
    note: 'The mortal shell can barely hold the light.',
    perk: 'Ascendant Vitality — all cultivation multipliers escalate.',
  },
  {
    name: 'Harmonized', short: 'Harmonized', glyph: '✿', speed: 264,
    atk: 4.3, hp: 4.5, qi: 2.6, art: 1.85, cd: 0.81, gather: 1.2,
    aura: '#9cf0b5', auraPower: 0.7,
    note: 'Breath, blade, and heaven move as one.',
    perk: 'Harmonic Flow — stronger qi absorption, arts, and gathering.',
  },
  {
    name: 'Verdant', short: 'Verdant', glyph: '❀', speed: 270,
    atk: 5.8, hp: 6.1, qi: 3.15, art: 2.2, cd: 0.79, gather: 1.4,
    aura: '#7dffb0', auraPower: 0.76,
    note: 'Life qi blooms beneath every step.',
    perk: 'Verdant Bounty — herb and ore gathering yields rise substantially.',
  },
  {
    name: 'Mythic', short: 'Mythic', glyph: '⚔', speed: 276,
    atk: 7.8, hp: 8.2, qi: 3.8, art: 2.6, cd: 0.77, gather: 1.6,
    aura: '#d4a8ff', auraPower: 0.82,
    note: 'Your legend is older than the sects.',
    perk: 'Mythic Edge — every strike carries the weight of story.',
  },
  {
    name: 'Sovereign', short: 'Sovereign', glyph: '✹', speed: 282,
    atk: 10.5, hp: 11, qi: 4.6, art: 3.1, cd: 0.75, gather: 1.8,
    aura: '#ff8a5c', auraPower: 0.88,
    note: 'The world bends its knee to your dao.',
    perk: 'Sovereign Domain — enemies falter before your presence.',
  },
  {
    name: 'Celestial', short: 'Celestial', glyph: '✦', speed: 288,
    atk: 14, hp: 14.8, qi: 5.6, art: 3.7, cd: 0.73, gather: 2,
    aura: '#9ad8ff', auraPower: 0.94,
    note: 'Starlight threads the meridians.',
    perk: 'Celestial Radiance — qi and power flow without ceasing.',
  },
  {
    name: 'Empyrean', short: 'Empyrean', glyph: '☇', speed: 294,
    atk: 19, hp: 20, qi: 6.8, art: 4.4, cd: 0.71, gather: 2.2,
    aura: '#c9b3ff', auraPower: 1,
    note: 'Thunder answers before the command is spoken.',
    perk: 'Empyrean Thunder — immense art power and faster cooldowns.',
  },
  {
    name: 'Immortal', short: 'Immortal', glyph: '☾', speed: 300,
    atk: 25, hp: 27, qi: 8.2, art: 5.2, cd: 0.69, gather: 2.4,
    aura: '#ffd0a1', auraPower: 1.06,
    note: 'Death is a door you no longer need.',
    perk: 'Immortal Shell — your body is a law unto itself.',
  },
  {
    name: 'Transcendent', short: 'Transcendent', glyph: '☁', speed: 306,
    atk: 34, hp: 36, qi: 10, art: 6.2, cd: 0.67, gather: 2.6,
    aura: '#b9f0ff', auraPower: 1.12,
    note: 'The mortal world grows thin and distant.',
    perk: 'Transcendent Step — the heavens can no longer measure you.',
  },
  {
    name: 'Demigod', short: 'Demigod', glyph: '♛', speed: 312,
    atk: 44.2, hp: 46.8, qi: 13, art: 8.1, cd: 0.62, gather: 5.2,
    aura: '#ffe9ad', auraPower: 1.2, stageFree: true,
    note: 'Half mortal, half heaven, and wholly sovereign.',
    perk: 'Sovereign Qi Mastery — all stats +25% per Demigod advance, gathering and forging ×2, and Qi without limit.',
  },
]

// ── number formatting ────────────────────────────────────────────────────────

const SUFFIXES = [
  ['Qa', 1e18],
  ['T', 1e12],
  ['B', 1e9],
  ['M', 1e6],
  ['K', 1e3],
]

function trimDecimal(value) {
  return value >= 100 ? `${Math.round(value)}` : value >= 10 ? value.toFixed(1).replace(/\.0$/, '') : value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
}

export function formatNumber(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '∞'
  const abs = Math.abs(n)
  if (abs < 1000) {
    if (Number.isInteger(n)) return String(n)
    return n.toFixed(1).replace(/\.0$/, '')
  }
  if (abs >= 1e21) return n.toExponential(2).replace('e+', 'e')
  for (const [suffix, size] of SUFFIXES) {
    if (abs >= size) return `${trimDecimal(n / size)}${suffix}`
  }
  return String(Math.round(n))
}

export function formatPercent(value, digits = 0) {
  return `${(value * 100).toFixed(digits).replace(/\.0$/, '')}%`
}

// ── realm helpers ────────────────────────────────────────────────────────────

export function realmOf(player) {
  const index = Math.max(0, Math.min(REALMS.length - 1, player?.realm | 0))
  return REALMS[index]
}

export function stageOf(player) {
  if (realmOf(player).stageFree) return Math.max(1, player?.demigodTier | 0 || 1)
  return Math.max(0, Math.min(2, player?.stage | 0))
}

export function realmLabelOf(player) {
  const realm = realmOf(player)
  if (realm.stageFree) return `${realm.name} +${Math.max(1, player?.demigodTier | 0 || 1)}`
  return `${realm.name} · ${STAGES[stageOf(player)]}`
}

export function nextBreakthroughOf(player) {
  const realm = realmOf(player)
  const stage = stageOf(player)
  if (realm.stageFree) {
    return { kind: 'demigod', label: `Demigod +${stage + 1}`, realm: realm.name, stage: `+${stage + 1}` }
  }
  if (stage < 2) {
    return { kind: 'stage', label: `${realm.name} · ${STAGES[stage + 1]}`, realm: realm.name, stage: STAGES[stage + 1] }
  }
  const next = REALMS[Math.min(REALMS.length - 1, (player.realm | 0) + 1)]
  if (next.stageFree) {
    return { kind: 'realm', label: `${next.name} +1`, realm: next.name, stage: '+1' }
  }
  return { kind: 'realm', label: `${next.name} · Early`, realm: next.name, stage: 'Early' }
}

// ── cultivation arts ─────────────────────────────────────────────────────────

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
    dmg: 0, kind: 'heal', heal: 0.3, shield: 0.10, shieldDuration: 5,
    color: '#9cf0b5', glyph: '✿',
    desc: 'Draw in ambient qi to mend wounds and weave a shield worth 10% of Max HP for 5 seconds.',
  },
]

// ── items ────────────────────────────────────────────────────────────────────

function herb(name, heal, color, tier, desc, qi = 0) {
  return { name, kind: 'herb', heal, qi, color, tier, desc }
}

function mat(name, color, tier, desc) {
  return { name, kind: 'mat', color, tier, desc }
}

export const ITEMS = {
  // legacy herbs kept forever for save compatibility
  spirit_herb: herb('Spirit Herb', 32, '#8fd47a', 1, 'Restores 32 HP.'),
  jade_herb: herb('Jade Herb', 64, '#7fe3b0', 2, 'Restores 64 HP.'),
  cloud_lotus: herb('Cloud Lotus', 0.55, '#bfe1ff', 13, 'Restores 55% HP and 45 Qi.', 45),

  marsh_reed: herb('Marsh Reed', 0.3, '#7fc9b0', 2, 'Restores 30% HP.'),
  ironwood_bark: herb('Ironwood Bark', 0.34, '#c9a46a', 3, 'Restores 34% HP.'),
  ember_leaf: herb('Ember Leaf', 0.38, '#ff8a5c', 4, 'Restores 38% HP.'),
  windbloom: herb('Windbloom', 0.42, '#ffe08a', 5, 'Restores 42% HP.'),
  jade_lotus: herb('Jade Lotus', 0.46, '#7fffd0', 6, 'Restores 46% HP and 30 Qi.', 30),
  ancient_moss: herb('Ancient Moss', 0.5, '#8fd47a', 7, 'Restores 50% HP.'),
  ruin_blossom: herb('Ruin Blossom', 0.52, '#c9b27a', 8, 'Restores 52% HP.'),
  cinder_root: herb('Cinder Root', 0.54, '#ff7a4a', 9, 'Restores 54% HP.'),
  starfall_daisy: herb('Starfall Daisy', 0.56, '#9ad8ff', 10, 'Restores 56% HP.'),
  thunder_herb: herb('Thunder Herb', 0.58, '#c9b3ff', 11, 'Restores 58% HP.'),
  abyss_bloom: herb('Abyss Bloom', 0.6, '#ff5a7a', 12, 'Restores 60% HP.'),
  primordial_lotus: herb('Primordial Lotus', 0.8, '#ffe9ad', 14, 'Restores 80% HP and 200 Qi.', 200),

  // legacy ores kept forever for save compatibility
  iron_ore: mat('Iron Ore', '#a8adb8', 1, 'Refines into sword steel.'),
  spirit_crystal: mat('Spirit Crystal', '#c9a8ff', 8, 'Hums with refined qi.'),

  bog_iron: mat('Bog Iron', '#7fa89a', 2, 'Dense ore drawn from black water.'),
  ironwood_ore: mat('Ironwood Ore', '#b09060', 3, 'Bark-bound metal from the foothills.'),
  crimson_ore: mat('Crimson Ore', '#c95a4a', 4, 'Warm to the touch and faintly red.'),
  gale_ore: mat('Gale Ore', '#d8c48a', 5, 'Wind-polished stone with an iron core.'),
  lake_crystal: mat('Lake Crystal', '#7fe3d4', 6, 'A clear stone full of slow water qi.'),
  verdant_ore: mat('Verdant Ore', '#7fc98a', 7, 'Ore threaded with living roots.'),
  obsidian_ore: mat('Obsidian Ore', '#b04a3a', 9, 'Volcanic glass that remembers fire.'),
  starlight_ore: mat('Starlight Ore', '#9ad8ff', 10, 'A fallen star, still cold and bright.'),
  storm_ore: mat('Storm Ore', '#b9b3ff', 11, 'Thunder sleeps inside this metal.'),
  void_ore: mat('Void Ore', '#d06a9a', 12, 'Light bends away from its surface.'),
  cloud_crystal: mat('Cloud Crystal', '#b9f0ff', 13, 'A wisp of heaven made solid.'),
  primordial_ore: mat('Primordial Ore', '#ffe9ad', 14, 'The first metal, older than the sky.'),

  spirit_surge_pill: {
    name: 'Spirit Surge Pill', kind: 'pill', tier: 1, color: '#7fe3d4', buff: 'surge',
    desc: 'Doubles Spirit Qi gain for 90 seconds.',
  },
  jade_body_elixir: {
    name: 'Jade Body Elixir', kind: 'pill', tier: 1, color: '#9cf0b5', buff: 'jade',
    desc: 'Reduces all damage taken by 30% for 60 seconds.',
  },
  breakthrough_pill: {
    name: 'Breakthrough Pill', kind: 'pill', tier: 1, color: '#ffe27a', buff: 'breakthrough',
    desc: 'Raises your breakthrough success chance by 25% until the next success; a success also grants +10% permanent stats.',
  },
}

export const RECIPES = {
  surge: {
    id: 'surge', item: 'spirit_surge_pill', name: 'Spirit Surge Pill',
    herbs: 3, ores: 0, color: '#7fe3d4',
    desc: 'Double Spirit Qi gain for 90 seconds.',
  },
  jade: {
    id: 'jade', item: 'jade_body_elixir', name: 'Jade Body Elixir',
    herbs: 4, ores: 1, color: '#9cf0b5',
    desc: 'Take 30% less damage for 60 seconds.',
  },
  breakthrough: {
    id: 'breakthrough', item: 'breakthrough_pill', name: 'Breakthrough Pill',
    herbs: 6, ores: 3, color: '#ffe27a',
    desc: 'Raises your breakthrough success chance by 25% until the next success; a success also grants +10% permanent stats.',
  },
}

export const BOUNTY_BASE = 4

// ── swords ───────────────────────────────────────────────────────────────────

export const SWORDS = [
  { name: 'Bamboo Sword', bonus: 0, desc: 'A humble practice blade.' },
  { name: 'Azure Spirit Sword', bonus: 5, cost: { iron_ore: 3 }, desc: 'Steel quenched in spring qi.' },
  { name: 'Cloudsever Blade', bonus: 12, cost: { iron_ore: 4, spirit_crystal: 2 }, desc: 'It cuts the mist before it forms.' },
  { name: 'Nine Heavens Immortal Blade', bonus: 22, cost: { spirit_crystal: 5, iron_ore: 2 }, desc: 'A sliver of the firmament made edge.' },
  { name: 'Stormcaller Saber', bonus: 40, cost: { storm_ore: 3, spirit_crystal: 3 }, desc: 'Thunder follows the draw.' },
  { name: 'Starfall Jian', bonus: 68, cost: { starlight_ore: 4, storm_ore: 3 }, desc: 'Forged around a falling star.' },
  { name: 'Abyssal Requiem', bonus: 110, cost: { void_ore: 4, starlight_ore: 3 }, desc: 'The blade drinks the light around it.' },
  { name: 'Cloudsea Dragonblade', bonus: 170, cost: { cloud_crystal: 5, void_ore: 3 }, desc: 'A dragon\'s spine wrapped in cloud.' },
  { name: 'Primordial Heaven Splitter', bonus: 260, cost: { primordial_ore: 5, cloud_crystal: 4 }, desc: 'It remembers the first division of sky and earth.' },
  { name: 'Sovereign Dao Blade', bonus: 400, cost: { primordial_ore: 8, starlight_ore: 5 }, desc: 'A weapon that rules by being drawn.' },
]

export const TEMPER_COST = { primordial_ore: 3, cloud_crystal: 2 }
export const TEMPER_BONUS = 0.08

// ── equipment ─────────────────────────────────────────────────────────────────

// Armor tiers, mirroring the blade. Each tier adds Max HP to the cultivator.
export const ARMORS = [
  { name: 'Wanderer Garb', bonus: 0, desc: 'Cloth of the first pilgrims.' },
  { name: 'Bamboo Scale', bonus: 60, cost: { spirit_herb: 4 }, desc: 'Scales drawn from the valley bamboo.' },
  { name: 'Ironwood Plate', bonus: 150, cost: { ironwood_ore: 3, ironwood_bark: 2 }, desc: 'Bark-bound plates from the foothills.' },
  { name: 'Crimson Plate', bonus: 300, cost: { crimson_ore: 3, ember_leaf: 2 }, desc: 'Riveted plates from the crimson road.' },
  { name: 'Verdant Carapace', bonus: 540, cost: { verdant_ore: 3, ancient_moss: 2 }, desc: 'Shells threaded with living roots.' },
  { name: 'Abyssal Shell', bonus: 900, cost: { void_ore: 3, abyss_bloom: 2 }, desc: 'The dark takes the shape of armor.' },
  { name: 'Cloudsea Shell', bonus: 1300, cost: { cloud_crystal: 3, cloud_lotus: 2 }, desc: 'A shell forged from drifting cloud.' },
  { name: 'Primordial Shell', bonus: 1800, cost: { primordial_ore: 3, primordial_lotus: 2 }, desc: 'The first shell, older than the sky.' },
]

// Jade equipment. Each tier deepens Qi absorption (and meditation) since Qi
// itself has no maximum and can never overflow.
export const JADES = [
  { name: 'Mote Jade', absorb: 0.05, desc: 'A mote of mountain jade that holds one breath of qi.' },
  { name: 'Lotus Jade', absorb: 0.12, cost: { spirit_crystal: 2, jade_lotus: 1 }, desc: 'A lotus sealed within jade.' },
  { name: 'Dragon Jade', absorb: 0.22, cost: { cloud_crystal: 2, cloud_lotus: 1 }, desc: 'Dragon breath, cold and clear.' },
  { name: 'Heaven Jade', absorb: 0.35, cost: { primordial_ore: 2, primordial_lotus: 1 }, desc: 'The heavens pressed their weight into stone.' },
]

// ── 14 regions ───────────────────────────────────────────────────────────────

const REGION_SPECS = [
  {
    name: 'Misty Bamboo Valley', subtitle: 'Where the first breath of qi is drawn',
    kind: 'bamboo', landmark: 'grove', landmarkName: 'Whispering Bamboo',
    ground: '#1f3d2a', groundAlt: '#2c5537',
    decal: ['#26492f', '#2f5a3a', '#1b3624', '#356340', '#3d6c48', '#234430'],
    fog: '#08120e', glow: '#8fd47a', tree: '#4a8a53', treeDark: '#295436', treeLight: '#79c984',
    rock: '#525a5c', rockLight: '#6c7476', path: '#6b6440',
    herb: 'spirit_herb', ore: 'iron_ore', qiPower: 22, enemyKind: 'bamboo',
    boss: 'valley_beast_king', enemies: null,
  },
  {
    name: 'Whispering Brook Marsh', subtitle: 'Black water speaks in a hundred voices',
    kind: 'marsh', landmark: 'spring', landmarkName: 'Whispering Brook',
    ground: '#203c3a', groundAlt: '#2c5450',
    decal: ['#2b4c48', '#35605a', '#1c3634', '#3e6e66', '#28443f', '#32605a'],
    fog: '#071312', glow: '#7fe3d4', tree: '#4f8f7e', treeDark: '#2b564c', treeLight: '#7fc9b5',
    rock: '#536566', rockLight: '#718485', path: '#4f6b63',
    herb: 'marsh_reed', ore: 'bog_iron', qiPower: 32, enemyKind: 'marsh',
    boss: 'mire_serpent', enemies: null,
  },
  {
    name: 'Ironwood Foothills', subtitle: 'Trees like iron, men like rust',
    kind: 'foothills', landmark: 'monument', landmarkName: 'Ironwood Cairn',
    ground: '#3a3226', groundAlt: '#4c4232',
    decal: ['#4a3f2c', '#5a4d35', '#332b20', '#65573b', '#413826', '#544830'],
    fog: '#100d08', glow: '#d8b06a', tree: '#6d5a3a', treeDark: '#40341f', treeLight: '#a08a5c',
    rock: '#7a7466', rockLight: '#9a9282', path: '#6e5c3e',
    herb: 'ironwood_bark', ore: 'ironwood_ore', qiPower: 46, enemyKind: 'foothills',
    boss: 'ironwood_chieftain', enemies: null,
  },
  {
    name: 'Crimson Maple Gorge', subtitle: 'Every leaf remembers a blade',
    kind: 'gorge', landmark: 'grove', landmarkName: 'Crimson Maple',
    ground: '#3a1f1c', groundAlt: '#542b22',
    decal: ['#5a2a20', '#6d3628', '#3e1c18', '#7a3e2c', '#4a241c', '#633126'],
    fog: '#140807', glow: '#ff8a5c', tree: '#a8442f', treeDark: '#5c2418', treeLight: '#d87a54',
    rock: '#6d4a40', rockLight: '#8f6658', path: '#7a3f2c',
    herb: 'ember_leaf', ore: 'crimson_ore', qiPower: 64, enemyKind: 'gorge',
    boss: 'gorge_bandit_lord', enemies: null,
  },
  {
    name: 'Wind-Carved Canyon', subtitle: 'The wind has sanded away every lie',
    kind: 'canyon', landmark: 'monument', landmarkName: 'Wind-Carved Spire',
    ground: '#4a3b27', groundAlt: '#635033',
    decal: ['#6a5638', '#7a6542', '#453521', '#8a7048', '#5a482c', '#755f3c'],
    fog: '#14100a', glow: '#ffd27a', tree: '#8a6b3a', treeDark: '#54401f', treeLight: '#c9a46a',
    rock: '#8a7456', rockLight: '#b0946a', path: '#8c7348',
    herb: 'windbloom', ore: 'gale_ore', qiPower: 88, enemyKind: 'canyon',
    boss: 'canyon_wind_roc', enemies: null,
  },
  {
    name: 'Jade Lotus Lake', subtitle: 'Still water hides a patient hunger',
    kind: 'lake', landmark: 'lake', landmarkName: 'Jade Lotus Lake',
    ground: '#1d3b3d', groundAlt: '#285456',
    decal: ['#2d5a58', '#376a66', '#183234', '#437a72', '#264a48', '#356660'],
    fog: '#071214', glow: '#9cf0d0', tree: '#4a8f7a', treeDark: '#285548', treeLight: '#7fd0b0',
    rock: '#587a7a', rockLight: '#7aa0a0', path: '#48706a',
    herb: 'jade_lotus', ore: 'lake_crystal', qiPower: 116, enemyKind: 'lake',
    boss: 'jade_lotus_leviathan', enemies: null,
  },
  {
    name: 'Ancient Spirit Forest', subtitle: 'The oldest trees are still awake',
    kind: 'forest', landmark: 'grove', landmarkName: 'Elder Grove',
    ground: '#1a3520', groundAlt: '#274d2e',
    decal: ['#21452a', '#2d5c34', '#17301c', '#39703f', '#254d2c', '#336838'],
    fog: '#06110a', glow: '#7dffb0', tree: '#3f8a4c', treeDark: '#204a28', treeLight: '#79d18a',
    rock: '#4f6250', rockLight: '#718a70', path: '#3f5c3e',
    herb: 'ancient_moss', ore: 'verdant_ore', qiPower: 150, enemyKind: 'forest',
    boss: 'elder_verdant_ancient', enemies: null,
  },
  {
    name: 'Sunken Sword Ruins', subtitle: 'A fallen sect, and the blade that outlived it',
    kind: 'ruin', landmark: 'sword', landmarkName: 'Ancient Sword Ruin',
    ground: '#25242b', groundAlt: '#35333c',
    decal: ['#35323a', '#403c45', '#2c2a31', '#4a4550', '#302d35', '#413d47'],
    fog: '#100e14', glow: '#c9b27a', tree: '#4c4658', treeDark: '#2c2835', treeLight: '#7a708c',
    rock: '#5c5664', rockLight: '#837a90', path: '#4c4752',
    herb: 'ruin_blossom', ore: 'spirit_crystal', qiPower: 190, enemyKind: 'ruins',
    boss: 'ancient_sword_wraith', enemies: null,
  },
  {
    name: 'Obsidian Flame Caldera', subtitle: 'The mountain still remembers how to burn',
    kind: 'caldera', landmark: 'caldera', landmarkName: 'Obsidian Heart',
    ground: '#2b1a1a', groundAlt: '#44221c',
    decal: ['#4a2420', '#5c2c24', '#351414', '#6d3628', '#3e1c1a', '#562820'],
    fog: '#160707', glow: '#ff6b3d', tree: '#6a2b24', treeDark: '#3a1512', treeLight: '#b04a34',
    rock: '#4a2a26', rockLight: '#70423a', path: '#6b3026',
    herb: 'cinder_root', ore: 'obsidian_ore', qiPower: 240, enemyKind: 'caldera',
    boss: 'caldera_pyre_lord', enemies: null,
  },
  {
    name: 'Starfall Plateau', subtitle: 'The sky broke here, and never quite healed',
    kind: 'plateau', landmark: 'star', landmarkName: 'Starfall Crater',
    ground: '#232a4a', groundAlt: '#333c66',
    decal: ['#333d6a', '#414d80', '#1e2440', '#5263a0', '#2b3358', '#3c487a'],
    fog: '#080a16', glow: '#9ad8ff', tree: '#5a6aa8', treeDark: '#303a66', treeLight: '#8fa6e0',
    rock: '#6a7290', rockLight: '#949ec0', path: '#5a648c',
    herb: 'starfall_daisy', ore: 'starlight_ore', qiPower: 300, enemyKind: 'plateau',
    boss: 'astral_qilin', enemies: null,
  },
  {
    name: 'Heavenly Thunder Peak', subtitle: 'Thin air, thin veils, and the last altar',
    kind: 'thunder', landmark: 'altar', landmarkName: 'Thunder Altar',
    ground: '#2c3a50', groundAlt: '#3d4f6a',
    decal: ['#41546e', '#4d6382', '#333f52', '#5b7494', '#3a4a60', '#4a5f7c'],
    fog: '#080d16', glow: '#c9b3ff', tree: '#5a6a8a', treeDark: '#334056', treeLight: '#8a9cc0',
    rock: '#6b7890', rockLight: '#96a3bc', path: '#5d6c86',
    herb: 'thunder_herb', ore: 'storm_ore', qiPower: 370, enemyKind: 'thunder',
    boss: 'thunder_sovereign', enemies: null,
  },
  {
    name: 'Ashen Demon Abyss', subtitle: 'Something below is learning your name',
    kind: 'abyss', landmark: 'abyss', landmarkName: 'Demon Rift',
    ground: '#1a141c', groundAlt: '#2a1f2c',
    decal: ['#2f2232', '#3c2a40', '#170f19', '#4a3450', '#241a27', '#35253a'],
    fog: '#060408', glow: '#ff5a7a', tree: '#4a2f4a', treeDark: '#261826', treeLight: '#805880',
    rock: '#4a3a4a', rockLight: '#705a70', path: '#3a2a3a',
    herb: 'abyss_bloom', ore: 'void_ore', qiPower: 460, enemyKind: 'abyss',
    boss: 'abyssal_warden', enemies: null,
  },
  {
    name: 'Celestial Cloud Sea', subtitle: 'Islands of cloud drift above the mortal sky',
    kind: 'cloudsea', landmark: 'monument', landmarkName: 'Cloud Sea Gate',
    ground: '#334a5c', groundAlt: '#46647a',
    decal: ['#4d6c84', '#5a7c96', '#3d586e', '#6a8ca6', '#466278', '#557690'],
    fog: '#0a141c', glow: '#b9f0ff', tree: '#6a9ab0', treeDark: '#3d6478', treeLight: '#a0d4e8',
    rock: '#7a9aac', rockLight: '#a6c6d8', path: '#7290a0',
    herb: 'cloud_lotus', ore: 'cloud_crystal', qiPower: 580, enemyKind: 'cloudsea',
    boss: 'cloud_sea_patriarch', enemies: null,
  },
  {
    name: 'Primordial Nine-Heavens Throne', subtitle: 'The first throne, and the last question',
    kind: 'throne', landmark: 'throne', landmarkName: 'Nine-Heavens Throne',
    ground: '#2a2440', groundAlt: '#3c3458',
    decal: ['#423a62', '#51477a', '#332b4c', '#665a98', '#382f52', '#4a4070'],
    fog: '#0a0814', glow: '#ffe9ad', tree: '#7a6aa0', treeDark: '#453a66', treeLight: '#b0a0d8',
    rock: '#6a5e88', rockLight: '#9a8cb8', path: '#6a5a88',
    herb: 'primordial_lotus', ore: 'primordial_ore', qiPower: 760, enemyKind: 'throne',
    boss: 'nine_heavens_sovereign', enemies: null,
  },
]

const BEAST_NAMES = [
  ['Ashen Wolf', 'Jade Rabbit', 'Elder Ashen Wolf'],
  ['Mist Stalker', 'Bog Toad', 'Mire Wretch'],
  ['Stonefang Boar', 'Iron Ape', 'Ironwood Brute'],
  ['Flame Wolf', 'Rogue Disciple', 'Crimson Raider'],
  ['Gale Hawk', 'Sand Scorpion', 'Canyon Ravager'],
  ['Spirit Koi', 'Water Wraith', 'Lotus Serpent'],
  ['Thorn Treant', 'Moss Golem', 'Verdant Colossus'],
  ['Haunted Armor', 'Blade Specter', 'Ruin Revenant'],
  ['Magma Hound', 'Cinder Elemental', 'Obsidian Behemoth'],
  ['Astral Fox', 'Starlight Sentinel', 'Celestial Stalker'],
  ['Storm Wyvern', 'Lightning Sprite', 'Thunder Behemoth'],
  ['Abyssal Fiend', 'Shadow Reaper', 'Void Devourer'],
  ['Cloud Dragon', 'Void Walker', 'Sky Leviathan'],
  ['Demigod Construct', 'Primordial Avatar', 'Heaven Warden'],
]

const BEAST_SHAPES = [
  ['wolf', 'spirit', 'wolf'],
  ['wraith', 'golem', 'wraith'],
  ['wolf', 'golem', 'golem'],
  ['wolf', 'wraith', 'wraith'],
  ['roc', 'golem', 'roc'],
  ['spirit', 'spirit', 'serpent'],
  ['golem', 'golem', 'golem'],
  ['golem', 'wraith', 'wraith'],
  ['wolf', 'spirit', 'golem'],
  ['spirit', 'golem', 'wolf'],
  ['drake', 'spirit', 'golem'],
  ['wraith', 'wraith', 'wraith'],
  ['drake', 'wraith', 'serpent'],
  ['golem', 'spirit', 'golem'],
]

function makeBeastId(index, slot) {
  return `r${index + 1}_${['melee', 'ranged', 'elite'][slot]}`
}

function scalePow(base, factor, index) {
  return Math.round(base * Math.pow(factor, index))
}

export const BEASTS = {}
REGION_SPECS.forEach((region, index) => {
  const names = BEAST_NAMES[index]
  const shapes = BEAST_SHAPES[index]
  for (let slot = 0; slot < 3; slot++) {
    const id = makeBeastId(index, slot)
    const ranged = slot === 1
    const elite = slot === 2
    // Base values are shared across regions. makeEnemy() scales them by the
    // region's realm: normal beasts at Early, elites at Mid, guardians at Peak.
    const hp = Math.round(38 * (ranged ? 0.88 : 1) * (elite ? 1.6 : 1))
    const atk = Math.round(5 * (ranged ? 0.9 : 1) * (elite ? 1.3 : 1))
    const qi = scalePow(8 * (ranged ? 1.2 : 1) * (elite ? 1.5 : 1), 1.42, index)
    const silverLow = scalePow(2 * (elite ? 1.8 : 1), 1.4, index)
    BEASTS[id] = {
      id, name: names[slot], hp, atk,
      speed: 92 + index * 3 + (ranged ? 18 : 0) - (elite ? 8 : 0),
      r: (ranged ? 15 : 18) + index * 0.35 + (elite ? 4 : 0),
      shape: shapes[slot], color: region.treeLight, dark: region.treeDark,
      qi, silver: [silverLow, Math.round(silverLow * 2.4)], aggro: 300 + index * 12,
      ranged, elite, preferredRange: ranged ? 230 + index * 8 : 0,
    }
    region.enemies = region.enemies || []
    if (!region.enemies.includes(id)) region.enemies.push(id)
  }
})

const BOSS_SPECS = [
  ['Valley Beast King', 'King of the Bamboo Wilds', 'wolf', '#9ad47a', '#34502f'],
  ['Mire Serpent', 'The Voice Beneath the Brook', 'serpent', '#5fbfb0', '#225c55'],
  ['Ironwood Chieftain', 'Warden of the Ironwood', 'golem', '#b09060', '#4d3a24'],
  ['Gorge Bandit Lord', 'Master of the Crimson Road', 'wraith', '#d86a4a', '#5c2418'],
  ['Canyon Wind-Roc', 'Terror of the Carved Sky', 'roc', '#e0c48a', '#6d5a2c'],
  ['Jade Lotus Leviathan', 'The Stillness Beneath the Lake', 'serpent', '#5fd0b0', '#1e5c4c'],
  ['Elder Verdant Ancient', 'The First Tree Awake', 'golem', '#6fbf78', '#235c2c'],
  ['Ancient Sword Wraith', 'The Blade That Never Fell', 'wraith', '#b9c8f0', '#3b4566'],
  ['Caldera Pyre-Lord', 'The Mountain\'s Burning Heart', 'drake', '#ff7a4a', '#5c1e14'],
  ['Astral Qilin', 'Walker Between Falling Stars', 'drake', '#9ad8ff', '#334a80'],
  ['Thunder Sovereign', 'Crowned in Living Lightning', 'drake', '#c9b3ff', '#4a3a70'],
  ['Abyssal Warden', 'Keeper of the Demon Rift', 'wraith', '#ff5a7a', '#4a1c2c'],
  ['Cloud Sea Patriarch', 'Lord of the Drifting Isles', 'serpent', '#b9f0ff', '#3d6478'],
  ['Nine-Heavens Sovereign', 'The First Throne, the Last Question', 'golem', '#ffe9ad', '#66582c'],
]

export const BOSSES = {}
BOSS_SPECS.forEach((spec, index) => {
  const [name, title, shape, color, dark] = spec
  const id = [
    'valley_beast_king', 'mire_serpent', 'ironwood_chieftain', 'gorge_bandit_lord',
    'canyon_wind_roc', 'jade_lotus_leviathan', 'elder_verdant_ancient', 'ancient_sword_wraith',
    'caldera_pyre_lord', 'astral_qilin', 'thunder_sovereign', 'abyssal_warden',
    'cloud_sea_patriarch', 'nine_heavens_sovereign',
  ][index]
  const hp = 420
  const qi = scalePow(70, 1.48, index)
  const silverLow = scalePow(40, 1.45, index)
  BOSSES[id] = {
    id, name, title, shape, color, dark,
    hp, atk: 11,
    speed: 96 + index * 2,
    r: 30 + index * 0.9,
    qi, silver: [silverLow, Math.round(silverLow * 1.7)],
    aggro: 480,
    shield: Math.round(hp * 0.45),
    heavy: { radius: 104 + index * 2, delay: 1.25, mult: 1.75 },
    scalesWithDemigod: index === 13,
    isFinal: index === 13,
  }
})

// ── zones ────────────────────────────────────────────────────────────────────

function buildZone(index) {
  const spec = REGION_SPECS[index]
  const id = `map${index + 1}`
  const w = 4800
  const h = 3600
  const spawn = { x: 2400, y: 2040 }
  const shrine = { x: 2240, y: 2200, name: `${spec.name} Wayshrine` }
  const portals = []
  if (index > 0) {
    portals.push({
      x: 160, y: 1800, r: 92, to: `map${index}`, tx: 4440, ty: 1800,
      label: REGION_SPECS[index - 1].name,
    })
  }
  if (index < REGION_SPECS.length - 1) {
    portals.push({
      x: 4640, y: 1800, r: 92, to: `map${index + 2}`, tx: 400, ty: 1800,
      label: REGION_SPECS[index + 1].name,
      requiresGuardian: spec.boss,
    })
  }
  const meditation = {
    x: 1520 + (index % 3) * 92,
    y: 1400 + (index % 4) * 68,
    r: 184,
    name: `${spec.name} Meditation Circle`,
  }
  const npc = {
    x: Math.max(150, Math.round(meditation.x + meditation.r * 0.22)),
    y: Math.min(h - 150, Math.round(meditation.y - meditation.r * 0.22)),
    r: 46,
    name: `${spec.name} Elder`,
    title: 'Keeper of the Inner Gate',
  }
  const landmarks = [
    { x: 2640, y: 1200, r: 328, kind: spec.landmark, name: spec.landmarkName },
  ]
  const boss = { type: spec.boss, x: 3480, y: 1440 }
  return {
    id,
    index,
    realm: index,
    name: spec.name,
    subtitle: spec.subtitle,
    w, h,
    kind: spec.kind,
    ground: spec.ground,
    groundAlt: spec.groundAlt,
    decal: spec.decal,
    fog: spec.fog,
    glow: spec.glow,
    tree: spec.tree,
    treeDark: spec.treeDark,
    treeLight: spec.treeLight,
    rock: spec.rock,
    rockLight: spec.rockLight,
    path: spec.path,
    spawn,
    paths: [
      [[160, 1800], [1240, 1900], [2400, 2040], [3600, 1920], [4640, 1800]],
      [[2400, 2040], [2480, 1520], [2640, 1200]],
      [[2480, 1520], [3080, 1400], [3480, 1440]],
    ],
    portals,
    shrines: [shrine],
    meditation,
    npc,
    landmarks,
    boss,
    nodes: {
      qi: 0,
      herb: 8 + Math.floor(index * 0.5),
      ore: 3 + Math.floor(index * 0.35),
    },
    enemies: spec.enemies,
    enemyCount: 10 + Math.floor(index * 0.6),
    herb: spec.herb,
    ore: spec.ore,
    qiPower: spec.qiPower,
  }
}

export const ZONE_ORDER = REGION_SPECS.map((_, index) => `map${index + 1}`)
export const ZONES = {}
ZONE_ORDER.forEach((id, index) => {
  ZONES[id] = buildZone(index)
})

export const GUARDIAN_IDS = ZONE_ORDER.map(id => ZONES[id].boss.type)

export const LEGACY_ZONE_MAP = {
  valley: 'map1',
  ruin: 'map8',
  peak: 'map11',
}

export const LEGACY_BOSS_MAP = {
  jade_serpent: 'valley_beast_king',
  sword_wraith: 'ancient_sword_wraith',
  sky_roc: 'thunder_sovereign',
}
