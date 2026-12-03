// Zone generation: obstacles, decoration, gather nodes and roaming spawns.
// Everything is deterministic per zone so returning feels like the same place.

import { ZONES, BEASTS, ITEMS } from './data.js'

// Every region gets its own obstacle mix. The renderer knows each `kind`.
const OBSTACLE_TABLE = {
  bamboo: [
    ['tree', 24, 36, 0.44],
    ['bamboo', 16, 26, 0.41],
    ['rock', 14, 22, 0.15],
  ],
  marsh: [
    ['reed', 18, 28, 0.44],
    ['tree', 20, 32, 0.26],
    ['rock', 14, 22, 0.3],
  ],
  foothills: [
    ['pine', 22, 32, 0.45],
    ['rock', 17, 28, 0.33],
    ['deadtree', 16, 24, 0.22],
  ],
  gorge: [
    ['tree', 24, 36, 0.4],
    ['rock', 16, 26, 0.3],
    ['pillar', 16, 24, 0.3],
  ],
  canyon: [
    ['spire', 18, 28, 0.38],
    ['rock', 16, 28, 0.4],
    ['cactus', 14, 22, 0.22],
  ],
  lake: [
    ['reed', 18, 28, 0.4],
    ['tree', 20, 32, 0.3],
    ['rock', 14, 22, 0.3],
  ],
  forest: [
    ['tree', 24, 38, 0.45],
    ['thorn', 16, 26, 0.3],
    ['rock', 14, 22, 0.25],
  ],
  ruin: [
    ['pillar', 20, 32, 0.46],
    ['rubble', 14, 23, 0.38],
    ['tree', 22, 30, 0.16],
  ],
  caldera: [
    ['obsidian', 16, 26, 0.4],
    ['rock', 18, 28, 0.35],
    ['pillar', 16, 24, 0.25],
  ],
  plateau: [
    ['crystal', 14, 24, 0.35],
    ['rock', 18, 30, 0.4],
    ['pillar', 16, 24, 0.25],
  ],
  thunder: [
    ['pine', 22, 32, 0.45],
    ['rock', 17, 30, 0.3],
    ['pillar', 17, 25, 0.25],
  ],
  abyss: [
    ['thorn', 16, 26, 0.35],
    ['obsidian', 16, 26, 0.35],
    ['rock', 14, 24, 0.3],
  ],
  cloudsea: [
    ['cloud', 18, 28, 0.4],
    ['crystal', 14, 24, 0.3],
    ['rock', 16, 26, 0.3],
  ],
  throne: [
    ['pillar', 18, 30, 0.4],
    ['crystal', 16, 26, 0.3],
    ['obsidian', 16, 26, 0.3],
  ],
}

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
  const def = ZONES[id] || ZONES.map1
  const rand = rng(hashString(id + '::zone'))
  const zone = {
    id: def.id,
    def,
    w: def.w,
    h: def.h,
    obstacles: [],
    decals: [],
    nodes: [],
    npcs: [],
    enemySpawns: [],
    bossSpawn: null,
    bossSpawns: [],
    time: 0,
  }

  const reserved = [
    { x: def.spawn.x, y: def.spawn.y, r: 220 },
    ...def.portals.map(p => ({ x: p.x, y: p.y, r: 130 })),
    ...def.shrines.map(s => ({ x: s.x, y: s.y, r: 130 })),
    ...def.landmarks.map(l => ({ x: l.x, y: l.y, r: l.r * 0.82 })),
  ]
  if (def.meditation) reserved.push({ x: def.meditation.x, y: def.meditation.y, r: def.meditation.r + 56 })
  if (def.npc) reserved.push({ x: def.npc.x, y: def.npc.y, r: 60 })
  if (def.boss) reserved.push({ x: def.boss.x, y: def.boss.y, r: 165 })
  if (def.npc) zone.npcs.push({ ...def.npc, kind: 'npc', zone: def.id })

  // Obstacles ────────────────────────────────────────────────────────────────
  const table = OBSTACLE_TABLE[def.kind] || OBSTACLE_TABLE.bamboo
  const wanted = 94 + Math.floor(rand() * 28) + Math.floor(def.index * 1.5)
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
  const decalCount = 330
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
  const herbItem = ITEMS[def.herb] || ITEMS.spirit_herb
  const oreItem = ITEMS[def.ore] || ITEMS.iron_ore
  const nodeSpecs = []
  for (let i = 0; i < def.nodes.herb; i++) {
    nodeSpecs.push({
      type: 'herb', item: def.herb, amount: 1, r: 17,
      label: `Pick ${herbItem.name}`, name: herbItem.name, color: herbItem.color,
    })
  }
  for (let i = 0; i < def.nodes.ore; i++) {
    nodeSpecs.push({
      type: 'ore', item: def.ore, amount: 1, r: 19,
      label: `Mine ${oreItem.name}`, name: oreItem.name, color: oreItem.color,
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
    { x: def.spawn.x, y: def.spawn.y, r: 330 },
    ...def.portals.map(p => ({ x: p.x, y: p.y, r: 240 })),
    ...def.shrines.map(s => ({ x: s.x, y: s.y, r: 230 })),
  ]
  if (def.meditation) arrivals.push({ x: def.meditation.x, y: def.meditation.y, r: 210 })
  if (def.npc) arrivals.push({ x: def.npc.x, y: def.npc.y, r: 210 })
  // Every map is guaranteed at least three elites.
  const eliteType = def.enemies.find(type => BEASTS[type]?.elite)
  for (let i = 0; i < def.enemyCount; i++) {
    let placed = false
    for (let t = 0; t < 400 && !placed; t++) {
      const x = randRange(rand, 110, def.w - 110)
      const y = randRange(rand, 110, def.h - 110)
      if (arrivals.some(a => dist2(a.x, a.y, x, y) < a.r * a.r)) continue
      if (overlapsObstacle(zone.obstacles, x, y, 26, 28)) continue
      if (zone.nodes.some(n => dist2(n.x, n.y, x, y) < 90 * 90)) continue
      if (def.boss && dist2(def.boss.x, def.boss.y, x, y) < 300 * 300) continue
      const rolled = pick(rand, def.enemies)
      const type = i < 3 && eliteType ? eliteType : rolled
      zone.enemySpawns.push({ x, y, type })
      placed = true
    }
  }

  if (def.boss) {
    zone.bossSpawn = { x: def.boss.x, y: def.boss.y, type: def.boss.type }
    // A second, roaming echo of the guardian gives every map two bosses, and
    // it spawns roughly 2000 tiles away from the true guardian.
    const echoDistance = 2000
    let echoPos = null
    for (const angle of [2.4, 2.0, 2.8, 1.7, 3.05, 0.6]) {
      const rawX = def.boss.x + Math.cos(angle) * echoDistance
      const rawY = def.boss.y + Math.sin(angle) * echoDistance
      if (rawX < 110 || rawX > def.w - 110 || rawY < 110 || rawY > def.h - 110) continue
      const candidate = resolveCircle(zone, rawX, rawY, 46)
      if (Math.hypot(candidate.x - def.boss.x, candidate.y - def.boss.y) >= 1900) {
        echoPos = candidate
        break
      }
    }
    if (!echoPos) {
      echoPos = resolveCircle(zone, def.boss.x, Math.min(def.h - 110, def.boss.y + echoDistance), 46)
    }
    zone.bossSpawns = [
      { x: def.boss.x, y: def.boss.y, type: def.boss.type },
      { x: echoPos.x, y: echoPos.y, type: def.boss.type, echo: true },
    ]
  }

  // Keep every spawn type valid even if content changes later.
  for (const spawn of zone.enemySpawns) {
    if (!BEASTS[spawn.type]) spawn.type = def.enemies[0]
  }
  if (zone.bossSpawn && !BEASTS[zone.bossSpawn.type] && !ITEMS[zone.bossSpawn.type]) {
    // Bosses live in their own table; validation happens in combat.spawnEnemies.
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
  const consider = (kind, obj, px, py) => {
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
  if (zone.def.meditation) {
    const meditation = zone.def.meditation
    consider('meditation', meditation, meditation.x, meditation.y)
  }
  if (zone.def.npc) {
    const npc = zone.def.npc
    const reach = Math.max(30, (npc.r || 46) + 20)
    const d = dist2(x, y, npc.x, npc.y)
    if (d < Math.min(bestD, reach * reach)) {
      bestD = Math.min(bestD, reach * reach)
      best = { kind: 'npc', obj: npc, dist: Math.sqrt(d) }
    }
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
