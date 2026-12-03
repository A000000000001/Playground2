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

An open-world 2D cultivation RPG. Walk three connected regions, gather spirit qi and herbs, temper your blade through four forges, and break through five realms until the heavens answer.

### Play

Open `index.html` through any static server, or run the project's preview. The game saves your realm, stats, inventory, discoveries and boss kills to `localStorage`.

- **Move** — WASD / arrow keys / touch joystick
- **Attack** — `J` or the gold attack button
- **Dash** — `K` or `Space`
- **Arts** — `1`–`4` (azure slash, flying sword, thunder palm, spirit bloom)
- **Gather / rest** — `E`
- **Bag & status** — `B`
- **Fast travel** — `M`
- **Breakthrough** — `R` or the breakthrough button when qi is full

### World

- **Mortal Spirit Valley** — moss wolves, bamboo spirits, and the Jade Serpent.
- **Ancient Sword Ruin** — blade shades, iron golems, and the Sword Wraith.
- **Cloud Peak** — cloud rocs, frost drakes, storm spirits, and the Sky-Splitting Roc.

Wayshrines heal, reveal the map, and unlock fast travel. Each boss guards the next region. To finish the game, defeat all three guardians and reach Immortal Ascension — then continue exploring the world.

### Project layout

```
index.html       entry point
newgame/
  data.js        realms, arts, items, swords, beasts, bosses, zones
  state.js       player stats, inventory, forging, saves
  world.js       deterministic zone generation and collision
  combat.js      enemies, damage, arts, projectiles, effects
  render.js      canvas world renderer and minimap
  ui.js          HUD, sheets, touch controls, overlays
  main.js        game loop, input, camera, save lifecycle
  style.css      interface and responsive layout
```
