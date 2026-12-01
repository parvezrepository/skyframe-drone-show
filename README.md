# Drone Light Show Studio

An interactive HTML5 Canvas drone light show simulator that turns any portrait or character image into a 3D choreographed drone formation with custom sky text and real-time clarity controls.

![Drone Light Show Studio Preview](assets/preview.jpg)

## Features

- **Character-Focused Extraction**: Upload or drag-and-drop any image; Sobel edge detection, contrast stretching, and automatic background cutout keep facial contours and details sharp.
- **3-Phase Choreography**: Flows smoothly from **Takeoff** (launchpad wave) → **3D Sphere** (breathing Fibonacci globe) → **Character** lock-in with subtle shimmer.
- **Live Controls**: Adjust color palette (`Color`, `Amber`, `Cyan`, `White`), background cutout, edge sharpness, brightness/contrast, swarm density (`2,800` / `4,500` / `6,500`), and animation speed (`Slow`, `1×`, `Fast`, `2.6×`).
- **Interactive 3D Camera & Export**: Drag the sky to orbit in 3D, scroll to zoom, toggle cinema mode (`H`), or export a clean PNG snapshot.

## Local Setup

No build tools, Node modules, or backend required.

### Option 1: Open Directly (Fastest)
1. Clone or download this repository:
   ```bash
   git clone https://github.com/parvezrepository/skyframe-drone-show.git
   cd skyframe-drone-show
   ```
2. Double-click **`drone.html`** to open it in any modern browser (Chrome, Edge, Firefox, Safari).

### Option 2: Run with a Local Server
If you prefer serving over `http://localhost`:

```bash
# Using Python
python -m http.server 8000
```
Then open `http://localhost:8000/drone.html` in your browser.

*(Or using VS Code: right-click `drone.html` → **Open with Live Server**.)*

## Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Pause / Resume |
| `H` | Hide / Show UI (Cinema Mode) |
| `R` | Replay show from Takeoff |
| `1` / `2` / `3` | Jump to Takeoff / 3D Sphere / Character |
| `[` / `]` | Decrease / Increase animation speed |

## Project Structure

```text
├── drone.html          # Main entry point & Studio UI markup
├── styles.css          # Dark obsidian theme & responsive controls
├── app.js              # Image extraction, 3D drone physics & renderer
├── assets/
│   └── preview.jpg     # README preview screenshot
└── README.md
```

## Tech Stack

- **HTML5 Canvas 2D** — Custom particle physics, additive LED glow, and Sobel image processing
- **CSS3** — Glassmorphic studio drawer, custom range sliders, and responsive layout
- **Vanilla JavaScript** — Zero external frameworks or runtime dependencies
