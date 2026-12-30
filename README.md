# DINO RUN — Endless Desert Runner

A modern, responsive endless runner game built with HTML5 Canvas, CSS3, and vanilla JavaScript — zero external dependencies or build steps required.

## Features

- **Gradual Speed Ramp:** Smooth, continuous speed increase with a live speed multiplier (`1.0x`+) and visual speed progress bar.
- **Varied Obstacles:** Single, double, and triple cactus clusters, faceted desert boulders, and swooping pterodactyls at three altitudes.
- **Difficulty Modes:** Switch between **Chill** (`1`), **Classic** (`2`), and **Turbo** (`3`) — each with its own speed curve and saved high score.
- **World / Visual Modes:** Toggle between **Auto**, **Day**, **Sunset**, and **Night** (`T`). In Auto mode, the desert smoothly transitions every 400 points.
- **Polished Controls & Game Feel:** Variable jump height, coyote time, jump buffering, duck/fast-fall, squash-and-stretch animations, dust trails, `CLOSE! +15` near-miss bonuses, milestone chimes, and confetti bursts on new high scores.
- **Synthesized Audio:** Built-in Web Audio SFX (toggleable with `M`).
- **Mobile & Touch Ready:** On-screen Jump and Duck controls for smaller screens.

## Controls

| Action | Key / Input |
| :--- | :--- |
| Jump | `Space` / `↑` / `W` / Click or Tap |
| Duck / Fast-fall | `↓` / `S` / Duck button |
| World Mode | `T` |
| Difficulty Mode | `1` (Chill), `2` (Classic), `3` (Turbo) |
| Pause / Resume | `P` / `Esc` |
| Restart | `R` |
| Mute / Unmute | `M` |

## Run Locally

Open `index.html` directly in your browser, or serve the folder with Python:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy on Render

This repository includes a [render.yaml](render.yaml) Blueprint configured as a **Render Static Site** (free tier).

1. Sign in to [Render](https://dashboard.render.com).
2. Click **New + → Blueprint** (or **Static Site** with an empty build command and publish directory `.`).
3. Select this repository and deploy.
