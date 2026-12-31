# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary (Audience / Viewers):** Graduate visual arts students in the *Master of Fine Art & Design: Visual Arts and Post-Contemporary Practice* at St. Joost School of Art & Design / Avans University of Applied Sciences ('s-Hertogenbosch), watching on 13-inch desktop laptops (`1280×680` usable viewport) or mobile browsers during a live 2-hour masterclass.
- **Primary (Presenter / Host):** João Azevedo (ESMAD Porto professor and UBI Media Arts PhD candidate), standing in the classroom wearing a Meta Quest 3 (Passthrough MR or VR) or presenting from a desktop laptop.

## Product Purpose

Deliver *Making Before Knowing*, a live bidirectional WebXR masterclass demonstrating AI-assisted creative development as an emerging artistic methodology across virtual environments and studio media. Success means students see real works, read every editorial cue without squinting on a 13-inch screen, and signal or co-interact live while the speaker conducts from Quest 3.

## Positioning

A zero-dependency static WebXR live presentation stage combining live Quest 3 spatial manipulation, faithful 3D sculptural replicas of the speaker's own artworks (*Fora de Eixo*, *Swarm*, *Sarāb*), real synchronized artwork videos, and end-to-end ECDSA P-256 Host authorization on static HTTPS hosting (GitHub Pages) plus offline LAN failover.

## Operating Context

- Taught live in English inside an art-academy studio classroom, projected or viewed individually on student laptops over university Wi-Fi or a local offline LAN server (`server.mjs`).
- Students must never see the Host URL (`?role=host`) or promote themselves to Host.
- Presentation copy follows **Stop Slop** rules: active voice, human subjects, concrete nouns, zero adverbs, zero em dashes, score >= 35/50.

## Capabilities and Constraints

- Zero build step, zero bundler, zero CDN runtime dependency (self-hosted Three.js modules and `.woff2` fonts).
- Bidirectional sync over public MQTT-over-WSS (EMQX with HiveMQ failover) and local LAN HTTPS WebSockets (`server.mjs`).
- Cryptographic Host authorization (`hostAuth.js`, ECDSA P-256, PBKDF2-SHA256 + AES-256-GCM; no plaintext passcode committed).
- 13-inch desktop browser legibility (`1280×680`) is a binding priority across every act.
- Open decision: subsequent chapters after the 4-act Opening (`00 Open`, `01 Who I Am`, `02 Objectives`, `03 Fora de Eixo`) will be authored act by act with the speaker.

## Brand Commitments

- **Title:** *Making Before Knowing*
- **Voice:** Direct, practice-led artist-researcher tone (Stop Slop enforced).
- **Visual truth:** Decorative and interactive 3D elements must faithfully reflect the speaker's actual artworks (*Fora de Eixo* `stage.cpp` materials and overhead articulated arms, *Swarm* flocking white cursors on crimson grid, *Sarāb* monochrome radial iris lattice).

## Evidence on Hand

- Real artwork MP4 excerpts in `assets/`: `video_swarm.mp4`, `video_sarab.mp4`, `video_fora_montagem.mp4`, `video_fora_climax.mp4`.
- Real artwork stills in `assets/`: `fe_robots.jpg`, `fe_climax.jpg`, `lin_swarm.jpg`, `closing_hero.jpg`, `umbra_previa.jpg`.
- Source reference for *Fora de Eixo* architecture: `c:\DEV\Robots\src\stage.cpp`, `c:\DEV\Robots\FORA_DE_EIXO.md`.

## Product Principles

1. **The artwork leads; chrome recedes.** Interface controls frame the 3D stage and videos without crowding 13-inch screens.
2. **Form follows content.** Vary spatial presentation forms per act instead of defaulting to generic floating slides.
3. **Host authority is cryptographic, not cosmetic.** Students never see Host links and cannot spoof Host sync packets.
4. **Offline resilience by default.** Everything runs self-hosted from static files or local LAN HTTPS.
