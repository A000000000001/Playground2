// Combat: roaming beasts, boss encounters, arts, projectiles and effects.

import { BEASTS, BOSSES, ARTS } from './data.js'
import { atkOf, maxHpOf, addQi, addSilver, addStones, addItem } from './state.js'
import { resolveCircle } from './world.js'

const DROP_HERB = { valley: 'spirit_herb', ruin: 'jade_herb', peak: 'cloud_lotus' }

function makeEnemy(type, x, y, isBoss, player) {
  const data = isBoss ? BOSSES[type] : BEASTS[type]
  if (!data) return null
  return {
    id: type,
    name: data.name,
    isBoss: !!isBoss,
    title: data.title || '',
    x, y,
    homeX: x, homeY: y,
    r: data.r,
    hp: data.hp,
    maxHp: data.hp,
    atk: data.atk,
    speed: data.speed,
    color: data.color,
    dark: data.dark,
    shape: data.shape,
    qi: data.qi,
    silver: data.silver,
    aggro: isBoss ? data.aggro : data.aggro,
    state: 'idle',
    stateTimer: Math.random() * 2,
    roamX: x,
    roamY: y,
    cd: 0.6 + Math.random() * 0.5,
    attackAnim: 0,
    hitFlash: 0,
    stun: 0,
    facing: Math.random() * Math.PI * 2,
    dead: false,
    deathTimer: 0,
    seed: Math.random() * 100,
    scale: isBoss ? 1.12 : 0.9 + Math.random() * 0.2,
  }
}

export function spawnEnemies(game) {
  const zone = game.world
  const list = []
  for (const spawn of zone.enemySpawns) {
    const enemy = makeEnemy(spawn.type, spawn.x, spawn.y, false, game.player)
    if (enemy) list.push(enemy)
  }
  if (zone.bossSpawn && !game.player.bosses[zone.bossSpawn.type]) {
    const boss = makeEnemy(zone.bossSpawn.type, zone.bossSpawn.x, zone.bossSpawn.y, true, game.player)
    if (boss) list.push(boss)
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

function hitArc(game, originX, originY, angle, range, arc, color, damageMult) {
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
      damageEnemy(game, enemy, atkOf(player) * damageMult * (0.94 + Math.random() * 0.12), { dir: angle })
    }
  }
  game.slashes.push({
    x: originX, y: originY, angle, range,
    arc, color, life: 0.22, max: 0.22,
  })
  return hits
}

export function basicAttack(game) {
  if (!game.started || game.paused || game.dead) return
  if (game.basicCd > 0) return
  const player = game.player
  game.basicCd = 0.42
  const target = nearestEnemy(game, 220)
  if (target) player.facing = Math.atan2(target.y - player.y, target.x - player.x)
  const crit = Math.random() < 0.12
  const dmg = crit ? 1.7 : 1
  hitArc(game, player.x, player.y, player.facing, 92, 1.5, '#e6f7ff', dmg)
  if (crit) {
    // Damage numbers already show the result; a tiny gold ring sells the hit.
    game.rings.push({
      x: player.x + Math.cos(player.facing) * 60,
      y: player.y + Math.sin(player.facing) * 60,
      r: 6, maxR: 34, life: 0.24, max: 0.24, color: '#ffe27a', width: 2,
    })
  }
  game.shake = Math.max(game.shake, 2.5)
}

export function castArt(game, index) {
  if (!game.started || game.paused || game.dead) return
  const art = ARTS[index]
  const player = game.player
  if (!art || game.cooldowns[index] > 0) return
  game.cooldowns[index] = art.cd

  if (art.kind === 'heal') {
    const healed = Math.round(maxHpOf(player) * art.heal)
    player.hp = Math.min(maxHpOf(player), player.hp + healed)
    addQi(player, art.qi)
    addNumber(game, player.x, player.y - 48, `+${healed}`, '#9cf0b5', 1.15)
    addNumber(game, player.x + 18, player.y - 68, `+${art.qi} Qi`, '#7fe3d4', 0.9)
    burstParticles(game, player.x, player.y, 30, art.color, { speed: 90, life: 1, lift: 40, size: 5, gravity: -20 })
    game.rings.push({ x: player.x, y: player.y, r: 14, maxR: 92, life: 0.6, max: 0.6, color: art.color, width: 3 })
    return
  }

  const target = nearestEnemy(game, art.kind === 'projectile' ? 700 : 320)
  if (target) player.facing = Math.atan2(target.y - player.y, target.x - player.x)

  if (art.kind === 'cone') {
    hitArc(game, player.x, player.y, player.facing, art.range, art.arc, art.color, art.dmg)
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
      dmg: atkOf(player) * art.dmg,
      radius: 12,
      pierce: 3,
      hit: new Set(),
      color: art.color,
      trail: [],
    })
    game.shake = Math.max(game.shake, 3)
  } else if (art.kind === 'nova') {
    for (const enemy of game.enemies) {
      if (enemy.dead) continue
      const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y)
      if (dist < art.radius + enemy.r) {
        damageEnemy(game, enemy, atkOf(player) * art.dmg * (0.95 + Math.random() * 0.1), {})
        enemy.stun = Math.max(enemy.stun, 0.75)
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
  const dmg = Math.max(1, Math.round(amount))
  player.hp = Math.max(0, player.hp - dmg)
  player.invuln = 0.52
  game.hurtFlash = 0.4
  game.shake = Math.max(game.shake, 8)
  addNumber(game, player.x, player.y - 40, `-${dmg}`, '#ff9b8a', 1.1)
  burstParticles(game, player.x, player.y, 12, '#ff8a7a', { speed: 150, life: 0.45, size: 4, gravity: 60 })
  if (player.hp <= 0) {
    game.dead = true
    game.started = false
    game.onPlayerDown?.()
  }
}

export function damageEnemy(game, enemy, amount, opts = {}) {
  if (enemy.dead) return
  const dmg = Math.max(1, Math.round(amount))
  enemy.hp = Math.max(0, enemy.hp - dmg)
  enemy.hitFlash = 0.14
  enemy.stun = Math.max(enemy.stun, 0.12)
  if (enemy.state === 'idle' || enemy.state === 'roam') enemy.state = 'chase'
  addNumber(game, enemy.x + (Math.random() - 0.5) * 12, enemy.y - enemy.r - 10, `${dmg}`, opts.crit ? '#ffe27a' : '#ffffff', enemy.isBoss ? 1.2 : 1)
  burstParticles(game, enemy.x, enemy.y, 7, enemy.color, { speed: 150, life: 0.35, size: 3, gravity: 80 })
  if (opts.dir !== undefined) {
    enemy.x += Math.cos(opts.dir) * 5
    enemy.y += Math.sin(opts.dir) * 5
  }
  if (enemy.hp <= 0) killEnemy(game, enemy)
}

function killEnemy(game, enemy) {
  const player = game.player
  enemy.dead = true
  enemy.deathTimer = 0.5
  player.kills += 1

  const qi = enemy.qi
  addQi(player, qi)
  const silver = Math.round(enemy.silver[0] + Math.random() * (enemy.silver[1] - enemy.silver[0]))
  addSilver(player, silver)
  const stones = enemy.isBoss ? 12 + Math.floor(Math.random() * 8) : (Math.random() < 0.09 ? 1 : 0)
  if (stones) addStones(player, stones)

  addNumber(game, enemy.x - 16, enemy.y - enemy.r - 28, `+${qi} Qi`, '#7fe3d4', 0.95)
  addNumber(game, enemy.x + 26, enemy.y - enemy.r - 44, `+${silver}◈`, '#ffe27a', 0.85)

  const herb = DROP_HERB[game.zoneId] || 'spirit_herb'
  const dropCount = enemy.isBoss ? 2 : (Math.random() < 0.34 ? 1 : 0)
  if (dropCount) {
    addItem(player, herb, dropCount)
    addNumber(game, enemy.x, enemy.y - enemy.r - 60, `+${dropCount} herb`, '#9cf0b5', 0.8)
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

export function updateCombat(game, dt) {
  const player = game.player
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
  for (let i = 0; i < game.cooldowns.length; i++) {
    game.cooldowns[i] = Math.max(0, game.cooldowns[i] - dt)
  }
  player.invuln = Math.max(0, player.invuln - dt)
  game.hurtFlash = Math.max(0, (game.hurtFlash || 0) - dt)
  game.shake = Math.max(0, game.shake - dt * 46)

  game.bossEnemy = game.enemies.find(e => e.isBoss && !e.dead) || null
  game.bossEngaged = !!game.bossEnemy && Math.hypot(game.bossEnemy.x - player.x, game.bossEnemy.y - player.y) < 470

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

function updateEnemies(game, dt) {  const player = game.player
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

    const dx = player.x - enemy.x
    const dy = player.y - enemy.y
    const dist = Math.hypot(dx, dy) || 0.001
    const homeDist = Math.hypot(enemy.x - enemy.homeX, enemy.y - enemy.homeY)
    const leashed = !!enemy.isBoss && homeDist > 700
    const sanctuary = !!game.safe && dist < 430
    const aggro = !game.dead && !leashed && !sanctuary && dist < enemy.aggro

    if (enemy.stun > 0) {
      // frozen in place
    } else if (aggro) {
      enemy.state = 'chase'
      enemy.facing = Math.atan2(dy, dx)
      const stop = enemy.r + 20
      if (dist > stop) {
        const slow = enemy.attackAnim > 0 ? 0.35 : 1
        moveEnemy(game, enemy, (dx / dist) * enemy.speed * slow * dt, (dy / dist) * enemy.speed * slow * dt)
      }
      if (dist < enemy.r + 32 && enemy.cd <= 0) {
        enemy.cd = enemy.isBoss ? 1.7 : 1.25
        enemy.attackAnim = 0.24
        hurtPlayer(game, enemy.atk * (0.88 + Math.random() * 0.24))
        burstParticles(game, player.x, player.y, 8, '#ffb3a3', { speed: 130, life: 0.35, size: 3 })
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
  for (const proj of game.projectiles) {
    proj.life -= dt
    proj.trail.push({ x: proj.x, y: proj.y, life: 0.16 })
    if (proj.trail.length > 14) proj.trail.shift()
    for (const t of proj.trail) t.life -= dt
    proj.trail = proj.trail.filter(t => t.life > 0)

    proj.x += proj.vx * dt
    proj.y += proj.vy * dt

    for (const enemy of game.enemies) {
      if (enemy.dead || proj.hit.has(enemy)) continue
      const dist = Math.hypot(enemy.x - proj.x, enemy.y - proj.y)
      if (dist < proj.radius + enemy.r) {
        proj.hit.add(enemy)
        damageEnemy(game, enemy, proj.dmg, { dir: Math.atan2(proj.vy, proj.vx) })
        burstParticles(game, proj.x, proj.y, 10, proj.color, { speed: 150, life: 0.4, size: 3 })
        proj.pierce -= 1
        if (proj.pierce <= 0) proj.life = 0
      }
    }
  }
  game.projectiles = game.projectiles.filter(p => p.life > 0)
}
