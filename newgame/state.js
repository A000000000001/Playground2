// Player state, derived stats, inventory, and local save/load.

import { REALMS, SWORDS, ITEMS, ZONES, SAVE_KEY } from './data.js'

export function createPlayer() {
  const spawn = ZONES.valley.spawn
  return {
    x: spawn.x,
    y: spawn.y,
    zone: 'valley',
    realm: 0,
    qi: 0,
    hp: maxHpOf({ realm: 0, swordTier: 0 }),
    silver: 0,
    stones: 0,
    swordTier: 0,
    inventory: { spirit_herb: 2 },
    discovered: {},
    bosses: {},
    kills: 0,
    playtime: 0,
    ascended: false,
  }
}

export function maxHpOf(player) {
  const realm = REALMS[player.realm] || REALMS[0]
  return Math.round(100 * realm.hpMult)
}

export function atkOf(player) {
  const realm = REALMS[player.realm] || REALMS[0]
  const sword = SWORDS[player.swordTier || 0] || SWORDS[0]
  return Math.round(14 * realm.atkMult) + sword.bonus
}

export function speedOf(player) {
  return (REALMS[player.realm] || REALMS[0]).speed
}

export function qiMaxOf(player) {
  return (REALMS[player.realm] || REALMS[0]).qiMax
}

export function addQi(player, amount) {
  const max = qiMaxOf(player)
  const before = player.qi
  player.qi = Math.min(max, player.qi + amount)
  return player.qi - before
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

export function useItem(player, id) {
  const item = ITEMS[id]
  const have = itemCount(player, id)
  if (!item || item.kind !== 'herb' || have <= 0) return { ok: false, message: 'Nothing to use.' }
  const max = maxHpOf(player)
  const qiMax = qiMaxOf(player)
  if (player.hp >= max && (!item.qi || player.qi >= qiMax)) {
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
  if (healed) bits.push(`+${healed} HP`)
  if (item.qi) bits.push(`+${item.qi} Qi`)
  return { ok: true, message: `${item.name} — ${bits.join(', ')}` }
}

export function upgradeCost(player) {
  const next = SWORDS[player.swordTier + 1]
  return next && next.cost ? next.cost : null
}

export function canUpgradeSword(player) {
  const cost = upgradeCost(player)
  if (!cost) return { ok: false, message: 'Your blade has reached its final form.' }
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

export function breakthrough(player) {
  const max = REALMS.length - 1
  if (player.realm >= max) return { ok: false, message: 'You already stand at the peak of the mortal world.' }
  if (player.qi < qiMaxOf(player)) return { ok: false, message: 'Your qi is not yet full.' }
  player.realm += 1
  player.qi = 0
  player.hp = maxHpOf(player)
  return { ok: true, message: `Breakthrough! You enter ${REALMS[player.realm].name}.` }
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
    v: 1,
    zone: player.zone,
    x: player.x,
    y: player.y,
    realm: player.realm,
    qi: player.qi,
    hp: player.hp,
    silver: player.silver,
    stones: player.stones,
    swordTier: player.swordTier,
    inventory: player.inventory,
    discovered: player.discovered,
    bosses: player.bosses,
    kills: player.kills,
    playtime: player.playtime,
    ascended: !!player.ascended,
    savedAt: Date.now(),
  }
  try {
    s.setItem(SAVE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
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
    const zone = ZONES[data.zone] ? data.zone : 'valley'
    const def = ZONES[zone]
    const realm = Math.max(0, Math.min(REALMS.length - 1, Number(data.realm) | 0))
    const player = {
      ...createPlayer(),
      zone,
      realm,
      x: Number.isFinite(data.x) ? data.x : def.spawn.x,
      y: Number.isFinite(data.y) ? data.y : def.spawn.y,
      qi: Number.isFinite(data.qi) ? Math.max(0, Math.min(REALMS[realm].qiMax, data.qi)) : 0,
      silver: Number.isFinite(data.silver) ? Math.max(0, data.silver) : 0,
      stones: Number.isFinite(data.stones) ? Math.max(0, data.stones) : 0,
      swordTier: Math.max(0, Math.min(SWORDS.length - 1, Number(data.swordTier) | 0)),
      inventory: data.inventory && typeof data.inventory === 'object' ? { ...data.inventory } : {},
      discovered: data.discovered && typeof data.discovered === 'object' ? { ...data.discovered } : {},
      bosses: data.bosses && typeof data.bosses === 'object' ? { ...data.bosses } : {},
      kills: Number.isFinite(data.kills) ? Math.max(0, data.kills) : 0,
      playtime: Number.isFinite(data.playtime) ? Math.max(0, data.playtime) : 0,
      ascended: !!data.ascended,
    }
    player.hp = Number.isFinite(data.hp) && data.hp > 0 ? Math.min(maxHpOf(player), data.hp) : maxHpOf(player)
    player.x = Math.max(60, Math.min(def.w - 60, player.x))
    player.y = Math.max(60, Math.min(def.h - 60, player.y))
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
