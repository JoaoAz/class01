# Making Before Knowing — WebXR Live Stage (`class01`)

Real-time **Quest 3 → Desktop Browser** spatial presentation prototype for the Avans / St. Joost Masterclass (*Visual Arts and Post-Contemporary Practice*).

## Live Online Links (GitHub Pages / Static HTTPS)

- **Quest 3 Host (Controllers or Hand Tracking):** `https://joaoaz.github.io/class01/?role=host`
- **Desktop / Student Viewer:** `https://joaoaz.github.io/class01/`
- **Optional custom room:** append `&room=avans02` (or `?room=avans02` for viewers).

## Controls

### Quest 3 (Host)
- Click **Enter MR (Passthrough)** to keep seeing the real classroom while manipulating virtual panels, or **Enter VR** for the full obsidian stage.
- **Trigger / Grip / Pinch (1 hand):** Grab, move, and rotate any panel freely in 3D space.
- **Both hands on the same panel:** Pull apart / push together to scale & rotate.
- **Touch Thumbstick while grabbing:** Up/Down pushes or pulls depth; Left/Right scales.
- **Waist Console (floating in front):** Tap `ARC`, `CORRIDOR`, `RING`, `PALETTE`, or `RESET`.

### Desktop Host Simulator (`?role=host`)
- **Drag** any panel with mouse · **Scroll** to push/pull depth · **Q / E** rotate · **[ / ]** scale · **1–5** focus panel · **L** layout · **P** palette · **R** reset.

### Desktop Viewer (Default)
- **`1` · Director Cam:** Smooth stabilized framing following the speaker's active manipulation.
- **`2` · Free Orbit:** Drag & scroll to orbit freely around the 3D stage while the speaker manipulates panels live.
- **`3` · Host POV:** Stabilized first-person view from the Quest 3 perspective.
- **`H`:** Hide/show HUD for clean full-screen projection.

## Local Offline Mode (Zero Internet Needed)

Run `Iniciar WebXR Stage.cmd` or `node server.mjs` — automatically generates a local SAN TLS certificate and switches from the online WSS relay to local LAN WebSockets (`https://<LAN-IP>:8443/`).
