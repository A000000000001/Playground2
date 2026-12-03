// Nine Heavens: Wild Qi — application shell, input, camera and game loop.

import {
  ZONES, REALMS, ITEMS, GUARDIAN_IDS, formatNumber, realmLabelOf,
} from './data.js'
import {
  createPlayer, loadGame, saveGame, clearSave,
  maxHpOf, speedOf, breakthrough,
  useItem as useItemState, upgradeSword as upgradeSwordState, temperSword as temperSwordState,
  gatherMultOf, addQi, meditationRateOf, craft as craftState,
  acceptBounty as acceptBountyState, claimBounty as claimBountyState, recordBountyKill,
  acceptQuest as acceptQuestState, recordQuestKill as recordQuestKillState, claimQuest as claimQuestState,
  upgradeArmor as upgradeArmorState, canUpgradeArmor, upgradeJade as upgradeJadeState, canUpgradeJade,
} from './state.js'
import { createZone, resolveCircle, nearestInteractable } from './world.js'
import {
  spawnEnemies, updateCombat, basicAttack, castArt, burstParticles, addNumber,
} from './combat.js'
import { render } from './render.js'
import { UI } from './ui.js'
import { playSfx } from './audio.js'

const canvas = document.getElementById('world')
const ctx = canvas.getContext('2d')

const keys = new Set()

const game = {
  canvas,
  ctx,
  dpr: 1,
  time: 0,
  player: null,
  zoneId: 'map1',
  world: null,
  enemies: [],
  projectiles: [],
  particles: [],
  numbers: [],
  slashes: [],
  rings: [],
  cooldowns: [0, 0, 0, 0],
  cooldownMax: [5, 7, 9.5, 13],
  basicCd: 0,
  comboIndex: 0,
  comboTimer: 0,
  hitStop: 0,
  camera: { x: 0, y: 0, w: 0, h: 0 },
  input: { joyX: 0, joyY: 0 },
  shake: 0,
  hurtFlash: 0,
  near: null,
  safe: false,
  bossEnemy: null,
  bossEngaged: false,
  started: false,
  paused: true,
  dead: false,
  portalLock: 0,
  saveTimer: 0,
  ui: null,
  onPlayerDown: null,
  onBossDefeated: null,
  onEnemyKilled: null,
}

let ui = null
let lastFrame = performance.now()

// ── player runtime ────────────────────────────────────────────────────────────

function preparePlayer(player) {
  player.r = 15
  player.facing = player.facing ?? 0
  player.vx = 0
  player.vy = 0
  player.invuln = 0
  player.dashTime = 0
  player.dashCd = 0
  player.dashDirX = 1
  player.dashDirY = 0
  player.trail = []
  if (!Number.isFinite(player.hp) || player.hp <= 0) player.hp = maxHpOf(player)
  player.hp = Math.min(maxHpOf(player), player.hp)
  player.buffs = player.buffs || { surge: 0, jade: 0 }
  player.flight = !!player.flight && (player.realm | 0) >= 2
  player.meditating = !!player.meditating
  return player
}

function resetEffects() {
  game.projectiles = []
  game.particles = []
  game.numbers = []
  game.slashes = []
  game.rings = []
  game.cooldowns = [0, 0, 0, 0]
  game.cooldownMax = [5, 7, 9.5, 13]
  game.basicCd = 0
  game.comboIndex = 0
  game.comboTimer = 0
  game.hitStop = 0
  game.shake = 0
  game.hurtFlash = 0
  game.near = null
  game.portalLock = 0
  game.meditationTick = 0
  game.meditationShown = 0
}

// ── world lifecycle ───────────────────────────────────────────────────────────

function enterZone(id, x, y, { announce = true } = {}) {
  const def = ZONES[id] || ZONES.map1
  game.zoneId = def.id
  game.world = createZone(def.id)
  const player = game.player
  const pos = resolveCircle(game.world, x, y, player.r)
  player.x = pos.x
  player.y = pos.y
  player.zone = def.id
  game.enemies = spawnEnemies(game)
  resetEffects()
  game.bossEnemy = null
  game.bossEngaged = false
  snapCamera()
  if (announce) {
    ui?.toast(def.name, 'gold')
    ui?.toast(def.subtitle)
  }
}

function snapCamera() {
  const cam = game.camera
  if (!game.world) return
  const tx = game.player.x - cam.w / 2
  const ty = game.player.y - cam.h / 2
  cam.x = clampCameraX(tx)
  cam.y = clampCameraY(ty)
}

function clampCameraX(x) {
  const cam = game.camera
  if (!game.world) return x
  if (game.world.w <= cam.w) return (game.world.w - cam.w) / 2
  return Math.max(0, Math.min(game.world.w - cam.w, x))
}

function clampCameraY(y) {
  const cam = game.camera
  if (!game.world) return y
  if (game.world.h <= cam.h) return (game.world.h - cam.h) / 2
  return Math.max(0, Math.min(game.world.h - cam.h, y))
}

// ── actions ──────────────────────────────────────────────────────────────────

function checkVictory() {
  const player = game.player
  if (!player || player.ascended) return
  if ((player.realm | 0) < REALMS.length - 1) return
  if (!GUARDIAN_IDS.every(id => player.bosses[id])) return
  player.ascended = true
  saveGame(player)
  ui?.showVictory()
}

function doBreakthrough() {
  if (!game.started || game.dead) return { ok: false, message: 'Not now.' }
  const player = game.player
  const result = breakthrough(player)
  if (result.failed) {
    burstParticles(game, player.x, player.y, 34, '#ff8a5c', {
      speed: 150, life: 0.85, size: 4, lift: 24, gravity: 40,
    })
    game.rings.push({
      x: player.x, y: player.y, r: 12, maxR: 150,
      life: 0.7, max: 0.7, color: '#ff8a5c', width: 4,
    })
    game.shake = Math.max(game.shake, 9)
    ui?.showBreakthrough(result)
    saveGame(player)
    return result
  }
  if (result.ok) {
    const realm = REALMS[player.realm] || REALMS[0]
    burstParticles(game, player.x, player.y, result.kind === 'realm' ? 90 : 56, realm.aura, {
      speed: 260, life: 1.2, size: 6, lift: 60, gravity: -30,
    })
    game.rings.push({
      x: player.x, y: player.y, r: 16, maxR: result.kind === 'realm' ? 290 : 210,
      life: 1.1, max: 1.1, color: realm.aura, width: 7,
    })
    game.rings.push({
      x: player.x, y: player.y, r: 8, maxR: result.kind === 'stage' ? 120 : 170,
      life: 0.8, max: 0.8, color: '#fff3cf', width: 3,
    })
    game.shake = Math.max(game.shake, result.kind === 'realm' ? 20 : 12)
    player.invuln = Math.max(player.invuln, 0.8)
    ui?.showBreakthrough(result)
    saveGame(player)
    checkVictory()
  }
  return result
}

function doUseItem(id) {
  const result = useItemState(game.player, id)
  if (result.ok) {
    burstParticles(game, game.player.x, game.player.y, 18, ITEMS[id]?.color || '#9cf0b5', {
      speed: 90, life: 0.8, lift: 30, size: 4, gravity: -20,
    })
    playSfx('gather')
    saveGame(game.player)
  }
  return result
}

function doUpgradeSword() {
  const result = upgradeSwordState(game.player)
  if (result.ok) {
    playSfx('shieldBreak')
    saveGame(game.player)
  }
  return result
}

function doTemperSword() {
  const result = temperSwordState(game.player)
  if (result.ok) {
    playSfx('shieldBreak')
    saveGame(game.player)
  }
  return result
}

function doCraft(recipeId) {
  const result = craftState(game.player, recipeId)
  if (result.ok) {
    playSfx('gather')
    saveGame(game.player)
  }
  return result
}

function doQuest() {
  const player = game.player
  const zone = ZONES[player.zone]
  const quest = player.quest
  if (!quest) {
    const result = acceptQuestState(player, player.zone, zone?.boss?.type)
    if (result.ok) {
      playSfx('shrine')
      saveGame(player)
    }
    return result
  }
  if (quest.have < quest.need) {
    return { ok: false, message: 'The Guardian has not fallen yet.' }
  }
  const result = claimQuestState(player)
  if (result.ok) {
    playSfx('gather')
    saveGame(player)
  }
  return result
}

function doUpgradeArmor() {
  const result = upgradeArmorState(game.player)
  if (result.ok) {
    playSfx('shieldBreak')
    saveGame(game.player)
  }
  return result
}

function doUpgradeJade() {
  const result = upgradeJadeState(game.player)
  if (result.ok) {
    playSfx('shieldBreak')
    saveGame(game.player)
  }
  return result
}

function doAcceptBounty() {
  const result = acceptBountyState(game.player)
  if (result.ok) {
    playSfx('click')
    saveGame(game.player)
  }
  return result
}

function doClaimBounty() {
  const result = claimBountyState(game.player)
  if (result.ok) {
    playSfx('gather')
    saveGame(game.player)
  }
  return result
}

function doToggleFlight() {
  const player = game.player
  if (player.meditating) return { ok: false, message: 'Rise from meditation first.' }
  if ((player.realm | 0) < 2) return { ok: false, message: 'Spirit Sword Flight unlocks at the Master realm.' }
  player.flight = !player.flight
  burstParticles(game, player.x, player.y, 22, REALMS[player.realm].aura, {
    speed: 140, life: 0.7, lift: 20, size: 4, gravity: -14,
  })
  saveGame(player)
  return {
    ok: true,
    message: player.flight
      ? 'Spirit Sword Flight engaged — +45% movement speed.'
      : 'Spirit Sword Flight released.',
  }
}

function doTravel(id) {
  if (game.player.meditating) return { ok: false, message: 'Rise from meditation first.' }
  if (!ZONES[id]) return { ok: false, message: 'That road is closed.' }
  if (!game.player.discovered[id]) return { ok: false, message: 'You have not found that wayshrine.' }
  if (id === game.zoneId) return { ok: false, message: 'You are already here.' }
  const shrine = ZONES[id].shrines[0]
  enterZone(id, shrine.x + 42, shrine.y + 34, { announce: false })
  game.player.discovered[id] = true
  playSfx('shrine')
  saveGame(game.player)
  return { ok: true, message: `Traveled to ${ZONES[id].name}.` }
}

function startMeditation() {
  const player = game.player
  if (!game.started || game.dead) return { ok: false, message: 'Not now.' }
  if (player.meditating) return { ok: true }
  player.meditating = true
  game.meditationTick = 0
  game.meditationShown = 0
  const rate = meditationRateOf(player, game.world.def)
  const aura = REALMS[player.realm]?.aura || '#9cf0b5'
  game.rings.push({
    x: player.x, y: player.y, r: 18, maxR: 132,
    life: 0.9, max: 0.9, color: aura, width: 5,
  })
  burstParticles(game, player.x, player.y, 30, aura, {
    speed: 80, life: 1.1, lift: 36, size: 4, gravity: -24,
  })
  playSfx('shrine')
  ui?.toast(`Meditation begun — +${formatNumber(Math.round(rate))} Qi/s. Press E or Cancel to stop.`, 'jade')
  saveGame(player)
  return { ok: true }
}

function stopMeditation() {
  const player = game.player
  if (!player.meditating) return { ok: false, message: 'You are not meditating.' }
  player.meditating = false
  game.meditationTick = 0
  game.meditationShown = 0
  const aura = REALMS[player.realm]?.aura || '#9cf0b5'
  burstParticles(game, player.x, player.y, 14, aura, {
    speed: 55, life: 0.7, lift: 14, size: 3, gravity: 30,
  })
  saveGame(player)
  return { ok: true }
}

function doCancelMeditation() {
  const result = stopMeditation()
  if (result.ok) ui?.toast('Meditation ended.', 'gold')
  return result
}

function doRespawn() {
  const player = game.player
  const loss = Math.floor(player.silver * 0.1)
  player.meditating = false
  player.silver = Math.max(0, player.silver - loss)
  player.hp = maxHpOf(player)
  player.qi = Math.floor(player.qi * 0.5)
  player.dead = false
  player.discovered[player.zone] = true
  game.dead = false
  game.started = true
  const def = ZONES[player.zone] || ZONES.map1
  const shrine = def.shrines[0]
  enterZone(def.id, shrine.x + 42, shrine.y + 34, { announce: false })
  player.invuln = 1.6
  ui?.hideDeath()
  ui?.toast(loss ? `You lose ${formatNumber(loss)} silver, but keep your life.` : 'The wayshrine steadies your breath.', 'gold')
  saveGame(player)
}

function doInteract() {
  const near = game.near
  if (!near) return
  if (near.kind === 'meditation') {
    startMeditation()
    return
  }
  if (near.kind === 'npc') {
    const result = doQuest()
    if (result && !result.ok) ui?.toast(result.message, 'danger')
    return
  }
  if (near.kind === 'shrine') {
    playSfx('shrine')
    ui?.openTravel()
    return
  }
  const node = near.obj
  if (!node.active) return
  const player = game.player
  if (node.type === 'herb') {
    const amount = Math.max(1, Math.round(node.amount * gatherMultOf(player)))
    player.inventory[node.item] = (player.inventory[node.item] || 0) + amount
    ui?.toast(`+${formatNumber(amount)} ${ITEMS[node.item]?.name || 'Spirit Herb'}`, 'jade')
    burstParticles(game, node.x, node.y, 16, ITEMS[node.item]?.color || '#8fd47a', {
      speed: 80, life: 0.8, lift: 30, size: 3.5, gravity: -30,
    })
  } else if (node.type === 'ore') {
    const amount = Math.max(1, Math.round(node.amount * gatherMultOf(player)))
    player.inventory[node.item] = (player.inventory[node.item] || 0) + amount
    ui?.toast(`+${formatNumber(amount)} ${ITEMS[node.item]?.name || 'Spirit Ore'}`, 'gold')
    burstParticles(game, node.x, node.y, 18, ITEMS[node.item]?.color || '#c9d3e0', {
      speed: 130, life: 0.7, size: 3.5, gravity: 120,
    })
  }
  playSfx('gather')
  node.active = false
  node.respawnAt = game.time + 26
  game.near = null
  saveGame(player)
}

function doDash() {
  const player = game.player
  if (!game.started || game.paused || game.dead || player.meditating || player.dashCd > 0) return
  let dx = 0
  let dy = 0
  const ix = moveVector()
  if (Math.hypot(ix.x, ix.y) > 0.15) {
    dx = ix.x
    dy = ix.y
    player.facing = Math.atan2(dy, dx)
  } else {
    dx = Math.cos(player.facing)
    dy = Math.sin(player.facing)
  }
  const len = Math.hypot(dx, dy) || 1
  player.dashDirX = dx / len
  player.dashDirY = dy / len
  player.dashTime = 0.17
  player.dashCd = 1.5
  player.invuln = Math.max(player.invuln, 0.36)
  playSfx('dash')
  burstParticles(game, player.x, player.y, 14, '#bfe9ff', { speed: 120, life: 0.4, size: 3.5, gravity: 10 })
  game.shake = Math.max(game.shake, 3)
}

function doNewGame() {
  clearSave()
  game.player = preparePlayer(createPlayer())
  game.dead = false
  game.started = true
  game.saveTimer = 0
  enterZone('map1', ZONES.map1.spawn.x, ZONES.map1.spawn.y, { announce: false })
  ui?.hideStart()
  ui?.hideDeath()
  ui?.toast('Misty Bamboo Valley', 'gold')
  ui?.toast('Gather qi. Temper the blade. Break the nine heavens.')
  saveGame(game.player)
}

function doContinue() {
  const loaded = loadGame()
  if (!loaded) {
    doNewGame()
    return
  }
  game.player = preparePlayer(loaded)
  game.dead = false
  game.started = true
  game.saveTimer = 0
  const def = ZONES[game.player.zone] || ZONES.map1
  enterZone(def.id, game.player.x, game.player.y, { announce: false })
  ui?.hideStart()
  ui?.hideDeath()
  ui?.toast(`Welcome back, ${realmLabelOf(game.player)} cultivator.`, 'gold')
}

// ── input ────────────────────────────────────────────────────────────────────

function moveVector() {
  let x = 0
  let y = 0
  if (keys.has('a') || keys.has('arrowleft')) x -= 1
  if (keys.has('d') || keys.has('arrowright')) x += 1
  if (keys.has('w') || keys.has('arrowup')) y -= 1
  if (keys.has('s') || keys.has('arrowdown')) y += 1
  x += game.input.joyX
  y += game.input.joyY
  const len = Math.hypot(x, y)
  if (len > 1) {
    x /= len
    y /= len
  }
  return { x, y }
}

function attack() {
  if (!game.started || game.paused || game.dead) return
  if (game.player.meditating) return
  basicAttack(game)
}

window.addEventListener('keydown', e => {
  const key = e.key.toLowerCase()
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault()
  if (e.repeat) return

  if (key === 'escape') {
    if (ui?.sheetOpen) ui.closeSheet()
    return
  }
  if (key === 'b') {
    if (ui?.sheetOpen) ui.closeSheet()
    else ui?.openBag()
    return
  }
  if (key === 'm') {
    ui?.toggleMinimap()
    return
  }
  if (game.paused || !game.started || game.dead) return

  if (key === 'j') attack()
  else if (key === 'k' || key === ' ') doDash()
  else if (key === 'e') {
    if (game.player.meditating) doCancelMeditation()
    else doInteract()
  } else if (key === 'f') {
    const result = doToggleFlight()
    if (!result.ok) ui?.toast(result.message, 'danger')
    else ui?.toast(result.message, 'jade')
  } else if (key === 'r') {
    const result = doBreakthrough()
    if (result && !result.ok) ui?.toast(result.message, 'danger')
  } else if (key >= '1' && key <= '4') {
    castArt(game, Number(key) - 1)
  }
  keys.add(key)
})

window.addEventListener('keyup', e => {
  keys.delete(e.key.toLowerCase())
})

window.addEventListener('blur', () => keys.clear())

canvas.addEventListener('contextmenu', e => e.preventDefault())
canvas.addEventListener('pointerdown', e => {
  if (game.paused || !game.started || game.dead) return
  const rect = canvas.getBoundingClientRect()
  const wx = e.clientX - rect.left + game.camera.x
  const wy = e.clientY - rect.top + game.camera.y
  game.player.facing = Math.atan2(wy - game.player.y, wx - game.player.x)
  attack()
})

// ── loop ─────────────────────────────────────────────────────────────────────

function update(dt) {
  const player = game.player
  player.playtime += dt
  game.portalLock = Math.max(0, game.portalLock - dt)
  player.dashCd = Math.max(0, player.dashCd - dt)

  if (player.buffs?.surge > 0) player.buffs.surge = Math.max(0, player.buffs.surge - dt)
  if (player.buffs?.jade > 0) player.buffs.jade = Math.max(0, player.buffs.jade - dt)

  // Meditation draws ambient qi continuously until you rise.
  if (player.meditating) {
    const rate = meditationRateOf(player, game.world.def)
    const gained = addQi(player, rate * dt)
    game.meditationTick = (game.meditationTick || 0) + dt
    game.meditationShown = (game.meditationShown || 0) + gained
    if (game.meditationTick >= 1) {
      if (game.meditationShown >= 0.5) {
        addNumber(game, player.x + (Math.random() - 0.5) * 26, player.y - 46,
          `+${formatNumber(Math.round(game.meditationShown))} Qi`, '#9cf7e6', 0.85)
      }
      game.meditationTick = 0
      game.meditationShown = 0
    }
    if (Math.random() < dt * 9) {
      const aura = REALMS[player.realm]?.aura || '#9cf0b5'
      burstParticles(game, player.x + (Math.random() - 0.5) * 46, player.y + (Math.random() - 0.5) * 30,
        1, aura, { speed: 24, life: 1.1, lift: 30, size: 2.4, gravity: -20 })
    }
  }

  // movement — sealed while meditating
  const meditating = !!player.meditating
  const dir = meditating ? { x: 0, y: 0 } : moveVector()
  const moving = !meditating && Math.hypot(dir.x, dir.y) > 0.12
  if (moving) player.facing = Math.atan2(dir.y, dir.x)

  const speed = speedOf(player)
  if (meditating) {
    player.vx = 0
    player.vy = 0
    player.dashTime = 0
  } else if (player.dashTime > 0) {
    player.dashTime -= dt
    const dashSpeed = speed * 3.3
    player.x += player.dashDirX * dashSpeed * dt
    player.y += player.dashDirY * dashSpeed * dt
    if (Math.random() < 0.6) {
      player.trail.push({ x: player.x, y: player.y, facing: player.facing, life: 0.3 })
    }
  } else {
    const targetVx = dir.x * speed
    const targetVy = dir.y * speed
    player.vx += (targetVx - player.vx) * Math.min(1, dt * 14)
    player.vy += (targetVy - player.vy) * Math.min(1, dt * 14)
    player.x += player.vx * dt
    player.y += player.vy * dt
    if (player.flight && moving && Math.random() < 0.35) {
      player.trail.push({ x: player.x, y: player.y, facing: player.facing, life: 0.3 })
    }
  }
  const pos = resolveCircle(game.world, player.x, player.y, player.r)
  player.x = pos.x
  player.y = pos.y

  for (const ghost of player.trail) ghost.life -= dt
  player.trail = player.trail.filter(g => g.life > 0)

  // portal transitions
  if (game.portalLock <= 0) {
    for (const portal of game.world.def.portals) {
      if (Math.hypot(player.x - portal.x, player.y - portal.y) < portal.r * 0.7) {
        if (portal.requiresGuardian && !player.bosses[portal.requiresGuardian]) {
          const guardian = game.world.def.boss?.type
          const name = guardian && game.enemies.find(e => e.id === guardian)?.name
          ui?.toast(`${name || 'The region Guardian'} still bars the eastern road.`, 'danger')
          game.portalLock = 2
          break
        }
        enterZone(portal.to, portal.tx, portal.ty, { announce: false })
        player.invuln = Math.max(player.invuln, 0.7)
        game.portalLock = 1
        playSfx('shrine')
        ui?.toast(`Entering ${ZONES[portal.to].name}`, 'gold')
        saveGame(player)
        break
      }
    }
  }

  // wayshrine discovery and sanctuary
  game.safe = false
  const meditationZone = game.world.def.meditation
  if (meditationZone && Math.hypot(player.x - meditationZone.x, player.y - meditationZone.y) < meditationZone.r + 54) {
    game.safe = true
  }
  for (const shrine of game.world.def.shrines) {
    const dist = Math.hypot(player.x - shrine.x, player.y - shrine.y)
    if (dist < 190) game.safe = true
    if (!player.discovered[game.zoneId] && dist < 170) {
      player.discovered[game.zoneId] = true
      playSfx('shrine')
      ui?.toast(`${shrine.name} remembered. Fast travel unlocked.`, 'gold')
      saveGame(player)
    }
  }
  if (game.safe && player.hp > 0 && player.hp < maxHpOf(player)) {
    player.hp = Math.min(maxHpOf(player), player.hp + maxHpOf(player) * 0.035 * dt)
    if (Math.random() < dt * 3) {
      burstParticles(game, player.x + (Math.random() - 0.5) * 34, player.y + (Math.random() - 0.5) * 26,
        1, '#9cf0b5', { speed: 30, life: 0.9, lift: 26, size: 2.4, gravity: -16 })
    }
  }

  // node respawns
  for (const node of game.world.nodes) {
    if (!node.active && game.time >= node.respawnAt) node.active = true
  }

  updateCombat(game, dt)
  game.near = nearestInteractable(game.world, player.x, player.y, 100)

  game.saveTimer += dt
  if (game.saveTimer > 7) {
    game.saveTimer = 0
    saveGame(player)
  }
}

function updateCamera(dt) {
  const cam = game.camera
  if (!game.world) return
  const targetX = clampCameraX(game.player.x - cam.w / 2)
  const targetY = clampCameraY(game.player.y - cam.h / 2)
  const k = Math.min(1, dt * 7)
  cam.x += (targetX - cam.x) * k
  cam.y += (targetY - cam.y) * k
  if (Math.abs(cam.x - targetX) < 0.4) cam.x = targetX
  if (Math.abs(cam.y - targetY) < 0.4) cam.y = targetY
}

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000))
  lastFrame = now
  game.time += dt

  if (game.started && !game.paused && !game.dead) {
    if (game.hitStop > 0) {
      game.hitStop = Math.max(0, game.hitStop - dt)
    } else {
      update(dt)
    }
  } else {
    game.shake = Math.max(0, game.shake - dt * 40)
  }
  updateCamera(dt)
  render(game)
  ui?.update()
  requestAnimationFrame(frame)
}

// ── boot ─────────────────────────────────────────────────────────────────────

function resize() {
  game.dpr = Math.min(2, window.devicePixelRatio || 1)
  const w = window.innerWidth
  const h = window.innerHeight
  canvas.width = Math.round(w * game.dpr)
  canvas.height = Math.round(h * game.dpr)
  canvas.style.width = w + 'px'
  canvas.style.height = h + 'px'
  game.camera.w = w
  game.camera.h = h
  if (game.world) {
    snapCamera()
  }
}

function boot() {
  if (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window) {
    document.body.classList.add('has-touch')
  }
  const saved = loadGame()
  game.player = preparePlayer(saved || createPlayer())
  resize()
  enterZone(game.player.zone, game.player.x, game.player.y, { announce: false })

  ui = new UI(game, {
    newGame: doNewGame,
    continueGame: doContinue,
    attack,
    dash: doDash,
    art: index => castArt(game, index),
    interact: doInteract,
    breakthrough: () => {
      const result = doBreakthrough()
      if (result && !result.ok && !result.failed) ui.toast(result.message, 'danger')
    },
    useItem: doUseItem,
    upgradeSword: doUpgradeSword,
    temperSword: doTemperSword,
    upgradeArmor: doUpgradeArmor,
    upgradeJade: doUpgradeJade,
    travel: doTravel,
    respawn: doRespawn,
    craft: doCraft,
    acceptBounty: doAcceptBounty,
    claimBounty: doClaimBounty,
    toggleFlight: doToggleFlight,
    cancelMeditation: doCancelMeditation,
  })
  game.ui = ui

  game.onPlayerDown = () => {
    game.player.meditating = false
    saveGame(game.player)
    ui.showDeath()
  }
  game.onBossDefeated = enemy => {
    recordQuestKillState(game.player, enemy.zoneId, enemy.id)
    if (enemy.isEcho) {
      ui.toast(`${enemy.name} fades.`, 'gold')
      saveGame(game.player)
      return
    }
    ui.toast(`${enemy.name} falls.`, 'gold')
    ui.toast(`+${formatNumber(enemy.qi)} Qi · the eastern road opens.`, 'jade')
    saveGame(game.player)
    checkVictory()
  }
  game.onEnemyKilled = enemy => {
    const completed = recordBountyKill(game.player, enemy.zoneId)
    if (completed) {
      ui.toast('Bounty complete. Return to a wayshrine to claim it.', 'gold')
      saveGame(game.player)
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.started) saveGame(game.player)
  })
  window.addEventListener('resize', resize)

  requestAnimationFrame(frame)
}

boot()

// keep a reference for debugging in the console without affecting gameplay
window.__nineHeavens = game
