// Zone generation: obstacles, decoration, gather nodes and roaming spawns.
// Everything is deterministic per zone so returning feels like the same place.

import { ZONES, BEASTS } from './data.js'

const OBSTACLE_TABLE = {
  valley: [
    ['tree', 24, 36, 0.52],
    ['bamboo', 16, 26, 0.36],
    ['rock', 15, 24, 0.12],
  ],
  ruin: [
    ['pillar', 20, 32, 0.46],
    ['rubble', 14, 23, 0.38],
    ['tree', 22, 30, 0.16],
  ],
  peak: [
    ['pine', 22, 32, 0.5],
    ['rock', 17, 30, 0.34],
    ['pillar', 17, 25, 0.16],
  ],
}

const HERBS = { valley: 'spirit_herb', ruin: 'jade_herb', peak: 'cloud_lotus' }
const ORES = { valley: 'iron_ore', ruin: 'iron_ore', peak: 'spirit_crystal' }
const QI_POWER = { valley: 22, ruin: 30, peak: 40 }

function hashString(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

function randRange(rand, min, max) {
  return min + rand() * (max - min)
}

function pick(rand, list) {
  return list[Math.floor(rand() * list.length)]
}

function dist2(ax, ay, bx, by) {
  const dx = ax - bx
  const dy = ay - by
  return dx * dx + dy * dy
}

function nearReserved(reserved, x, y) {
  for (const r of reserved) {
    const pad = r.r + 8
    if (dist2(x, y, r.x, r.y) < pad * pad) return true
  }
  return false
}

function overlapsObstacle(obstacles, x, y, r, pad = 10) {
  for (const o of obstacles) {
    const rr = o.r + r + pad
    if (dist2(x, y, o.x, o.y) < rr * rr) return true
  }
  return false
}

export function createZone(id) {
  const def = ZONES[id]
  const rand = rng(hashString(id + '::zone'))
  const zone = {
    id,
    def,
    w: def.w,
    h: def.h,
    obstacles: [],
    decals: [],
    nodes: [],
    enemySpawns: [],
    bossSpawn: null,
    time: 0,
  }

  const reserved = [
    { x: def.spawn.x, y: def.spawn.y, r: 220 },
    ...def.portals.map(p => ({ x: p.x, y: p.y, r: 130 })),
    ...def.shrines.map(s => ({ x: s.x, y: s.y, r: 130 })),
    ...def.landmarks.map(l => ({ x: l.x, y: l.y, r: l.r * 0.82 })),
  ]
  if (def.boss) reserved.push({ x: def.boss.x, y: def.boss.y, r: 165 })

  // Obstacles ────────────────────────────────────────────────────────────────
  const table = OBSTACLE_TABLE[def.kind] || OBSTACLE_TABLE.valley
  const wanted = 92 + Math.floor(rand() * 26)
  let tries = 0
  while (zone.obstacles.length < wanted && tries < wanted * 90) {
    tries++
    let roll = rand()
    let kind = table[0]
    for (const entry of table) {
      if (roll < entry[3]) { kind = entry; break }
      roll -= entry[3]
    }
    const r = randRange(rand, kind[1], kind[2])
    const x = randRange(rand, 70 + r, def.w - 70 - r)
    const y = randRange(rand, 70 + r, def.h - 70 - r)
    if (nearReserved(reserved, x, y)) continue
    if (overlapsObstacle(zone.obstacles, x, y, r, 16)) continue
    zone.obstacles.push({ x, y, r, kind: kind[0], seed: rand() })
  }

  // Ground decoration ────────────────────────────────────────────────────────
  const decalCount = 320
  for (let i = 0; i < decalCount; i++) {
    zone.decals.push({
      x: randRange(rand, 20, def.w - 20),
      y: randRange(rand, 20, def.h - 20),
      r: randRange(rand, 6, 30),
      color: pick(rand, def.decal),
      alpha: randRange(rand, 0.22, 0.6),
      flat: randRange(rand, 0.45, 1),
    })
  }

  // Gather nodes ─────────────────────────────────────────────────────────────
  const nodeSpecs = []
  for (let i = 0; i < def.nodes.qi; i++) {
    nodeSpecs.push({
      type: 'qi', item: null, amount: QI_POWER[id] || 22, r: 27,
      label: 'Gather Spirit Qi', name: 'Spirit Qi Spring', color: '#7fe3d4',
    })
  }
  for (let i = 0; i < def.nodes.herb; i++) {
    nodeSpecs.push({
      type: 'herb', item: HERBS[id] || 'spirit_herb', amount: 1, r: 17,
      label: 'Pick Spirit Herb', name: 'Spirit Herb', color: '#8fd47a',
    })
  }
  for (let i = 0; i < def.nodes.ore; i++) {
    nodeSpecs.push({
      type: 'ore', item: ORES[id] || 'iron_ore', amount: 1, r: 19,
      label: 'Mine Spirit Ore', name: 'Spirit Ore', color: '#b8c4d4',
    })
  }
  for (const spec of nodeSpecs) {
    let placed = false
    for (let t = 0; t < 500 && !placed; t++) {
      const x = randRange(rand, 90, def.w - 90)
      const y = randRange(rand, 90, def.h - 90)
      if (nearReserved(reserved, x, y)) continue
      if (overlapsObstacle(zone.obstacles, x, y, spec.r, 34)) continue
      if (zone.nodes.some(n => dist2(n.x, n.y, x, y) < 78 * 78)) continue
      zone.nodes.push({
        ...spec,
        id: `${id}_${spec.type}_${zone.nodes.length}`,
        x, y,
        active: true,
        respawnAt: 0,
        seed: rand(),
      })
      placed = true
    }
  }

  // Roaming enemies ──────────────────────────────────────────────────────────
  const arrivals = [
    { x: def.spawn.x, y: def.spawn.y, r: 300 },
    ...def.portals.map(p => ({ x: p.x, y: p.y, r: 240 })),
  ]
  for (let i = 0; i < def.enemyCount; i++) {
    let placed = false
    for (let t = 0; t < 400 && !placed; t++) {
      const x = randRange(rand, 110, def.w - 110)
      const y = randRange(rand, 110, def.h - 110)
      if (arrivals.some(a => dist2(a.x, a.y, x, y) < a.r * a.r)) continue
      if (overlapsObstacle(zone.obstacles, x, y, 26, 28)) continue
      if (zone.nodes.some(n => dist2(n.x, n.y, x, y) < 90 * 90)) continue
      if (def.boss && dist2(def.boss.x, def.boss.y, x, y) < 300 * 300) continue
      zone.enemySpawns.push({ x, y, type: pick(rand, def.enemies) })
      placed = true
    }
  }

  if (def.boss) {
    zone.bossSpawn = { x: def.boss.x, y: def.boss.y, type: def.boss.type }
  }

  // Keep the boss type valid even if content changes later.
  for (const spawn of zone.enemySpawns) {
    if (!BEASTS[spawn.type]) spawn.type = def.enemies[0]
  }

  return zone
}

export function clampToZone(zone, x, y, r) {
  return {
    x: Math.max(r + 14, Math.min(zone.w - r - 14, x)),
    y: Math.max(r + 14, Math.min(zone.h - r - 14, y)),
  }
}

export function resolveCircle(zone, x, y, r) {
  const clamped = clampToZone(zone, x, y, r)
  x = clamped.x
  y = clamped.y
  for (let pass = 0; pass < 2; pass++) {
    for (const o of zone.obstacles) {
      const rr = o.r * 0.8 + r
      const dx = x - o.x
      const dy = y - o.y
      const d2 = dx * dx + dy * dy
      if (d2 < rr * rr) {
        const d = Math.sqrt(d2) || 0.001
        const push = (rr - d) / d
        x += dx * push
        y += dy * push
      }
    }
    const c = clampToZone(zone, x, y, r)
    x = c.x
    y = c.y
  }
  return { x, y }
}

export function nearestInteractable(zone, x, y, maxDist = 94) {
  let best = null
  let bestD = maxDist * maxDist
  const consider = (kind, obj, px, py, radius) => {
    const d = dist2(x, y, px, py)
    if (d < bestD) {
      bestD = d
      best = { kind, obj, dist: Math.sqrt(d) }
    }
  }
  for (const node of zone.nodes) {
    if (!node.active) continue
    consider('node', node, node.x, node.y)
  }
  for (const shrine of zone.def.shrines) {
    consider('shrine', shrine, shrine.x, shrine.y)
  }
  return best
}

export function zoneSpawn(zone, player) {
  const shrine = zone.def.shrines[0]
  if (player.discovered[zone.id] && shrine) {
    return { x: shrine.x + 46, y: shrine.y + 30 }
  }
  return { x: zone.def.spawn.x, y: zone.def.spawn.y }
}
