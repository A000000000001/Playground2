// DOM interface: HUD, action bar, touch controls, shrine sheets and overlays.

import {
  ARTS, REALMS, ITEMS, SWORDS, ARMORS, JADES, ZONES, ZONE_ORDER, RECIPES, BOSSES, GUARDIAN_IDS,
  realmOf, stageOf, realmLabelOf, nextBreakthroughOf, formatNumber,
} from './data.js'
import {
  maxHpOf, atkOf, speedOf, qiRequirementOf, qiAbsorbOf, artPowerOf, gatherMultOf,
  breakthroughChanceOf,
  itemCount, herbCount, oreCount,
  canUpgradeSword, upgradeCost, canTemperSword, temperCost, canCraft, artCooldownOf, hasSave,
  meditationRateOf, armorUpgradeCost, canUpgradeArmor, upgradeArmor,
  canUpgradeJade, jadeUpgradeCost, upgradeJade,
} from './state.js'
import { drawMinimap } from './render.js'
import { isMuted, toggleMuted, playSfx } from './audio.js'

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

function button(label, className, handler) {
  const node = el('button', className, label)
  node.addEventListener('click', handler)
  return node
}

export class UI {
  constructor(game, actions) {
    this.game = game
    this.actions = actions
    this.root = document.getElementById('ui')
    this.sheetOpen = false
    this.sheetBody = null
    this.startOpen = true
    this.deathOpen = false
    this.victoryOpen = false
    this.lastObjective = ''
    this.lastZone = ''
    this.breakthroughTimer = null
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
    this.buildMeditationHud()
    this.buildBreakthrough()
    this.buildTopButtons()
    this.buildActions()
    this.buildHints()
    this.buildJoystick()
    this.buildToastStack()
    this.buildBreakthroughBanner()
    this.buildSheet()
    this.buildStart()
    this.buildDeath()
    this.buildVictory()
  }

  // ── HUD ────────────────────────────────────────────────────────────────────

  buildVitals() {
    this.portrait = el('div', 'vital-portrait', '☯')
    this.realmChip = el('span', 'realm-chip', 'Initiate · Early')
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
    this.hpBar = bar('HP', this.hpFill, this.hpText, 'hp')
    main.append(nameRow, this.hpBar, bar('QI', this.qiFill, this.qiText, 'qi'), currency)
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
    this.minimapBox = el('div', 'minimap-box')
    this.minimap = el('canvas', 'minimap')
    this.minimap.width = 132
    this.minimap.height = 132
    this.zoneName = el('div', 'minimap-name', 'Misty Bamboo Valley')
    this.minimapHint = el('div', 'minimap-hint', '☯ Meditation spot · M to expand')
    this.minimapBox.append(this.minimap, this.zoneName, this.minimapHint)
    this.root.append(this.minimapBox)
  }

  toggleMinimap() {
    if (this.startOpen || this.deathOpen) return
    if (this.sheetOpen) this.closeSheet()
    const expanded = this.minimapBox.classList.toggle('expanded')
    setText(this.minimapHint, `☯ Meditation spot · M to ${expanded ? 'close' : 'expand'}`)
  }

  buildBossBar() {
    this.bossBar = el('div', 'boss-bar hidden')
    this.bossName = el('div', 'boss-name', '')
    this.bossTitle = el('div', 'boss-title', '')
    this.bossFill = el('div', 'boss-fill')
    this.bossShieldFill = el('div', 'boss-shield-fill')
    const track = el('div', 'boss-track')
    track.append(this.bossFill)
    const shieldTrack = el('div', 'boss-shield-track')
    shieldTrack.append(this.bossShieldFill)
    this.bossBar.append(this.bossName, this.bossTitle, track, shieldTrack)
    this.root.append(this.bossBar)
  }

  buildPrompt() {
    this.prompt = el('div', 'prompt hidden')
    this.promptKey = el('kbd', '', 'E')
    this.promptText = el('span', '', '')
    this.prompt.append(this.promptKey, this.promptText)
    this.root.append(this.prompt)
  }

  buildMeditationHud() {
    this.meditationHud = el('div', 'meditation-hud hidden')
    this.meditationIcon = el('span', 'meditation-icon', '☯')
    const text = el('div', 'meditation-text')
    this.meditationRate = el('span', 'meditation-rate', 'Meditating · +0 Qi/s')
    const hint = el('span', 'meditation-hint', 'Movement and arts sealed · press E to rise')
    text.append(this.meditationRate, hint)
    const cancel = el('button', 'meditation-cancel', 'Cancel')
    cancel.title = 'Rise from meditation'
    tap(cancel, () => this.actions.cancelMeditation())
    this.meditationHud.append(this.meditationIcon, text, cancel)
    this.root.append(this.meditationHud)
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
    travel.title = 'Wayshrines & alchemy'
    this.muteBtn = el('button', 'round-btn mute-btn', '♪')
    this.muteBtn.title = 'Toggle sound'
    tap(bag, () => this.openBag())
    tap(travel, () => this.openTravel())
    tap(this.muteBtn, () => {
      const muted = toggleMuted()
      this.updateMuteButton()
      this.toast(muted ? 'Sound muted.' : 'Sound restored.', muted ? '' : 'jade')
      if (!muted) playSfx('click')
    })
    this.updateMuteButton()
    wrap.append(bag, travel, this.muteBtn)
    this.root.append(wrap)
  }

  updateMuteButton() {
    if (!this.muteBtn) return
    const muted = isMuted()
    this.muteBtn.textContent = muted ? '✕' : '♪'
    this.muteBtn.classList.toggle('muted', muted)
    this.muteBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound')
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
      'WASD move · J combo · K dash · 1–4 arts · E gather / meditate · F flight · B bag · M minimap')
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

  buildBreakthroughBanner() {
    this.btBanner = el('div', 'breakthrough-banner hidden')
    this.btBanner.setAttribute('role', 'status')
    this.btBanner.setAttribute('aria-live', 'polite')
    this.root.append(this.btBanner)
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
      'Walk fourteen heavens from the misty valleys of the Initiate to the throne of the Demigod. Gather spirit qi, forge your blade, shatter guardian qi shields, and break through realm after realm until the sky itself must answer.')

    const buttons = el('div', 'start-buttons')
    const begin = button('Begin Cultivation', 'start-btn primary', () => this.actions.newGame())
    buttons.append(begin)
    if (hasSave()) {
      const cont = button('Continue Journey', 'start-btn ghost', () => this.actions.continueGame())
      buttons.append(cont)
    }

    const controls = el('div', 'start-controls')
    controls.append(
      el('span', '', 'WASD / joystick — move'),
      el('span', '', 'J — 3-hit combo'),
      el('span', '', 'K — dash'),
      el('span', '', '1–4 — arts'),
      el('span', '', 'E — gather / meditate'),
      el('span', '', 'F — sword flight'),
      el('span', '', 'B — bag'),
      el('span', '', 'M — minimap · ✧ — wayshrines'),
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
      el('p', '', 'The world dims. You wake at the last wayshrine, lighter in silver but still breathing. Your realm, arts, and discoveries remain.'),
    )
    card.append(button('Return to the Wayshrine', 'start-btn primary', () => this.actions.respawn()))
    this.deathLayer.append(card)
    this.root.append(this.deathLayer)
  }

  buildVictory() {
    this.victoryLayer = el('div', 'start-layer victory-layer hidden')
    const card = el('div', 'victory-card')
    card.append(
      el('div', 'victory-glyph', '☀'),
      el('h2', '', 'Immortal Ascension'),
      el('p', '', 'The fourteen guardians are fallen and the Nine-Heavens Throne answers your name. Your mortal shell burns away like morning mist — what remains is a sovereign of the wild qi, free to wander every heaven and push beyond Demigod +1 forever.'),
    )
    this.victoryStats = el('div', 'victory-stats')
    card.append(this.victoryStats)
    card.append(button('Continue Wandering', 'start-btn primary', () => this.hideVictory()))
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
      stat('Final realm', realmLabelOf(player)),
      stat('Guardians felled', `${GUARDIAN_IDS.filter(id => player.bosses[id]).length} / ${GUARDIAN_IDS.length}`),
      stat('Demigod tier', `+${Math.max(1, player.demigodTier | 0 || 1)}`),
      stat('Beasts felled', formatNumber(player.kills || 0)),
      stat('Journey', `${mins}m ${String(secs).padStart(2, '0')}s`),
      stat('Permanent bonus', `+${Math.round((player.permanentBonus || 0) * 100)}%`),
    )
    this.victoryLayer.classList.remove('hidden')
    playSfx('victory')
    this.syncPause()
  }

  hideVictory() {
    this.victoryOpen = false
    this.victoryLayer.classList.add('hidden')
    this.syncPause()
  }

  showBreakthrough(result) {
    const wasHidden = this.btBanner.classList.contains('hidden')
    this.btBanner.innerHTML = ''
    const failed = result.kind === 'failed'
    const kicker = failed
      ? 'BREAKTHROUGH FAILED'
      : result.kind === 'demigod'
        ? 'DEMIGOD ADVANCE'
        : result.kind === 'realm' ? 'MAJOR REALM BREAKTHROUGH' : 'MINOR STAGE BREAKTHROUGH'
    const head = el('div', 'btb-head')
    const glyph = failed ? '✖' : result.kind === 'realm' || result.kind === 'demigod' ? '✦' : '☯'
    head.append(el('span', 'btb-kicker', kicker), el('span', 'btb-glyph', glyph))
    const title = el('div', 'btb-title', result.label)
    const lines = el('div', 'btb-lines')
    for (const line of result.lines || []) lines.append(el('span', 'btb-line', line))
    const perk = el('div', 'btb-perk', result.perk || '')
    this.btBanner.append(head, title, lines, perk)
    this.btBanner.classList.toggle('failed', failed)
    this.btBanner.classList.remove('hidden')
    this.btBanner.classList.remove('pulse')
    void this.btBanner.offsetWidth
    this.btBanner.classList.add('pulse')
    if (wasHidden) playSfx(failed ? 'hurt' : 'breakthrough')
    clearTimeout(this.breakthroughTimer)
    this.breakthroughTimer = setTimeout(() => this.btBanner.classList.add('hidden'), 6000)
  }

  toast(text, tone = '') {
    const node = el('div', `toast ${tone}`.trim(), text)
    this.toastStack.append(node)
    requestAnimationFrame(() => node.classList.add('in'))
    while (this.toastStack.children.length > 4) this.toastStack.firstChild.remove()
    setTimeout(() => {
      node.classList.remove('in')
      setTimeout(() => node.remove(), 320)
    }, 3200)
  }

  openSheet(title, subtitle, content) {
    this.sheetTitle.textContent = title
    this.sheetSubtitle.textContent = subtitle || ''
    this.sheetBody.innerHTML = ''
    this.sheetBody.append(content)
    this.sheetBody.scrollTop = 0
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
    const next = nextBreakthroughOf(player)
    content.innerHTML = ''

    const realmBlock = el('div', 'bag-realm')
    realmBlock.append(el('div', 'bag-realm-glyph', realm.glyph), el('div', 'bag-realm-text'))
    const rt = realmBlock.lastChild
    rt.append(
      el('strong', '', realmLabelOf(player)),
      el('span', 'small', realm.note),
      el('span', 'small', `Next: ${next.label}`),
      el('span', 'small', realm.perk),
    )
    content.append(realmBlock)

    const qiNeeded = qiRequirementOf(player)
    const qiTrack = el('div', 'bag-qi-track')
    const qiFill = el('div', 'bag-qi-fill')
    qiFill.style.width = `${Math.min(100, player.qi / qiNeeded * 100)}%`
    qiTrack.append(qiFill)
    const qiLabel = player.qi >= qiNeeded
      ? `Spirit Qi ${formatNumber(player.qi)} · breakthrough ready`
      : `Spirit Qi ${formatNumber(player.qi)} · ${formatNumber(qiNeeded - player.qi)} to breakthrough`
    content.append(el('div', 'bag-qi-label', qiLabel), qiTrack)
    content.append(el('div', 'small muted', `Breakthrough success chance: ${Math.round(breakthroughChanceOf(player) * 100)}%`))

    const stats = el('div', 'bag-stats')
    const stat = (label, value) => {
      const s = el('div', 'bag-stat')
      s.append(el('span', '', label), el('b', '', value))
      return s
    }
    stats.append(
      stat('Attack', formatNumber(atkOf(player))),
      stat('Max HP', formatNumber(maxHpOf(player))),
      stat('Move speed', formatNumber(speedOf(player))),
      stat('Qi absorption', `${qiAbsorbOf(player).toFixed(2)}×`),
      stat('Art power', `${artPowerOf(player).toFixed(2)}×`),
      stat('Gathering', `${gatherMultOf(player).toFixed(2)}×`),
    )
    content.append(stats)

    // temporary effects
    const buffBits = []
    if (player.buffs?.surge > 0) buffBits.push(`Spirit Surge ${Math.ceil(player.buffs.surge)}s`)
    if (player.buffs?.jade > 0) buffBits.push(`Jade Body ${Math.ceil(player.buffs.jade)}s`)
    if ((player.shield || 0) > 0) buffBits.push(`Qi Shield ${Math.ceil(player.shieldTimer || 0)}s (+${formatNumber(Math.ceil(player.shield))})`)
    if (player.pendingBreakthroughBonus > 0) buffBits.push(`Breakthrough Pill ready (+${Math.round(player.pendingBreakthroughBonus * 100)}% stats, +${Math.round((player.pendingBreakthroughChance || 0) * 100)}% chance)`)
    if (player.bounty) buffBits.push(`Bounty ${player.bounty.have}/${player.bounty.need} in ${ZONES[player.bounty.zone]?.name || 'the wilds'}`)
    if (buffBits.length) {
      const buffBlock = el('div', 'bag-buffs')
      buffBlock.append(el('span', 'bag-section-title', 'ACTIVE EFFECTS'))
      for (const bit of buffBits) buffBlock.append(el('span', 'buff-chip', bit))
      content.append(buffBlock)
    }

    // sword flight
    const flightBlock = el('div', 'bag-section')
    flightBlock.append(el('div', 'bag-section-title', 'SPIRIT SWORD FLIGHT'))
    if (player.realm >= 2) {
      const row = el('div', 'sword-row flight-row')
      const info = el('div', 'sword-info')
      info.append(
        el('strong', '', player.flight ? 'Flight engaged' : 'Flight resting'),
        el('span', 'small', player.flight
          ? 'You ride the blade at +45% movement speed. A glowing sword trail follows you.'
          : 'Toggle Spirit Sword Flight for +45% movement speed and a glowing sword trail.'),
      )
      row.append(el('div', 'sword-glyph', '⚔'), info)
      row.append(button(player.flight ? 'Land' : 'Take Flight', 'small-btn', () => {
        const result = this.actions.toggleFlight()
        this.toast(result.message, result.ok ? 'jade' : 'danger')
        this.renderBag(content)
      }))
      flightBlock.append(row)
    } else {
      flightBlock.append(el('div', 'small muted', 'Unlocked at the Master realm.'))
    }
    content.append(flightBlock)

    // sword
    const sword = SWORDS[player.swordTier] || SWORDS[0]
    const nextSword = SWORDS[player.swordTier + 1]
    const temper = Math.max(0, player.forgeTemper | 0)
    const swordBlock = el('div', 'bag-section')
    swordBlock.append(el('div', 'bag-section-title', 'EQUIPPED BLADE'))
    const swordRow = el('div', 'sword-row')
    const swordInfo = el('div', 'sword-info')
    swordInfo.append(
      el('strong', '', sword.name),
      el('span', 'small', `${sword.desc}  (+${formatNumber(sword.bonus)} ATK${temper ? ` · tempered ×${temper}` : ''})`),
    )
    swordRow.append(el('div', 'sword-glyph', '⚔'), swordInfo)
    if (nextSword) {
      const upgrade = el('button', 'small-btn', `Forge ${nextSword.name}`)
      const cost = upgradeCost(player)
      const check = canUpgradeSword(player)
      const costLine = el('div', 'cost-line')
      for (const [id, need] of Object.entries(cost || {})) {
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
      swordBlock.append(swordRow)
      const temperLine = el('div', 'cost-line')
      for (const [id, need] of Object.entries(temperCost(player) || {})) {
        const have = itemCount(player, id)
        temperLine.append(el('span', `cost-chip ${have >= need ? 'ok' : 'missing'}`, `${ITEMS[id]?.name || id} ${have}/${need}`))
      }
      swordBlock.append(temperLine)
      const temperBtn = button(`Temper Blade ×${temper + 1}`, 'small-btn wide-btn', () => {
        const result = this.actions.temperSword()
        this.toast(result.message, result.ok ? 'jade' : 'danger')
        this.renderBag(content)
      })
      temperBtn.disabled = !canTemperSword(player).ok
      swordBlock.append(temperBtn)
    }
    content.append(swordBlock)

    // armor
    const armor = ARMORS[player.armorTier] || ARMORS[0]
    const nextArmor = ARMORS[player.armorTier + 1]
    const armorBlock = el('div', 'bag-section')
    armorBlock.append(el('div', 'bag-section-title', 'EQUIPPED ARMOR'))
    const armorRow = el('div', 'sword-row')
    const armorInfo = el('div', 'sword-info')
    armorInfo.append(
      el('strong', '', armor.name),
      el('span', 'small', `${armor.desc}  (+${formatNumber(armor.bonus)} Max HP)`),
    )
    armorRow.append(el('div', 'sword-glyph', '🛡'), armorInfo)
    if (nextArmor) {
      const upgrade = el('button', 'small-btn', `Forge ${nextArmor.name}`)
      const cost = armorUpgradeCost(player)
      const check = canUpgradeArmor(player)
      const costLine = el('div', 'cost-line')
      for (const [id, need] of Object.entries(cost || {})) {
        const have = itemCount(player, id)
        costLine.append(el('span', `cost-chip ${have >= need ? 'ok' : 'missing'}`, `${ITEMS[id]?.name || id} ${have}/${need}`))
      }
      upgrade.disabled = !check.ok
      upgrade.addEventListener('click', () => {
        const result = this.actions.upgradeArmor()
        this.toast(result.message, result.ok ? 'jade' : 'danger')
        this.renderBag(content)
      })
      armorRow.append(upgrade)
      armorBlock.append(armorRow, costLine)
    } else {
      armorBlock.append(armorRow)
    }
    content.append(armorBlock)

    // jade
    const jade = JADES[player.jadeTier] || JADES[0]
    const nextJade = JADES[player.jadeTier + 1]
    const jadeBlock = el('div', 'bag-section')
    jadeBlock.append(el('div', 'bag-section-title', 'EQUIPPED JADES'))
    const jadeRow = el('div', 'sword-row')
    const jadeInfo = el('div', 'sword-info')
    jadeInfo.append(
      el('strong', '', jade.name),
      el('span', 'small', `${jade.desc}  (+${Math.round((jade.absorb || 0) * 100)}% Qi absorption)`),
    )
    jadeRow.append(el('div', 'sword-glyph', '❀'), jadeInfo)
    if (nextJade) {
      const upgrade = el('button', 'small-btn', `Temper ${nextJade.name}`)
      const cost = jadeUpgradeCost(player)
      const check = canUpgradeJade(player)
      const costLine = el('div', 'cost-line')
      for (const [id, need] of Object.entries(cost || {})) {
        const have = itemCount(player, id)
        costLine.append(el('span', `cost-chip ${have >= need ? 'ok' : 'missing'}`, `${ITEMS[id]?.name || id} ${have}/${need}`))
      }
      upgrade.disabled = !check.ok
      upgrade.addEventListener('click', () => {
        const result = this.actions.upgradeJade()
        this.toast(result.message, result.ok ? 'jade' : 'danger')
        this.renderBag(content)
      })
      jadeRow.append(upgrade)
      jadeBlock.append(jadeRow, costLine)
    } else {
      jadeBlock.append(jadeRow)
    }
    content.append(jadeBlock)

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
      info.append(el('strong', '', `${item.name} ×${formatNumber(count)}`), el('span', 'small', item.desc || ''))
      if (item.kind === 'herb' || item.kind === 'pill') {
        row.append(button('Use', 'small-btn', () => {
          const result = this.actions.useItem(id)
          this.toast(result.message, result.ok ? 'jade' : 'danger')
          this.renderBag(content)
        }))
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
      const effective = artCooldownOf(player, art.cd)
      info.append(...[
        el('strong', '', `${art.name}  ·  ${effective.toFixed(1)}s`),
        el('span', 'small', art.desc),
        cool > 0 ? el('span', 'small cool', `Cooling down — ${cool.toFixed(1)}s`) : null,
      ].filter(Boolean))
      artsBlock.append(row)
    })
    content.append(artsBlock)
  }

  openTravel() {
    if (this.startOpen || this.deathOpen) return
    const content = el('div', 'travel')
    this.renderShrine(content)
    this.openSheet('Wayshrines & Alchemy', 'Fast travel, brew pills, and take shrine bounties.', content)
  }

  renderShrine(content) {
    const player = this.game.player
    content.innerHTML = ''
    content.append(el('p', 'small', 'Only wayshrines you have discovered can be reached. Shatter a guardian’s qi shield to open the eastern road.'))

    // Fast travel map
    const mapHead = el('div', 'sheet-section-head')
    mapHead.append(el('span', 'bag-section-title', 'WAYSHRINE MAP'), el('span', 'small', `${Object.keys(player.discovered).length}/14 discovered`))
    content.append(mapHead)
    const map = el('div', 'shrine-map')
    for (let index = 0; index < ZONE_ORDER.length; index++) {
      const id = ZONE_ORDER[index]
      const zone = ZONES[id]
      const known = !!player.discovered[id]
      const guardian = BOSSES[zone.boss.type]
      const felled = !!player.bosses[zone.boss.type]
      const row = el('div', `shrine-row ${known ? '' : 'locked'} ${id === this.game.zoneId ? 'current' : ''}`)
      const mark = el('span', 'shrine-mark', known ? (felled ? '✦' : '✧') : '?')
      const info = el('div', 'shrine-info')
      info.append(
        el('strong', '', `${index + 1}. ${zone.name}`),
        el('span', 'small', known
          ? `${guardian?.name || 'Guardian'} — ${felled ? 'felled' : 'still guards the road'}`
          : 'Wayshrine not yet found'),
      )
      row.append(mark, info)
      if (id === this.game.zoneId) {
        row.append(el('span', 'here-chip', 'Here'))
      } else {
        const go = button('Travel', 'small-btn', () => {
          const result = this.actions.travel(id)
          if (result.ok) this.closeSheet()
          this.toast(result.message, result.ok ? 'gold' : 'danger')
        })
        go.disabled = !known
        row.append(go)
      }
      map.append(row)
    }
    content.append(map)

    // Alchemy
    const alchemy = el('div', 'bag-section')
    const alchemyHead = el('div', 'sheet-section-head')
    alchemyHead.append(el('span', 'bag-section-title', 'WAYSHRINE ALCHEMY'))
    alchemyHead.append(el('span', 'small', `${herbCount(player)} herbs · ${oreCount(player)} ore`))
    alchemy.append(alchemyHead)
    for (const recipe of Object.values(RECIPES)) {
      const row = el('div', 'recipe-row')
      row.append(el('span', 'recipe-glyph', recipe.id === 'surge' ? '☯' : recipe.id === 'jade' ? '❀' : '✦'))
      const info = el('div', 'recipe-info')
      info.append(el('strong', '', recipe.name), el('span', 'small', recipe.desc))
      const cost = el('div', 'recipe-cost')
      cost.append(el('span', `cost-chip ${herbCount(player) >= recipe.herbs ? 'ok' : 'missing'}`, `${recipe.herbs} herbs`))
      if (recipe.ores) cost.append(el('span', `cost-chip ${oreCount(player) >= recipe.ores ? 'ok' : 'missing'}`, `${recipe.ores} ore`))
      row.append(info)
      const brew = button('Brew', 'small-btn', () => {
        const result = this.actions.craft(recipe.id)
        this.toast(result.message, result.ok ? 'jade' : 'danger')
        if (result.ok) this.renderShrine(content)
      })
      brew.disabled = !canCraft(player, recipe.id).ok
      row.append(brew)
      row.append(cost)
      alchemy.append(row)
    }
    content.append(alchemy)

    // Bounty
    const bountyBlock = el('div', 'bag-section')
    bountyBlock.append(el('span', 'bag-section-title', 'WAYSHRINE BOUNTY'))
    const zone = ZONES[this.game.zoneId]
    const bounty = player.bounty
    if (!bounty) {
      const row = el('div', 'bounty-box')
      const info = el('div', 'bounty-info')
      info.append(
        el('strong', '', `Cull ${4 + zone.index * 2} beasts`),
        el('span', 'small', `Repeatable work in ${zone.name}. Rewards silver, regional ore, and Spirit Crystals for forging.`),
      )
      row.append(el('span', 'bounty-glyph', '☠'), info)
      row.append(button('Accept', 'small-btn', () => {
        const result = this.actions.acceptBounty()
        this.toast(result.message, result.ok ? 'gold' : 'danger')
        if (result.ok) this.renderShrine(content)
      }))
      bountyBlock.append(row)
    } else {
      const row = el('div', 'bounty-box active')
      const info = el('div', 'bounty-info')
      const done = bounty.have >= bounty.need
      info.append(
        el('strong', '', done ? 'Bounty complete' : 'Bounty in progress'),
        el('span', 'small', `${bounty.have}/${bounty.need} beasts culled in ${ZONES[bounty.zone]?.name || 'the wilds'}.`),
      )
      const track = el('div', 'bounty-track')
      const fill = el('div', 'bounty-fill')
      fill.style.width = `${Math.min(100, bounty.have / bounty.need * 100)}%`
      track.append(fill)
      info.append(track)
      row.append(el('span', 'bounty-glyph', done ? '✦' : '☠'), info)
      if (done) {
        row.append(button('Claim', 'small-btn', () => {
          const result = this.actions.claimBounty()
          this.toast(result.message, result.ok ? 'gold' : 'danger')
          if (result.ok) this.renderShrine(content)
        }))
      }
      bountyBlock.append(row)
    }
    content.append(bountyBlock)

    // Guardian quest — shown under the wayshrine bounty once accepted.
    const quest = player.quest
    if (quest) {
      const questZone = ZONES[quest.zone]
      const guardian = BOSSES[quest.bossId]
      const done = quest.have >= quest.need
      const questBlock = el('div', 'bag-section')
      questBlock.append(el('span', 'bag-section-title', 'GUARDIAN QUEST'))
      const row = el('div', 'bounty-box active')
      const info = el('div', 'bounty-info')
      info.append(
        el('strong', '', done ? 'Guardian felled' : 'Guardian quest in progress'),
        el('span', 'small', done
          ? `Return to the Elder of ${questZone?.name || 'the region'} to claim your reward.`
          : `Defeat ${guardian?.name || 'the region Guardian'} of ${questZone?.name || 'the region'}. ${quest.have}/${quest.need}`),
      )
      const track = el('div', 'bounty-track')
      const fill = el('div', 'bounty-fill')
      fill.style.width = `${Math.min(100, quest.have / Math.max(1, quest.need) * 100)}%`
      track.append(fill)
      info.append(track)
      row.append(el('span', 'bounty-glyph', done ? '✦' : '⚔'), info)
      questBlock.append(row)
      content.append(questBlock)
    }
  }

  // ── per-frame HUD ──────────────────────────────────────────────────────────

  update() {
    const game = this.game
    const player = game.player
    const realm = realmOf(player)
    const maxHp = maxHpOf(player)
    const qiNeed = qiRequirementOf(player)
    const meditating = !!player.meditating

    setText(this.portrait, realm.glyph)
    setText(this.realmChip, realmLabelOf(player))
    this.hpFill.style.width = `${Math.max(0, Math.min(100, player.hp / maxHp * 100))}%`
    this.qiFill.style.width = `${Math.max(0, Math.min(100, player.qi / qiNeed * 100))}%`
    const shield = Math.max(0, Number(player.shield) || 0)
    this.hpBar?.classList.toggle('shielded', shield > 0)
    setText(this.hpText, `${formatNumber(Math.ceil(Math.max(0, player.hp)))} / ${formatNumber(maxHp)}${shield > 0 ? ` +${formatNumber(Math.ceil(shield))} shield` : ''}`)
    setText(this.qiText, `${formatNumber(Math.floor(player.qi))} Qi`)
    setText(this.silverText, formatNumber(player.silver))
    setText(this.stoneText, formatNumber(player.stones))
    setText(this.killText, formatNumber(player.kills))

    const ready = player.qi >= qiNeed - 0.01
    this.breakthrough.classList.toggle('hidden', !ready)
    if (ready) {
      const next = nextBreakthroughOf(player)
      setText(this.breakthrough.lastChild, `${next.stage} · ${Math.round(breakthroughChanceOf(player) * 100)}%`)
    }

    // art cooldowns
    for (let i = 0; i < ARTS.length; i++) {
      const cd = game.cooldowns[i] || 0
      const art = ARTS[i]
      const max = game.cooldownMax?.[i] || artCooldownOf(player, art.cd)
      const pct = cd > 0 ? cd / Math.max(0.001, max) : 0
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
      if (boss.maxShield > 0) {
        this.bossShieldFill.style.width = `${Math.max(0, boss.shield / boss.maxShield * 100)}%`
        this.bossShieldFill.classList.toggle('broken', boss.shieldBroken)
        this.bossBar.classList.add('has-shield')
      } else {
        this.bossBar.classList.remove('has-shield')
      }
    } else {
      this.bossBar.classList.add('hidden')
    }

    // meditation locks movement, attacks, dashes and arts until you cancel.
    this.meditationHud.classList.toggle('hidden', !meditating)
    this.attackBtn.disabled = meditating
    this.dashBtn.disabled = meditating
    for (const artButton of this.artButtons) artButton.button.disabled = meditating
    this.joyZone.classList.toggle('locked', meditating)
    this.root.classList.toggle('meditating', meditating)

    // interaction prompt
    const near = game.near
    if (meditating) {
      const rate = meditationRateOf(player, ZONES[game.zoneId])
      setText(this.meditationRate, `Meditating · +${formatNumber(rate)} Qi/s`)
      this.prompt.classList.add('hidden')
      this.interactBtn.classList.add('hidden')
    } else if (near) {
      this.prompt.classList.remove('hidden')
      if (near.kind === 'node') {
        setText(this.promptText, `${near.obj.label}  ·  +${formatNumber(near.obj.amount)} ${ITEMS[near.obj.item]?.name || 'resource'}`)
      } else if (near.kind === 'meditation') {
        const rate = meditationRateOf(player, ZONES[game.zoneId])
        setText(this.promptText, `Meditate at ${near.obj.name} — +${formatNumber(rate)} Qi/s`)
      } else if (near.kind === 'npc') {
        setText(this.promptText, `Speak to ${near.obj.name} — your quest awaits.`)
      } else {
        setText(this.promptText, `Rest at ${near.obj.name} — travel, alchemy & bounties`)
      }
      this.interactBtn.classList.remove('hidden')
      setText(this.interactBtn.lastChild, near.kind === 'node'
        ? 'Gather'
        : near.kind === 'meditation' ? 'Meditate'
        : near.kind === 'npc' ? 'Quest'
        : 'Shrine')
    } else {
      this.prompt.classList.add('hidden')
      this.interactBtn.classList.add('hidden')
    }

    // objective
    const zone = ZONES[game.zoneId]
    const guardianId = zone?.boss?.type
    const guardian = guardianId ? BOSSES[guardianId] : null
    const felledCount = GUARDIAN_IDS.filter(id => player.bosses[id]).length
    let objective
    if (player.quest && guardian && !player.bosses[player.quest.bossId]) {
      objective = `Quest — defeat ${guardian.name}, Guardian of ${zone.name}.`
    } else if (guardian && !player.bosses[guardianId]) {
      objective = `Defeat ${guardian.name}, Guardian of ${zone.name}, and shatter its qi shield.`
    } else if (zone && zone.index < ZONE_ORDER.length - 1) {
      objective = `The road east is open. Seek ${ZONES[ZONE_ORDER[zone.index + 1]].name}.`
    } else if (felledCount < GUARDIAN_IDS.length) {
      objective = `Guardians felled ${felledCount}/${GUARDIAN_IDS.length}. Seek the remaining heavens.`
    } else if (player.realm < REALMS.length - 1) {
      objective = 'All Guardians are fallen. Reach Demigod to complete your ascension.'
    } else if (player.ascended) {
      objective = `Immortal Ascension achieved. Push Demigod +${Math.max(1, player.demigodTier | 0 || 1)} and wander all 14 heavens.`
    } else {
      objective = 'You stand at the summit of the Nine Heavens.'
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
