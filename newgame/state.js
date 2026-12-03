// Player state, derived stats, cultivation progression, inventory, and saves.

import {
  REALMS, SWORDS, ARMORS, JADES, ITEMS, ZONES, BOSSES, SAVE_KEY, SAVE_VERSION,
  LEGACY_ZONE_MAP, LEGACY_BOSS_MAP, RECIPES, BOUNTY_BASE,
  TEMPER_COST, TEMPER_BONUS, formatNumber, realmOf,
} from './data.js'

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function realmIndex(player) {
  return clamp(Number(player.realm) | 0, 0, REALMS.length - 1)
}

function stageIndex(player) {
  const realm = REALMS[realmIndex(player)]
  if (realm.stageFree) return 0
  return clamp(Number(player.stage) | 0, 0, 2)
}

function demigodTier(player) {
  return Math.max(1, Number(player.demigodTier) | 0 || 1)
}

// Every minor breakthrough is a permanent +10% to all combat stats, and every
// major realm breakthrough is a permanent +25%. Growth is cumulative across
// realms, so it never resets when you enter a new heaven.
const BASE_HP = 100
const BASE_ATK = 14
const BASE_QI = 120
const STAGE_GROWTH = 1.10
const REALM_GROWTH = 1.25
const SPEED_GROWTH_EXP = 0.1
const SPEED_GROWTH_CAP = 2.2
const REALM_CHANCE_PENALTY = 0.05
const STAGE_CHANCE_PENALTY = 0.025
const MIN_BREAKTHROUGH_CHANCE = 0.10

function stageBreakthroughs(player) {
  const realm = REALMS[realmIndex(player)]
  const completed = realmIndex(player) * 2
  return realm.stageFree ? completed : completed + stageIndex(player)
}

function realmBreakthroughs(player) {
  const realm = REALMS[realmIndex(player)]
  const extraTiers = realm.stageFree ? Math.max(0, demigodTier(player) - 1) : 0
  return realmIndex(player) + extraTiers
}

export function breakthroughScaleOf(player) {
  return Math.pow(STAGE_GROWTH, stageBreakthroughs(player))
    * Math.pow(REALM_GROWTH, realmBreakthroughs(player))
}

// Breakthroughs are never guaranteed for long: each completed stage lowers the
// next attempt by 2.5%, each completed realm by 5%, floored at 10%. Pills add
// a temporary bonus that is consumed by the next successful breakthrough.
export function breakthroughChanceOf(player) {
  const penalty = stageBreakthroughs(player) * STAGE_CHANCE_PENALTY
    + realmBreakthroughs(player) * REALM_CHANCE_PENALTY
  const pill = Math.max(0, Number(player.pendingBreakthroughChance) || 0)
  return clamp(1 - penalty + pill, MIN_BREAKTHROUGH_CHANCE, 1)
}

function permanentScale(player) {
  return 1 + Math.max(0, Number(player.permanentBonus) || 0)
}

export function createPlayer() {
  const spawn = ZONES.map1.spawn
  const player = {
    x: spawn.x,
    y: spawn.y,
    zone: 'map1',
    realm: 0,
    stage: 0,
    demigodTier: 1,
    qi: 0,
    hp: 100,
    silver: 0,
    stones: 0,
    swordTier: 0,
    forgeTemper: 0,
    armorTier: 0,
    jadeTier: 0,
    inventory: { spirit_herb: 2 },
    discovered: {},
    bosses: {},
    kills: 0,
    playtime: 0,
    ascended: false,
    permanentBonus: 0,
    pendingBreakthroughBonus: 0,
    pendingBreakthroughChance: 0,
    shield: 0,
    shieldTimer: 0,
    buffs: { surge: 0, jade: 0 },
    bounty: null,
    quest: null,
    flight: false,
    meditating: false,
  }
  player.hp = maxHpOf(player)
  return player
}

// ── derived stats ────────────────────────────────────────────────────────────

export function maxHpOf(player) {
  const armor = ARMORS[clamp(Number(player.armorTier) | 0, 0, ARMORS.length - 1)] || ARMORS[0]
  return Math.max(1, Math.round(BASE_HP * breakthroughScaleOf(player) * permanentScale(player)) + armor.bonus)
}

export function atkOf(player) {
  const sword = SWORDS[clamp(Number(player.swordTier) | 0, 0, SWORDS.length - 1)] || SWORDS[0]
  const temper = 1 + Math.max(0, Number(player.forgeTemper) || 0) * TEMPER_BONUS
  return Math.max(1,
    (BASE_ATK + sword.bonus) * breakthroughScaleOf(player) * permanentScale(player) * temper,
  )
}

export function speedOf(player) {
  const realm = REALMS[realmIndex(player)]
  // Movement grows more slowly than combat stats so the doubled maps stay
  // readable and touch controls stay precise.
  const growth = Math.min(SPEED_GROWTH_CAP, Math.pow(breakthroughScaleOf(player), SPEED_GROWTH_EXP))
  return realm.speed * growth * (player.flight ? 1.45 : 1)
}

// Qi has no maximum. This is only the amount needed to attempt the next
// breakthrough; Qi above it is kept, never clipped.
export function qiRequirementOf(player) {
  return Math.max(1, Math.round(BASE_QI * breakthroughScaleOf(player)))
}

export function qiAbsorbOf(player) {
  const surge = player.buffs && player.buffs.surge > 0 ? 2 : 1
  const jade = JADES[clamp(Number(player.jadeTier) | 0, 0, JADES.length - 1)] || JADES[0]
  return breakthroughScaleOf(player) * permanentScale(player) * (1 + (jade.absorb || 0)) * surge
}

export function artPowerOf(player) {
  return breakthroughScaleOf(player) * permanentScale(player)
}

export function artCooldownOf(player, base) {
  return base * REALMS[realmIndex(player)].cd
}

export function gatherMultOf(player) {
  return breakthroughScaleOf(player) * permanentScale(player)
}

export function damageTakenMult(player) {
  return player.buffs && player.buffs.jade > 0 ? 0.7 : 1
}

// Meditation draws ambient qi continuously. The rate scales with the next
// breakthrough requirement, the region's richness, jade, and Spirit Surge, so
// it stays useful from the first valley to the Primordial Throne.
export function meditationRateOf(player, zone) {
  const zoneIndex = Math.max(0, Number(zone?.index) | 0)
  const zoneBonus = 1 + zoneIndex * 0.03
  const surge = player.buffs && player.buffs.surge > 0 ? 2 : 1
  const jade = JADES[clamp(Number(player.jadeTier) | 0, 0, JADES.length - 1)] || JADES[0]
  return Math.max(1, qiRequirementOf(player) * 0.02 * zoneBonus * surge * (1 + (jade.absorb || 0)))
}

// Qi is uncapped. It can rise forever from meditation, kills, and herbs.
export function addQi(player, amount) {
  const before = player.qi
  player.qi = Math.max(0, player.qi + amount)
  return player.qi - before
}

export function gainQi(player, amount) {
  return addQi(player, amount * qiAbsorbOf(player))
}

export function addSilver(player, amount) {
  player.silver = Math.max(0, player.silver + Math.round(amount))
}

export function addStones(player, amount) {
  player.stones = Math.max(0, player.stones + Math.round(amount))
}

export function addItem(player, id, count = 1) {
  player.inventory[id] = (player.inventory[id] || 0) + count
}

export function itemCount(player, id) {
  return player.inventory[id] || 0
}

export function herbCount(player) {
  return Object.entries(player.inventory).reduce((sum, [id, count]) => (
    ITEMS[id]?.kind === 'herb' ? sum + count : sum
  ), 0)
}

export function oreCount(player) {
  return Object.entries(player.inventory).reduce((sum, [id, count]) => (
    ITEMS[id]?.kind === 'mat' ? sum + count : sum
  ), 0)
}

function consumeKind(player, kind, amount) {
  let left = amount
  const entries = Object.entries(player.inventory)
    .filter(([id, count]) => count > 0 && ITEMS[id]?.kind === kind)
    .sort((a, b) => (ITEMS[a[0]]?.tier || 0) - (ITEMS[b[0]]?.tier || 0))
  const total = entries.reduce((sum, [, count]) => sum + count, 0)
  if (total < amount) return false
  for (const [id, count] of entries) {
    if (left <= 0) break
    const used = Math.min(count, left)
    player.inventory[id] = count - used
    if (player.inventory[id] <= 0) delete player.inventory[id]
    left -= used
  }
  return true
}

export function useItem(player, id) {
  const item = ITEMS[id]
  const have = itemCount(player, id)
  if (!item || have <= 0) return { ok: false, message: 'Nothing to use.' }

  if (item.kind === 'pill') {
    player.inventory[id] = have - 1
    if (player.inventory[id] <= 0) delete player.inventory[id]
    player.buffs = player.buffs || {}
    if (item.buff === 'surge') {
      player.buffs.surge = (player.buffs.surge || 0) + 90
      return { ok: true, message: `${item.name} — Spirit Qi gain doubled for 90s.` }
    }
    if (item.buff === 'jade') {
      player.buffs.jade = (player.buffs.jade || 0) + 60
      return { ok: true, message: `${item.name} — damage taken reduced by 30% for 60s.` }
    }
    if (item.buff === 'breakthrough') {
      player.pendingBreakthroughBonus = (player.pendingBreakthroughBonus || 0) + 0.1
      player.pendingBreakthroughChance = Math.min(1, (player.pendingBreakthroughChance || 0) + 0.25)
      return { ok: true, message: `${item.name} — next breakthrough gains +25% success chance; a success also grants +10% permanent stats.` }
    }
    return { ok: true, message: `Used ${item.name}.` }
  }

  if (item.kind !== 'herb') return { ok: false, message: 'That cannot be used.' }

  const max = maxHpOf(player)
  if (player.hp >= max && !item.qi) {
    return { ok: false, message: 'You are already whole.' }
  }
  player.inventory[id] = have - 1
  if (player.inventory[id] <= 0) delete player.inventory[id]
  const healed = typeof item.heal === 'number' && item.heal < 1
    ? Math.round(max * item.heal)
    : Math.round(item.heal || 0)
  player.hp = Math.min(max, player.hp + healed)
  if (item.qi) addQi(player, item.qi)
  const bits = []
  if (healed) bits.push(`+${formatNumber(healed)} HP`)
  if (item.qi) bits.push(`+${formatNumber(item.qi)} Qi`)
  return { ok: true, message: `${item.name} — ${bits.join(', ')}` }
}

// ── alchemy ──────────────────────────────────────────────────────────────────

export function canCraft(player, recipeId) {
  const recipe = RECIPES[recipeId]
  if (!recipe) return { ok: false, message: 'Unknown recipe.' }
  if (herbCount(player) < recipe.herbs) {
    return { ok: false, message: `Need ${recipe.herbs} herbs (you have ${herbCount(player)}).` }
  }
  if (oreCount(player) < recipe.ores) {
    return { ok: false, message: `Need ${recipe.ores} ore (you have ${oreCount(player)}).` }
  }
  return { ok: true }
}

export function craft(player, recipeId) {
  const recipe = RECIPES[recipeId]
  const check = canCraft(player, recipeId)
  if (!check.ok) return check
  consumeKind(player, 'herb', recipe.herbs)
  consumeKind(player, 'mat', recipe.ores)
  addItem(player, recipe.item, 1)
  return { ok: true, message: `Brewed ${recipe.name}.` }
}

// ── forging ──────────────────────────────────────────────────────────────────

function forgeCostScale(player) {
  return realmIndex(player) === REALMS.length - 1 ? 0.5 : 1
}

export function upgradeCost(player) {
  const next = SWORDS[player.swordTier + 1]
  if (!next || !next.cost) return null
  const scale = forgeCostScale(player)
  const out = {}
  for (const [id, need] of Object.entries(next.cost)) {
    out[id] = Math.max(1, Math.ceil(need * scale))
  }
  return out
}

export function canUpgradeSword(player) {
  const cost = upgradeCost(player)
  if (!cost) return { ok: false, message: 'Your blade has reached its final form. Temper it instead.' }
  for (const [id, need] of Object.entries(cost)) {
    if (itemCount(player, id) < need) {
      return { ok: false, message: `Need ${need}× ${ITEMS[id]?.name || id}.` }
    }
  }
  return { ok: true }
}

export function upgradeSword(player) {
  const check = canUpgradeSword(player)
  if (!check.ok) return check
  const cost = upgradeCost(player)
  for (const [id, need] of Object.entries(cost)) {
    player.inventory[id] -= need
    if (player.inventory[id] <= 0) delete player.inventory[id]
  }
  player.swordTier += 1
  return { ok: true, message: `Forged ${SWORDS[player.swordTier].name}.` }
}

export function temperCost(player) {
  const scale = forgeCostScale(player)
  const out = {}
  for (const [id, need] of Object.entries(TEMPER_COST)) {
    out[id] = Math.max(1, Math.ceil(need * scale))
  }
  return out
}

export function canTemperSword(player) {
  if (player.swordTier < SWORDS.length - 1) {
    return { ok: false, message: 'Forge the final blade before tempering it.' }
  }
  const cost = temperCost(player)
  for (const [id, need] of Object.entries(cost)) {
    if (itemCount(player, id) < need) {
      return { ok: false, message: `Need ${need}× ${ITEMS[id]?.name || id}.` }
    }
  }
  return { ok: true }
}

export function temperSword(player) {
  const check = canTemperSword(player)
  if (!check.ok) return check
  const cost = temperCost(player)
  for (const [id, need] of Object.entries(cost)) {
    player.inventory[id] -= need
    if (player.inventory[id] <= 0) delete player.inventory[id]
  }
  player.forgeTemper = (player.forgeTemper || 0) + 1
  return {
    ok: true,
    message: `Blade tempered ×${player.forgeTemper} — +${Math.round(player.forgeTemper * TEMPER_BONUS * 100)}% ATK.`,
  }
}

// ── armor ─────────────────────────────────────────────────────────────────────

export function armorOf(player) {
  return ARMORS[clamp(Number(player.armorTier) | 0, 0, ARMORS.length - 1)] || ARMORS[0]
}

export function armorUpgradeCost(player) {
  const next = ARMORS[player.armorTier + 1]
  if (!next || !next.cost) return null
  const scale = forgeCostScale(player)
  const out = {}
  for (const [id, need] of Object.entries(next.cost)) {
    out[id] = Math.max(1, Math.ceil(need * scale))
  }
  return out
}

export function canUpgradeArmor(player) {
  const cost = armorUpgradeCost(player)
  if (!cost) return { ok: false, message: 'Your armor has reached its final form.' }
  for (const [id, need] of Object.entries(cost)) {
    if (itemCount(player, id) < need) {
      return { ok: false, message: `Need ${need}× ${ITEMS[id]?.name || id}.` }
    }
  }
  return { ok: true }
}

export function upgradeArmor(player) {
  const check = canUpgradeArmor(player)
  if (!check.ok) return check
  const cost = armorUpgradeCost(player)
  for (const [id, need] of Object.entries(cost)) {
    player.inventory[id] -= need
    if (player.inventory[id] <= 0) delete player.inventory[id]
  }
  player.armorTier += 1
  return { ok: true, message: `Forged ${ARMORS[player.armorTier].name}.` }
}

// ── jade equipment ───────────────────────────────────────────────────────────

export function jadeOf(player) {
  return JADES[clamp(Number(player.jadeTier) | 0, 0, JADES.length - 1)] || JADES[0]
}

export function jadeUpgradeCost(player) {
  const next = JADES[player.jadeTier + 1]
  if (!next || !next.cost) return null
  const scale = forgeCostScale(player)
  const out = {}
  for (const [id, need] of Object.entries(next.cost)) {
    out[id] = Math.max(1, Math.ceil(need * scale))
  }
  return out
}

export function canUpgradeJade(player) {
  const cost = jadeUpgradeCost(player)
  if (!cost) return { ok: false, message: 'Your jade has been perfected.' }
  for (const [id, need] of Object.entries(cost)) {
    if (itemCount(player, id) < need) {
      return { ok: false, message: `Need ${need}× ${ITEMS[id]?.name || id}.` }
    }
  }
  return { ok: true }
}

export function upgradeJade(player) {
  const check = canUpgradeJade(player)
  if (!check.ok) return check
  const cost = jadeUpgradeCost(player)
  for (const [id, need] of Object.entries(cost)) {
    player.inventory[id] -= need
    if (player.inventory[id] <= 0) delete player.inventory[id]
  }
  player.jadeTier += 1
  return { ok: true, message: `Tempered ${JADES[player.jadeTier].name}.` }
}

// ── breakthrough ─────────────────────────────────────────────────────────────

function snapshot(player) {
  return {
    atk: atkOf(player),
    hp: maxHpOf(player),
    qi: qiAbsorbOf(player),
    art: artPowerOf(player),
    gather: gatherMultOf(player),
    speed: speedOf(player),
  }
}

function statLine(label, before, after) {
  const pct = before > 0 ? (after / before - 1) * 100 : 0
  if (pct <= 0.5) return `${label} ×1.00`
  return `${label} +${pct.toFixed(0)}%`
}

export function breakthrough(player) {
  const realmIdx = realmIndex(player)
  const realm = REALMS[realmIdx]
  const qiCost = qiRequirementOf(player)
  if (player.qi < qiCost - 0.0001) {
    return { ok: false, message: 'Your qi has not yet reached the breakthrough threshold.' }
  }

  const chance = breakthroughChanceOf(player)
  if (Math.random() > chance) {
    const pillHeld = (player.pendingBreakthroughChance || 0) > 0
    player.qi = Math.max(0, player.qi - qiCost)
    return {
      ok: false,
      failed: true,
      kind: 'failed',
      label: 'Breakthrough Failed',
      chance,
      lines: [
        `Success chance ${Math.round(chance * 100)}%`,
        'Qi spent',
        pillHeld ? 'Pill bonus retained' : 'No realm advance',
      ],
      perk: 'Brew a Breakthrough Pill at a wayshrine to raise your next attempt.',
      message: `Breakthrough failed — ${Math.round(chance * 100)}% chance. Qi spent.`,
    }
  }

  const before = snapshot(player)
  let kind
  let label
  let perk

  if (realm.stageFree) {
    kind = 'demigod'
    player.demigodTier = demigodTier(player) + 1
    label = `Demigod +${player.demigodTier}`
    perk = 'Sovereign Qi Mastery +25% — all stats, Qi absorption, and Art power rise again.'
    player.stage = 0
  } else if ((Number(player.stage) | 0) < 2) {
    kind = 'stage'
    player.stage = (Number(player.stage) | 0) + 1
    label = `${realm.name} · ${['Early', 'Mid', 'Peak'][player.stage]}`
    perk = player.stage === 2
      ? `Peak of ${realm.name} reached. The next step is a major realm breakthrough.`
      : `The ${['Early', 'Mid', 'Peak'][player.stage]} stage of ${realm.name}.`
  } else {
    kind = 'realm'
    player.realm = Math.min(REALMS.length - 1, realmIdx + 1)
    player.stage = 0
    const next = REALMS[player.realm]
    label = next.stageFree ? `${next.name} +1` : `${next.name} · Early`
    perk = next.perk
  }

  let pillApplied = 0
  if ((player.pendingBreakthroughBonus || 0) > 0) {
    pillApplied = player.pendingBreakthroughBonus
    player.permanentBonus = (player.permanentBonus || 0) + pillApplied
    player.pendingBreakthroughBonus = 0
  }
  player.pendingBreakthroughChance = 0

  const after = snapshot(player)
  // Spend only the threshold; surplus Qi is never clipped.
  player.qi = Math.max(0, player.qi - qiCost)
  player.hp = maxHpOf(player)

  const lines = [
    statLine('ATK', before.atk, after.atk),
    statLine('Max HP', before.hp, after.hp),
    statLine('Qi absorption', before.qi, after.qi),
    statLine('Art power', before.art, after.art),
    statLine('Gathering', before.gather, after.gather),
  ]
  const speedLine = statLine('Move speed', before.speed, after.speed)
  if (!speedLine.endsWith('×1.00')) lines.push(speedLine)
  if (kind === 'stage') lines.push('HP fully restored', 'Qi aura surged')
  if (pillApplied > 0) {
    lines.push(`Breakthrough Pill: +${Math.round(pillApplied * 100)}% permanent stats`)
  }

  return {
    ok: true,
    kind,
    chance,
    label,
    realm: REALMS[player.realm].name,
    stage: REALMS[player.realm].stageFree ? `+${player.demigodTier}` : ['Early', 'Mid', 'Peak'][player.stage],
    lines,
    perk,
    message: kind === 'stage'
      ? `Breakthrough! You reach ${label}.`
      : kind === 'realm'
        ? `Major breakthrough! You enter ${label}.`
        : `Demigod advance! You become Demigod +${player.demigodTier}.`,
  }
}

// ── wayshrine bounties ───────────────────────────────────────────────────────

export function acceptBounty(player) {
  const zone = ZONES[player.zone]
  if (!zone) return { ok: false, message: 'No bounty board here.' }
  if (player.bounty) return { ok: false, message: 'Finish or claim your current bounty first.' }
  player.bounty = {
    zone: zone.id,
    need: BOUNTY_BASE + zone.index * 2,
    have: 0,
  }
  return { ok: true, message: `Bounty accepted — cull ${player.bounty.need} beasts in ${zone.name}.` }
}

export function recordBountyKill(player, zoneId) {
  const bounty = player.bounty
  if (!bounty || bounty.zone !== zoneId || bounty.have >= bounty.need) return false
  bounty.have += 1
  return bounty.have >= bounty.need
}

export function claimBounty(player) {
  const bounty = player.bounty
  if (!bounty) return { ok: false, message: 'Accept a bounty first.' }
  const zone = ZONES[bounty.zone]
  if (!zone) {
    player.bounty = null
    return { ok: false, message: 'That bounty is no longer valid.' }
  }
  if (bounty.have < bounty.need) {
    return { ok: false, message: `Bounty incomplete — ${bounty.have}/${bounty.need}.` }
  }
  const demigod = realmIndex(player) === REALMS.length - 1
  const silver = Math.round(55 * (1 + zone.index * 0.85) * (demigod ? 2 : 1))
  const oreAmount = 2 * (demigod ? 2 : 1)
  const crystalAmount = 1 * (demigod ? 2 : 1)
  addSilver(player, silver)
  addItem(player, zone.ore, oreAmount)
  addItem(player, 'spirit_crystal', crystalAmount)
  player.bounty = null
  return {
    ok: true,
    message: `Bounty claimed — +${formatNumber(silver)} silver, +${oreAmount} ${ITEMS[zone.ore]?.name || 'ore'}, +${crystalAmount} Spirit Crystal.`,
  }
}

// ── guardian quests ───────────────────────────────────────────────────────────

export function acceptQuest(player, zoneId, bossId) {
  const zone = ZONES[zoneId]
  if (!zone) return { ok: false, message: 'No quest here.' }
  if (player.quest) return { ok: false, message: 'Finish your current quest first.' }
  player.quest = { zone: zoneId, bossId, need: 1, have: 0 }
  const boss = BOSSES[bossId]
  return { ok: true, message: `Quest accepted — defeat ${boss?.name || 'the Guardian'} of ${zone.name}.` }
}

export function recordQuestKill(player, zoneId, bossId) {
  const quest = player.quest
  if (!quest || quest.zone !== zoneId || quest.bossId !== bossId) return false
  if (quest.have >= quest.need) return false
  quest.have += 1
  return true
}

export function claimQuest(player) {
  const quest = player.quest
  if (!quest) return { ok: false, message: 'No quest to claim.' }
  const zone = ZONES[quest.zone]
  if (!zone) {
    player.quest = null
    return { ok: false, message: 'That quest is no longer valid.' }
  }
  if (quest.have < quest.need) return { ok: false, message: 'The Guardian still stands.' }
  const demigod = realmIndex(player) === REALMS.length - 1
  const silver = Math.round(55 * (1 + zone.index * 0.85) * (demigod ? 2 : 1))
  const oreAmount = 2 * (demigod ? 2 : 1)
  const crystalAmount = 1 * (demigod ? 2 : 1)
  addSilver(player, silver)
  addItem(player, zone.ore, oreAmount)
  addItem(player, 'spirit_crystal', crystalAmount)
  player.quest = null
  return {
    ok: true,
    message: `Quest complete — +${formatNumber(silver)} silver, +${oreAmount} ${ITEMS[zone.ore]?.name || 'ore'}, +${crystalAmount} Spirit Crystal.`,
  }
}

// ── persistence ──────────────────────────────────────────────────────────────

function storage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null
  } catch {
    return null
  }
}

export function hasSave() {
  const s = storage()
  if (!s) return false
  try { return !!s.getItem(SAVE_KEY) } catch { return false }
}

export function saveGame(player) {
  const s = storage()
  if (!s) return false
  const data = {
    v: SAVE_VERSION,
    zone: player.zone,
    x: player.x,
    y: player.y,
    realm: player.realm,
    stage: player.stage,
    demigodTier: player.demigodTier,
    qi: player.qi,
    hp: player.hp,
    silver: player.silver,
    stones: player.stones,
    swordTier: player.swordTier,
    forgeTemper: player.forgeTemper,
    armorTier: player.armorTier || 0,
    jadeTier: player.jadeTier || 0,
    inventory: player.inventory,
    discovered: player.discovered,
    bosses: player.bosses,
    kills: player.kills,
    playtime: player.playtime,
    ascended: !!player.ascended,
    permanentBonus: player.permanentBonus,
    pendingBreakthroughBonus: player.pendingBreakthroughBonus,
    pendingBreakthroughChance: player.pendingBreakthroughChance || 0,
    buffs: player.buffs,
    bounty: player.bounty,
    quest: player.quest || null,
    flight: !!player.flight,
    meditating: !!player.meditating,
    savedAt: Date.now(),
  }
  try {
    s.setItem(SAVE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

function migrateZone(value) {
  if (ZONES[value]) return value
  if (LEGACY_ZONE_MAP[value]) return LEGACY_ZONE_MAP[value]
  return 'map1'
}

function migrateDiscovered(discovered) {
  const out = {}
  if (!discovered || typeof discovered !== 'object') return out
  for (const [key, value] of Object.entries(discovered)) {
    if (!value) continue
    const zone = migrateZone(key)
    if (ZONES[zone]) out[zone] = true
  }
  return out
}

function migrateBosses(bosses) {
  const out = {}
  if (!bosses || typeof bosses !== 'object') return out
  for (const [key, value] of Object.entries(bosses)) {
    if (!value) continue
    const mapped = LEGACY_BOSS_MAP[key] || key
    out[mapped] = value
  }
  return out
}

export function loadGame() {
  const s = storage()
  if (!s) return null
  let raw
  try { raw = s.getItem(SAVE_KEY) } catch { return null }
  if (!raw) return null
  try {
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object') return null

    const zone = migrateZone(data.zone)
    const def = ZONES[zone]
    const legacy = !data.demigodTier && !data.stage && (Number(data.realm) | 0) <= 4
    let realm = clamp(Number(data.realm) | 0, 0, REALMS.length - 1)
    let stage = clamp(Number(data.stage) | 0, 0, 2)
    let demigodTierValue = Math.max(1, Number(data.demigodTier) | 0 || 1)
    if (data.ascended) {
      realm = REALMS.length - 1
      stage = 0
      demigodTierValue = Math.max(demigodTierValue, 1)
    } else if (legacy) {
      stage = 0
    }

    const player = {
      ...createPlayer(),
      zone,
      realm,
      stage,
      demigodTier: demigodTierValue,
      x: Number.isFinite(data.x) ? data.x : def.spawn.x,
      y: Number.isFinite(data.y) ? data.y : def.spawn.y,
      qi: Number.isFinite(data.qi) ? Math.max(0, data.qi) : 0,
      silver: Number.isFinite(data.silver) ? Math.max(0, data.silver) : 0,
      stones: Number.isFinite(data.stones) ? Math.max(0, data.stones) : 0,
      swordTier: clamp(Number(data.swordTier) | 0, 0, SWORDS.length - 1),
      forgeTemper: Math.max(0, Number(data.forgeTemper) | 0),
      armorTier: clamp(Number(data.armorTier) || 0, 0, ARMORS.length - 1),
      jadeTier: clamp(Number(data.jadeTier) || 0, 0, JADES.length - 1),
      inventory: data.inventory && typeof data.inventory === 'object' ? { ...data.inventory } : {},
      discovered: migrateDiscovered(data.discovered),
      bosses: migrateBosses(data.bosses),
      kills: Number.isFinite(data.kills) ? Math.max(0, data.kills) : 0,
      playtime: Number.isFinite(data.playtime) ? Math.max(0, data.playtime) : 0,
      ascended: !!data.ascended,
      permanentBonus: Number.isFinite(data.permanentBonus) ? Math.max(0, data.permanentBonus) : 0,
      pendingBreakthroughBonus: Number.isFinite(data.pendingBreakthroughBonus) ? Math.max(0, data.pendingBreakthroughBonus) : 0,
      pendingBreakthroughChance: Number.isFinite(data.pendingBreakthroughChance) ? clamp(data.pendingBreakthroughChance, 0, 1) : 0,
      buffs: {
        surge: Math.max(0, Number(data.buffs?.surge) || 0),
        jade: Math.max(0, Number(data.buffs?.jade) || 0),
      },
      bounty: null,
      quest: (data.quest && typeof data.quest === 'object') ? {
        zone: typeof data.quest.zone === 'string' ? data.quest.zone : zone,
        bossId: typeof data.quest.bossId === 'string' ? data.quest.bossId : def.boss?.type,
        need: Math.max(1, Number(data.quest.need) || 1),
        have: Math.min(Math.max(0, Number(data.quest.have) || 0), Math.max(1, Number(data.quest.need) || 1)),
      } : null,
      flight: !!data.flight,
      meditating: !!data.meditating,
    }

    if (data.bounty && typeof data.bounty === 'object' && ZONES[data.bounty.zone]) {
      const need = Math.max(1, Number(data.bounty.need) | 0 || BOUNTY_BASE)
      player.bounty = {
        zone: data.bounty.zone,
        need,
        have: clamp(Number(data.bounty.have) | 0, 0, need),
      }
    }

    // Qi is uncapped, so preserve every saved point exactly.
    player.qi = Math.max(0, player.qi)
    player.hp = Number.isFinite(data.hp) && data.hp > 0 ? Math.min(maxHpOf(player), data.hp) : maxHpOf(player)
    player.x = Math.max(60, Math.min(def.w - 60, player.x))
    player.y = Math.max(60, Math.min(def.h - 60, player.y))
    player.discovered[zone] = true
    return player
  } catch {
    return null
  }
}

export function clearSave() {
  const s = storage()
  if (!s) return
  try { s.removeItem(SAVE_KEY) } catch { /* ignore */ }
}
