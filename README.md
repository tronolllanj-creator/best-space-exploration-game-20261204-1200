<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>STARFALL: EMBER SURVEY</title>
<style>
  body, html {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    background: #05060f;
    color: #efe6d0;
    font-family: monospace, sans-serif;
    overflow: hidden;
    display: flex;
    justify-content: center;
    align-items: center;
  }
  canvas {
    display: block;
    background: #05060f;
    box-shadow: 0 0 20px rgba(0,0,0,0.8);
  }
</style>
</head>
<body>
<canvas id="gameCanvas" width="1280" height="720"></canvas>
<script type="module" src="./game/src/main.js"></script>
</body>
</html>
<!-- README MARKDOWN EMBEDDED -->
<!--
[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/tronolllanj-creator/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/tronolllanj-creator/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/reward.svg)

# STARFALL: EMBER SURVEY

STARFALL: EMBER SURVEY is an original 2D top-down space exploration and cartography game built with plain ES modules and HTML5 Canvas. Navigate unmapped star systems, chart worlds, harvest Helium-3 and xenocrystals, and survive cosmic hazards across three distinct expeditions.

## How it Plays

The game consists of 3 sequential expeditions:
1. **Inner Survey**: Calm introductory sector. Survey 5 worlds with relaxed time limits and sparse asteroid hazards.
2. **Belt Run**: Dense asteroid field. Mine 30 Helium-3 units and chart planetary bodies amidst drifting debris.
3. **Veil Storm**: Nebula storm sector. Plasma gusts, blinding nebula flashes, and rigorous surveying requirements.

### Core Mechanics
- **Surveying**: Hold `E` near planets or derelict sites to scan and chart them for score and resources.
- **Mining**: Press `E` near drift asteroids to extract Helium-3.
- **Fuel & Hull**: Manage your fuel reserves (drained by thrusting) and hull integrity (damaged by high-speed collisions with asteroids or obstacles).
- **Log & HUD**: Monitor your compass strip, resources (He-3, Xeno, Data), minimap, and flight log panel.

## Controls
- **Steer**: `A` / `D` or `Arrow Left` / `Arrow Right`
- **Thrust**: `W` or `Arrow Up`
- **Brake / Reverse**: `S` or `Space`
- **Survey / Mine**: `E`
- **Pause**: `P` or `Esc`
- **Confirm / Start**: `Enter`
- **Mute Audio**: `M`
- **Restart**: `R`

## Scoring
- Planet Survey: +120 + time bonus
- Asteroid Mining: +40
- Derelict Archive: +150
- Anomaly: +25
- Hull Hit: -18 hull penalty

## Run Instructions
Serve the root directory using any static file server (e.g., `npx http-server` or Python's `http.server`) and open `index.html` in your browser. No build steps or external libraries required.
-->