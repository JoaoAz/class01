// Opening Sequence for "Making Before Knowing" — Avans / St. Joost Masterclass
// Order: 00 Threshold -> 01 Who I Am -> 02 Session Objectives (Interactive) -> 03 The Work (Fora de Eixo)
// Real artwork MP4 videos framed by authentic 3D sculptural elements from the works
// (using the real Fora de Eixo material palette from stage.cpp: dark, steel, rubber, shell, pearl).

import * as THREE from 'three';

// Authentic Fora de Eixo material palette (from c:\DEV\Robots\src\stage.cpp)
const FE_MAT = {
  dark:   new THREE.MeshStandardMaterial({ color: 0x16191e, roughness: 0.42, metalness: 0.55 }),
  steel:  new THREE.MeshStandardMaterial({ color: 0x707882, roughness: 0.28, metalness: 0.78 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x090b0e, roughness: 0.82, metalness: 0.08 }),
  shell:  new THREE.MeshStandardMaterial({ color: 0x33373d, roughness: 0.36, metalness: 0.48 }),
  pearl:  new THREE.MeshBasicMaterial({ color: 0xdbe8f5, transparent: true, opacity: 0.90 }),
  champ:  new THREE.MeshBasicMaterial({ color: 0xe2d4b7, transparent: true, opacity: 0.85 }),
};

export const ACT_META = [
  {
    id: 'threshold',
    shortLabel: '00 · OPEN',
    kicker: 'AVANS / ST. JOOST · VISUAL ARTS & POST-CONTEMPORARY PRACTICE',
    headline: 'Making Before Knowing',
    body: 'AI-Assisted Creative Development as an Emerging Artistic Methodology · João Azevedo · Live WebXR Stage.',
    camPos: [0.0, 1.62, 2.55],
    camLook: [0.0, 1.46, -1.40],
    pingChips: ['Ready', 'Hello', 'Curious', 'Question'],
  },
  {
    id: 'whoami',
    shortLabel: '01 · WHO I AM',
    kicker: '01 · INTRODUCTION · JOÃO AZEVEDO',
    headline: 'Artist, educator & media-arts researcher working with interactive virtual environments.',
    body: 'ESMAD (Porto) & PhD Candidate in Media Arts (UBI) — exploring how systems acquire presence, and how artists direct opaque tools.',
    camPos: [0.0, 1.62, 2.15],
    camLook: [0.0, 1.48, -1.30],
    pingChips: ['Look here', 'Practice', 'Research', 'Question'],
    beats: [
      {
        num: '01',
        tag: 'ARTIST & EDUCATOR',
        title: 'ESMAD · PORTO',
        subtitle: 'Interactive Virtual Environments & Media Arts',
        headline: 'João Azevedo — Artist & professor at ESMAD (Porto), working across VR, kinetic systems & studio tools.',
        body: 'A continuous artistic lineage — Prismatic Lumen → Silent Orbit → Swarm → Sarāb → Fora de Eixo — built by treating code and spatial systems as sculptural material.',
        video: './assets/video_swarm.mp4',
        poster: './assets/lin_swarm.jpg',
        accent: '#5EC4F0',
      },
      {
        num: '02',
        tag: 'ARTISTIC RESEARCH',
        title: 'PHD · MEDIA ARTS (UBI)',
        subtitle: 'Causal Opacity & Perceived Agency in VR',
        headline: 'Research-creation: studying how a non-figurative virtual space seems to gain a will of its own.',
        body: 'Direct obedience feels mechanical ("I control it"). Disconnection feels broken. Coherent yet causally opaque rules create perceived agency ("When the Room Answers Back").',
        video: './assets/video_sarab.mp4',
        poster: './assets/closing_hero.jpg',
        accent: '#E2D4B7',
      },
      {
        num: '03',
        tag: 'THE STUDIO MIRROR',
        title: 'DIRECTING THE OPAQUE',
        subtitle: 'Where Research Meets AI-Assisted Practice',
        headline: 'I study agency inside opaque virtual spaces — and build them by collaborating with opaque AI agents.',
        body: 'The artworks do not illustrate a theory; they are the research instrument. Directing AI coding agents raises the exact same artistic question: how to sustain authorship without total transparency.',
        video: './assets/video_fora_montagem.mp4',
        poster: './assets/fe_robots.jpg',
        accent: '#D95B74',
      },
    ],
  },
  {
    id: 'objectives',
    shortLabel: '02 · OBJECTIVES',
    kicker: '02 · SESSION OBJECTIVES · LIVE CLASS THERMOMETER',
    headline: 'Three goals for today — click the pillar that matters most to your own practice.',
    body: 'Drop a 3D beacon on any of the three objectives (or add a short note) so we can tune the emphasis of this masterclass to the room.',
    camPos: [0.0, 1.62, 2.48],
    camLook: [0.0, 1.44, -1.25],
    pingChips: ['My focus', 'Curious', 'Skeptical', 'Question'],
    pillars: [
      {
        num: '01',
        tag: 'SITUATE',
        title: 'STATE OF THE ART',
        subtitle: 'Beyond 2023 Prompts',
        headline: '01 · Situate — Move past "prompt → JPEG" and see what agentic tools changed by 2026.',
        body: 'Understand the shift from generating static assets to orchestrating bespoke studio instruments — and distinguish Studio-Time AI from Exhibition-Time AI.',
        accent: '#5EC4F0',
      },
      {
        num: '02',
        tag: 'DIRECT',
        title: 'THE METHODOLOGY',
        subtitle: 'Embodied, Reversible Direction',
        headline: '02 · Direct — Demonstrate a viable artistic methodology that resists "statistical gravity".',
        body: 'How perception, movement metaphors, subtraction, refusal, and reversible iterations keep human judgment at the center of AI-assisted development.',
        accent: '#E2D4B7',
      },
      {
        num: '03',
        tag: 'TRANSFER',
        title: 'BEYOND VR',
        subtitle: 'Viable Across Studio Media',
        headline: '03 · Transfer — Apply these principles to photography, film, sculpture, sound, archive & installation.',
        body: 'Examine what transfers immediately to post-contemporary art practices — and confront honestly where authorship, ethics, and limits get harder.',
        accent: '#D95B74',
      },
    ],
  },
  {
    id: 'work',
    shortLabel: '03 · FORA DE EIXO',
    kicker: '03 · THE WORK · FORA DE EIXO (2026)',
    headline: 'Built without Unity, without Unreal, and without an engineering team.',
    body: '9m 31s native C++20 · Direct3D 11 · HLSL raymarching · Rust + Rapier 3D · OpenXR. Developed by one artist directing AI agents across 17 reversible iterations.',
    camPos: [0.0, 1.64, 2.30],
    camLook: [0.0, 1.48, -1.25],
    pingChips: ['Look here', 'Feels alive', 'Mechanism', 'Tension'],
    clips: [
      {
        tag: 'MONTAGE',
        name: 'Sequence I · Assembly & Eclipse',
        url: './assets/video_fora_montagem.mp4',
        poster: './assets/fe_robots.jpg',
        headline: 'Fora de Eixo — Sequence I: Robotic arms unfold the screens around the eclipse.',
        body: 'Notice the rhythm, mechanical hesitation, and spatial tension — built natively in C++20, Direct3D 11, HLSL, and OpenXR by directing AI agents through perceptual feedback.',
      },
      {
        tag: 'CLIMAX',
        name: 'Sequence II · Vault & Elastic Membranes',
        url: './assets/video_fora_climax.mp4',
        poster: './assets/fe_climax.jpg',
        headline: 'Fora de Eixo — Sequence II: Translucent cellular membranes & soft-body inertia.',
        body: 'Two elastic skins around a crimson core responding with delayed wave propagation — turning causal opacity from a PhD concept into a bodily encounter.',
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Reusable Web Video + THREE.VideoTexture Helper (Autoplay-safe + Crisp Poster)
// ---------------------------------------------------------------------------
export function createManagedVideo(srcUrl) {
  const video = document.createElement('video');
  video.src = srcUrl;
  video.loop = true;
  video.muted = true;
  video.playsInline = true;
  video.crossOrigin = 'anonymous';
  video.preload = 'auto';
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');

  const tex = new THREE.VideoTexture(video);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;

  return { video, tex };
}

// ---------------------------------------------------------------------------
// Authentic Fora de Eixo Articulated Robotic Arm (from stage.cpp architecture)
// ---------------------------------------------------------------------------
function createForaDeEixoArm(side = -1) {
  const root = new THREE.Group();

  // Base pedestal shoulder housing
  const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.12, 24), FE_MAT.dark);
  const baseCollar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.009, 10, 32), FE_MAT.steel);
  baseCollar.rotation.x = Math.PI / 2;
  baseCollar.position.y = 0.05;
  root.add(baseRing, baseCollar);

  // Upper arm pivot
  const shoulder = new THREE.Group();
  shoulder.position.y = 0.08;
  root.add(shoulder);

  const shoulderDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.16, 20), FE_MAT.steel);
  shoulderDrum.rotation.z = Math.PI / 2;
  shoulder.add(shoulderDrum);

  // Twin machined upper struts + dark inner shell
  const upperLen = 0.92;
  const strutGeo = new THREE.BoxGeometry(0.042, upperLen, 0.068);
  const strutA = new THREE.Mesh(strutGeo, FE_MAT.shell);
  strutA.position.set(-0.052, upperLen * 0.5, 0);
  const strutB = new THREE.Mesh(strutGeo, FE_MAT.shell);
  strutB.position.set(0.052, upperLen * 0.5, 0);
  const innerTube = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, upperLen * 0.92, 12), FE_MAT.rubber);
  innerTube.position.y = upperLen * 0.5;
  shoulder.add(strutA, strutB, innerTube);

  // Elbow joint
  const elbow = new THREE.Group();
  elbow.position.y = upperLen;
  shoulder.add(elbow);

  const elbowBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.19, 20), FE_MAT.dark);
  elbowBarrel.rotation.z = Math.PI / 2;
  const elbowAccent = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.006, 8, 28), FE_MAT.pearl);
  elbowAccent.rotation.y = Math.PI / 2;
  elbowAccent.position.x = side * -0.096;
  elbow.add(elbowBarrel, elbowAccent);

  // Forearm fairing shroud (carenagem) + internal roller drum
  const foreLen = 0.84;
  const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.11, foreLen, 0.12), FE_MAT.dark);
  forearm.position.y = foreLen * 0.5;
  const fairingRail = new THREE.Mesh(new THREE.BoxGeometry(0.016, foreLen * 0.86, 0.132), FE_MAT.steel);
  fairingRail.position.set(side * -0.056, foreLen * 0.5, 0);
  elbow.add(forearm, fairingRail);

  // Wrist caliper / traction bar grip holding the display frame
  const wrist = new THREE.Group();
  wrist.position.y = foreLen;
  elbow.add(wrist);

  const wristDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.24, 18), FE_MAT.steel);
  const clawTop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.022, 0.036), FE_MAT.shell);
  clawTop.position.set(side * -0.10, 0.11, 0);
  const clawBot = clawTop.clone();
  clawBot.position.y = -0.11;
  const pearlTip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.26, 0.012), FE_MAT.pearl);
  pearlTip.position.set(side * -0.20, 0, 0.015);
  wrist.add(wristDrum, clawTop, clawBot, pearlTip);

  return { root, shoulder, elbow, wrist };
}

function makeTitleBannerTexture() {
  const c = document.createElement('canvas');
  c.width = 1680;
  c.height = 360;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#E2D4B7';
  ctx.font = '700 28px Consolas, "JetBrains Mono", monospace';
  ctx.fillText('AVANS / ST. JOOST  ·  MASTERCLASS  ·  JOÃO AZEVEDO', 840, 80);

  ctx.fillStyle = '#F7F9FC';
  ctx.font = '800 94px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('MAKING BEFORE KNOWING', 840, 202);

  ctx.fillStyle = 'rgba(205, 220, 238, 0.86)';
  ctx.font = '500 32px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('AI-Assisted Creative Development as an Emerging Artistic Methodology', 840, 278);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------------------------------------------------------------------
// ACT 00: THRESHOLD (Serene Waiting Stage with Eclipse + Parked Fora de Eixo Arms)
// ---------------------------------------------------------------------------
export function createThresholdScene() {
  const group = new THREE.Group();

  // Monumental Eclipse Sphere + Silver-Pearl Corona
  const eclipseGroup = new THREE.Group();
  eclipseGroup.position.set(0, 1.72, -2.25);

  const darkCore = new THREE.Mesh(
    new THREE.CircleGeometry(0.76, 64),
    new THREE.MeshBasicMaterial({ color: 0x05070b })
  );
  const corona = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.81, 96),
    new THREE.MeshBasicMaterial({ color: 0xdbe8f5, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  const outerHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.82, 1.06, 96),
    new THREE.MeshBasicMaterial({ color: 0x5ec4f0, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
  );
  outerHalo.position.z = -0.02;
  eclipseGroup.add(darkCore, corona, outerHalo);
  group.add(eclipseGroup);

  // Monumental crisp floating title over the eclipse (100% legible on 13")
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.78),
    new THREE.MeshBasicMaterial({ map: makeTitleBannerTexture(), transparent: true, depthWrite: false })
  );
  banner.position.set(0, 1.72, -1.32);
  group.add(banner);

  // Two parked Fora de Eixo robotic arms framing the room symmetrically
  const armL = createForaDeEixoArm(-1);
  armL.root.position.set(-2.15, 0.12, -1.75);
  armL.root.rotation.y = 0.32;
  const armR = createForaDeEixoArm(1);
  armR.root.position.set(2.15, 0.12, -1.75);
  armR.root.rotation.y = -0.32;
  group.add(armL.root, armR.root);

  function update(dt, nowSec, { headX = 0 }) {
    const lean = THREE.MathUtils.clamp(headX, -1, 1);
    eclipseGroup.position.x = THREE.MathUtils.lerp(eclipseGroup.position.x, lean * 0.18, 1 - Math.exp(-3 * dt));
    corona.scale.setScalar(1.0 + Math.sin(nowSec * 1.1) * 0.015);
    outerHalo.scale.setScalar(1.0 + Math.sin(nowSec * 1.1 - 0.5) * 0.035);

    // Subtle poised mechanical breathing
    const b = Math.sin(nowSec * 0.75) * 0.045;
    armL.shoulder.rotation.z = -0.26 + b + lean * 0.05;
    armL.elbow.rotation.z = -0.68 - b * 0.7;
    armR.shoulder.rotation.z = 0.26 - b + lean * 0.05;
    armR.elbow.rotation.z = 0.68 + b * 0.7;
  }

  return { group, hitboxes: [], update };
}

// ---------------------------------------------------------------------------
// ACT 01: WHO I AM — 3 Video Monoliths + Subtle 3D Artwork Decorations
// ---------------------------------------------------------------------------
function makeCardLabelTexture(beat) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 180;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(7, 10, 15, 0.94)';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = beat.accent;
  ctx.fillRect(0, 0, c.width, 5);

  ctx.fillStyle = beat.accent;
  ctx.font = '700 24px Consolas, "JetBrains Mono", monospace';
  ctx.fillText(`${beat.num}  ·  ${beat.tag}`, 34, 52);

  ctx.fillStyle = '#F7F9FC';
  ctx.font = '800 54px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(beat.title, 34, 118);

  ctx.fillStyle = '#B8C6D8';
  ctx.font = '500 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(beat.subtitle, 34, 156);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWhoIAmScene() {
  const group = new THREE.Group();
  const beats = ACT_META[1].beats;
  const cards = [];
  const cardHitboxes = [];
  const managedVideos = [];
  const targets = [];

  const W = 1.62;
  const VH = 0.91; // 16:9 real video!
  const LH = 0.285; // clean exhibition plaque under video

  beats.forEach((beat, i) => {
    const cg = new THREE.Group();
    const mv = createManagedVideo(beat.video);
    managedVideos.push(mv);

    // Fallback poster texture while MP4 buffers
    const posterTex = new THREE.TextureLoader().load(beat.poster);
    posterTex.colorSpace = THREE.SRGBColorSpace;

    const screenMat = new THREE.MeshBasicMaterial({ map: posterTex });
    mv.video.addEventListener('loadeddata', () => {
      screenMat.map = mv.tex;
      screenMat.needsUpdate = true;
    });

    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, VH), screenMat);
    screenMesh.position.y = LH * 0.5;
    screenMesh.userData = { isAct1Card: true, cardIdx: i };
    cg.add(screenMesh);
    cardHitboxes.push(screenMesh);

    // Dark backing slab so side/back looks architectural in VR
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, VH + LH + 0.04, 0.036), FE_MAT.dark);
    slab.position.z = -0.022;
    cg.add(slab);

    // Exhibition title plaque beneath video
    const labelMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(W, LH),
      new THREE.MeshBasicMaterial({ map: makeCardLabelTexture(beat) })
    );
    labelMesh.position.y = -VH * 0.5;
    labelMesh.userData = { isAct1Card: true, cardIdx: i };
    cg.add(labelMesh);
    cardHitboxes.push(labelMesh);

    // Luminous champagne/accent border
    const borderMat = new THREE.LineBasicMaterial({ color: new THREE.Color(beat.accent), transparent: true, opacity: 0.45 });
    const border = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(W + 0.055, VH + LH + 0.055, 0.04)),
      borderMat
    );
    border.position.z = -0.015;
    cg.add(border);

    cg.userData = { cardIdx: i, borderMat, baseColor: new THREE.Color(beat.accent) };
    group.add(cg);
    cards.push(cg);
    targets.push({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1.0 });
  });

  // --- SUBTLE 3D ARTWORK DECORATIONS AROUND THE WHO-I-AM STAGE ---
  // 1. Swarm Decoration: 110 restrained silver-pearl kinetic darts orbiting behind/left
  const SWARM_N = 110;
  const dartGeo = new THREE.ConeGeometry(0.011, 0.085, 4);
  dartGeo.rotateX(Math.PI / 2);
  const dartMat = new THREE.MeshBasicMaterial({ color: 0x9bd8f7, transparent: true, opacity: 0.52 });
  const swarmDecor = new THREE.InstancedMesh(dartGeo, dartMat, SWARM_N);
  const swarmSeeds = [];
  for (let i = 0; i < SWARM_N; i++) {
    swarmSeeds.push({
      r: 1.55 + Math.random() * 1.15,
      angle: Math.random() * Math.PI * 2,
      speed: 0.14 + Math.random() * 0.16,
      yOff: (Math.random() - 0.5) * 1.25,
      phase: Math.random() * Math.PI * 2,
    });
  }
  group.add(swarmDecor);

  // 2. Sarāb Mirage Decoration: 3 floating warm champagne refraction rings behind center
  const mirageGroup = new THREE.Group();
  mirageGroup.position.set(0, 1.66, -2.55);
  const mirageRings = [];
  [1.15, 1.48, 1.85].forEach((rad, i) => {
    const rm = new THREE.Mesh(
      new THREE.TorusGeometry(rad, 0.005, 8, 96),
      new THREE.MeshBasicMaterial({ color: i === 1 ? 0xe2d4b7 : 0x5ec4f0, transparent: true, opacity: 0.20 - i * 0.04 })
    );
    mirageGroup.add(rm);
    mirageRings.push(rm);
  });
  group.add(mirageGroup);

  const dummy = new THREE.Object3D();
  const nextP = new THREE.Vector3();

  function setFocus(focusIdx) {
    for (let i = 0; i < cards.length; i++) {
      if (i === focusIdx) {
        targets[i].p.set(0, 1.66, -1.26);
        targets[i].q.set(0, 0, 0, 1);
        targets[i].s = 1.22;
      } else {
        const rel = i < focusIdx ? -1 : 1;
        const dist = Math.abs(i - focusIdx);
        targets[i].p.set(rel * (1.88 + (dist - 1) * 0.65), 1.60, -2.28 - (dist - 1) * 0.35);
        targets[i].q.setFromEuler(new THREE.Euler(0, -rel * 0.36, 0));
        targets[i].s = 0.72;
      }
    }
  }
  setFocus(0);

  function setPlayback(active) {
    for (const mv of managedVideos) {
      if (active) {
        mv.video.muted = true;
        mv.video.play().catch(() => {});
      } else {
        mv.video.pause();
      }
    }
  }

  function update(dt, nowSec, { focusIdx = 0 }) {
    setFocus(focusIdx);
    const k = 1 - Math.exp(-8.5 * dt);
    for (let i = 0; i < cards.length; i++) {
      cards[i].position.lerp(targets[i].p, k);
      cards[i].quaternion.slerp(targets[i].q, k);
      cards[i].scale.setScalar(THREE.MathUtils.lerp(cards[i].scale.x, targets[i].s, k));
      cards[i].userData.borderMat.opacity = i === focusIdx ? 0.92 : 0.32;
    }

    // Animate restrained Swarm halo decoration
    for (let i = 0; i < SWARM_N; i++) {
      const s = swarmSeeds[i];
      const a = s.angle + nowSec * s.speed;
      const x = Math.cos(a) * s.r;
      const z = -1.75 + Math.sin(a) * s.r * 0.55;
      const y = 1.68 + s.yOff + Math.sin(nowSec * 0.9 + s.phase) * 0.12;
      dummy.position.set(x, y, z);
      nextP.set(Math.cos(a + 0.08) * s.r, y + Math.cos(nowSec * 0.9 + s.phase) * 0.02, -1.75 + Math.sin(a + 0.08) * s.r * 0.55);
      dummy.lookAt(nextP);
      dummy.updateMatrix();
      swarmDecor.setMatrixAt(i, dummy.matrix);
    }
    swarmDecor.instanceMatrix.needsUpdate = true;

    // Subtle Sarāb mirage ring breathing
    mirageRings.forEach((rm, i) => {
      rm.rotation.x = Math.sin(nowSec * (0.28 + i * 0.1)) * 0.22;
      rm.rotation.y = Math.cos(nowSec * (0.22 + i * 0.08)) * 0.28;
    });
  }

  return { group, cards, hitboxes: cardHitboxes, setPlayback, update };
}

// ---------------------------------------------------------------------------
// ACT 02: SESSION OBJECTIVES — 3 Interactive Pillars + Parallax Lines + Live Votes
// ---------------------------------------------------------------------------
function drawPillarCanvas(canvas, pillar, votes = 0, focused = false) {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, focused ? '#131D2B' : '#0B1018');
  g.addColorStop(1, '#070A0F');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Top color accent bar
  ctx.fillStyle = pillar.accent;
  ctx.fillRect(0, 0, W, 10);

  // Monumental Number
  ctx.fillStyle = pillar.accent;
  ctx.font = '700 44px Consolas, "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(pillar.num, 48, 88);

  // Tag pill top-right
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(W - 230, 44, 186, 52);
  ctx.strokeStyle = pillar.accent;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(W - 230, 44, 186, 52);
  ctx.fillStyle = pillar.accent;
  ctx.font = '700 24px Consolas, "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(pillar.tag, W - 137, 79);

  // Monumental Title (ultra-legible even side-by-side on 13" laptop!)
  ctx.textAlign = 'left';
  ctx.fillStyle = '#F7F9FC';
  ctx.font = '800 62px "Segoe UI", system-ui, sans-serif';
  const words = pillar.title.split(' ');
  let y = 212;
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > W - 96 && line) {
      ctx.fillText(line, 48, y);
      line = w;
      y += 72;
    } else line = test;
  }
  if (line) ctx.fillText(line, 48, y);

  // Subtitle
  ctx.fillStyle = '#C2D0E0';
  ctx.font = '500 32px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(pillar.subtitle, 48, y + 66);

  // Divider line
  ctx.fillStyle = 'rgba(220, 232, 248, 0.16)';
  ctx.fillRect(48, H - 156, W - 96, 2);

  // Live Class Thermometer / Signal Bar
  ctx.fillStyle = votes > 0 ? pillar.accent : '#8A9BB0';
  ctx.font = '700 28px Consolas, "JetBrains Mono", monospace';
  ctx.fillText(votes > 0 ? `${votes} CLASS SIGNAL${votes === 1 ? '' : 'S'}` : 'CLICK TO SIGNAL INTEREST', 48, H - 96);

  // Thermometer meter track
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(48, H - 64, W - 96, 18);
  if (votes > 0) {
    ctx.fillStyle = pillar.accent;
    const fillW = Math.min(1, votes / 8) * (W - 96);
    ctx.fillRect(48, H - 64, fillW, 18);
  }

  // Border
  ctx.strokeStyle = focused ? pillar.accent : 'rgba(195, 212, 232, 0.22)';
  ctx.lineWidth = focused ? 6 : 3;
  ctx.strokeRect(3, 3, W - 6, H - 6);
}

export function createObjectivesScene() {
  const group = new THREE.Group();
  const pillarsData = ACT_META[2].pillars;
  const pillarObjs = [];
  const hitboxes = [];
  const votes = [0, 0, 0];

  const PW = 1.12;
  const PH = 1.18;

  pillarsData.forEach((p, i) => {
    const pg = new THREE.Group();
    const x = (i - 1) * 1.32;
    const z = i === 1 ? -1.42 : -1.26;
    pg.position.set(x, 1.66, z);
    pg.rotation.y = (1 - i) * 0.16;

    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 800;
    drawPillarCanvas(canvas, p, 0, false);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;

    const frontMat = new THREE.MeshBasicMaterial({ map: tex });
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(PW, PH, 0.045),
      [FE_MAT.dark, FE_MAT.dark, FE_MAT.dark, FE_MAT.dark, frontMat, FE_MAT.dark]
    );
    slab.userData = { isObjectivePillar: true, pillarIdx: i };
    pg.add(slab);
    hitboxes.push(slab);

    const borderMat = new THREE.LineBasicMaterial({ color: new THREE.Color(p.accent), transparent: true, opacity: 0.45 });
    const border = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(PW + 0.024, PH + 0.024, 0.055)),
      borderMat
    );
    pg.add(border);

    group.add(pg);
    pillarObjs.push({ group: pg, canvas, tex, borderMat, basePos: pg.position.clone(), baseYaw: pg.rotation.y });
  });

  // 3D Decoration: Fora de Eixo Discontinuous Parallax Light Lines ("A imagem que organiza a peça")
  const parallaxGroup = new THREE.Group();
  const lineLayers = [];
  [-1.95, -2.35, -2.75].forEach((zDepth, li) => {
    const lg = new THREE.Group();
    lg.position.set(0, 1.65, zDepth);
    const mat = new THREE.MeshBasicMaterial({
      color: li === 1 ? 0xe2d4b7 : 0x5ec4f0,
      transparent: true,
      opacity: 0.32 - li * 0.06,
    });
    for (let s = 0; s < 9; s++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42 + (s % 3) * 0.18, 0.008, 0.008), mat);
      bar.position.set(((s - 4) * 0.52) + li * 0.08, ((s % 3) - 1) * 0.48, 0);
      lg.add(bar);
    }
    parallaxGroup.add(lg);
    lineLayers.push(lg);
  });
  group.add(parallaxGroup);

  let currentFocus = -1;

  function redrawPillar(i) {
    drawPillarCanvas(pillarObjs[i].canvas, pillarsData[i], votes[i], currentFocus === i);
    pillarObjs[i].tex.needsUpdate = true;
  }

  function addVote(idx) {
    if (idx < 0 || idx >= votes.length) return;
    votes[idx]++;
    redrawPillar(idx);
  }

  function resetVotes() {
    for (let i = 0; i < votes.length; i++) {
      votes[i] = 0;
      redrawPillar(i);
    }
  }

  function setVotesArray(arr) {
    if (!Array.isArray(arr)) return;
    for (let i = 0; i < votes.length; i++) {
      const next = Number(arr[i] || 0);
      if (next !== votes[i]) {
        votes[i] = next;
        redrawPillar(i);
      }
    }
  }

  function update(dt, nowSec, { focusIdx = -1, headX = 0 }) {
    if (focusIdx !== currentFocus) {
      currentFocus = focusIdx;
      for (let i = 0; i < pillarObjs.length; i++) redrawPillar(i);
    }

    const k = 1 - Math.exp(-8 * dt);
    for (let i = 0; i < pillarObjs.length; i++) {
      const po = pillarObjs[i];
      const isF = focusIdx === i;
      const targetZ = isF ? -0.96 : po.basePos.z;
      const targetS = isF ? 1.14 : (focusIdx >= 0 ? 0.92 : 1.0);
      const targetX = isF ? po.basePos.x * 0.85 : po.basePos.x;
      po.group.position.x = THREE.MathUtils.lerp(po.group.position.x, targetX, k);
      po.group.position.z = THREE.MathUtils.lerp(po.group.position.z, targetZ, k);
      po.group.scale.setScalar(THREE.MathUtils.lerp(po.group.scale.x, targetS, k));
      po.borderMat.opacity = isF ? 1.0 : (votes[i] > 0 ? 0.72 : 0.42);
    }

    // Parallax fold motion behind pillars
    lineLayers.forEach((lg, li) => {
      lg.position.x = Math.sin(nowSec * 0.45 + li * 0.8) * 0.14 + headX * (li - 1) * 0.18;
    });
  }

  return { group, hitboxes, votes, addVote, resetVotes, setVotesArray, update };
}

// ---------------------------------------------------------------------------
// ACT 03: THE WORK — Monumental Fora de Eixo Live Video + Articulated 3D Arms
// ---------------------------------------------------------------------------
export function createWorkShowcaseScene() {
  const group = new THREE.Group();
  const clips = ACT_META[3].clips;
  const managedClips = clips.map((c) => createManagedVideo(c.url));
  const posterTextures = clips.map((c) => {
    const t = new THREE.TextureLoader().load(c.poster);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });

  // Monumental 16:9 Cinema Frame (fills ~68% of a 13" laptop cleanly above Editorial Card!)
  const SW = 2.48;
  const SH = 1.395;
  const screenGroup = new THREE.Group();
  screenGroup.position.set(0, 1.66, -1.28);
  group.add(screenGroup);

  const screenMat = new THREE.MeshBasicMaterial({ map: posterTextures[0] });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), screenMat);
  screenMesh.userData = { isWorkScreen: true };
  screenGroup.add(screenMesh);

  // Machined Fora de Eixo aluminum/carbon frame + traction top/bottom rails
  const frameBack = new THREE.Mesh(new THREE.BoxGeometry(SW + 0.08, SH + 0.08, 0.045), FE_MAT.dark);
  frameBack.position.z = -0.026;
  const railTop = new THREE.Mesh(new THREE.BoxGeometry(SW + 0.18, 0.032, 0.065), FE_MAT.steel);
  railTop.position.set(0, SH * 0.5 + 0.045, -0.01);
  const railBot = railTop.clone();
  railBot.position.y = -(SH * 0.5 + 0.045);
  const frameEdge = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(SW + 0.095, SH + 0.095, 0.055)),
    new THREE.LineBasicMaterial({ color: 0xe2d4b7, transparent: true, opacity: 0.55 })
  );
  frameEdge.position.z = -0.01;
  screenGroup.add(frameBack, railTop, railBot, frameEdge);

  // 3D ARTWORK DECORATION #1: Two Articulated Fora de Eixo Robotic Arms physically gripping the screen!
  const armL = createForaDeEixoArm(-1);
  armL.root.position.set(-1.92, 0.34, -1.44);
  armL.root.rotation.y = 0.24;
  const armR = createForaDeEixoArm(1);
  armR.root.position.set(1.92, 0.34, -1.44);
  armR.root.rotation.y = -0.24;
  group.add(armL.root, armR.root);

  // 3D ARTWORK DECORATION #2: Silver Eclipse Halo + Crimson Core pulsing behind the cinema frame
  const eclipseBack = new THREE.Mesh(
    new THREE.RingGeometry(1.18, 1.22, 96),
    new THREE.MeshBasicMaterial({ color: 0xdbe8f5, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
  );
  eclipseBack.position.set(0, 1.66, -1.96);
  group.add(eclipseBack);

  // 3D ARTWORK DECORATION #3: Subtle Translucent Cellular Membrane Wings flanking left & right
  const wingGeoL = new THREE.PlaneGeometry(0.95, 1.50, 14, 20);
  const wingBaseL = new Float32Array(wingGeoL.attributes.position.array);
  const wingMat = new THREE.MeshBasicMaterial({
    color: 0x5ec4f0,
    wireframe: true,
    transparent: true,
    opacity: 0.16,
  });
  const wingL = new THREE.Mesh(wingGeoL, wingMat);
  wingL.position.set(-1.95, 1.66, -1.75);
  wingL.rotation.y = 0.42;

  const wingGeoR = new THREE.PlaneGeometry(0.95, 1.50, 14, 20);
  const wingBaseR = new Float32Array(wingGeoR.attributes.position.array);
  const wingR = new THREE.Mesh(wingGeoR, wingMat);
  wingR.position.set(1.95, 1.66, -1.75);
  wingR.rotation.y = -0.42;
  group.add(wingL, wingR);

  let activeClipIdx = 0;
  let isPlaying = true;
  let soundEnabled = false;

  managedClips.forEach((mc, idx) => {
    mc.video.addEventListener('loadeddata', () => {
      if (idx === activeClipIdx) {
        screenMat.map = mc.tex;
        screenMat.needsUpdate = true;
      }
    });
  });

  function applyMediaState({ active = false, clipIdx = 0, playing = true, seekTime = null }) {
    activeClipIdx = clipIdx % managedClips.length;
    isPlaying = playing;

    managedClips.forEach((mc, idx) => {
      if (active && idx === activeClipIdx) {
        mc.video.muted = !soundEnabled;
        if (mc.video.readyState >= 2) {
          screenMat.map = mc.tex;
          screenMat.needsUpdate = true;
        } else {
          screenMat.map = posterTextures[idx];
          screenMat.needsUpdate = true;
        }
        if (typeof seekTime === 'number' && !Number.isNaN(seekTime) && mc.video.readyState >= 1) {
          if (Math.abs(mc.video.currentTime - seekTime) > 1.1) {
            try { mc.video.currentTime = seekTime; } catch {}
          }
        }
        if (playing) {
          mc.video.play().catch(() => {
            // If browser blocks unmuted autoplay, fallback gracefully to muted play
            mc.video.muted = true;
            soundEnabled = false;
            mc.video.play().catch(() => {});
          });
        } else {
          mc.video.pause();
        }
      } else {
        mc.video.pause();
      }
    });
  }

  function setSound(on) {
    soundEnabled = Boolean(on);
    const activeVid = managedClips[activeClipIdx]?.video;
    if (activeVid) {
      activeVid.muted = !soundEnabled;
      if (isPlaying) activeVid.play().catch(() => {});
    }
    return soundEnabled;
  }

  function getCurrentTime() {
    return managedClips[activeClipIdx]?.video?.currentTime || 0;
  }

  function update(dt, nowSec, { headX = 0 }) {
    const sway = Math.sin(nowSec * 0.65) * 0.032 + THREE.MathUtils.clamp(headX, -0.6, 0.6) * 0.06;
    screenGroup.rotation.y = THREE.MathUtils.lerp(screenGroup.rotation.y, -sway * 0.6, 1 - Math.exp(-3 * dt));

    // Articulated Fora de Eixo arms flexing smoothly in sync with the screen
    armL.shoulder.rotation.z = -0.34 + sway * 0.7;
    armL.elbow.rotation.z = -0.58 - sway * 0.5;
    armL.wrist.rotation.z = 0.92;
    armR.shoulder.rotation.z = 0.34 + sway * 0.7;
    armR.elbow.rotation.z = 0.58 - sway * 0.5;
    armR.wrist.rotation.z = -0.92;

    eclipseBack.rotation.z += dt * 0.05;

    // Gentle wave breathing across flanking translucent cellular wings
    const pL = wingGeoL.attributes.position.array;
    const pR = wingGeoR.attributes.position.array;
    for (let i = 0; i < pL.length; i += 3) {
      pL[i + 2] = wingBaseL[i + 2] + Math.sin(wingBaseL[i + 1] * 3.1 - nowSec * 1.4) * 0.08;
      pR[i + 2] = wingBaseR[i + 2] + Math.sin(wingBaseR[i + 1] * 3.1 - nowSec * 1.4 + 0.7) * 0.08;
    }
    wingGeoL.attributes.position.needsUpdate = true;
    wingGeoR.attributes.position.needsUpdate = true;
  }

  return {
    group,
    screenGroup,
    hitboxes: [screenMesh],
    applyMediaState,
    setSound,
    isSoundOn: () => soundEnabled,
    getCurrentTime,
    update,
  };
}
