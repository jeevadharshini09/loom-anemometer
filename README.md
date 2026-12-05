# G0850: Loom Anemometer

A 2D angle-driven stealth game set inside atmospheric **tapestry weaving lofts**, built with HTML5 Canvas and vanilla ES modules.

- **Genre / Category:** Stealth
- **Difficulty:** Easy
- **Core Mechanic:** Shuttle-weft anemometer (angle-driven wind balancing)

## Gameplay Overview

Navigate your weaving shuttle across the tapestry loft floor, approach brass cup-rotor anemometer nodes, and angle each rotor's directional vane to channel wind through shuttle-weft conduits into the overhead wind-speed towers.

- **Objective:** Equalize every tower's wind-speed gauge within the target band (`60 ± 6`) and hold equalization until the progress bar fills.
- **Periodic EMP Pulses:** On a repeating countdown, an EMP wave sweeps the loft and **temporarily locks the most recently used rotor switch**, forcing you to alternate nodes or pre-position rotors before the pulse lands.
- **Stealth Alert:** Colliding with active tangled warp threads or heavily overdriving towers raises your **Stealth Alert** meter. Reaching `100%` triggers `GAME_OVER`.

## Levels

1. **Level 1 — Shuttle-Weft Gallery**
   - Single-screen introductory tapestry loft.
   - Two-node anemometer (`[1]`, `[2]`) feeding two wind towers (`West Spire`, `East Spire`).
   - Periodic EMP pulses (`11.0s` interval, `4.0s` lock), **no active tangled warp threads**.
2. **Level 2 — Grand Tapestry Loft**
   - High-pressure finale with three coupled anemometer nodes (`[1]`, `[2]`, `[3]`) and three towers (`West Spire`, `Loom Crown`, `East Spire`).
   - **Moving tangled warp threads** sweep across the loft lanes — steer clear while weaving between nodes.
   - Faster EMP pulses (`8.5s` interval, `4.5s` lock).

## Controls

| Action | Input |
| --- | --- |
| Move Shuttle | `WASD` / `Arrow Keys` or Click loft floor |
| Select / Glide to Node | `1`–`3` or `Tab` |
| Angle Cup Rotor | `Q` / `E` (or `[` / `]`) when near a node, or Click & Drag rotor |
| Instant Restart | `R` or **Restart (R)** button |
| Start / Advance / Retry | `Enter` / `Space` or Click overlay |
| Toggle Audio | `M` or **Sound** button |

## Running Locally

Because the game uses native ES modules (`<script type="module">`), serve the directory over a local HTTP server:

```bash
python -m http.server 8080 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8080/index.html` in your browser.

## Running Tests

The zero-dependency test suite in `tests/game.test.js` runs in both browsers and Node.js:

- **In a browser:** start the local HTTP server above and open `http://127.0.0.1:8080/tests/test-runner.html`.
- **In Node.js:** run `npm test` (or `node tests/game.test.js`).

## Project Structure

- `index.html` / `styles/main.css` — Canvas shell, top bar level/restart/mute controls, and controls footer
- `src/config.js` — Canvas dimensions, tapestry-loft color palette, and gameplay constants
- `src/state.js` — Mutable game state container and state machine (`MENU`, `PLAYING`, `LEVEL_COMPLETE`, `GAME_OVER`, `VICTORY`)
- `src/math.js` — Angle normalization, directional wind projection, and circle-vs-segment collision math
- `src/levels.js` — Level 1 and Level 2 blueprints
- `src/anemometer.js` — Cup-rotor rotation, EMP lock enforcement, and tower wind coupling
- `src/towers.js` — Gauge smoothing, equalization hold evaluator, and overdrive alert checks
- `src/emp.js` — Periodic EMP countdown, wave animation, and most-recent-switch locking
- `src/player.js` — Shuttle movement, bounds clamping, and node proximity detection
- `src/warpThreads.js` — Moving tangled warp thread animation and sprite collision knockback
- `src/input.js` — Unified keyboard and mouse pointer controls
- `src/render/` — Loft background (`loftRenderer.js`), entities (`entityRenderer.js`), and HUD/overlays (`hudRenderer.js`)
- `src/audio.js` — Procedural Web Audio sound effects
- `src/game.js` / `src/main.js` — Simulation loop (`stepGame`) and canvas bootstrap
- `tests/game.test.js` / `tests/test-runner.html` — Automated unit and simulation test suite
