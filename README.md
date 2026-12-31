# Making Before Knowing — WebXR Live Stage (`class01`)

Real-time **bidirectional Quest 3 ↔ Desktop Browser** spatial presentation prototype for the Avans / St. Joost Masterclass (*Visual Arts and Post-Contemporary Practice*).

## Live Student Stage (GitHub Pages / Static HTTPS)

- **Student / Viewer URL:** `https://joaoaz.github.io/class01/`
- **Optional custom room:** append `?room=avans02`.

## Host Authorization & Security

- Students never see the Host URL and cannot promote themselves to Host.
- Host control is gated by **ECDSA P-256 cryptographic authorization** (`hostAuth.js`):
  - The public repository stores only the public verification key and an AES-256-GCM encrypted private key blob (`PBKDF2-SHA256`, 250,000 iterations) — no plaintext passcode is committed.
  - Every Host state frame, snapshot, presence announcement, and `CLEAR PINGS` command is signed with ECDSA P-256 and verified end-to-end by every Viewer browser (and by `server.mjs` in local LAN mode). Forged or unsigned Host packets are rejected automatically.
- To rotate the instructor passcode locally:
  ```bash
  node scripts/set-host-passcode.mjs "your-new-passcode"
  ```

## Bidirectional Student Modes (Host-Controlled)

1. **`SIGNAL` (default):** Students click any panel or the floor to drop a **3D spatial beacon** (with optional quick tags or a custom note) visible inside Quest 3 and anchored to panels as they move.
2. **`CO-EDIT` (interactive):** Students can also **drag, rotate, and scale panels** live from their browser, with colored manipulation rays visible inside Quest 3. The Host always retains immediate grab override priority.
3. **`LOCKED`:** View-only observation mode.

## Student Controls

- **Click any panel or floor** (`SIGNAL` or `CO-EDIT`): Place a 3D beacon visible inside Quest 3.
- **Drag any panel** (`CO-EDIT`): Move live in 3D · **Scroll** depth · **Q / E** rotate · **[ / ]** scale.
- **`1` · Director Cam** · **`2` · Free Orbit** · **`3` · Host POV** · **`H`** hide/show HUD.

## Local Offline Mode (Zero Internet Needed)

Run `Iniciar WebXR Stage.cmd` or `node server.mjs` — generates a local SAN TLS certificate and switches from the online WSS relay to local LAN WebSockets (`https://<LAN-IP>:8443/`).
