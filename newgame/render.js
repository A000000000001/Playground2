// Canvas renderer: painterly 2D world, entities, effects and minimap.

import { REALMS } from './data.js'

const TAU = Math.PI * 2

function rgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

export function render(game) {
  const { ctx, canvas, camera, world } = game
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  const dpr = game.dpr

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)

  const shake = game.shake || 0
  const sx = shake ? (Math.random() - 0.5) * shake : 0
  const sy = shake ? (Math.random() - 0.5) * shake : 0

  ctx.save()
  ctx.translate(-camera.x + sx, -camera.y + sy)

  drawGround(ctx, game)
  drawPaths(ctx, game)
  drawDecals(ctx, game)
  drawLandmarks(ctx, game)
  drawPortals(ctx, game)
  drawShrines(ctx, game)
  drawNodes(ctx, game)
  drawObstacles(ctx, game)

  const actors = [...game.enemies, game.player].sort((a, b) => (a.y || 0) - (b.y || 0))
  for (const actor of actors) {
    if (actor === game.player) drawPlayer(ctx, game)
    else if (!actor.dead) drawEnemy(ctx, game, actor)
  }

  drawProjectiles(ctx, game)
  drawEffects(ctx, game)
  drawNumbers(ctx, game)

  ctx.restore()

  drawWeather(ctx, game, w, h)
  drawOverlay(ctx, game, w, h)
}

// ── ground ───────────────────────────────────────────────────────────────────

function drawGround(ctx, game) {
  const { world, camera } = game
  const def = world.def
  const grad = ctx.createLinearGradient(camera.x, camera.y, camera.x + camera.w, camera.y + camera.h)
  grad.addColorStop(0, def.groundAlt)
  grad.addColorStop(0.55, def.ground)
  grad.addColorStop(1, def.groundAlt)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, world.w, world.h)

  // faint texture bands, independent of decals
  ctx.save()
  ctx.globalAlpha = 0.08
  ctx.strokeStyle = def.glow
  ctx.lineWidth = 1
  const step = 90
  const startX = Math.max(0, Math.floor(camera.x / step) * step)
  const endX = Math.min(world.w, camera.x + camera.w + step)
  for (let x = startX; x < endX; x += step) {
    ctx.beginPath()
    ctx.moveTo(x, Math.max(0, camera.y))
    ctx.lineTo(x, Math.min(world.h, camera.y + camera.h))
    ctx.stroke()
  }
  const startY = Math.max(0, Math.floor(camera.y / step) * step)
  const endY = Math.min(world.h, camera.y + camera.h + step)
  for (let y = startY; y < endY; y += step) {
    ctx.beginPath()
    ctx.moveTo(Math.max(0, camera.x), y)
    ctx.lineTo(Math.min(world.w, camera.x + camera.w), y)
    ctx.stroke()
  }
  ctx.restore()
}

function drawPaths(ctx, game) {
  const { world, camera } = game
  const paths = world.def.paths || []
  if (!paths.length) return
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const soft = world.def.kind === 'valley' ? '#6b6440' : world.def.kind === 'ruin' ? '#4c4752' : '#6b7b8d'
  for (const path of paths) {
    ctx.beginPath()
    ctx.moveTo(path[0][0], path[0][1])
    for (let i = 1; i < path.length; i++) {
      const prev = path[i - 1]
      const cur = path[i]
      const mx = (prev[0] + cur[0]) / 2
      const my = (prev[1] + cur[1]) / 2
      ctx.quadraticCurveTo(prev[0], prev[1], mx, my)
    }
    const last = path[path.length - 1]
    ctx.lineTo(last[0], last[1])
    ctx.strokeStyle = rgba(soft, 0.2)
    ctx.lineWidth = 52
    ctx.stroke()
    ctx.strokeStyle = rgba(soft, 0.1)
    ctx.lineWidth = 78
    ctx.stroke()
  }
  ctx.restore()
}

function drawDecals(ctx, game) {
  const { world, camera } = game
  const left = camera.x - 60
  const right = camera.x + camera.w + 60
  const top = camera.y - 60
  const bottom = camera.y + camera.h + 60
  for (const d of world.decals) {
    if (d.x < left || d.x > right || d.y < top || d.y > bottom) continue
    ctx.globalAlpha = d.alpha
    ctx.fillStyle = d.color
    ctx.beginPath()
    ctx.ellipse(d.x, d.y, d.r, d.r * d.flat, 0, 0, TAU)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

// ── landmarks & interactables ────────────────────────────────────────────────

function drawLandmarks(ctx, game) {
  const t = game.time
  for (const l of game.world.def.landmarks) {
    if (l.kind === 'spring') {
      const grad = ctx.createRadialGradient(l.x, l.y, 10, l.x, l.y, l.r)
      grad.addColorStop(0, 'rgba(150,240,220,0.55)')
      grad.addColorStop(0.7, 'rgba(60,150,140,0.35)')
      grad.addColorStop(1, 'rgba(30,80,80,0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.ellipse(l.x, l.y, l.r, l.r * 0.62, 0, 0, TAU)
      ctx.fill()
      ctx.strokeStyle = 'rgba(180,255,235,0.5)'
      ctx.lineWidth = 2
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.4 + i / 3) % 1
        ctx.globalAlpha = (1 - p) * 0.7
        ctx.beginPath()
        ctx.ellipse(l.x, l.y, l.r * p, l.r * 0.62 * p, 0, 0, TAU)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      // lotus pads
      for (let i = 0; i < 7; i++) {
        const a = i * 1.7 + 0.4
        const rad = l.r * (0.25 + ((i * 37) % 50) / 100)
        ctx.fillStyle = 'rgba(60,120,80,0.8)'
        ctx.beginPath()
        ctx.ellipse(l.x + Math.cos(a) * rad, l.y + Math.sin(a) * rad * 0.62, 10, 5, a, 0, TAU)
        ctx.fill()
      }
    } else if (l.kind === 'grove') {
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4
        const rad = l.r * (0.2 + ((i * 53) % 70) / 100)
        const bx = l.x + Math.cos(a) * rad
        const by = l.y + Math.sin(a) * rad * 0.7
        drawBambooStalk(ctx, bx, by, 0.8 + ((i * 29) % 40) / 100, '#6fae5d')
      }
      // stone lantern
      ctx.fillStyle = '#5b5a4c'
      ctx.fillRect(l.x - 6, l.y - 26, 12, 30)
      ctx.fillStyle = '#7d7a63'
      ctx.fillRect(l.x - 13, l.y - 36, 26, 8)
      ctx.fillStyle = 'rgba(255,225,150,0.85)'
      ctx.beginPath()
      ctx.arc(l.x, l.y - 24, 4 + Math.sin(t * 3) * 0.8, 0, TAU)
      ctx.fill()
    } else if (l.kind === 'sword') {
      drawSwordRuin(ctx, game, l)
    } else if (l.kind === 'altar') {
      drawAltar(ctx, game, l)
    }

    ctx.save()
    ctx.font = '600 13px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillStyle = 'rgba(240,232,210,0.72)'
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'
    ctx.lineWidth = 3
    const labelY = l.kind === 'sword' ? l.y + 46 : l.y + l.r * 0.62 + 30
    ctx.strokeText(l.name.toUpperCase(), l.x, labelY)
    ctx.fillText(l.name.toUpperCase(), l.x, labelY)
    ctx.restore()
  }
}

function drawSwordRuin(ctx, game, l) {
  const t = game.time
  // cracked circular base
  ctx.fillStyle = 'rgba(28,24,30,0.55)'
  ctx.beginPath()
  ctx.ellipse(l.x, l.y + 34, l.r * 0.85, l.r * 0.34, 0, 0, TAU)
  ctx.fill()
  ctx.strokeStyle = 'rgba(201,178,122,0.5)'
  ctx.lineWidth = 3
  for (let i = 0; i < 3; i++) {
    ctx.beginPath()
    ctx.ellipse(l.x, l.y + 34, l.r * (0.4 + i * 0.18), l.r * (0.16 + i * 0.07), 0, 0, TAU)
    ctx.stroke()
  }
  // broken pillars ring
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + 0.3
    const px = l.x + Math.cos(a) * l.r * 0.78
    const py = l.y + 30 + Math.sin(a) * l.r * 0.26
    ctx.fillStyle = 'rgba(74,70,82,0.9)'
    ctx.fillRect(px - 7, py - 26 - (i % 3) * 10, 14, 26 + (i % 3) * 10)
    ctx.fillStyle = 'rgba(122,116,132,0.9)'
    ctx.fillRect(px - 7, py - 26 - (i % 3) * 10, 14, 5)
  }
  // giant blade
  const bladeTipY = l.y - 250
  const glow = 0.5 + Math.sin(t * 1.6) * 0.18
  const grad = ctx.createLinearGradient(l.x - 18, 0, l.x + 18, 0)
  grad.addColorStop(0, '#6f7f96')
  grad.addColorStop(0.5, '#dceaff')
  grad.addColorStop(1, '#7a8799')
  ctx.save()
  ctx.shadowColor = `rgba(160,220,255,${glow})`
  ctx.shadowBlur = 30
  ctx.beginPath()
  ctx.moveTo(l.x, bladeTipY)
  ctx.lineTo(l.x + 20, bladeTipY + 70)
  ctx.lineTo(l.x + 14, l.y + 20)
  ctx.lineTo(l.x, l.y + 46)
  ctx.lineTo(l.x - 14, l.y + 20)
  ctx.lineTo(l.x - 20, bladeTipY + 70)
  ctx.closePath()
  ctx.fillStyle = grad
  ctx.fill()
  ctx.restore()
  // fuller
  ctx.strokeStyle = 'rgba(90,130,170,0.7)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(l.x, bladeTipY + 30)
  ctx.lineTo(l.x, l.y + 16)
  ctx.stroke()
  // guard
  ctx.fillStyle = '#9b8a5e'
  ctx.save()
  ctx.translate(l.x, l.y + 26)
  ctx.rotate(0.06)
  ctx.fillRect(-46, -8, 92, 14)
  ctx.fillStyle = '#c9b27a'
  ctx.fillRect(-46, -8, 92, 4)
  ctx.restore()
  // runes
  ctx.fillStyle = `rgba(190,230,255,${0.55 + Math.sin(t * 2.2) * 0.25})`
  for (let i = 0; i < 4; i++) {
    const ry = l.y - 40 - i * 44
    ctx.beginPath()
    ctx.arc(l.x, ry, 3.5, 0, TAU)
    ctx.fill()
  }
  // floating shards
  for (let i = 0; i < 5; i++) {
    const a = t * 0.7 + i * 1.3
    const px = l.x + Math.cos(a) * (60 + i * 10)
    const py = l.y - 90 - i * 22 + Math.sin(a * 1.6) * 12
    ctx.save()
    ctx.translate(px, py)
    ctx.rotate(a)
    ctx.fillStyle = 'rgba(190,225,255,0.7)'
    ctx.fillRect(-3, -9, 6, 18)
    ctx.restore()
  }
}

function drawAltar(ctx, game, l) {
  const t = game.time
  // stepped platform
  for (let i = 3; i >= 0; i--) {
    const w = 120 + i * 46
    const h = 18 + i * 6
    ctx.fillStyle = i % 2 ? 'rgba(70,82,96,0.95)' : 'rgba(88,102,118,0.95)'
    ctx.beginPath()
    ctx.ellipse(l.x, l.y + 18 + i * 16, w / 2, h / 2, 0, 0, TAU)
    ctx.fill()
  }
  // beam
  const beam = ctx.createLinearGradient(0, l.y - 300, 0, l.y)
  beam.addColorStop(0, 'rgba(190,225,255,0)')
  beam.addColorStop(1, 'rgba(190,225,255,0.16)')
  ctx.fillStyle = beam
  ctx.beginPath()
  ctx.moveTo(l.x - 34, l.y - 300)
  ctx.lineTo(l.x + 34, l.y - 300)
  ctx.lineTo(l.x + 78, l.y)
  ctx.lineTo(l.x - 78, l.y)
  ctx.closePath()
  ctx.fill()
  // floating ring
  ctx.save()
  ctx.translate(l.x, l.y - 70 + Math.sin(t * 1.2) * 8)
  ctx.rotate(t * 0.5)
  ctx.strokeStyle = 'rgba(200,240,255,0.75)'
  ctx.lineWidth = 4
  ctx.shadowColor = 'rgba(160,220,255,0.9)'
  ctx.shadowBlur = 20
  ctx.beginPath()
  ctx.ellipse(0, 0, 52, 16, 0, 0, TAU)
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(0, 0, 32, 10, 0, 0, TAU)
  ctx.stroke()
  ctx.restore()
  // pillars
  for (const side of [-1, 1]) {
    const px = l.x + side * 84
    ctx.fillStyle = 'rgba(86,96,110,0.95)'
    ctx.fillRect(px - 9, l.y - 70, 18, 82)
    ctx.fillStyle = 'rgba(160,200,235,0.5)'
    ctx.fillRect(px - 9, l.y - 70, 18, 6)
  }
}

function drawPortals(ctx, game) {
  const t = game.time
  for (const p of game.world.def.portals) {
    const pulse = 0.6 + Math.sin(t * 2 + p.x) * 0.2
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const grad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.r + 26)
    grad.addColorStop(0, rgba(game.world.def.glow, 0.5))
    grad.addColorStop(0.6, rgba(game.world.def.glow, 0.16))
    grad.addColorStop(1, rgba(game.world.def.glow, 0))
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r + 26, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = rgba(game.world.def.glow, 0.5)
    ctx.lineWidth = 3
    for (let i = 0; i < 3; i++) {
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r - i * 7 + Math.sin(t * 2 + i) * 2, t * (0.6 + i * 0.2), t * (0.6 + i * 0.2) + 1.9)
      ctx.stroke()
    }
    ctx.restore()

    ctx.font = '600 12px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillStyle = `rgba(240,245,255,${0.45 + pulse * 0.35})`
    ctx.fillText(`→ ${p.label}`, p.x, p.y + p.r + 24)
  }
  ctx.textAlign = 'left'
}

function drawShrines(ctx, game) {
  const t = game.time
  for (const s of game.world.def.shrines) {
    const known = game.player.discovered[game.zoneId]
    const near = Math.hypot(game.player.x - s.x, game.player.y - s.y) < 190
    if (near) {
      ctx.save()
      ctx.strokeStyle = 'rgba(255,225,150,0.22)'
      ctx.lineWidth = 2
      ctx.setLineDash([8, 10])
      ctx.beginPath()
      ctx.ellipse(s.x, s.y + 20, 74, 32, 0, 0, TAU)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.restore()
    }
    // base
    ctx.fillStyle = 'rgba(20,24,26,0.4)'
    ctx.beginPath()
    ctx.ellipse(s.x, s.y + 26, 38, 13, 0, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#3c3a44'
    ctx.fillRect(s.x - 26, s.y + 4, 52, 12)
    ctx.fillStyle = '#55525e'
    ctx.beginPath()
    ctx.ellipse(s.x, s.y + 4, 26, 9, 0, 0, TAU)
    ctx.fill()
    // tiers
    for (let i = 0; i < 3; i++) {
      const w = 34 - i * 7
      ctx.fillStyle = i % 2 ? '#6b5f4c' : '#7d6f57'
      ctx.fillRect(s.x - w / 2, s.y - 6 - i * 18, w, 18)
      ctx.fillStyle = '#2f2c33'
      ctx.beginPath()
      ctx.moveTo(s.x - w / 2 - 8, s.y - 6 - i * 18)
      ctx.lineTo(s.x + w / 2 + 8, s.y - 6 - i * 18)
      ctx.lineTo(s.x, s.y - 18 - i * 18)
      ctx.closePath()
      ctx.fill()
    }
    // finial
    ctx.fillStyle = '#c9b27a'
    ctx.beginPath()
    ctx.arc(s.x, s.y - 62, 4, 0, TAU)
    ctx.fill()
    if (known) {
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      const g = ctx.createRadialGradient(s.x, s.y - 62, 2, s.x, s.y - 62, 44)
      g.addColorStop(0, 'rgba(255,225,150,0.6)')
      g.addColorStop(1, 'rgba(255,225,150,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(s.x, s.y - 62, 44, 0, TAU)
      ctx.fill()
      ctx.fillStyle = `rgba(255,235,170,${0.75 + Math.sin(t * 2.4) * 0.2})`
      ctx.beginPath()
      ctx.arc(s.x, s.y - 62 + Math.sin(t * 2) * 3, 5, 0, TAU)
      ctx.fill()
      ctx.restore()
    }
  }
}

function drawNodes(ctx, game) {
  const t = game.time
  for (const node of game.world.nodes) {
    if (node.type === 'qi') {
      if (node.active) {
        const pulse = 0.5 + Math.sin(t * 2 + node.seed * 6) * 0.18
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        const g = ctx.createRadialGradient(node.x, node.y, 2, node.x, node.y, node.r + 18)
        g.addColorStop(0, `rgba(150,255,235,${0.55 + pulse * 0.2})`)
        g.addColorStop(0.5, 'rgba(90,210,190,0.22)')
        g.addColorStop(1, 'rgba(60,150,140,0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.ellipse(node.x, node.y, node.r + 18, (node.r + 18) * 0.7, 0, 0, TAU)
        ctx.fill()
        ctx.strokeStyle = 'rgba(180,255,240,0.55)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.ellipse(node.x, node.y, node.r * 0.7, node.r * 0.42, t * 0.8, 0, TAU)
        ctx.stroke()
        ctx.restore()
        for (let i = 0; i < 4; i++) {
          const p = (t * 0.35 + i * 0.25 + node.seed) % 1
          ctx.globalAlpha = (1 - p) * 0.8
          ctx.fillStyle = '#b8fff0'
          ctx.beginPath()
          ctx.arc(node.x + Math.sin(p * 7 + i) * 12, node.y - p * 38, 2.2, 0, TAU)
          ctx.fill()
        }
        ctx.globalAlpha = 1
      } else {
        ctx.strokeStyle = 'rgba(90,110,100,0.35)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.ellipse(node.x, node.y, node.r * 0.7, node.r * 0.4, 0, 0, TAU)
        ctx.stroke()
      }
    } else if (node.type === 'herb') {
      if (node.active) {
        const color = node.color
        const sway = Math.sin(t * 2 + node.seed * 9) * 3
        ctx.strokeStyle = '#4f8a52'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(node.x, node.y + 6)
        ctx.quadraticCurveTo(node.x + sway, node.y - 6, node.x + sway, node.y - 14)
        ctx.stroke()
        ctx.save()
        ctx.translate(node.x + sway, node.y - 16)
        ctx.fillStyle = color
        for (let i = 0; i < 5; i++) {
          ctx.save()
          ctx.rotate(i / 5 * TAU + t * 0.15)
          ctx.beginPath()
          ctx.ellipse(0, -7, 4, 8, 0, 0, TAU)
          ctx.fill()
          ctx.restore()
        }
        ctx.fillStyle = '#fff6c8'
        ctx.beginPath()
        ctx.arc(0, 0, 3.4, 0, TAU)
        ctx.fill()
        ctx.restore()
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        ctx.fillStyle = rgba(color, 0.14)
        ctx.beginPath()
        ctx.arc(node.x, node.y - 14, 18 + Math.sin(t * 2) * 2, 0, TAU)
        ctx.fill()
        ctx.restore()
      } else {
        ctx.fillStyle = 'rgba(90,120,80,0.4)'
        ctx.beginPath()
        ctx.ellipse(node.x, node.y, 5, 2.5, 0, 0, TAU)
        ctx.fill()
      }
    } else if (node.type === 'ore') {
      if (node.active) {
        const glow = 0.35 + Math.sin(t * 1.8 + node.seed * 5) * 0.12
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        ctx.fillStyle = rgba(node.color, glow * 0.4)
        ctx.beginPath()
        ctx.ellipse(node.x, node.y, 26, 16, 0, 0, TAU)
        ctx.fill()
        ctx.restore()
        for (let i = 0; i < 4; i++) {
          const a = -0.9 + i * 0.55
          const h = 14 + (i === 1 || i === 2 ? 12 : 0)
          const px = node.x + Math.cos(a) * 10
          const py = node.y + Math.sin(a) * 4
          ctx.fillStyle = i % 2 ? node.color : '#7f8796'
          ctx.beginPath()
          ctx.moveTo(px, py - h)
          ctx.lineTo(px + 6, py)
          ctx.lineTo(px - 6, py)
          ctx.closePath()
          ctx.fill()
        }
      } else {
        ctx.fillStyle = 'rgba(90,92,100,0.4)'
        ctx.beginPath()
        ctx.ellipse(node.x, node.y, 10, 5, 0, 0, TAU)
        ctx.fill()
      }
    }

    if (game.near && game.near.kind === 'node' && game.near.obj === node) {
      ctx.strokeStyle = 'rgba(255,235,170,0.8)'
      ctx.lineWidth = 2
      ctx.setLineDash([5, 5])
      ctx.beginPath()
      ctx.arc(node.x, node.y, node.r + 14, 0, TAU)
      ctx.stroke()
      ctx.setLineDash([])
    }
  }
}

function drawObstacles(ctx, game) {
  const { camera } = game
  const left = camera.x - 100
  const right = camera.x + camera.w + 100
  const top = camera.y - 160
  const bottom = camera.y + camera.h + 100
  for (const o of game.world.obstacles) {
    if (o.x < left || o.x > right || o.y < top || o.y > bottom) continue
    if (o.kind === 'tree') drawTree(ctx, game, o)
    else if (o.kind === 'bamboo') drawBambooCluster(ctx, o)
    else if (o.kind === 'pine') drawPine(ctx, game, o)
    else if (o.kind === 'rock' || o.kind === 'rubble') drawRock(ctx, game, o)
    else if (o.kind === 'pillar') drawPillar(ctx, game, o)
  }
}

function drawTree(ctx, game, o) {
  const peak = game.world.def.kind === 'peak'
  const base = peak ? '#3c5568' : '#356b42'
  const dark = peak ? '#2c4152' : '#295436'
  const light = peak ? '#4d6d82' : '#4a8a53'
  ctx.fillStyle = 'rgba(0,0,0,0.28)'
  ctx.beginPath()
  ctx.ellipse(o.x, o.y + o.r * 0.7, o.r * 1.05, o.r * 0.4, 0, 0, TAU)
  ctx.fill()
  ctx.fillStyle = '#4b3627'
  ctx.fillRect(o.x - 4, o.y - o.r * 0.2, 8, o.r * 0.95)
  const r = o.r
  ctx.fillStyle = dark
  ctx.beginPath()
  ctx.arc(o.x - r * 0.35, o.y - r * 0.5, r * 0.75, 0, TAU)
  ctx.arc(o.x + r * 0.4, o.y - r * 0.55, r * 0.7, 0, TAU)
  ctx.arc(o.x, o.y - r * 0.95, r * 0.8, 0, TAU)
  ctx.fill()
  ctx.fillStyle = base
  ctx.beginPath()
  ctx.arc(o.x - r * 0.2, o.y - r * 0.75, r * 0.6, 0, TAU)
  ctx.arc(o.x + r * 0.35, o.y - r * 0.7, r * 0.5, 0, TAU)
  ctx.fill()
  ctx.fillStyle = light
  ctx.globalAlpha = 0.7
  ctx.beginPath()
  ctx.arc(o.x - r * 0.1, o.y - r * 1.05, r * 0.36, 0, TAU)
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.fillStyle = rgba(game.world.def.glow, 0.8)
  for (let i = 0; i < 3; i++) {
    const a = o.seed * 10 + i * 2.1
    ctx.beginPath()
    ctx.arc(o.x + Math.cos(a) * r * 0.5, o.y - r * 0.8 + Math.sin(a) * r * 0.3, 1.8, 0, TAU)
    ctx.fill()
  }
}

function drawBambooCluster(ctx, o) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)'
  ctx.beginPath()
  ctx.ellipse(o.x, o.y + o.r * 0.5, o.r * 0.9, o.r * 0.35, 0, 0, TAU)
  ctx.fill()
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + o.seed * 6
    drawBambooStalk(ctx, o.x + Math.cos(a) * o.r * 0.45, o.y + Math.sin(a) * o.r * 0.2, 0.9 + (i % 3) * 0.18, '#6fae5d')
  }
}

function drawBambooStalk(ctx, x, y, scale, color) {
  const h = 70 * scale
  ctx.strokeStyle = color
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.quadraticCurveTo(x + 4 * scale, y - h * 0.5, x + 10 * scale, y - h)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(200,255,180,0.4)'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.fillStyle = color
  for (let i = 0; i < 3; i++) {
    const ly = y - h * (0.35 + i * 0.22)
    const side = i % 2 ? 1 : -1
    ctx.beginPath()
    ctx.ellipse(x + 8 * scale + side * 10, ly, 12, 3.5, side * 0.5, 0, TAU)
    ctx.fill()
  }
}

function drawPine(ctx, game, o) {
  ctx.fillStyle = 'rgba(0,0,0,0.28)'
  ctx.beginPath()
  ctx.ellipse(o.x, o.y + o.r * 0.6, o.r, o.r * 0.35, 0, 0, TAU)
  ctx.fill()
  ctx.fillStyle = '#4b3627'
  ctx.fillRect(o.x - 3, o.y - o.r * 0.2, 6, o.r * 0.85)
  const h = o.r * 2.1
  ctx.fillStyle = '#334b5e'
  for (let i = 0; i < 3; i++) {
    const w = o.r * (1.25 - i * 0.3)
    const yy = o.y - i * h * 0.24
    ctx.beginPath()
    ctx.moveTo(o.x, yy - h * 0.6)
    ctx.lineTo(o.x + w, yy)
    ctx.lineTo(o.x - w, yy)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = 'rgba(220,238,255,0.75)'
    ctx.beginPath()
    ctx.moveTo(o.x, yy - h * 0.6)
    ctx.lineTo(o.x + w * 0.45, yy - h * 0.18)
    ctx.lineTo(o.x - w * 0.45, yy - h * 0.18)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#334b5e'
  }
}

function drawRock(ctx, game, o) {
  const ruin = game.world.def.kind === 'ruin'
  ctx.fillStyle = 'rgba(0,0,0,0.3)'
  ctx.beginPath()
  ctx.ellipse(o.x, o.y + o.r * 0.5, o.r * 0.95, o.r * 0.34, 0, 0, TAU)
  ctx.fill()
  const pts = []
  const sides = 7
  for (let i = 0; i < sides; i++) {
    const a = i / sides * TAU
    const rad = o.r * (0.7 + ((o.seed * 97 + i * 41) % 40) / 100)
    pts.push([o.x + Math.cos(a) * rad, o.y + Math.sin(a) * rad * 0.8])
  }
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
  ctx.closePath()
  ctx.fillStyle = ruin ? '#4a4650' : '#525a5c'
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < 4; i++) ctx.lineTo(pts[i][0], pts[i][1])
  ctx.lineTo(o.x, o.y - o.r * 0.2)
  ctx.closePath()
  ctx.fillStyle = ruin ? '#615c68' : '#6c7476'
  ctx.fill()
}

function drawPillar(ctx, game, o) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)'
  ctx.beginPath()
  ctx.ellipse(o.x, o.y + o.r * 0.45, o.r * 0.9, o.r * 0.3, 0, 0, TAU)
  ctx.fill()
  const h = o.r * 2.1
  ctx.fillStyle = '#4d4a55'
  ctx.fillRect(o.x - o.r * 0.42, o.y - h, o.r * 0.84, h + o.r * 0.3)
  ctx.fillStyle = '#615d6b'
  ctx.fillRect(o.x - o.r * 0.42, o.y - h, o.r * 0.28, h + o.r * 0.3)
  ctx.fillStyle = '#3a3742'
  ctx.fillRect(o.x - o.r * 0.5, o.y - h - 6, o.r, 8)
  ctx.strokeStyle = 'rgba(201,178,122,0.45)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(o.x - o.r * 0.2, o.y - h + 14)
  ctx.lineTo(o.x + o.r * 0.2, o.y - h + 26)
  ctx.lineTo(o.x - o.r * 0.2, o.y - h + 42)
  ctx.stroke()
}

// ── actors ───────────────────────────────────────────────────────────────────

function drawShadow(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(0,0,0,0.32)'
  ctx.beginPath()
  ctx.ellipse(x, y + r * 0.65, r * 0.95, r * 0.34, 0, 0, TAU)
  ctx.fill()
}

function drawEnemy(ctx, game, e) {
  const t = game.time
  const x = e.x
  const y = e.drawY ?? e.y
  const r = e.r
  drawShadow(ctx, x, y, r)

  if (e.isBoss) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const g = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 2.1)
    g.addColorStop(0, rgba(e.color, 0.18))
    g.addColorStop(1, rgba(e.color, 0))
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r * 2.1, 0, TAU)
    ctx.fill()
    ctx.restore()
  }

  ctx.save()
  ctx.translate(x, y)
  const wob = e.attackAnim > 0 ? 1 + Math.sin((1 - e.attackAnim / 0.24) * Math.PI) * 0.16 : 1
  ctx.scale(wob * e.scale, wob * e.scale)
  const facing = Math.cos(e.facing) >= 0 ? 1 : -1
  ctx.scale(facing, 1)
  const color = e.hitFlash > 0 ? '#ffffff' : e.color
  const dark = e.hitFlash > 0 ? '#ffffff' : e.dark
  drawEnemyBody(ctx, e, r, color, dark, t)
  ctx.restore()

  // hp bar
  const barW = e.isBoss ? 70 : 42
  const barY = y - r - 18
  ctx.fillStyle = 'rgba(10,12,14,0.78)'
  roundRect(ctx, x - barW / 2 - 1, barY - 1, barW + 2, 6, 3)
  ctx.fill()
  const pct = Math.max(0, e.hp / e.maxHp)
  ctx.fillStyle = e.isBoss ? '#ffb36b' : pct > 0.5 ? '#e86060' : '#ff8a5c'
  roundRect(ctx, x - barW / 2, barY, barW * pct, 4, 2)
  ctx.fill()

  if (e.isBoss) {
    ctx.font = '600 10px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillStyle = 'rgba(255,225,190,0.85)'
    ctx.fillText(e.name, x, barY - 6)
    ctx.textAlign = 'left'
  }
  if (e.stun > 0) {
    ctx.fillStyle = 'rgba(255,226,122,0.9)'
    ctx.font = '12px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillText('✦', x, barY - 14)
    ctx.textAlign = 'left'
  }
}

function drawEnemyBody(ctx, e, r, color, dark, t) {
  const kind = e.shape
  if (kind === 'wolf') {
    ctx.fillStyle = dark
    ctx.beginPath()
    ctx.ellipse(-r * 0.5, 2, r * 0.7, r * 0.5, 0.2, 0, TAU)
    ctx.fill()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(0, 0, r * 0.95, r * 0.62, 0, 0, TAU)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(r * 0.75, -r * 0.25, r * 0.44, 0, TAU)
    ctx.fill()
    ctx.fillStyle = dark
    ctx.beginPath()
    ctx.moveTo(r * 0.55, -r * 0.55)
    ctx.lineTo(r * 0.7, -r * 1.05)
    ctx.lineTo(r * 0.92, -r * 0.62)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(r * 0.9, -r * 0.5)
    ctx.lineTo(r * 1.12, -r * 0.92)
    ctx.lineTo(r * 1.18, -r * 0.42)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#ffe9a8'
    ctx.beginPath()
    ctx.arc(r * 1.0, -r * 0.32, 2.2, 0, TAU)
    ctx.fill()
    // legs
    ctx.strokeStyle = dark
    ctx.lineWidth = 3
    for (const lx of [-r * 0.55, -r * 0.15, r * 0.35]) {
      ctx.beginPath()
      ctx.moveTo(lx, r * 0.4)
      ctx.lineTo(lx + Math.sin(t * 6 + lx) * 2, r * 0.78)
      ctx.stroke()
    }
  } else if (kind === 'spirit') {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = rgba(color, 0.2)
    ctx.beginPath()
    ctx.arc(0, 0, r * 1.5, 0, TAU)
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(0, -r * 1.25)
    ctx.quadraticCurveTo(r * 1.1, -r * 0.4, r * 0.72, r * 0.7)
    ctx.quadraticCurveTo(r * 0.4, r * 0.3, r * 0.2, r * 0.95)
    ctx.quadraticCurveTo(0, r * 0.4, -r * 0.2, r * 0.95)
    ctx.quadraticCurveTo(-r * 0.4, r * 0.3, -r * 0.72, r * 0.7)
    ctx.quadraticCurveTo(-r * 1.1, -r * 0.4, 0, -r * 1.25)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = dark
    ctx.beginPath()
    ctx.ellipse(-r * 0.28, -r * 0.2, 2.6, 3.6, 0, 0, TAU)
    ctx.ellipse(r * 0.28, -r * 0.2, 2.6, 3.6, 0, 0, TAU)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.beginPath()
    ctx.arc(-r * 0.3, -r * 0.8, r * 0.18, 0, TAU)
    ctx.fill()
  } else if (kind === 'drake') {
    const flap = Math.sin(t * 4 + e.seed) * 0.3
    ctx.fillStyle = dark
    ctx.save()
    ctx.rotate(flap)
    ctx.beginPath()
    ctx.moveTo(-r * 0.2, -r * 0.2)
    ctx.lineTo(-r * 1.6, -r * 0.9)
    ctx.lineTo(-r * 0.9, r * 0.1)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
    ctx.save()
    ctx.rotate(-flap)
    ctx.beginPath()
    ctx.moveTo(-r * 0.2, -r * 0.2)
    ctx.lineTo(-r * 1.4, r * 0.7)
    ctx.lineTo(-r * 0.7, r * 0.4)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(0, 0, r * 1.0, r * 0.7, 0, 0, TAU)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(r * 0.85, -r * 0.35, r * 0.42, 0, TAU)
    ctx.fill()
    ctx.fillStyle = dark
    ctx.beginPath()
    ctx.moveTo(r * 1.15, -r * 0.5)
    ctx.lineTo(r * 1.55, -r * 0.6)
    ctx.lineTo(r * 1.18, -r * 0.25)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = dark
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(-r * 0.8, r * 0.2)
    ctx.quadraticCurveTo(-r * 1.5, -r * 0.1, -r * 1.8, r * 0.4)
    ctx.stroke()
    ctx.fillStyle = '#ffe9a8'
    ctx.beginPath()
    ctx.arc(r * 1.0, -r * 0.38, 2.4, 0, TAU)
    ctx.fill()
  } else if (kind === 'wraith') {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = rgba(color, 0.12)
    ctx.beginPath()
    ctx.arc(0, 0, r * 1.5, 0, TAU)
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = dark
    ctx.beginPath()
    ctx.moveTo(0, -r * 1.2)
    ctx.quadraticCurveTo(r * 0.95, -r * 0.4, r * 0.7, r * 0.95)
    ctx.lineTo(r * 0.3, r * 0.6)
    ctx.lineTo(0, r * 1.05)
    ctx.lineTo(-r * 0.35, r * 0.6)
    ctx.lineTo(-r * 0.7, r * 0.95)
    ctx.quadraticCurveTo(-r * 0.95, -r * 0.4, 0, -r * 1.2)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(0, -r * 0.45, r * 0.52, Math.PI * 1.05, Math.PI * 1.95)
    ctx.fill()
    ctx.fillStyle = '#d8f0ff'
    ctx.beginPath()
    ctx.arc(-r * 0.18, -r * 0.4, 2.6, 0, TAU)
    ctx.arc(r * 0.18, -r * 0.4, 2.6, 0, TAU)
    ctx.fill()
    // blade
    ctx.strokeStyle = '#cfe4ff'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(r * 0.7, r * 0.1)
    ctx.lineTo(r * 1.7, -r * 0.7)
    ctx.stroke()
  } else if (kind === 'golem') {
    ctx.fillStyle = dark
    roundRect(ctx, -r * 0.8, -r * 0.9, r * 1.6, r * 1.7, 6)
    ctx.fill()
    ctx.fillStyle = color
    roundRect(ctx, -r * 0.66, -r * 0.8, r * 1.32, r * 1.45, 5)
    ctx.fill()
    ctx.fillStyle = dark
    roundRect(ctx, -r * 0.3, -r * 1.2, r * 0.6, r * 0.45, 3)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,180,90,0.95)'
    ctx.beginPath()
    ctx.arc(0, -r * 0.98, 2.8, 0, TAU)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,180,90,0.5)'
    ctx.fillRect(-r * 0.16, -r * 0.4, r * 0.32, r * 0.9)
    // arms
    ctx.fillStyle = color
    roundRect(ctx, r * 0.66, -r * 0.55, r * 0.35, r * 1.1, 4)
    ctx.fill()
    roundRect(ctx, -r * 1.01, -r * 0.55, r * 0.35, r * 1.1, 4)
    ctx.fill()
  } else if (kind === 'roc') {
    const flap = Math.sin(t * 5 + e.seed) * 0.35
    ctx.fillStyle = dark
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      ctx.rotate(flap * side)
      ctx.beginPath()
      ctx.moveTo(r * 0.1, -r * 0.2)
      ctx.quadraticCurveTo(r * 1.9, -r * 1.5, r * 2.5, -r * 0.4)
      ctx.quadraticCurveTo(r * 1.6, -r * 0.1, r * 0.5, r * 0.2)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(0, 0, r * 0.85, r * 1.05, 0, 0, TAU)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(0, -r * 0.95, r * 0.42, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#e0a85c'
    ctx.beginPath()
    ctx.moveTo(0, -r * 0.95)
    ctx.lineTo(r * 0.55, -r * 0.8)
    ctx.lineTo(0, -r * 0.68)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#1c2430'
    ctx.beginPath()
    ctx.arc(-r * 0.15, -r * 1.0, 2.2, 0, TAU)
    ctx.arc(r * 0.15, -r * 1.0, 2.2, 0, TAU)
    ctx.fill()
    // talons
    ctx.strokeStyle = '#e0a85c'
    ctx.lineWidth = 2
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(side * r * 0.25, r * 0.8)
      ctx.lineTo(side * r * 0.35, r * 1.2)
      ctx.stroke()
    }
  } else if (kind === 'serpent') {
    ctx.fillStyle = dark
    for (let i = 7; i >= 0; i--) {
      const a = e.facing + Math.PI + i * 0.34 + Math.sin(t * 3 - i * 0.4) * 0.12
      const rad = r * 0.62 * i
      ctx.beginPath()
      ctx.arc(Math.cos(a) * rad, Math.sin(a) * rad * 0.5, r * (0.5 - i * 0.03), 0, TAU)
      ctx.fill()
    }
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(0, 0, r * 1.15, r * 0.78, 0, 0, TAU)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(r * 0.75, -r * 0.15, r * 0.52, 0, TAU)
    ctx.fill()
    ctx.fillStyle = dark
    ctx.beginPath()
    ctx.moveTo(r * 1.1, -r * 0.3)
    ctx.lineTo(r * 1.5, -r * 0.42)
    ctx.lineTo(r * 1.12, -r * 0.02)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#ffe27a'
    ctx.beginPath()
    ctx.arc(r * 0.9, -r * 0.3, 3.4, 0, TAU)
    ctx.fill()
    ctx.fillStyle = 'rgba(220,255,240,0.45)'
    for (let i = 0; i < 4; i++) {
      ctx.beginPath()
      ctx.arc(-r * 0.2 - i * r * 0.22, -r * 0.4 + Math.sin(i) * 3, 3.2 - i * 0.4, 0, TAU)
      ctx.fill()
    }
  }
}

function drawPlayer(ctx, game) {
  const p = game.player
  const t = game.time
  const realm = REALMS[p.realm] || REALMS[0]

  // dash afterimages
  for (const ghost of game.player.trail || []) {
    ctx.save()
    ctx.globalAlpha = (ghost.life / 0.3) * 0.3
    ctx.translate(ghost.x, ghost.y)
    ctx.rotate(ghost.facing)
    ctx.fillStyle = realm.aura
    ctx.beginPath()
    ctx.ellipse(0, 0, 15, 10, 0, 0, TAU)
    ctx.fill()
    ctx.restore()
  }

  drawShadow(ctx, p.x, p.y, 16)

  // qi aura
  if (p.realm > 0 || p.qi >= (realm.qiMax || 1) * 0.9) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const intensity = 0.25 + p.realm * 0.12 + (p.qi / realm.qiMax) * 0.1
    for (let i = 0; i <= p.realm; i++) {
      const rad = 24 + i * 8 + Math.sin(t * 2 + i) * 2
      ctx.strokeStyle = rgba(realm.aura, intensity * (0.8 - i * 0.12))
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(p.x, p.y, rad, t * (0.5 + i * 0.15), t * (0.5 + i * 0.15) + TAU * 0.72)
      ctx.stroke()
    }
    for (let i = 0; i < 2 + p.realm * 2; i++) {
      const a = t * 0.9 + i * (TAU / (2 + p.realm * 2))
      const rad = 30 + Math.sin(t * 1.7 + i) * 7
      ctx.fillStyle = rgba(realm.aura, 0.5)
      ctx.beginPath()
      ctx.arc(p.x + Math.cos(a) * rad, p.y + Math.sin(a) * rad * 0.7, 2, 0, TAU)
      ctx.fill()
    }
    ctx.restore()
  }

  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.scale(1.16, 1.16)
  const blink = p.invuln > 0 && Math.floor(t * 24) % 2 === 0
  ctx.globalAlpha = blink ? 0.55 : 1
  ctx.rotate(p.facing)

  // trailing sash
  ctx.strokeStyle = '#7fb6c9'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(-14, 0)
  ctx.quadraticCurveTo(-26, Math.sin(t * 6) * 7, -38, Math.sin(t * 6 + 1) * 9)
  ctx.stroke()

  // feet
  ctx.fillStyle = '#1d3340'
  ctx.beginPath()
  ctx.ellipse(-16, 5, 6, 3, 0.2, 0, TAU)
  ctx.ellipse(-16, -5, 6, 3, -0.2, 0, TAU)
  ctx.fill()

  // robe
  const grad = ctx.createLinearGradient(-20, 0, 18, 0)
  grad.addColorStop(0, '#2b4a63')
  grad.addColorStop(0.55, '#3f6f88')
  grad.addColorStop(1, '#9fdfe8')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.moveTo(19, 0)
  ctx.quadraticCurveTo(2, 14, -21, 9)
  ctx.quadraticCurveTo(-27, 0, -21, -9)
  ctx.quadraticCurveTo(2, -14, 19, 0)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgba(220,245,255,0.55)'
  ctx.lineWidth = 1.2
  ctx.stroke()

  // shoulders & sash
  ctx.fillStyle = '#35617a'
  ctx.beginPath()
  ctx.arc(2, 8, 5.2, 0, TAU)
  ctx.arc(2, -8, 5.2, 0, TAU)
  ctx.fill()
  ctx.strokeStyle = 'rgba(240,250,255,0.7)'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(14, 0)
  ctx.lineTo(-10, 0)
  ctx.stroke()
  // collar
  ctx.fillStyle = '#e8f6fb'
  ctx.beginPath()
  ctx.moveTo(12, 0)
  ctx.lineTo(5, 5)
  ctx.lineTo(5, -5)
  ctx.closePath()
  ctx.fill()

  // head
  ctx.fillStyle = '#f0d2b4'
  ctx.beginPath()
  ctx.arc(7, 0, 7.6, 0, TAU)
  ctx.fill()
  ctx.fillStyle = '#1e2a33'
  ctx.beginPath()
  ctx.arc(3.5, 0, 7.6, Math.PI * 0.58, Math.PI * 1.42)
  ctx.fill()
  // topknot
  ctx.fillStyle = '#1e2a33'
  ctx.beginPath()
  ctx.arc(-1, 0, 3.2, 0, TAU)
  ctx.fill()
  ctx.fillStyle = '#ffe9c9'
  ctx.beginPath()
  ctx.arc(11, -2.4, 1.1, 0, TAU)
  ctx.arc(11, 2.4, 1.1, 0, TAU)
  ctx.fill()

  // sword
  ctx.save()
  ctx.translate(10, 9)
  ctx.rotate(-0.16)
  ctx.shadowColor = 'rgba(180,235,255,0.9)'
  ctx.shadowBlur = 8
  ctx.strokeStyle = '#e7f6ff'
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(30, 0)
  ctx.stroke()
  ctx.strokeStyle = '#9bb8c8'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(30, 0)
  ctx.stroke()
  ctx.fillStyle = '#d8b15f'
  ctx.fillRect(-2, -4, 3, 8)
  ctx.restore()

  ctx.restore()
}

// ── effects ──────────────────────────────────────────────────────────────────

function drawProjectiles(ctx, game) {
  for (const proj of game.projectiles) {
    for (const trail of proj.trail) {
      ctx.globalAlpha = (trail.life / 0.16) * 0.5
      ctx.fillStyle = proj.color
      ctx.beginPath()
      ctx.arc(trail.x, trail.y, 4, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    ctx.save()
    ctx.translate(proj.x, proj.y)
    ctx.rotate(Math.atan2(proj.vy, proj.vx))
    ctx.shadowColor = proj.color
    ctx.shadowBlur = 16
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(-20, 0)
    ctx.lineTo(18, 0)
    ctx.stroke()
    ctx.strokeStyle = proj.color
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(-16, -3)
    ctx.lineTo(16, 0)
    ctx.lineTo(-16, 3)
    ctx.stroke()
    ctx.restore()
  }
}

function drawEffects(ctx, game) {
  for (const s of game.slashes) {
    const p = s.life / s.max
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.strokeStyle = rgba(s.color, p * 0.9)
    ctx.lineWidth = 10 * p + 2
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.range * (1 - p * 0.18), s.angle - s.arc / 2, s.angle + s.arc / 2)
    ctx.stroke()
    ctx.strokeStyle = `rgba(255,255,255,${p * 0.7})`
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.range * (1 - p * 0.18), s.angle - s.arc / 2, s.angle + s.arc / 2)
    ctx.stroke()
    ctx.restore()
  }

  for (const r of game.rings) {
    const p = r.life / r.max
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.strokeStyle = rgba(r.color, p * 0.85)
    ctx.lineWidth = (r.width || 3) * p + 1
    ctx.beginPath()
    ctx.arc(r.x, r.y, r.r, 0, TAU)
    ctx.stroke()
    ctx.restore()
  }

  for (const p of game.particles) {
    const a = Math.max(0, p.life / p.max)
    ctx.globalAlpha = a
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(p.x, p.y, Math.max(0.4, p.size * a), 0, TAU)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function drawNumbers(ctx, game) {
  ctx.save()
  ctx.textAlign = 'center'
  for (const n of game.numbers) {
    const a = Math.min(1, n.life / n.max * 1.6)
    const size = 16 * (n.scale || 1) * (1 + (1 - n.life / n.max) * 0.15)
    ctx.font = `700 ${size}px "Trebuchet MS", sans-serif`
    ctx.globalAlpha = a
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(6,12,14,0.85)'
    ctx.strokeText(n.text, n.x, n.y)
    ctx.fillStyle = n.color
    ctx.fillText(n.text, n.x, n.y)
  }
  ctx.globalAlpha = 1
  ctx.restore()
}

// ── screen-space atmosphere ──────────────────────────────────────────────────

function drawWeather(ctx, game, w, h) {
  const kind = game.world.def.kind
  const t = game.time
  if (kind === 'valley') {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 22; i++) {
      const x = ((i * 193.7 + Math.sin(t * 0.5 + i) * 40) % (w + 80)) - 40
      const y = ((i * 311.3 + Math.cos(t * 0.4 + i * 1.7) * 30) % (h + 80)) - 40
      const glow = 0.25 + Math.sin(t * 2 + i) * 0.18
      ctx.fillStyle = `rgba(190,255,160,${Math.max(0, glow)})`
      ctx.beginPath()
      ctx.arc(x, y, 1.8, 0, TAU)
      ctx.fill()
    }
    ctx.restore()
  } else if (kind === 'ruin') {
    ctx.save()
    for (let i = 0; i < 34; i++) {
      const x = ((i * 137.3 + t * (8 + i % 5)) % (w + 40)) - 20
      const y = ((i * 211.9 + Math.sin(t * 0.6 + i) * 18) % (h + 40)) - 20
      ctx.fillStyle = `rgba(210,200,170,${0.06 + (i % 4) * 0.02})`
      ctx.beginPath()
      ctx.arc(x, y, 1.6, 0, TAU)
      ctx.fill()
    }
    ctx.restore()
  } else if (kind === 'peak') {
    ctx.save()
    for (let i = 0; i < 70; i++) {
      const speed = 10 + (i % 6) * 6
      const x = ((i * 149.7 + Math.sin(t * 0.7 + i) * 24) % (w + 30)) - 15
      const y = ((i * 97.3 + t * speed) % (h + 30)) - 15
      ctx.fillStyle = `rgba(235,248,255,${0.18 + (i % 5) * 0.06})`
      ctx.beginPath()
      ctx.arc(x, y, 1 + (i % 3) * 0.7, 0, TAU)
      ctx.fill()
    }
    ctx.restore()
  }
}

function drawOverlay(ctx, game, w, h) {
  // vignette
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(1, 'rgba(2,6,8,0.55)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  // zone tint
  ctx.fillStyle = rgba(game.world.def.fog, 0.16)
  ctx.fillRect(0, 0, w, h)

  if (game.hurtFlash > 0) {
    ctx.fillStyle = `rgba(180,40,30,${game.hurtFlash * 0.32})`
    ctx.fillRect(0, 0, w, h)
  }
}

// ── minimap ──────────────────────────────────────────────────────────────────

export function drawMinimap(game, canvas) {
  const size = canvas.clientWidth || 132
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const px = Math.round(size * dpr)
  if (canvas.width !== px) {
    canvas.width = px
    canvas.height = px
  }
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, size, size)

  const world = game.world
  const pad = 5
  const scale = Math.min((size - pad * 2) / world.w, (size - pad * 2) / world.h)
  const ox = (size - world.w * scale) / 2
  const oy = (size - world.h * scale) / 2

  ctx.fillStyle = 'rgba(8,16,16,0.9)'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = rgba(world.def.groundAlt, 0.55)
  ctx.fillRect(ox, oy, world.w * scale, world.h * scale)

  const dot = (x, y, r, color) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(ox + x * scale, oy + y * scale, r, 0, TAU)
    ctx.fill()
  }

  for (const l of world.def.landmarks) dot(l.x, l.y, 2.6, 'rgba(240,230,200,0.8)')
  for (const p of world.def.portals) dot(p.x, p.y, 3, 'rgba(120,230,255,0.95)')
  for (const s of world.def.shrines) dot(s.x, s.y, 2.6, game.player.discovered[game.zoneId] ? '#ffd36e' : 'rgba(160,150,120,0.5)')
  for (const n of world.nodes) {
    if (!n.active) continue
    dot(n.x, n.y, 1.4, n.type === 'qi' ? '#7fe3d4' : n.type === 'herb' ? '#8fd47a' : '#b8c4d4')
  }
  for (const e of game.enemies) {
    if (e.dead) continue
    dot(e.x, e.y, e.isBoss ? 4 : 1.8, e.isBoss ? '#ff9b52' : '#e86060')
  }

  // player arrow
  const pxp = ox + game.player.x * scale
  const pyp = oy + game.player.y * scale
  ctx.save()
  ctx.translate(pxp, pyp)
  ctx.rotate(game.player.facing)
  ctx.fillStyle = '#f4fbff'
  ctx.beginPath()
  ctx.moveTo(5, 0)
  ctx.lineTo(-4, 3.4)
  ctx.lineTo(-4, -3.4)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  // view rectangle
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'
  ctx.lineWidth = 1
  ctx.strokeRect(ox + game.camera.x * scale, oy + game.camera.y * scale, game.camera.w * scale, game.camera.h * scale)
}
