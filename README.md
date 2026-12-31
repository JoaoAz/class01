# Making Before Knowing — WebXR Live Stage (`class01`)

Real-time **bidirectional Quest 3 ↔ Desktop Browser** spatial presentation prototype for the Avans / St. Joost Masterclass (*Visual Arts and Post-Contemporary Practice*).

## Live Online Links (GitHub Pages / Static HTTPS)

- **Quest 3 Host (Controllers or Hand Tracking):** `https://joaoaz.github.io/class01/?role=host`
- **Desktop / Student Viewer:** `https://joaoaz.github.io/class01/`
- **Optional custom room:** append `&room=avans02` (or `?room=avans02` for viewers).

## Bidirectional Student Modes (Host-Controlled)

The Host controls student permissions in real time from either the **Quest 3 waist console** or the **Desktop Host HUD (`I` key)**:

1. **`SIGNAL` (default):** Students can click any panel or the stage floor to place a **3D spatial beacon** (with optional quick tags like *"Look here"*, *"Too literal"*, *"Scale"*, *"Remove?"*, or a custom note) that immediately appears inside the Quest 3 and stays attached to the panel even when the Host moves it.
2. **`CO-EDIT` (interactive):** In addition to dropping 3D beacons, students can **drag, rotate, and scale panels** directly from their browser; their colored manipulation ray and panel highlight appear live inside Quest 3 and for all other viewers. The Host always retains instant grab override priority.
3. **`LOCKED`:** View-only mode — students observe without pinging or moving panels.

## Controls

### Quest 3 (Host)
- Click **Enter MR (Passthrough)** to keep seeing the real classroom while manipulating virtual panels, or **Enter VR** for the full obsidian stage.
- **Trigger / Grip / Pinch (1 hand):** Grab, move, and rotate any panel freely in 3D space (overrides any active student grab).
- **Both hands on the same panel:** Pull apart / push together to scale & rotate.
- **Touch Thumbstick while grabbing:** Up/Down pushes or pulls depth; Left/Right scales.
- **Waist Console (floating in front):**
  - Row 1: `ARC`, `CORRIDOR`, `RING`, `PALETTE`, `RESET`
  - Row 2: `STUDENTS: SIGNAL / CO-EDIT / LOCKED`, `CLEAR PINGS`

### Desktop Host Simulator (`?role=host`)
- **Drag** any panel with mouse · **Scroll** to push/pull depth · **Q / E** rotate · **[ / ]** scale · **I** cycle student mode (`Signal` / `Co-Edit` / `Locked`) · **1–5** focus panel · **L** layout · **P** palette · **R** reset.

### Desktop Viewer / Student (Default)
- **Click any panel or floor** (when `SIGNAL` or `CO-EDIT` is active): Place a 3D beacon visible inside Quest 3 (choose a quick chip or type a custom note in the bottom-left bar).
- **Drag any panel** (when Host enables `CO-EDIT`): Move live in 3D · **Scroll** depth · **Q / E** rotate · **[ / ]** scale.
- **`1` · Director Cam:** Smooth stabilized framing following active manipulation.
- **`2` · Free Orbit:** Drag empty space & scroll to orbit freely around the 3D stage.
- **`3` · Host POV:** Stabilized first-person view from the Quest 3 perspective.
- **`H`:** Hide/show HUD for clean full-screen projection.

## Local Offline Mode (Zero Internet Needed)

Run `Iniciar WebXR Stage.cmd` or `node server.mjs` — automatically generates a local SAN TLS certificate and switches from the online WSS relay to local LAN WebSockets (`https://<LAN-IP>:8443/`).
