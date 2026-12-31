# Making Before Knowing — WebXR Live Stage (`class01`)

Real-time **bidirectional Quest 3 ↔ Desktop Browser** WebXR presentation for the Avans / St. Joost Masterclass (*Visual Arts and Post-Contemporary Practice*), designed for **13-inch desktop legibility** and featuring real artwork videos framed by authentic 3D sculptural elements.

## Live Student Stage (GitHub Pages / Static HTTPS)

- **Student / Viewer URL:** `https://joaoaz.github.io/class01/`
- **Optional custom room:** append `?room=avans02`.

## Opening Dramaturgy (4 Acts)

1. **`00 · OPEN` — Threshold:** Serene waiting stage with the *Fora de Eixo* glass disc, backlit silver eclipse, and parked machined robotic arms reacting subtly to presence.
2. **`01 · WHO I AM` — Artist, Educator & Researcher:** 3 Hero-framed video monoliths (*Swarm*, *Sarāb*, *Fora de Eixo*) flanked by living 3D artwork decorations (orbiting *Swarm* darts & *Sarāb* mirage rings).
3. **`02 · OBJECTIVES` — Session Goals & Live Class Thermometer:** 3 monumental pillars (`01 · SITUATE`, `02 · DIRECT`, `03 · TRANSFER`) backed by *Fora de Eixo* parallax light lines; students click any pillar to drop a 3D beacon and move its live class-interest bar.
4. **`03 · FORA DE EIXO` — The Work:** Monumental 16:9 live HD video (*Assembly & Eclipse* / *Vault & Membranes*) physically gripped by articulated *Fora de Eixo* robotic arms (`stage.cpp` palette) and flanking translucent cellular wings, with Host-synchronized playback and optional local audio.

## Host Authorization & Security

- Students never see the Host URL and cannot promote themselves to Host.
- Host control is gated by **ECDSA P-256 cryptographic authorization** (`hostAuth.js`, PBKDF2-SHA256 + AES-256-GCM encrypted key blob; zero plaintext secret in repo).
- Rotate the instructor passcode locally anytime:
  ```bash
  node scripts/set-host-passcode.mjs "your-new-passcode"
  ```

## Local Offline Mode (Zero Internet Needed)

Run `Iniciar WebXR Stage.cmd` or `node server.mjs` — automatically generates a local SAN TLS certificate and switches to local LAN WebSockets (`https://<LAN-IP>:8443/`).
