# Playground2

<!-- omgithub:readme:start -->
## 🚀 Build, play, and remix with OMGithub

**Remixed using [OMGithub.com](https://go.ondev.store/).**

[![OMGithub](https://img.shields.io/badge/OMGithub-Open%20project-orange?style=for-the-badge)](https://go.ondev.store/A000000000001/Playground2)
[![GitHub](https://img.shields.io/badge/GitHub-Source-181717?logo=github&style=for-the-badge)](https://github.com/A000000000001/Playground2)

- 🎮 [Open the project](https://go.ondev.store/A000000000001/Playground2).
- ✨ [Remix this project](https://go.ondev.store/A000000000001/Playground2?remix=1).
- 💻 [Explore the source](https://github.com/A000000000001/Playground2).
- 🛠️ [Check build runs](https://github.com/A000000000001/Playground2/actions).
- 🐛 [Report an issue](https://github.com/A000000000001/Playground2/issues).
- 👤 [Explore the creator's projects](https://go.ondev.store/A000000000001).
- 🌍 [Create with OMGithub](https://go.ondev.store/).
- 🧬 [Explore the remix source](https://github.com/A000000000001/Playground2).
<!-- omgithub:readme:end -->

## Nine Heavens: Wild Qi

An open-world 2D cultivation RPG. Cross fourteen connected heavens, gather herbs and ore, meditate to draw uncapped spirit qi, forge ten blades, armor, and jade at the bag, brew alchemy at wayshrines, take quests from each region's Elder, and break through fourteen realms and endless Demigod tiers until the sky itself must answer.

### Play

Open `index.html` through any static server, or run the project's preview. The game saves your realm, stats, inventory, discoveries, bounty, and guardian kills to `localStorage`. Saves from the earlier three-region build load and migrate automatically.

- **Move** — WASD / arrow keys / touch joystick
- **Attack** — `J` or the gold attack button (3-hit combo with knockback and hit-stop)
- **Dash** — `K` or `Space` (brief invulnerability)
- **Arts** — `1`–`4` (azure slash, flying sword, thunder palm, spirit bloom)
- **Gather / meditate / speak** — `E`
- **Sword flight** — `F` (unlocks at Master)
- **Bag & status** — `B`
- **Minimap** — `M` (expand / collapse; Wayshrines & Alchemy is the ✧ button)
- **Breakthrough** — `R` or the breakthrough button when qi is full
- **Mute** — the ♪ button in the top right

### World

Fourteen regions run east from the **Misty Bamboo Valley** to the **Primordial Nine-Heavens Throne**, each with its own biome, herbs, ore, beasts, wayshrine, landmark, and shielded guardian. Guardians raise a qi shield and telegraph wide AoE strikes; break the shield to stun them and expose +50% damage. Enemies scale with their region's realm — normal beasts at Early, elites at Mid, and guardians at Peak. Every region guarantees at least three elites and two guardians: the region Guardian and a roaming Echo of that Guardian. Elites wield two techniques (slam and fan), while guardians wield four (slam, charge, fan, and nova).

Spirit qi rises from meditation circles rather than the ground. Each region's Elder offers a guardian quest: accept it, fell the region Guardian, then return to the Elder for silver, ore, and spirit crystals.

Wayshrines heal, reveal the map, unlock fast travel, brew alchemy, and offer repeatable bounties. Forge and temper your blade for Attack, armor for Max HP, and jade for Qi absorption at the bag. Every minor breakthrough grants +10% to all combat stats, every major realm breakthrough grants +25%, and Qi itself is uncapped. Breakthroughs become harder as you climb — each completed stage lowers success chance by 2.5%, each realm by 5%, down to a 10% floor — and Breakthrough Pills raise your odds. Collect all fourteen guardian kills to trigger **Immortal Ascension** — then keep wandering as a Demigod and push `Demigod +1`, `+2`, and beyond forever.

### Project layout

```
index.html       entry point
newgame/
  data.js        realms, arts, items, swords, recipes, beasts, guardians, regions
  state.js       player stats, forging, alchemy, bounties, saves & migration
  world.js       deterministic region generation and collision
  combat.js      enemies, shields, combos, arts, projectiles, effects
  render.js      canvas world renderer, telegraphs and minimap
  ui.js          HUD, sheets, touch controls, overlays
  audio.js       procedural Web Audio effects and mute persistence
  main.js        game loop, input, camera, save lifecycle
  style.css      interface and responsive layout
```

