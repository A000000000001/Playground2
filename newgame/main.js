// Nine Heavens: Wild Qi — application shell, input, camera and game loop.

import { ZONES, REALMS, ITEMS } from './data.js'
import {
  createPlayer, loadGame, saveGame, clearSave,
  maxHpOf, speedOf, qiMaxOf, breakthrough,
  useItem as useItemState, upgradeSword as upgradeSwordState,
  addQi,
} from './state.js'
import { createZone, resolveCircle, nearestInteractable } from './world.js'
import { spawnEnemies, updateCombat, basicAttack, castArt, burstParticles } from './combat.js'
import { render } from './render.js'
import { UI } from './ui.js'

const canvas = document.getElementById('world')
const ctx = canvas.getContext('2d')

const keys = new Set()

const game = {
  canvas,
  ctx,
  dpr: 1,
  time: 0,
  player: null,
  zoneId: 'valley',
  world: null,
  enemies: [],
  projectiles: [],
  particles: [],
  numbers: [],
  slashes: [],
  rings: [],
  cooldowns: [0, 0, 0, 0],
  basicCd: 0,
  camera: { x: 0, y: 0, w: 0, h: 0 },
  input: { joyX: 0, joyY: 0 },
  shake: 0,
  hurtFlash: 0,
  near: null,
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
  return player
}

function resetEffects() {
  game.projectiles = []
  game.particles = []
  game.numbers = []
  game.slashes = []
  game.rings = []
  game.cooldowns = [0, 0, 0, 0]
  game.basicCd = 0
  game.shake = 0
  game.hurtFlash = 0
  game.near = null
  game.portalLock = 0
}

// ── world lifecycle ───────────────────────────────────────────────────────────

function enterZone(id, x, y, { announce = true } = {}) {
  const def = ZONES[id] || ZONES.valley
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

const BOSS_IDS = ['jade_serpent', 'sword_wraith', 'sky_roc']

function checkVictory() {
  const player = game.player
  if (!player || player.ascended) return
  if (player.realm < REALMS.length - 1) return
  if (!BOSS_IDS.every(id => player.bosses[id])) return
  player.ascended = true
  saveGame(player)
  ui?.showVictory()
}

function doBreakthrough() {
  if (!game.started || game.dead) return { ok: false, message: 'Not now.' }
  const player = game.player
  const result = breakthrough(player)
  if (result.ok) {
    burstParticles(game, player.x, player.y, 60, REALMS[player.realm].aura, {
      speed: 260, life: 1.2, size: 6, lift: 60, gravity: -30,
    })
    game.rings.push({ x: player.x, y: player.y, r: 16, maxR: 230, life: 1.1, max: 1.1, color: REALMS[player.realm].aura, width: 7 })
    game.shake = Math.max(game.shake, 16)
    player.invuln = Math.max(player.invuln, 0.8)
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
    saveGame(game.player)
  }
  return result
}

function doUpgradeSword() {
  const result = upgradeSwordState(game.player)
  if (result.ok) saveGame(game.player)
  return result
}

function doTravel(id) {
  if (!ZONES[id]) return { ok: false, message: 'That road is closed.' }
  if (!game.player.discovered[id]) return { ok: false, message: 'You have not found that wayshrine.' }
  if (id === game.zoneId) return { ok: false, message: 'You are already here.' }
  const shrine = ZONES[id].shrines[0]
  enterZone(id, shrine.x + 42, shrine.y + 34, { announce: false })
  game.player.discovered[id] = true
  saveGame(game.player)
  return { ok: true, message: `Traveled to ${ZONES[id].name}.` }
}

function doRespawn() {
  const player = game.player
  const loss = Math.floor(player.silver * 0.1)
  player.silver = Math.max(0, player.silver - loss)
  player.hp = maxHpOf(player)
  player.qi = Math.floor(player.qi * 0.5)
  player.dead = false
  player.discovered[player.zone] = true
  game.dead = false
  game.started = true
  const def = ZONES[player.zone] || ZONES.valley
  const shrine = def.shrines[0]
  enterZone(def.id, shrine.x + 42, shrine.y + 34, { announce: false })
  player.invuln = 1.6
  ui?.hideDeath()
  ui?.toast(loss ? `You lose ${loss} silver, but keep your life.` : 'The wayshrine steadies your breath.', 'gold')
  saveGame(player)
}

function doInteract() {
  const near = game.near
  if (!near) return
  if (near.kind === 'shrine') {
    ui?.openTravel()
    return
  }
  const node = near.obj
  if (!node.active) return
  const player = game.player
  if (node.type === 'qi') {
    const gained = addQi(player, node.amount)
    ui?.toast(`+${gained} Spirit Qi${player.qi >= qiMaxOf(player) ? ' — qi is full' : ''}`, 'jade')
    burstParticles(game, node.x, node.y, 22, '#9cf7e6', {
      speed: 90, life: 1, lift: 40, size: 4, gravity: -40,
    })
  } else if (node.type === 'herb') {
    player.inventory[node.item] = (player.inventory[node.item] || 0) + node.amount
    ui?.toast(`+${node.amount} ${ITEMS[node.item]?.name || 'Spirit Herb'}`, 'jade')
    burstParticles(game, node.x, node.y, 16, ITEMS[node.item]?.color || '#8fd47a', {
      speed: 80, life: 0.8, lift: 30, size: 3.5, gravity: -30,
    })
  } else if (node.type === 'ore') {
    player.inventory[node.item] = (player.inventory[node.item] || 0) + node.amount
    ui?.toast(`+${node.amount} ${ITEMS[node.item]?.name || 'Spirit Ore'}`, 'gold')
    burstParticles(game, node.x, node.y, 18, ITEMS[node.item]?.color || '#c9d3e0', {
      speed: 130, life: 0.7, size: 3.5, gravity: 120,
    })
  }
  node.active = false
  node.respawnAt = game.time + 26
  game.near = null
  saveGame(player)
}

function doDash() {
  const player = game.player
  if (!game.started || game.paused || game.dead || player.dashCd > 0) return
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
  burstParticles(game, player.x, player.y, 14, '#bfe9ff', { speed: 120, life: 0.4, size: 3.5, gravity: 10 })
  game.shake = Math.max(game.shake, 3)
}

function doNewGame() {
  clearSave()
  game.player = preparePlayer(createPlayer())
  game.dead = false
  game.started = true
  game.saveTimer = 0
  enterZone('valley', ZONES.valley.spawn.x, ZONES.valley.spawn.y, { announce: false })
  ui?.hideStart()
  ui?.hideDeath()
  ui?.toast('Mortal Spirit Valley', 'gold')
  ui?.toast('Gather qi. Temper the blade. Break the heavens.')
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
  const def = ZONES[game.player.zone] || ZONES.valley
  enterZone(def.id, game.player.x, game.player.y, { announce: false })
  ui?.hideStart()
  ui?.hideDeath()
  ui?.toast(`Welcome back, ${REALMS[game.player.realm].name} cultivator.`, 'gold')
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
    ui?.openTravel()
    return
  }
  if (game.paused || !game.started || game.dead) return

  if (key === 'j') attack()
  else if (key === 'k' || key === ' ') doDash()
  else if (key === 'e') doInteract()
  else if (key === 'r') {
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

  // movement
  const dir = moveVector()
  const moving = Math.hypot(dir.x, dir.y) > 0.12
  if (moving) player.facing = Math.atan2(dir.y, dir.x)

  const speed = speedOf(player)
  if (player.dashTime > 0) {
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
        enterZone(portal.to, portal.tx, portal.ty, { announce: false })
        player.invuln = Math.max(player.invuln, 0.7)
        game.portalLock = 1
        ui?.toast(`Entering ${ZONES[portal.to].name}`, 'gold')
        saveGame(player)
        break
      }
    }
  }

  // wayshrine discovery and sanctuary
  game.safe = false
  for (const shrine of game.world.def.shrines) {
    const dist = Math.hypot(player.x - shrine.x, player.y - shrine.y)
    if (dist < 190) game.safe = true
    if (!player.discovered[game.zoneId] && dist < 170) {
      player.discovered[game.zoneId] = true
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
    update(dt)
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
      if (result && !result.ok) ui.toast(result.message, 'danger')
    },
    useItem: doUseItem,
    upgradeSword: doUpgradeSword,
    travel: doTravel,
    respawn: doRespawn,
  })
  game.ui = ui

  game.onPlayerDown = () => {
    saveGame(game.player)
    ui.showDeath()
  }
  game.onBossDefeated = enemy => {
    ui.toast(`${enemy.name} falls.`, 'gold')
    ui.toast(`+${enemy.qi} Qi · the path opens.`, 'jade')
    saveGame(game.player)
    checkVictory()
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
