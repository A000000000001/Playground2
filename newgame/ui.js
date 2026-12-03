// DOM interface: HUD, action bar, touch controls, sheets and overlays.

import { ARTS, REALMS, ITEMS, SWORDS, ZONES, ZONE_ORDER, realmOf, nextRealmOf } from './data.js'
import {
  maxHpOf, atkOf, speedOf, qiMaxOf, itemCount,
  canUpgradeSword, upgradeCost, hasSave,
} from './state.js'
import { drawMinimap } from './render.js'

const VICTORY_BOSSES = ['jade_serpent', 'sword_wraith', 'sky_roc']

function el(tag, className = '', text = '') {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

function setText(node, value) {
  if (node && node.textContent !== value) node.textContent = value
}

function tap(node, handler) {
  node.addEventListener('pointerdown', e => {
    e.preventDefault()
    e.stopPropagation()
    handler(e)
  })
}

export class UI {
  constructor(game, actions) {
    this.game = game
    this.actions = actions
    this.root = document.getElementById('ui')
    this.sheetOpen = false
    this.sheetBody = null
    this.sheetEl = null
    this.startOpen = true
    this.deathOpen = false
    this.victoryOpen = false
    this.lastObjective = ''
    this.lastZone = ''
    this.build()
    this.syncPause()
  }

  syncPause() {
    this.game.paused = this.sheetOpen || this.startOpen || this.deathOpen || this.victoryOpen
  }

  build() {
    this.root.innerHTML = ''
    this.buildVitals()
    this.buildObjective()
    this.buildMinimap()
    this.buildBossBar()
    this.buildPrompt()
    this.buildBreakthrough()
    this.buildTopButtons()
    this.buildActions()
    this.buildHints()
    this.buildJoystick()
    this.buildToastStack()
    this.buildSheet()
    this.buildStart()
    this.buildDeath()
    this.buildVictory()
  }

  // ── HUD ────────────────────────────────────────────────────────────────────

  buildVitals() {
    this.portrait = el('div', 'vital-portrait', '☯')
    this.realmChip = el('span', 'realm-chip', 'Qi Condensation')
    this.hpFill = el('div', 'bar-fill hp-fill')
    this.hpText = el('span', 'bar-text', '100 / 100')
    this.qiFill = el('div', 'bar-fill qi-fill')
    this.qiText = el('span', 'bar-text', '0 / 120')
    this.silverText = el('b', '', '0')
    this.stoneText = el('b', '', '0')
    this.killText = el('b', '', '0')

    const bar = (label, fill, text, cls) => {
      const wrap = el('div', `bar ${cls}`)
      wrap.append(fill, el('span', 'bar-label', label), text)
      return wrap
    }

    const vitals = el('div', 'vitals')
    const main = el('div', 'vitals-main')
    const nameRow = el('div', 'name-row')
    nameRow.append(el('span', 'char-name', 'Wandering Disciple'), this.realmChip)
    const currency = el('div', 'currency')
    currency.append(
      el('span', 'coin silver', '◈'), this.silverText,
      el('span', 'coin stones', '❖'), this.stoneText,
      el('span', 'coin kills', '☠'), this.killText,
    )
    main.append(nameRow, bar('HP', this.hpFill, this.hpText, 'hp'), bar('QI', this.qiFill, this.qiText, 'qi'), currency)
    vitals.append(this.portrait, main)
    this.root.append(vitals)
  }

  buildObjective() {
    this.objective = el('div', 'objective')
    this.objective.append(el('span', 'objective-eyebrow', 'DAO PATH'))
    this.objectiveText = el('span', 'objective-text', '')
    this.objective.append(this.objectiveText)
    this.root.append(this.objective)
  }

  buildMinimap() {
    const box = el('div', 'minimap-box')
    this.minimap = el('canvas', 'minimap')
    this.minimap.width = 132
    this.minimap.height = 132
    this.zoneName = el('div', 'minimap-name', 'Mortal Spirit Valley')
    box.append(this.minimap, this.zoneName)
    this.root.append(box)
  }

  buildBossBar() {
    this.bossBar = el('div', 'boss-bar hidden')
    this.bossName = el('div', 'boss-name', '')
    this.bossTitle = el('div', 'boss-title', '')
    this.bossFill = el('div', 'boss-fill')
    const track = el('div', 'boss-track')
    track.append(this.bossFill)
    this.bossBar.append(this.bossName, this.bossTitle, track)
    this.root.append(this.bossBar)
  }

  buildPrompt() {
    this.prompt = el('div', 'prompt hidden')
    this.promptKey = el('kbd', '', 'E')
    this.promptText = el('span', '', '')
    this.prompt.append(this.promptKey, this.promptText)
    this.root.append(this.prompt)
  }

  buildBreakthrough() {
    this.breakthrough = el('button', 'breakthrough hidden')
    this.breakthrough.append(el('span', 'bt-main', 'Breakthrough'), el('span', 'bt-sub', 'Qi is full'))
    tap(this.breakthrough, () => this.actions.breakthrough())
    this.root.append(this.breakthrough)
  }

  buildTopButtons() {
    const wrap = el('div', 'top-buttons')
    const bag = el('button', 'round-btn', '☰')
    bag.title = 'Bag & status (B)'
    const travel = el('button', 'round-btn', '✧')
    travel.title = 'Fast travel (M)'
    tap(bag, () => this.openBag())
    tap(travel, () => this.openTravel())
    wrap.append(bag, travel)
    this.root.append(wrap)
  }

  buildActions() {
    const cluster = el('div', 'action-cluster')
    const arts = el('div', 'arts')
    this.artButtons = []
    ARTS.forEach((art, i) => {
      const b = el('button', 'art-btn')
      b.append(
        el('span', 'art-key', art.key),
        el('span', 'art-glyph', art.glyph),
        el('span', 'art-name', art.short),
      )
      const cd = el('span', 'art-cd')
      b.append(cd)
      b.title = `${art.name} — ${art.desc}`
      tap(b, () => this.actions.art(i))
      arts.append(b)
      this.artButtons.push({ button: b, cd })
    })

    const core = el('div', 'core-actions')
    this.interactBtn = el('button', 'act-btn interact hidden')
    this.interactBtn.append(el('span', 'act-glyph', '✦'), el('span', 'act-label', 'Gather'))
    tap(this.interactBtn, () => this.actions.interact())

    this.dashBtn = el('button', 'act-btn dash')
    this.dashBtn.append(el('span', 'act-glyph', '»'), el('span', 'act-label', 'Dash'), el('span', 'act-key', 'K'))
    tap(this.dashBtn, () => this.actions.dash())

    this.attackBtn = el('button', 'act-btn attack')
    this.attackBtn.append(el('span', 'act-glyph', '⚔'), el('span', 'act-label', 'Attack'), el('span', 'act-key', 'J'))
    tap(this.attackBtn, () => this.actions.attack())

    core.append(this.interactBtn, this.dashBtn, this.attackBtn)
    cluster.append(arts, core)
    this.root.append(cluster)
  }

  buildHints() {
    const hint = el('div', 'desktop-hints',
      'WASD move · J attack · K dash · 1–4 arts · E gather · B bag · M travel')
    this.root.append(hint)
  }

  buildJoystick() {
    this.joyZone = el('div', 'joystick touch-only')
    this.joyBase = el('div', 'joy-base')
    this.joyKnob = el('div', 'joy-knob')
    this.joyBase.append(this.joyKnob)
    this.joyZone.append(this.joyBase)
    this.root.append(this.joyZone)

    const reset = () => {
      this.joyActive = false
      this.game.input.joyX = 0
      this.game.input.joyY = 0
      this.joyKnob.style.transform = 'translate(-50%, -50%)'
      this.joyBase.classList.remove('active')
    }
    const update = e => {
      if (!this.joyActive) return
      const rect = this.joyBase.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      let dx = e.clientX - cx
      let dy = e.clientY - cy
      const max = rect.width * 0.5
      const len = Math.hypot(dx, dy)
      if (len > max) {
        dx = dx / len * max
        dy = dy / len * max
      }
      const nx = dx / max
      const ny = dy / max
      const dead = 0.16
      const mag = Math.hypot(nx, ny)
      if (mag < dead) {
        this.game.input.joyX = 0
        this.game.input.joyY = 0
      } else {
        this.game.input.joyX = nx
        this.game.input.joyY = ny
      }
      this.joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`
    }
    this.joyZone.addEventListener('pointerdown', e => {
      e.preventDefault()
      e.stopPropagation()
      this.joyActive = true
      this.joyBase.classList.add('active')
      update(e)
      try {
        this.joyZone.setPointerCapture(e.pointerId)
      } catch { /* capture is a nicety, not a requirement */ }
    })
    this.joyZone.addEventListener('pointermove', update)
    this.joyZone.addEventListener('pointerup', reset)
    this.joyZone.addEventListener('pointercancel', reset)
    this.joyZone.addEventListener('pointerleave', e => {
      if (this.joyActive && !this.joyZone.hasPointerCapture?.(e.pointerId)) reset()
    })
  }

  buildToastStack() {
    this.toastStack = el('div', 'toast-stack')
    this.root.append(this.toastStack)
  }

  buildSheet() {
    this.sheetLayer = el('div', 'sheet-layer hidden')
    this.sheetPanel = el('div', 'sheet-panel')
    const head = el('div', 'sheet-head')
    this.sheetTitle = el('h2', '', '')
    this.sheetSubtitle = el('p', '', '')
    const close = el('button', 'sheet-close', '✕')
    tap(close, () => this.closeSheet())
    head.append(el('div', 'sheet-head-text'), close)
    head.firstChild.append(this.sheetTitle, this.sheetSubtitle)
    this.sheetBody = el('div', 'sheet-body')
    this.sheetPanel.append(head, this.sheetBody)
    this.sheetLayer.append(this.sheetPanel)
    this.sheetLayer.addEventListener('pointerdown', e => {
      if (e.target === this.sheetLayer) this.closeSheet()
    })
    this.root.append(this.sheetLayer)
  }

  buildStart() {
    this.startLayer = el('div', 'start-layer')
    const art = el('div', 'start-hero')
    const ring = el('div', 'start-ring')
    ring.append(el('span', '', '☯'))
    art.append(ring)

    const title = el('h1', 'start-title')
    title.append(el('span', 'title-main', 'Nine Heavens'), el('span', 'title-sub', 'Wild Qi'))
    const tagline = el('p', 'start-tagline', 'An open-world cultivation RPG')
    const blurb = el('p', 'start-blurb',
      'Walk the mortal valleys where qi still leaks from the earth. Gather spirit herbs, temper your blade, and break through realm after realm until the sky itself must answer.')

    const buttons = el('div', 'start-buttons')
    const begin = el('button', 'start-btn primary', 'Begin Cultivation')
    begin.addEventListener('click', () => this.actions.newGame())
    buttons.append(begin)
    if (hasSave()) {
      const cont = el('button', 'start-btn ghost', 'Continue Journey')
      cont.addEventListener('click', () => this.actions.continueGame())
      buttons.append(cont)
    }

    const controls = el('div', 'start-controls')
    controls.append(
      el('span', '', 'WASD / joystick — move'),
      el('span', '', 'J — attack'),
      el('span', '', 'K — dash'),
      el('span', '', '1–4 — arts'),
      el('span', '', 'E — gather'),
      el('span', '', 'B — bag'),
      el('span', '', 'M — fast travel'),
    )

    const card = el('div', 'start-card')
    card.append(art, title, tagline, blurb, buttons, controls)
    this.startLayer.append(card)
    this.root.append(this.startLayer)
  }

  buildDeath() {
    this.deathLayer = el('div', 'death-layer hidden')
    const card = el('div', 'death-card')
    card.append(
      el('div', 'death-glyph', '☾'),
      el('h2', '', 'Your Dao Falters'),
      el('p', '', 'The world dims. You wake at the last wayshrine, lighter in silver but still breathing.'),
    )
    const btn = el('button', 'start-btn primary', 'Return to the Wayshrine')
    btn.addEventListener('click', () => this.actions.respawn())
    card.append(btn)
    this.deathLayer.append(card)
    this.root.append(this.deathLayer)
  }

  buildVictory() {
    this.victoryLayer = el('div', 'start-layer victory-layer hidden')
    const card = el('div', 'victory-card')
    card.append(
      el('div', 'victory-glyph', '☀'),
      el('h2', '', 'Ascension'),
      el('p', '', 'The three guardians are fallen and the last veil parts. Your mortal shell burns away like morning mist — what remains is a name the heavens will remember.'),
    )
    this.victoryStats = el('div', 'victory-stats')
    card.append(this.victoryStats)
    const btn = el('button', 'start-btn primary', 'Continue Wandering')
    btn.addEventListener('click', () => this.hideVictory())
    card.append(btn)
    this.victoryLayer.append(card)
    this.root.append(this.victoryLayer)
  }

  // ── overlays ───────────────────────────────────────────────────────────────

  hideStart() {
    this.startOpen = false
    this.startLayer.classList.add('hidden')
    this.syncPause()
  }

  showDeath() {
    this.deathOpen = true
    this.deathLayer.classList.remove('hidden')
    this.syncPause()
  }

  hideDeath() {
    this.deathOpen = false
    this.deathLayer.classList.add('hidden')
    this.syncPause()
  }

  showVictory() {
    if (this.victoryOpen) return
    const player = this.game.player
    const realm = realmOf(player)
    const total = Math.max(0, Math.round(player.playtime || 0))
    const mins = Math.floor(total / 60)
    const secs = total % 60
    this.victoryOpen = true
    this.victoryStats.innerHTML = ''
    const stat = (label, value) => {
      const row = el('div', 'victory-stat')
      row.append(el('span', '', label), el('b', '', value))
      return row
    }
    this.victoryStats.append(
      stat('Final realm', realm.name),
      stat('Guardians felled', String(VICTORY_BOSSES.length)),
      stat('Beasts felled', String(player.kills || 0)),
      stat('Journey', `${mins}m ${String(secs).padStart(2, '0')}s`),
    )
    this.victoryLayer.classList.remove('hidden')
    this.syncPause()
  }

  hideVictory() {
    this.victoryOpen = false
    this.victoryLayer.classList.add('hidden')
    this.syncPause()
  }

  toast(text, tone = '') {
    const node = el('div', `toast ${tone}`.trim(), text)
    this.toastStack.append(node)
    requestAnimationFrame(() => node.classList.add('in'))
    while (this.toastStack.children.length > 4) this.toastStack.firstChild.remove()
    setTimeout(() => {
      node.classList.remove('in')
      setTimeout(() => node.remove(), 320)
    }, 3000)
  }

  openSheet(title, subtitle, content) {
    this.sheetTitle.textContent = title
    this.sheetSubtitle.textContent = subtitle || ''
    this.sheetBody.innerHTML = ''
    this.sheetBody.append(content)
    this.sheetLayer.classList.remove('hidden')
    this.sheetOpen = true
    this.syncPause()
  }

  closeSheet() {
    this.sheetOpen = false
    this.sheetLayer.classList.add('hidden')
    this.syncPause()
  }

  // ── bag & travel ───────────────────────────────────────────────────────────

  openBag() {
    if (this.startOpen || this.deathOpen) return
    const content = el('div', 'bag')
    this.renderBag(content)
    this.openSheet('Cultivation Status', 'Your body, blade, and provisions.', content)
  }

  renderBag(content) {
    const player = this.game.player
    const realm = realmOf(player)
    const next = nextRealmOf(player)
    content.innerHTML = ''

    const realmBlock = el('div', 'bag-realm')
    realmBlock.append(
      el('div', 'bag-realm-glyph', realm.glyph),
      el('div', 'bag-realm-text'),
    )
    const rt = realmBlock.lastChild
    rt.append(
      el('strong', '', realm.name),
      el('span', 'small', realm.note),
      el('span', 'small', next ? `Next: ${next.name}` : 'Final realm reached'),
    )
    content.append(realmBlock)

    const qiMax = qiMaxOf(player)
    const qiTrack = el('div', 'bag-qi-track')
    const qiFill = el('div', 'bag-qi-fill')
    qiFill.style.width = `${Math.min(100, player.qi / qiMax * 100)}%`
    qiTrack.append(qiFill)
    content.append(el('div', 'bag-qi-label', `Spirit Qi ${Math.floor(player.qi)} / ${qiMax}`), qiTrack)

    const stats = el('div', 'bag-stats')
    const stat = (label, value) => {
      const s = el('div', 'bag-stat')
      s.append(el('span', '', label), el('b', '', value))
      return s
    }
    stats.append(
      stat('Attack', String(atkOf(player))),
      stat('Max HP', String(maxHpOf(player))),
      stat('Move speed', String(speedOf(player))),
      stat('Beasts felled', String(player.kills)),
    )
    content.append(stats)

    // sword
    const sword = SWORDS[player.swordTier] || SWORDS[0]
    const nextSword = SWORDS[player.swordTier + 1]
    const swordBlock = el('div', 'bag-section')
    swordBlock.append(el('div', 'bag-section-title', 'EQUIPPED BLADE'))
    const swordRow = el('div', 'sword-row')
    const swordInfo = el('div', 'sword-info')
    swordInfo.append(el('strong', '', sword.name), el('span', 'small', `${sword.desc}  (+${sword.bonus} ATK)`))
    swordRow.append(el('div', 'sword-glyph', '⚔'), swordInfo)
    if (nextSword) {
      const upgrade = el('button', 'small-btn', `Forge ${nextSword.name}`)
      const cost = upgradeCost(player)
      const check = canUpgradeSword(player)
      const costLine = el('div', 'cost-line')
      for (const [id, need] of Object.entries(cost)) {
        const have = itemCount(player, id)
        costLine.append(el('span', `cost-chip ${have >= need ? 'ok' : 'missing'}`, `${ITEMS[id]?.name || id} ${have}/${need}`))
      }
      upgrade.disabled = !check.ok
      upgrade.addEventListener('click', () => {
        const result = this.actions.upgradeSword()
        this.toast(result.message, result.ok ? 'jade' : 'danger')
        this.renderBag(content)
      })
      swordRow.append(upgrade)
      swordBlock.append(swordRow, costLine)
    } else {
      swordBlock.append(swordRow, el('div', 'small', 'This blade has reached its final form.'))
    }
    content.append(swordBlock)

    // inventory
    const inv = el('div', 'bag-section')
    inv.append(el('div', 'bag-section-title', 'PROVISIONS'))
    const owned = Object.entries(player.inventory).filter(([, count]) => count > 0)
    if (!owned.length) inv.append(el('div', 'small muted', 'Your pack is empty. Gather herbs and ore in the wilds.'))
    for (const [id, count] of owned) {
      const item = ITEMS[id]
      if (!item) continue
      const row = el('div', 'item-row')
      row.append(el('span', 'item-dot'), el('div', 'item-info'))
      row.firstChild.style.background = item.color
      const info = row.lastChild
      info.append(el('strong', '', `${item.name} ×${count}`), el('span', 'small', item.desc || ''))
      if (item.kind === 'herb') {
        const use = el('button', 'small-btn', 'Use')
        use.addEventListener('click', () => {
          const result = this.actions.useItem(id)
          this.toast(result.message, result.ok ? 'jade' : 'danger')
          this.renderBag(content)
        })
        row.append(use)
      }
      inv.append(row)
    }
    content.append(inv)

    // arts
    const artsBlock = el('div', 'bag-section')
    artsBlock.append(el('div', 'bag-section-title', 'CULTIVATION ARTS'))
    ARTS.forEach((art, i) => {
      const row = el('div', 'art-row')
      row.append(el('span', 'art-row-glyph', art.glyph), el('div', 'art-row-info'))
      const info = row.lastChild
      const cool = this.game.cooldowns[i] || 0
      info.append(...[
        el('strong', '', `${art.name}  ·  ${art.cd}s`),
        el('span', 'small', art.desc),
        cool > 0 ? el('span', 'small cool', `Cooling down — ${cool.toFixed(1)}s`) : null,
      ].filter(Boolean))
      artsBlock.append(row)
    })
    content.append(artsBlock)
  }

  openTravel() {
    if (this.startOpen || this.deathOpen) return
    const player = this.game.player
    const content = el('div', 'travel')
    content.append(el('p', 'small', 'Wayshrines remember the shape of your qi. Only shrines you have found can be reached.'))
    for (const id of ZONE_ORDER) {
      const zone = ZONES[id]
      const known = !!player.discovered[id]
      const row = el('div', `travel-row ${known ? '' : 'locked'}`)
      const info = el('div', 'travel-info')
      info.append(el('strong', '', zone.name), el('span', 'small', known ? zone.subtitle : 'Wayshrine not yet found'))
      row.append(el('span', 'travel-mark', known ? '✧' : '?'), info)
      if (id === this.game.zoneId) {
        row.append(el('span', 'here-chip', 'You are here'))
      } else {
        const go = el('button', 'small-btn', 'Travel')
        go.disabled = !known
        go.addEventListener('click', () => {
          const result = this.actions.travel(id)
          this.closeSheet()
          this.toast(result.message, result.ok ? 'gold' : 'danger')
        })
        row.append(go)
      }
      content.append(row)
    }
    this.openSheet('Fast Travel', 'Step between remembered wayshrines.', content)
  }

  // ── per-frame HUD ──────────────────────────────────────────────────────────

  update() {
    const game = this.game
    const player = game.player
    const realm = realmOf(player)
    const maxHp = maxHpOf(player)
    const qiMax = qiMaxOf(player)

    setText(this.portrait, realm.glyph)
    setText(this.realmChip, realm.short || realm.name)
    this.hpFill.style.width = `${Math.max(0, Math.min(100, player.hp / maxHp * 100))}%`
    this.qiFill.style.width = `${Math.max(0, Math.min(100, player.qi / qiMax * 100))}%`
    setText(this.hpText, `${Math.ceil(Math.max(0, player.hp))} / ${maxHp}`)
    setText(this.qiText, `${Math.floor(player.qi)} / ${qiMax}`)
    setText(this.silverText, String(player.silver))
    setText(this.stoneText, String(player.stones))
    setText(this.killText, String(player.kills))

    const ready = player.qi >= qiMax && player.realm < REALMS.length - 1
    this.breakthrough.classList.toggle('hidden', !ready)
    if (ready) {
      const next = REALMS[player.realm + 1]
      setText(this.breakthrough.lastChild, `Break through to ${next.name}`)
    }

    // art cooldowns
    for (let i = 0; i < ARTS.length; i++) {
      const cd = game.cooldowns[i] || 0
      const art = ARTS[i]
      const pct = cd > 0 ? cd / art.cd : 0
      const ui = this.artButtons[i]
      ui.cd.style.height = `${pct * 100}%`
      ui.button.classList.toggle('cooling', cd > 0)
      ui.button.classList.toggle('ready', cd <= 0)
    }

    // boss bar
    const boss = game.bossEnemy
    if (boss && game.bossEngaged) {
      this.bossBar.classList.remove('hidden')
      setText(this.bossName, boss.name)
      setText(this.bossTitle, boss.title || '')
      this.bossFill.style.width = `${Math.max(0, boss.hp / boss.maxHp * 100)}%`
    } else {
      this.bossBar.classList.add('hidden')
    }

    // interaction prompt
    const near = game.near
    if (near) {
      this.prompt.classList.remove('hidden')
      setText(this.promptText, near.kind === 'node'
        ? `${near.obj.label}  ·  ${near.obj.type === 'qi' ? '+' + near.obj.amount + ' Qi' : '+' + (ITEMS[near.obj.item]?.name || '')}`
        : `Rest at ${near.obj.name}`)
      this.interactBtn.classList.remove('hidden')
      setText(this.interactBtn.lastChild, near.kind === 'node' ? 'Gather' : 'Shrine')
    } else {
      this.prompt.classList.add('hidden')
      this.interactBtn.classList.add('hidden')
    }

    // objective
    let objective
    if (player.realm < 1) {
      objective = `Gather Spirit Qi and break through to ${REALMS[1].name}.`
    } else if (!player.bosses.jade_serpent) {
      objective = 'Slay the Jade Serpent at the Jade Spring, then seek the eastern gate.'
    } else if (!player.bosses.sword_wraith) {
      objective = 'Cross into the Ancient Sword Ruin and defeat the Sword Wraith.'
    } else if (!player.bosses.sky_roc) {
      objective = 'Climb Cloud Peak and face the Sky-Splitting Roc at the altar.'
    } else if (player.realm < REALMS.length - 1) {
      objective = `Your dao is not yet complete. Ascend to ${REALMS[REALMS.length - 1].name}.`
    } else if (player.ascended) {
      objective = 'You have ascended. Wander the world you once called mortal.'
    } else {
      objective = 'You stand at the summit of the mortal world.'
    }
    if (objective !== this.lastObjective) {
      this.lastObjective = objective
      this.objectiveText.textContent = objective
    }

    if (game.zoneId !== this.lastZone) {
      this.lastZone = game.zoneId
      this.zoneName.textContent = game.world.def.name
    }

    drawMinimap(game, this.minimap)
  }
}
