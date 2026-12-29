# Data Detective

A 2D top-down educational mystery game built entirely with **HTML5**, **CSS3**, **Vanilla JavaScript**, and the **HTML5 Canvas** API (plus procedural Web Audio sound effects — zero external dependencies).

## Educational Themes & Three Playable Levels

1. **Case 01 — The Missing Votes** (*Civic Election Archive*)
   - **Data Cleaning & Anomaly Detection**: Identify missing (`NULL`) and impossible negative values, purge duplicate batch uploads, and quarantine an extreme outlier on an interactive Canvas plot.
2. **Case 02 — The Rigged Market** (*Neon Harbor Exchange*)
   - **Statistics & Bias**: Expose how extreme outliers distort the Mean vs. Median, inspect demographic polling samples for selection bias, and uncover a hidden confounding variable separating correlation from causation.
3. **Case 03 — The Mirage Forecast** (*Apex Broadcast Spire*)
   - **Chart Forensics**: Repair a truncated Y-axis back to zero, expand a cherry-picked 3-day window to a full 12-month dataset, and normalize raw incident counts per 100,000 residents on live interactive Canvas charts.

## Controls

- **Move**: `W A S D` or `Arrow Keys` (or toggle on-screen Touch/Mouse controls)
- **Inspect / Talk / Collect**: `E` or `Enter`
- **Scanner Pulse**: `Space` (points toward the next unsolved terminal and stuns nearby Glitch Mites / Patrol Drones)
- **Dash**: `Shift`
- **Case Notebook**: `Tab` or `N`
- **Pause**: `Esc` or `P`
- **Mute Sound**: `M`

## Project Structure

```text
data detective/
├── index.html                  # Semantic HTML5 shell connecting styles & scripts
├── style.css                   # Single-screen responsive viewport & stage layout
├── script.js                   # ResponsiveStage, RenderingSystem & entry bootstrapper
├── README.md
├── css/
│   ├── styles.css              # Design tokens, base canvas shell & shared buttons
│   └── ui.css                  # HUD, interactive terminal modal, notebook & case board
└── js/
    ├── namespace.js            # Shared DataDetective namespace & pure helpers
    ├── constants.js            # Tile definitions, game states & gameplay tuning
    ├── audio.js                # Procedural Web Audio synthesizer
    ├── data/
    │   ├── puzzles.js          # 9 interactive forensic terminal puzzles & datasets
    │   └── levels.js           # 3 handcrafted 24x16 tilemap levels, NPCs, clues & verdicts
    ├── engine/
    │   ├── input.js            # Keyboard & pointer/touch input manager
    │   ├── collision.js        # Axis-sliding collision & vision-cone raycasting
    │   ├── particles.js        # Scanner pulse rings, bursts & floating world popups
    │   └── renderer.js         # 60 FPS 2D Canvas world, DPR scaling, lighting & minimap
    ├── entities/
    │   ├── player.js           # Inspector Nova movement, dash stamina & scan state
    │   └── entities.js         # Patrol AI, gates, switches, clues & world state factory
    ├── ui/
    │   ├── forensic-charts.js  # Interactive Canvas plots & live repair charts
    │   ├── forensic-modal.js   # Terminal puzzle interactions & validation
    │   └── hud.js              # HUD meters, Case Board, Notebook & Verdict screens
    ├── game.js                 # Core game loop & state machine
    └── main.js                 # Fallback bootstrapper (guarded when script.js runs)
```

## Running the Game

Open `index.html` directly in any modern browser (`file://`), or start any static server in the project root:

```bash
python -m http.server 8000
```
