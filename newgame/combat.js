// Combat: roaming beasts, guardians, combo attacks, arts, projectiles and effects.

import { BEASTS, BOSSES, ARTS, REALMS } from './data.js'
import {
  atkOf, maxHpOf, gainQi, addSilver, addStones, addItem,
  artPowerOf, artCooldownOf, gatherMultOf, damageTakenMult,
} from './state.js'
import { resolveCircle } from './world.js'
import { playSfx } from './audio.js'

const COMBO = [
  { dmg: 1, range: 92, arc: 1.42, knock: 5, recover: 0.33, shake: 2.2 },
  { dmg: 1.14, range: 100, arc: 1.62, knock: 9, recover: 0.35, shake: 3.2 },
  { dmg: 1.65, range: 118, arc: 2.34, knock: 23, recover: 0.52, shake: 7.5 },
]

// Global difficulty multiplier for every enemy's health, damage, and shield.
const ENEMY_STAT_MULTIPLIER = 2

function makeEnemy(type, x, y, isBoss, player, zoneDef) {
  const data = isBoss ? BOSSES[type] : BEASTS[type]
  if (!data) return null

  const tier = Math.max(1, Number(player.demigodTier) | 0 || 1)
  const realmIndex = Math.max(0, Math.min(REALMS.length - 1, Number(zoneDef?.index) | 0))
  // Enemies grow with the realm they inhabit. Normal beasts sit at the realm's
  // Early stage, elites at Mid, and guardians at Peak.
  const stageOffset = isBoss ? 2 : data.elite ? 1 : 0
  const realmScale = Math.pow(1.10, realmIndex * 2 + stageOffset) * Math.pow(1.25, realmIndex)
  const demigodScale = isBoss && data.scalesWithDemigod ? Math.pow(1.26, tier - 1) : 1
  const scale = realmScale * demigodScale
  const hp = Math.max(1, Math.round(data.hp * scale * ENEMY_STAT_MULTIPLIER))
  const shield = data.shield ? Math.round(data.shield * scale * ENEMY_STAT_MULTIPLIER) : 0
  const skills = isBoss
    ? ['slam', 'charge', 'fan', 'nova']
    : data.elite ? ['slam', 'fan'] : []

  return {
    id: type,
    name: data.name,
    isBoss: !!isBoss,
    elite: !!data.elite,
    title: data.title || '',
    x, y,
    homeX: x, homeY: y,
    r: data.r,
    hp,
    maxHp: hp,
    shield,
    maxShield: shield,
    shieldBroken: false,
    vulnerable: 1,
    atk: Math.max(1, Math.round(data.atk * scale * ENEMY_STAT_MULTIPLIER)),
    speed: data.speed,
    color: data.color,
    dark: data.dark,
    shape: data.shape,
    qi: data.qi,
    silver: data.silver,
    aggro: data.aggro,
    ranged: !!data.ranged,
    preferredRange: data.preferredRange || 0,
    state: 'idle',
    stateTimer: Math.random() * 2,
    roamX: x,
    roamY: y,
    cd: 0.6 + Math.random() * 0.5,
    heavyCd: 4.5,
    skills,
    skillIndex: 0,
    skillCd: (isBoss ? 1.6 : 3.2) + Math.random() * 1.4,
    charge: null,
    telegraph: null,
    attackAnim: 0,
    hitFlash: 0,
    stun: 0,
    facing: Math.random() * Math.PI * 2,
    dead: false,
    deathTimer: 0,
    seed: Math.random() * 100,
    scale: isBoss ? 1.12 : 0.9 + Math.random() * 0.2,
    heavy: data.heavy || null,
    zoneId: zoneDef?.id || 'map1',
  }
}

export function spawnEnemies(game) {
  const zone = game.world
  const list = []
  for (const spawn of zone.enemySpawns) {
    const enemy = makeEnemy(spawn.type, spawn.x, spawn.y, false, game.player, zone.def)
    if (enemy) list.push(enemy)
  }
  const bossSpawns = zone.bossSpawns?.length
    ? zone.bossSpawns
    : (zone.bossSpawn ? [zone.bossSpawn] : [])
  for (const spawn of bossSpawns) {
    const bossId = spawn.echo ? `${spawn.type}_echo` : spawn.type
    if (game.player.bosses[bossId]) continue
    const boss = makeEnemy(spawn.type, spawn.x, spawn.y, true, game.player, zone.def)
    if (!boss) continue
    if (spawn.echo) {
      boss.id = bossId
      boss.name = `Echo of ${boss.name}`
      boss.isEcho = true
    }
    list.push(boss)
  }
  return list
}

export function nearestEnemy(game, range, fromX = game.player.x, fromY = game.player.y) {
  let best = null
  let bestD = range * range
  for (const enemy of game.enemies) {
    if (enemy.dead) continue
    const dx = enemy.x - fromX
    const dy = enemy.y - fromY
    const d = dx * dx + dy * dy
    if (d < bestD) {
      bestD = d
      best = enemy
    }
  }
  return best
}

export function addNumber(game, x, y, text, color = '#ffffff', scale = 1) {
  game.numbers.push({
    x, y, text, color, scale,
    life: 0.9, max: 0.9,
    vy: -44 - Math.random() * 16,
    vx: (Math.random() - 0.5) * 26,
  })
}

export function burstParticles(game, x, y, count, color, opts = {}) {
  const speed = opts.speed || 120
  const life = opts.life || 0.6
  for (let i = 0; i < count; i++) {
    const angle = opts.angle !== undefined
      ? opts.angle + (Math.random() - 0.5) * (opts.spread || 1.6)
      : Math.random() * Math.PI * 2
    const v = speed * (0.35 + Math.random() * 0.8)
    game.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - (opts.lift || 0),
      life: life * (0.6 + Math.random() * 0.7),
      max: life,
      size: (opts.size || 4) * (0.55 + Math.random() * 0.9),
      color: opts.colors ? opts.colors[Math.floor(Math.random() * opts.colors.length)] : color,
      gravity: opts.gravity !== undefined ? opts.gravity : 90,
      drag: opts.drag !== undefined ? opts.drag : 2.2,
    })
  }
}

function hitArc(game, originX, originY, angle, range, arc, color, damageMult, opts = {}) {
  const player = game.player
  let hits = 0
  for (const enemy of game.enemies) {
    if (enemy.dead) continue
    const dx = enemy.x - originX
    const dy = enemy.y - originY
    const dist = Math.hypot(dx, dy)
    if (dist > range + enemy.r) continue
    let diff = Math.atan2(dy, dx) - angle
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    if (Math.abs(diff) > arc / 2) continue
    hits++
    if (damageMult > 0) {
      damageEnemy(game, enemy, atkOf(player) * damageMult * (0.94 + Math.random() * 0.12), {
        dir: angle + (Math.random() - 0.5) * 0.18,
        crit: !!opts.crit,
        knock: opts.knock || 0,
      })
    }
  }
  game.slashes.push({
    x: originX, y: originY, angle, range,
    arc, color, life: opts.life || 0.22, max: opts.life || 0.22,
    heavy: !!opts.heavy,
  })
  return hits
}

export function basicAttack(game) {
  if (!game.started || game.paused || game.dead || game.player?.meditating) return
  if (game.basicCd > 0) return
  const player = game.player
  if (!(game.comboTimer > 0)) game.comboIndex = 0
  const step = Math.max(0, Math.min(2, game.comboIndex | 0))
  const combo = COMBO[step]
  const crit = Math.random() < 0.12
  const target = nearestEnemy(game, 230)
  if (target) player.facing = Math.atan2(target.y - player.y, target.x - player.x)

  // a small forward lunge makes the combo read as a committed strike
  const lunge = step === 2 ? 15 : 6
  const pos = resolveCircle(game.world, player.x + Math.cos(player.facing) * lunge,
    player.y + Math.sin(player.facing) * lunge, player.r)
  player.x = pos.x
  player.y = pos.y

  const color = step === 2 ? '#ffe27a' : crit ? '#fff3b0' : '#e6f7ff'
  const hits = hitArc(game, player.x, player.y, player.facing, combo.range, combo.arc, color,
    combo.dmg * (crit ? 1.85 : 1), { crit, knock: combo.knock, heavy: step === 2, life: step === 2 ? 0.3 : 0.2 })

  if (hits > 0) {
    playSfx(step === 2 ? 'slash3' : 'slash')
    if (crit || step === 2) game.hitStop = Math.max(game.hitStop || 0, step === 2 ? 0.075 : 0.045)
  }
  game.basicCd = combo.recover
  game.comboIndex = (step + 1) % 3
  game.comboTimer = 0.9
  game.shake = Math.max(game.shake || 0, combo.shake + (crit ? 3 : 0))

  if (crit || step === 2) {
    const ringR = step === 2 ? 52 : 36
    game.rings.push({
      x: player.x + Math.cos(player.facing) * combo.range * 0.55,
      y: player.y + Math.sin(player.facing) * combo.range * 0.55,
      r: 6, maxR: ringR, life: 0.28, max: 0.28,
      color: step === 2 ? '#ffe27a' : '#fff3b0', width: 3,
    })
  }
  if (step === 2) {
    burstParticles(game, player.x + Math.cos(player.facing) * 46, player.y + Math.sin(player.facing) * 46,
      14, '#ffe27a', { angle: player.facing, spread: 1.3, speed: 190, life: 0.4, size: 3.4, gravity: 30 })
  }
}

export function castArt(game, index) {
  if (!game.started || game.paused || game.dead || game.player?.meditating) return
  const art = ARTS[index]
  const player = game.player
  if (!art || game.cooldowns[index] > 0) return
  game.cooldowns[index] = artCooldownOf(player, art.cd)
  game.cooldownMax = game.cooldownMax || []
  game.cooldownMax[index] = game.cooldowns[index]
  playSfx('art')

  const power = artPowerOf(player)

  if (art.kind === 'heal') {
    const maxHp = maxHpOf(player)
    const healed = Math.round(maxHp * art.heal)
    player.hp = Math.min(maxHp, player.hp + healed)
    addNumber(game, player.x, player.y - 48, `+${healed}`, '#9cf0b5', 1.15)
    if (art.shield) {
      const shield = Math.round(maxHp * art.shield)
      player.shield = Math.max(player.shield || 0, shield)
      player.shieldTimer = art.shieldDuration || 5
      addNumber(game, player.x + 20, player.y - 68, `+${shield} shield`, '#d9ffe7', 1)
      game.rings.push({
        x: player.x, y: player.y, r: 16, maxR: 108,
        life: 0.55, max: 0.55, color: '#d9ffe7', width: 4,
      })
    }
    burstParticles(game, player.x, player.y, 30, art.color, { speed: 90, life: 1, lift: 40, size: 5, gravity: -20 })
    game.rings.push({ x: player.x, y: player.y, r: 14, maxR: 92, life: 0.6, max: 0.6, color: art.color, width: 3 })
    return
  }

  const target = nearestEnemy(game, art.kind === 'projectile' ? 720 : 340)
  if (target) player.facing = Math.atan2(target.y - player.y, target.x - player.x)

  if (art.kind === 'cone') {
    hitArc(game, player.x, player.y, player.facing, art.range, art.arc, art.color, art.dmg * power, { knock: 12 })
    burstParticles(game, player.x + Math.cos(player.facing) * 70, player.y + Math.sin(player.facing) * 70,
      24, art.color, { angle: player.facing, spread: 1.6, speed: 220, life: 0.45, size: 4, gravity: 20 })
    game.shake = Math.max(game.shake, 7)
  } else if (art.kind === 'projectile') {
    game.projectiles.push({
      x: player.x + Math.cos(player.facing) * 26,
      y: player.y + Math.sin(player.facing) * 26,
      vx: Math.cos(player.facing) * art.speed,
      vy: Math.sin(player.facing) * art.speed,
      life: art.range / art.speed,
      maxLife: art.range / art.speed,
      dmg: atkOf(player) * art.dmg * power,
      radius: 12,
      pierce: 3,
      hit: new Set(),
      color: art.color,
      hostile: false,
      trail: [],
    })
    game.shake = Math.max(game.shake, 3)
  } else if (art.kind === 'nova') {
    for (const enemy of game.enemies) {
      if (enemy.dead) continue
      const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y)
      if (dist < art.radius + enemy.r) {
        damageEnemy(game, enemy, atkOf(player) * art.dmg * power * (0.95 + Math.random() * 0.1), { knock: 8 })
        if (!enemy.isBoss || enemy.shield <= 0) enemy.stun = Math.max(enemy.stun, 0.75)
      }
    }
    game.rings.push({ x: player.x, y: player.y, r: 20, maxR: art.radius, life: 0.5, max: 0.5, color: art.color, width: 6 })
    game.rings.push({ x: player.x, y: player.y, r: 8, maxR: art.radius * 0.6, life: 0.34, max: 0.34, color: '#fff3b0', width: 3 })
    burstParticles(game, player.x, player.y, 36, art.color, { speed: 280, life: 0.55, size: 4, gravity: 30 })
    game.shake = Math.max(game.shake, 11)
  }
}

export function hurtPlayer(game, amount) {
  const player = game.player
  if (game.dead || player.invuln > 0) return
  let dmg = Math.max(1, Math.round(amount * damageTakenMult(player)))
  const hadShield = (player.shield || 0) > 0 && (player.shieldTimer || 0) > 0
  if (hadShield) {
    const absorbed = Math.min(player.shield, dmg)
    player.shield = Math.max(0, player.shield - absorbed)
    dmg = Math.max(0, dmg - absorbed)
    if (absorbed > 0) {
      addNumber(game, player.x, player.y - 40, `-${absorbed} shield`, '#9cf0b5', 1)
      burstParticles(game, player.x, player.y, 10, '#9cf0b5', { speed: 130, life: 0.4, size: 3.5, gravity: 30 })
    }
    if (player.shield <= 0) player.shieldTimer = 0
  }
  if (dmg > 0) {
    player.hp = Math.max(0, player.hp - dmg)
    addNumber(game, player.x, player.y - 40, `-${dmg}`, '#ff9b8a', 1.1)
  }
  player.invuln = 0.52
  game.hurtFlash = hadShield && dmg <= 0 ? 0.16 : 0.4
  game.shake = Math.max(game.shake, hadShield && dmg <= 0 ? 4 : 8)
  playSfx(dmg > 0 ? 'hurt' : 'hit')
  burstParticles(game, player.x, player.y, 12, dmg > 0 ? '#ff8a7a' : '#9cf0b5', { speed: 150, life: 0.45, size: 4, gravity: 60 })
  if (player.hp <= 0) {
    game.dead = true
    game.started = false
    game.onPlayerDown?.()
  }
}

function breakShield(game, enemy) {
  enemy.shieldBroken = true
  enemy.shield = 0
  enemy.stun = Math.max(enemy.stun, 2)
  enemy.vulnerable = 1.5
  game.shake = Math.max(game.shake, 16)
  game.hitStop = Math.max(game.hitStop || 0, 0.12)
  playSfx('shieldBreak')
  addNumber(game, enemy.x, enemy.y - enemy.r - 34, 'QI SHIELD BROKEN', '#c9b3ff', 1.35)
  addNumber(game, enemy.x, enemy.y - enemy.r - 54, 'STUNNED · +50% DAMAGE', '#ffe27a', 0.95)
  game.rings.push({ x: enemy.x, y: enemy.y, r: 20, maxR: enemy.r * 4.4, life: 0.75, max: 0.75, color: '#c9b3ff', width: 7 })
  burstParticles(game, enemy.x, enemy.y, 48, enemy.color, { speed: 300, life: 0.9, size: 5, gravity: 40 })
}

export function damageEnemy(game, enemy, amount, opts = {}) {
  if (enemy.dead) return
  const dmg = Math.max(1, Math.round(amount))

  if (enemy.shield > 0) {
    enemy.shield = Math.max(0, enemy.shield - dmg)
    enemy.hitFlash = 0.14
    if (enemy.state === 'idle' || enemy.state === 'roam') enemy.state = 'chase'
    addNumber(game, enemy.x + (Math.random() - 0.5) * 12, enemy.y - enemy.r - 12, `${dmg}`,
      opts.crit ? '#ffe27a' : '#c9b3ff', enemy.isBoss ? 1.2 : 1)
    burstParticles(game, enemy.x, enemy.y, 7, '#c9b3ff', { speed: 160, life: 0.35, size: 3, gravity: 40 })
    if (enemy.shield <= 0) breakShield(game, enemy)
    return
  }

  const final = Math.max(1, Math.round(dmg * (enemy.vulnerable || 1)))
  enemy.hp = Math.max(0, enemy.hp - final)
  enemy.hitFlash = 0.14
  enemy.stun = Math.max(enemy.stun, enemy.isBoss ? 0.06 : 0.12)
  if (enemy.state === 'idle' || enemy.state === 'roam') enemy.state = 'chase'
  addNumber(game, enemy.x + (Math.random() - 0.5) * 12, enemy.y - enemy.r - 10, `${final}`,
    opts.crit ? '#ffe27a' : '#ffffff', enemy.isBoss ? 1.2 : 1)
  burstParticles(game, enemy.x, enemy.y, 7, enemy.color, { speed: 150, life: 0.35, size: 3, gravity: 80 })
  if (opts.dir !== undefined && opts.knock) {
    const fixed = resolveCircle(game.world,
      enemy.x + Math.cos(opts.dir) * opts.knock,
      enemy.y + Math.sin(opts.dir) * opts.knock,
      enemy.r * 0.8)
    enemy.x = fixed.x
    enemy.y = fixed.y
  }
  if (enemy.hp <= 0) killEnemy(game, enemy)
}

function dropAmount(game, base) {
  const gather = gatherMultOf(game.player)
  return Math.max(1, Math.round(base * gather))
}

function killEnemy(game, enemy) {
  const player = game.player
  enemy.dead = true
  enemy.deathTimer = 0.5
  player.kills += 1

  const gained = gainQi(player, enemy.qi)
  const silver = Math.round(enemy.silver[0] + Math.random() * (enemy.silver[1] - enemy.silver[0]))
  addSilver(player, silver)
  const stones = enemy.isBoss ? 12 + Math.floor(Math.random() * 8) : (Math.random() < 0.09 ? 1 : 0)
  if (stones) addStones(player, stones)

  addNumber(game, enemy.x - 16, enemy.y - enemy.r - 28, `+${Math.round(gained)} Qi`, '#7fe3d4', 0.95)
  addNumber(game, enemy.x + 26, enemy.y - enemy.r - 44, `+${silver}◈`, '#ffe27a', 0.85)

  const zoneDef = game.world.def
  const herbId = zoneDef.herb
  const oreId = zoneDef.ore
  const dropCount = enemy.isBoss ? dropAmount(game, 2) : (Math.random() < 0.34 ? dropAmount(game, 1) : 0)
  if (dropCount) {
    addItem(player, herbId, dropCount)
    addNumber(game, enemy.x, enemy.y - enemy.r - 60, `+${dropCount} herb`, '#9cf0b5', 0.8)
  }
  if (enemy.isBoss) {
    const oreCount = dropAmount(game, 2)
    addItem(player, oreId, oreCount)
    addNumber(game, enemy.x + 20, enemy.y - enemy.r - 74, `+${oreCount} ore`, '#ffe27a', 0.8)
  }

  burstParticles(game, enemy.x, enemy.y, enemy.isBoss ? 70 : 26, enemy.color, {
    speed: enemy.isBoss ? 340 : 220, life: enemy.isBoss ? 1.2 : 0.7, size: enemy.isBoss ? 6 : 4, gravity: 70,
  })
  if (enemy.isBoss) {
    game.rings.push({ x: enemy.x, y: enemy.y, r: 20, maxR: 260, life: 1, max: 1, color: '#ffe27a', width: 8 })
    game.rings.push({ x: enemy.x, y: enemy.y, r: 10, maxR: 170, life: 0.7, max: 0.7, color: '#ffffff', width: 3 })
    game.shake = Math.max(game.shake, 18)
    player.bosses[enemy.id] = true
    game.onBossDefeated?.(enemy)
  }
  game.onEnemyKilled?.(enemy)
}

function startSkill(game, enemy) {
  if (!enemy.skills?.length) return
  const kind = enemy.skills[enemy.skillIndex % enemy.skills.length]
  enemy.skillIndex = (enemy.skillIndex + 1) % enemy.skills.length
  enemy.skillCd = (enemy.isBoss ? 3.4 : 5.0) + Math.random() * 1.6
  enemy.attackAnim = 0.36
  const player = game.player
  const dx = player.x - enemy.x
  const dy = player.y - enemy.y
  const angle = Math.atan2(dy, dx)

  if (kind === 'fan') {
    enemy.telegraph = {
      kind, x: player.x, y: player.y, r: 58,
      t: 0.72, max: 0.72, angle, count: enemy.isBoss ? 5 : 3,
    }
  } else if (kind === 'charge') {
    enemy.telegraph = {
      kind, x: player.x, y: player.y, r: 82,
      t: 0.65, max: 0.65, angle,
    }
  } else if (kind === 'nova') {
    enemy.telegraph = {
      kind, x: enemy.x, y: enemy.y, r: 150,
      t: 0.95, max: 0.95, mult: 1.6,
    }
  } else {
    const slam = enemy.heavy || {}
    const delay = slam.delay || 1.15
    enemy.telegraph = {
      kind: 'slam', x: player.x, y: player.y,
      r: slam.radius || (enemy.isBoss ? 112 : 82),
      t: delay, max: delay, mult: slam.mult || 1.75,
    }
  }
}

function resolveTelegraph(game, enemy) {
  const telegraph = enemy.telegraph
  if (!telegraph) return
  enemy.telegraph = null
  const player = game.player

  if (telegraph.kind === 'fan') {
    const count = telegraph.count || 3
    const base = Math.atan2(telegraph.y - enemy.y, telegraph.x - enemy.x)
    const spread = enemy.isBoss ? 0.95 : 0.62
    const speed = 360 + Math.min(260, enemy.atk * 1.5)
    for (let i = 0; i < count; i++) {
      const angle = base + (count === 1 ? 0 : (i / (count - 1) - 0.5) * spread)
      game.projectiles.push({
        x: enemy.x + Math.cos(angle) * enemy.r * 0.9,
        y: enemy.y + Math.sin(angle) * enemy.r * 0.9,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.6,
        maxLife: 1.6,
        dmg: enemy.atk * (0.62 + Math.random() * 0.12),
        radius: 8,
        color: enemy.color,
        hostile: true,
        trail: [],
      })
    }
    game.rings.push({
      x: enemy.x, y: enemy.y, r: 12, maxR: 62,
      life: 0.35, max: 0.35, color: enemy.color, width: 3,
    })
    return
  }

  if (telegraph.kind === 'charge') {
    const angle = Math.atan2(telegraph.y - enemy.y, telegraph.x - enemy.x)
    const speed = 620 + Math.min(300, enemy.atk * 2)
    enemy.charge = {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      t: 0.42,
      hit: false,
      mult: 1.7,
    }
    enemy.attackAnim = 0.4
    return
  }

  // slam and nova share the same circular shockwave.
  const color = telegraph.kind === 'nova' ? enemy.color : '#ff7a5a'
  game.rings.push({
    x: telegraph.x, y: telegraph.y, r: 18, maxR: telegraph.r,
    life: 0.52, max: 0.52, color, width: 9,
  })
  game.rings.push({
    x: telegraph.x, y: telegraph.y, r: 10, maxR: telegraph.r * 0.65,
    life: 0.36, max: 0.36, color: '#ffd0a1', width: 4,
  })
  burstParticles(game, telegraph.x, telegraph.y, 34, color, {
    speed: 320, life: 0.6, size: 5, gravity: 20,
  })
  game.shake = Math.max(game.shake, 15)
  if (Math.hypot(player.x - telegraph.x, player.y - telegraph.y) < telegraph.r + player.r) {
    hurtPlayer(game, enemy.atk * (telegraph.mult || 1.75))
  }
}

export function updateCombat(game, dt) {
  const player = game.player
  if (player?.meditating) {
    // Meditation seals combat as well as movement and actions.
    for (const p of game.particles) p.life -= dt
    game.particles = game.particles.filter(p => p.life > 0)
    for (const n of game.numbers) n.life -= dt
    game.numbers = game.numbers.filter(p => p.life > 0)
    for (const s of game.slashes) s.life -= dt
    game.slashes = game.slashes.filter(p => p.life > 0)
    for (const r of game.rings) r.life -= dt
    game.rings = game.rings.filter(p => p.life > 0)
    game.basicCd = Math.max(0, game.basicCd - dt)
    return
  }
  updateEnemies(game, dt)
  keepPlayerClear(game)
  updateProjectiles(game, dt)

  // effects
  for (const p of game.particles) {
    p.life -= dt
    p.vy += p.gravity * dt
    const drag = Math.max(0, 1 - p.drag * dt)
    p.vx *= drag
    p.vy *= drag
    p.x += p.vx * dt
    p.y += p.vy * dt
  }
  game.particles = game.particles.filter(p => p.life > 0)

  for (const n of game.numbers) {
    n.life -= dt
    n.x += n.vx * dt
    n.y += n.vy * dt
    n.vy += 72 * dt
  }
  game.numbers = game.numbers.filter(n => n.life > 0)

  for (const s of game.slashes) s.life -= dt
  game.slashes = game.slashes.filter(s => s.life > 0)

  for (const r of game.rings) {
    r.life -= dt
    const t = 1 - Math.max(0, r.life / r.max)
    r.r = 10 + (r.maxR - 10) * (1 - Math.pow(1 - t, 2))
  }
  game.rings = game.rings.filter(r => r.life > 0)

  game.basicCd = Math.max(0, game.basicCd - dt)
  game.comboTimer = Math.max(0, (game.comboTimer || 0) - dt)
  if (game.comboTimer <= 0) game.comboIndex = 0
  for (let i = 0; i < game.cooldowns.length; i++) {
    game.cooldowns[i] = Math.max(0, game.cooldowns[i] - dt)
  }
  player.invuln = Math.max(0, player.invuln - dt)
  player.shieldTimer = Math.max(0, (player.shieldTimer || 0) - dt)
  if (player.shieldTimer <= 0) player.shield = 0
  game.hurtFlash = Math.max(0, (game.hurtFlash || 0) - dt)
  game.shake = Math.max(0, game.shake - dt * 46)

  let bossEnemy = null
  let bossDist = Infinity
  for (const enemy of game.enemies) {
    if (!enemy.isBoss || enemy.dead) continue
    const d = Math.hypot(enemy.x - player.x, enemy.y - player.y)
    if (d < bossDist) {
      bossDist = d
      bossEnemy = enemy
    }
  }
  game.bossEnemy = bossEnemy
  game.bossEngaged = !!bossEnemy && bossDist < 500

  if (game.deathTimer > 0) game.deathTimer -= dt
}

function keepPlayerClear(game) {
  const player = game.player
  for (const enemy of game.enemies) {
    if (enemy.dead) continue
    const dx = player.x - enemy.x
    const dy = player.y - enemy.y
    const min = enemy.r * 0.72 + player.r * 0.75
    const d2 = dx * dx + dy * dy
    if (d2 > 0.01 && d2 < min * min) {
      const d = Math.sqrt(d2)
      const push = (min - d) / d
      const fixed = resolveCircle(game.world, player.x + dx * push, player.y + dy * push, player.r)
      player.x = fixed.x
      player.y = fixed.y
    }
  }
}

function updateEnemies(game, dt) {
  const player = game.player
  const time = game.time

  for (const enemy of game.enemies) {
    if (enemy.dead) {
      enemy.deathTimer -= dt
      continue
    }
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt)
    enemy.attackAnim = Math.max(0, enemy.attackAnim - dt)
    enemy.stun = Math.max(0, enemy.stun - dt)
    enemy.cd = Math.max(0, enemy.cd - dt)
    enemy.heavyCd = Math.max(0, (enemy.heavyCd || 0) - dt)
    enemy.skillCd = Math.max(0, (enemy.skillCd || 0) - dt)

    const dx = player.x - enemy.x
    const dy = player.y - enemy.y
    const dist = Math.hypot(dx, dy) || 0.001
    const homeDist = Math.hypot(enemy.x - enemy.homeX, enemy.y - enemy.homeY)
    const leashed = !!enemy.isBoss && homeDist > 760
    const sanctuary = !!game.safe && dist < 430
    const aggro = !game.dead && !leashed && !sanctuary && dist < enemy.aggro

    if (enemy.telegraph) {
      enemy.telegraph.t -= dt
      enemy.facing = Math.atan2(enemy.telegraph.y - enemy.y, enemy.telegraph.x - enemy.x)
      if (enemy.telegraph.t <= 0) resolveTelegraph(game, enemy)
      const bob = Math.sin(time * 3 + enemy.seed) * 1.5
      enemy.drawY = enemy.y + bob
      continue
    }

    if (enemy.charge) {
      const charge = enemy.charge
      charge.t -= dt
      enemy.facing = Math.atan2(charge.vy, charge.vx)
      moveEnemy(game, enemy, charge.vx * dt, charge.vy * dt)
      const hitDist = Math.hypot(player.x - enemy.x, player.y - enemy.y)
      if (!charge.hit && hitDist < enemy.r + player.r + 10) {
        charge.hit = true
        hurtPlayer(game, enemy.atk * charge.mult)
        burstParticles(game, player.x, player.y, 16, enemy.color, { speed: 220, life: 0.45, size: 4, gravity: 30 })
      }
      if (charge.t <= 0) enemy.charge = null
      const bob = Math.sin(time * 3 + enemy.seed) * 1.5
      enemy.drawY = enemy.y + bob
      continue
    }

    if (enemy.stun > 0) {
      // frozen in place — shield breaks and thunder palms buy breathing room
    } else if (aggro && enemy.skills?.length && enemy.skillCd <= 0) {
      startSkill(game, enemy)
    } else if (aggro) {
      enemy.state = 'chase'
      enemy.facing = Math.atan2(dy, dx)

      if (enemy.ranged) {
        const ideal = enemy.preferredRange || 230
        let moveX = 0
        let moveY = 0
        if (dist > ideal + 24) {
          moveX = dx / dist
          moveY = dy / dist
        } else if (dist < ideal - 50) {
          moveX = -dx / dist
          moveY = -dy / dist
        }
        if (moveX || moveY) {
          const slow = enemy.attackAnim > 0 ? 0.4 : 1
          moveEnemy(game, enemy, moveX * enemy.speed * slow * dt, moveY * enemy.speed * slow * dt)
        }
        if (dist < ideal + 180 && enemy.cd <= 0) {
          enemy.cd = 1.9 + Math.random() * 0.5
          enemy.attackAnim = 0.26
          const speed = 320 + Math.min(220, enemy.atk * 2)
          game.projectiles.push({
            x: enemy.x + Math.cos(enemy.facing) * enemy.r * 0.9,
            y: enemy.y + Math.sin(enemy.facing) * enemy.r * 0.9,
            vx: Math.cos(enemy.facing) * speed,
            vy: Math.sin(enemy.facing) * speed,
            life: (dist + 220) / speed,
            maxLife: (dist + 220) / speed,
            dmg: enemy.atk * (0.72 + Math.random() * 0.16),
            radius: 9,
            color: enemy.color,
            hostile: true,
            trail: [],
          })
        }
      } else {
        const stop = enemy.r + 20
        if (dist > stop) {
          const slow = enemy.attackAnim > 0 ? 0.35 : 1
          moveEnemy(game, enemy, (dx / dist) * enemy.speed * slow * dt, (dy / dist) * enemy.speed * slow * dt)
        }
        if (dist < enemy.r + 34 && enemy.cd <= 0) {
          enemy.cd = enemy.isBoss ? 1.55 : 1.25
          enemy.attackAnim = 0.24
          hurtPlayer(game, enemy.atk * (0.88 + Math.random() * 0.24))
          burstParticles(game, player.x, player.y, 8, '#ffb3a3', { speed: 130, life: 0.35, size: 3 })
        }
      }
    } else {
      if (enemy.state !== 'roam') {
        enemy.state = 'roam'
        enemy.stateTimer = 0
        enemy.roamX = enemy.x
        enemy.roamY = enemy.y
      }
      enemy.stateTimer -= dt
      const hx = enemy.roamX - enemy.x
      const hy = enemy.roamY - enemy.y
      const hd = Math.hypot(hx, hy)
      if (enemy.stateTimer <= 0 || hd < 12) {
        enemy.stateTimer = 2 + Math.random() * 3
        const angle = Math.random() * Math.PI * 2
        const radius = 50 + Math.random() * 130
        enemy.roamX = Math.max(60, Math.min(game.world.w - 60, enemy.homeX + Math.cos(angle) * radius))
        enemy.roamY = Math.max(60, Math.min(game.world.h - 60, enemy.homeY + Math.sin(angle) * radius))
      } else {
        enemy.facing = Math.atan2(hy, hx)
        moveEnemy(game, enemy, (hx / hd) * enemy.speed * 0.32 * dt, (hy / hd) * enemy.speed * 0.32 * dt)
      }
    }

    const bob = Math.sin(time * 3 + enemy.seed) * 1.5
    enemy.drawY = enemy.y + bob
  }

  // soft separation so packs do not stack into one blob
  for (let i = 0; i < game.enemies.length; i++) {
    const a = game.enemies[i]
    if (a.dead) continue
    for (let j = i + 1; j < game.enemies.length; j++) {
      const b = game.enemies[j]
      if (b.dead) continue
      const dx = b.x - a.x
      const dy = b.y - a.y
      const min = a.r + b.r - 4
      const d2 = dx * dx + dy * dy
      if (d2 > 0.01 && d2 < min * min) {
        const d = Math.sqrt(d2)
        const push = (min - d) / d * 0.5
        a.x -= dx * push
        a.y -= dy * push
        b.x += dx * push
        b.y += dy * push
      }
    }
  }
}

function moveEnemy(game, enemy, dx, dy) {
  const next = resolveCircle(game.world, enemy.x + dx, enemy.y + dy, enemy.r * 0.8)
  enemy.x = next.x
  enemy.y = next.y
}

function updateProjectiles(game, dt) {
  const player = game.player
  for (const proj of game.projectiles) {
    proj.life -= dt
    proj.trail = proj.trail || []
    proj.trail.push({ x: proj.x, y: proj.y, life: 0.16 })
    if (proj.trail.length > 14) proj.trail.shift()
    for (const t of proj.trail) t.life -= dt
    proj.trail = proj.trail.filter(t => t.life > 0)

    proj.x += proj.vx * dt
    proj.y += proj.vy * dt

    if (proj.hostile) {
      if (Math.hypot(player.x - proj.x, player.y - proj.y) < proj.radius + player.r) {
        hurtPlayer(game, proj.dmg)
        burstParticles(game, proj.x, proj.y, 12, proj.color, { speed: 160, life: 0.4, size: 3.4 })
        proj.life = 0
      }
      continue
    }

    for (const enemy of game.enemies) {
      if (enemy.dead || proj.hit.has(enemy)) continue
      const dist = Math.hypot(enemy.x - proj.x, enemy.y - proj.y)
      if (dist < proj.radius + enemy.r) {
        proj.hit.add(enemy)
        damageEnemy(game, enemy, proj.dmg, { dir: Math.atan2(proj.vy, proj.vx), knock: 8 })
        burstParticles(game, proj.x, proj.y, 10, proj.color, { speed: 150, life: 0.4, size: 3 })
        proj.pierce -= 1
        if (proj.pierce <= 0) proj.life = 0
      }
    }
  }
  game.projectiles = game.projectiles.filter(p => p.life > 0)
}
