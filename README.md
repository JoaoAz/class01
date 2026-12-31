# Making Before Knowing — WebXR Live Stage (`class01`)

Real-time **bidirectional Quest 3 ↔ Desktop Browser** spatial presentation prototype for the Avans / St. Joost Masterclass (*Visual Arts and Post-Contemporary Practice*), featuring **4 distinct spatial acts** designed for **13-inch desktop legibility** and **live 3D artefact interaction**.

## Live Student Stage (GitHub Pages / Static HTTPS)

- **Student / Viewer URL:** `https://joaoaz.github.io/class01/`
- **Optional custom room:** append `?room=avans02`.

## Four Spatial Acts (Variable Form Potentiating Content)

1. **`01 · STAGE` — Monolith Poster Stage:** High-contrast full-bleed artwork posters with automatic 13" Hero Framing and sharp 2D HTML exhibition captions. Supports Quest 3 1-hand/2-hand manipulation, student beacons, and student Co-Edit.
2. **`02 · OPACITY` — *Fora de Eixo* Live (Elastic Membranes & Causal Opacity):** Dual translucent cellular skins surrounding a breathing crimson-bordeaux core. Switch live between **Fixed Reactive**, **Structured Opacity**, and **Non-Contingent** regimes while Quest 3 hands and student pings/drags ripple through the membranes.
3. **`03 · SWARM` — *Swarm* Live (Metaphors of Movement):** 260 kinetic shards steered by poetic metaphors (**Drift**, **Tension**, **Hesitation**). Quest 3 hands act as gravitational fields and every Student 3D beacon becomes a physical attractor inside the swarm.
4. **`04 · SUBTRACT` — Sculpting by Subtraction (Refusing Statistical Gravity):** Strip away 4 intentionally loud AI-cliché layers live (via Quest 3 hand/trigger, Host button, or Student Co-Edit) to reveal the quiet architectural monolith underneath.

## Host Authorization & Security

- Students never see the Host URL and cannot promote themselves to Host.
- Host control is cryptographically gated via **ECDSA P-256** (`hostAuth.js`, PBKDF2-SHA256 + AES-256-GCM encrypted key blob; zero plaintext passcode in repo).
- Every Host state frame, snapshot, presence update, and `CLEAR` command is signed and verified end-to-end.
- Rotate the instructor passcode locally anytime:
  ```bash
  node scripts/set-host-passcode.mjs "your-new-passcode"
  ```

## Local Offline Mode (Zero Internet Needed)

Run `Iniciar WebXR Stage.cmd` or `node server.mjs` — automatically generates a local SAN TLS certificate and switches to local LAN WebSockets (`https://<LAN-IP>:8443/`).
