// Opening Sequence for "Making Before Knowing" — Avans / St. Joost Masterclass
// Faithful 3D sculptural elements derived directly from João Azevedo's real artworks:
// - Fora de Eixo: Overhead articulated robotic arms (exact materials & silhouettes from stage.cpp:
//   enamel, frost, carbon, basalt, anodized, alloy, brass + glowing amber-orange ember slits/rings,
//   under-slung roller magazine bay, 4-finger radial gripper & 2-bone IK), veined cellular translucent
//   membranes + folded ruby nucleus (Sombra-membranas.mp4), crimson-rimmed eclipse constellation.
// - Swarm: Flocking 3D white computer cursor arrows over deep crimson vector grid & corridor frames.
// - Sarāb: Monochrome concentric radial petal-iris lattice dome & subtle sage-green starlight.

import * as THREE from 'three';

// Exact Fora de Eixo material palette from c:\DEV\Robots\src\stage.cpp (lines 450-452)
const FE = {
  enamel:   new THREE.MeshStandardMaterial({ color: 0xb8c9d4, roughness: 0.30, metalness: 0.28 }),
  frost:    new THREE.MeshStandardMaterial({ color: 0xdee9ed, roughness: 0.24, metalness: 0.22 }),
  basalt:   new THREE.MeshStandardMaterial({ color: 0x222930, roughness: 0.56, metalness: 0.42 }),
  anodized: new THREE.MeshStandardMaterial({ color: 0x2c323a, roughness: 0.38, metalness: 0.64 }),
  carbon:   new THREE.MeshStandardMaterial({ color: 0x0d0f12, roughness: 0.52, metalness: 0.35 }),
  alloy:    new THREE.MeshStandardMaterial({ color: 0x6b747a, roughness: 0.26, metalness: 0.82 }),
  brass:    new THREE.MeshStandardMaterial({ color: 0x914a20, roughness: 0.32, metalness: 0.78 }),
  ember:    new THREE.MeshBasicMaterial({ color: 0xff6b1c }),
  emberSoft:new THREE.MeshBasicMaterial({ color: 0xff8b2e, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
};

const FONT_SANS = '"Schibsted Grotesk", system-ui, -apple-system, sans-serif';
const FONT_MONO = '"IBM Plex Mono", Consolas, monospace';

export const ACT_META = [
  {
    id: 'threshold',
    shortLabel: '00 · OPEN',
    kicker: 'AVANS / ST. JOOST · VISUAL ARTS AND POST-CONTEMPORARY PRACTICE',
    headline: 'Welcome to the live WebXR stage.',
    body: 'Open this room on your laptop while everyone settles. Click around the eclipse to mark yourself ready.',
    camPos: [0.0, 1.62, 2.55],
    camLook: [0.0, 1.46, -1.40],
    pingChips: ['Ready', 'Hello', 'Curious', 'Question'],
  },
  {
    id: 'whoami',
    shortLabel: '01 · WHO I AM',
    kicker: '01 · INTRODUCTION · JOÃO AZEVEDO',
    headline: 'I teach at ESMAD in Porto and build interactive virtual spaces.',
    body: 'I study causal opacity in my PhD at UBI and direct AI coding agents in my studio.',
    camPos: [0.0, 1.62, 2.15],
    camLook: [0.0, 1.48, -1.30],
    pingChips: ['Look here', 'Practice', 'Research', 'Question'],
    beats: [
      {
        num: '01',
        tag: 'PRACTICE',
        title: 'ESMAD · PORTO',
        subtitle: 'Swarm (2024) · Interactive VR',
        headline: 'I teach at ESMAD in Porto and build interactive virtual spaces.',
        body: 'I built Prismatic Lumen, Silent Orbit, Swarm, Sarāb, and Fora de Eixo. You see Swarm on screen: white cursors flocking across a red grid as you move.',
        video: './assets/video_swarm.mp4',
        poster: './assets/lin_swarm.jpg',
        accent: '#D62839',
      },
      {
        num: '02',
        tag: 'PHD RESEARCH',
        title: 'UBI · MEDIA ARTS',
        subtitle: 'Sarāb (2025) · Causal Opacity',
        headline: 'In my PhD at UBI, I study why a virtual room feels alive.',
        body: 'Give a visitor instant 1:1 control and they feel a tool. Cut the link and they spot a bug. Keep a coherent rule hidden and they suspect a mind inside the room.',
        video: './assets/video_sarab.mp4',
        poster: './assets/closing_hero.jpg',
        accent: '#E2D4B7',
      },
      {
        num: '03',
        tag: 'STUDIO PARADOX',
        title: 'FORA DE EIXO',
        subtitle: 'Working With Opaque Agents',
        headline: 'I build these spaces by directing AI coding agents I cannot see inside.',
        body: 'I hit the same problem in my PhD and in my studio. You try to hold authorship while working beside an opaque machine.',
        video: './assets/video_fora_montagem.mp4',
        poster: './assets/fe_robots.jpg',
        accent: '#FF7A28',
      },
    ],
  },
  {
    id: 'objectives',
    shortLabel: '02 · OBJECTIVES',
    kicker: '02 · SESSION OBJECTIVES · LIVE ROOM POLL',
    headline: 'Pick the goal you want to focus on today.',
    body: 'Click one of the three pillars to drop a marker. I pace the session around the pillars you choose.',
    camPos: [0.0, 1.62, 2.48],
    camLook: [0.0, 1.44, -1.25],
    pingChips: ['My focus', 'Curious', 'Skeptical', 'Question'],
    pillars: [
      {
        num: '01',
        tag: 'SITUATE',
        title: 'STATE OF THE ART',
        subtitle: 'Coding Agents in 2026',
        headline: '01 · Map where AI development stands in 2026.',
        body: 'Coding agents read files, compile builds, and test live scenes. We compare tools you use during production against live models inside an exhibition.',
        accent: '#5EC4F0',
      },
      {
        num: '02',
        tag: 'DIRECT',
        title: 'THE METHOD',
        subtitle: 'Body, Subtraction, Saves',
        headline: '02 · Test a concrete method for directing AI agents.',
        body: 'Unchecked AI models repeat safe clichés. You counter them by testing in the body and cutting excess.',
        accent: '#E2D4B7',
      },
      {
        num: '03',
        tag: 'TRANSFER',
        title: 'YOUR STUDIO',
        subtitle: 'Photo, Sound, Film, Archive',
        headline: '03 · Bring these moves into your own medium.',
        body: 'You can build custom tools for photo sequencing or sound playback without knowing C++. We examine authorship limits and platform lock-in.',
        accent: '#D95B74',
      },
    ],
  },
  {
    id: 'work',
    shortLabel: '03 · FORA DE EIXO',
    kicker: '03 · THE WORK · FORA DE EIXO (2026)',
    headline: 'Fora de Eixo: five robotic arms unfold screens around an eclipse.',
    body: 'I built this 9-minute PC VR piece in C++20, Direct3D 11, and OpenXR as a solo artist. I directed AI coding agents across 17 saved iterations.',
    camPos: [0.0, 1.66, 2.46],
    camLook: [0.0, 1.54, -1.25],
    pingChips: ['Look here', 'Feels alive', 'Mechanism', 'Tension'],
    clips: [
      {
        tag: 'MONTAGE',
        name: 'Sequence I · Assembly',
        url: './assets/video_fora_montagem.mp4',
        poster: './assets/fe_robots.jpg',
        headline: 'Fora de Eixo: five robotic arms unfold screens around an eclipse.',
        body: 'I built this 9-minute PC VR piece in C++20, Direct3D 11, and OpenXR as a solo artist. I directed AI coding agents across 17 saved iterations.',
      },
      {
        tag: 'CLIMAX',
        name: 'Sequence II · Membranes',
        url: './assets/video_fora_climax.mp4',
        poster: './assets/fe_climax.jpg',
        headline: 'Fora de Eixo: two translucent skins react to your body with delay.',
        body: 'I wrote soft-body inertia in Rust and Rapier 3D so waves cross from one skin to the next. Click the screen to mark a moment that catches your eye.',
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Managed Web VideoTexture Helper
// ---------------------------------------------------------------------------
export function createManagedVideo(srcUrl) {
  const video = document.createElement('video');
  video.loop = true;
  video.muted = true;
  video.playsInline = true;
  video.crossOrigin = 'anonymous';
  video.preload = 'none';
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');

  let loaded = false;
  function ensureLoaded() {
    if (loaded) return;
    loaded = true;
    video.src = srcUrl;
    video.preload = 'auto';
    video.load();
  }

  const tex = new THREE.VideoTexture(video);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;

  return { video, tex, ensureLoaded };
}

// ---------------------------------------------------------------------------
// 1. FAITHFUL FORA DE EIXO OVERHEAD ROBOTIC ARM (from stage.cpp + arm-ref.png)
//    - Hangs downward from ceiling rigging into the mist (never floor-mounted!)
//    - Layered enamel + frost + carbon clamshell forearm & upright pauldron
//    - Paired glowing ember elbow bearings + single glowing ember wrist ring
//    - Under-slung longitudinal roller magazine housing with glowing ember latches
//    - 4-finger radial gripper with brass pin caps + glowing ember spindle collar
// ---------------------------------------------------------------------------
function makeBearing(radius, halfWidth, paired = false) {
  const g = new THREE.Group();
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, halfWidth * 2, 24), FE.carbon);
  drum.rotation.x = Math.PI / 2;
  g.add(drum);

  for (const side of [-1, 1]) {
    const z = side * halfWidth;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.98, radius * 0.09, 10, 28), FE.anodized);
    halo.position.z = z;
    g.add(halo);

    const sockets = paired ? 2 : 1;
    for (let i = 0; i < sockets; i++) {
      const r = radius * (paired ? 0.37 : 0.60);
      const xOff = paired ? (i === 0 ? -radius * 0.42 : radius * 0.42) : 0;
      const capZ = z + side * 0.012;

      const alloyRing = new THREE.Mesh(new THREE.RingGeometry(r * 0.68, r * 0.92, 24), FE.alloy);
      alloyRing.material = FE.alloy;
      const outerC = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.012, 20), FE.alloy);
      outerC.rotation.x = Math.PI / 2;
      outerC.position.set(xOff, 0, capZ);

      const brassC = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.66, r * 0.66, 0.016, 20), FE.brass);
      brassC.rotation.x = Math.PI / 2;
      brassC.position.set(xOff, 0, capZ + side * 0.002);

      // Signature glowing amber-orange ember bearing ring (tambor.png / arm-ref.png!)
      const emberRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.50, r * 0.075, 8, 24), FE.ember);
      emberRing.position.set(xOff, 0, capZ + side * 0.009);

      const coreC = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.38, r * 0.38, 0.020, 16), FE.basalt);
      coreC.rotation.x = Math.PI / 2;
      coreC.position.set(xOff, 0, capZ + side * 0.005);

      g.add(outerC, brassC, emberRing, coreC);
    }
  }
  return g;
}

function createFaithfulForaArm(scale = 0.54) {
  const root = new THREE.Group();
  const L1 = 1.68 * scale; // exact stage.cpp ratio (1.68 : 1.58)
  const L2 = 1.58 * scale;

  // Overhead gantry hanger disappearing into ceiling darkness
  const hanger = new THREE.Group();
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.14 * scale, 1.8 * scale, 18), FE.carbon);
  mast.position.y = 0.9 * scale;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.19 * scale, 0.19 * scale, 0.16 * scale, 18), FE.anodized);
  collar.position.y = 0.22 * scale;
  hanger.add(mast, collar);
  root.add(hanger);

  // ---- UPPER ARM (shoulder -> elbow, local +X along link) ----
  const upperGroup = new THREE.Group();
  const shoulderBearing = makeBearing(0.17 * scale, 0.16 * scale, false);
  upperGroup.add(shoulderBearing);

  // Carbon structural backbone + anodized pauldron + pale enamel cover plate
  const uSpar = new THREE.Mesh(new THREE.BoxGeometry(L1 * 1.02, 0.30 * scale, 0.25 * scale), FE.carbon);
  uSpar.position.set(L1 * 0.5, 0, 0);
  const uPauldron = new THREE.Mesh(new THREE.BoxGeometry(L1 * 0.78, 0.38 * scale, 0.32 * scale), FE.anodized);
  uPauldron.position.set(L1 * 0.44, -0.03 * scale, 0);
  const uEnamel = new THREE.Mesh(new THREE.BoxGeometry(L1 * 0.56, 0.16 * scale, 0.24 * scale), FE.enamel);
  uEnamel.position.set(L1 * 0.62, 0.13 * scale, 0);
  upperGroup.add(uSpar, uPauldron, uEnamel);

  // Glowing ember sockets along upper arm flank
  for (const s of [-1, 1]) {
    const emb = new THREE.Mesh(new THREE.BoxGeometry(0.11 * scale, 0.035 * scale, 0.012 * scale), FE.ember);
    emb.position.set(L1 * 0.68, 0.02 * scale, s * 0.165 * scale);
    upperGroup.add(emb);
  }
  root.add(upperGroup);

  // ---- FOREARM (elbow -> wrist, local +X along link) ----
  const foreGroup = new THREE.Group();
  const elbowBearing = makeBearing(0.145 * scale, 0.165 * scale, true); // Paired ember rings!
  foreGroup.add(elbowBearing);

  // Sculpted clamshell vambrace (frost/enamel sculpted armor on TOP, dark roller magazine UNDERNEATH — exact tambor.png!)
  const fSpar = new THREE.Mesh(new THREE.BoxGeometry(L2 * 1.04, 0.26 * scale, 0.24 * scale), FE.carbon);
  fSpar.position.set(L2 * 0.5, 0, 0);
  const fVambrace = new THREE.Mesh(new THREE.BoxGeometry(L2 * 0.68, 0.31 * scale, 0.30 * scale), FE.enamel);
  fVambrace.position.set(L2 * 0.32, -0.025 * scale, 0);
  const fDeck = new THREE.Mesh(new THREE.BoxGeometry(L2 * 0.66, 0.16 * scale, 0.31 * scale), FE.frost);
  fDeck.position.set(L2 * 0.31, -0.14 * scale, 0);
  const fCuffCarbon = new THREE.Mesh(new THREE.BoxGeometry(L2 * 0.42, 0.26 * scale, 0.24 * scale), FE.carbon);
  fCuffCarbon.position.set(L2 * 0.72, -0.04 * scale, 0);
  fCuffCarbon.rotation.z = 0.13;
  const fCuffEnamel = new THREE.Mesh(new THREE.BoxGeometry(L2 * 0.38, 0.23 * scale, 0.26 * scale), FE.enamel);
  fCuffEnamel.position.set(L2 * 0.74, -0.05 * scale, 0);
  fCuffEnamel.rotation.z = 0.13;
  const fCuffFrost = new THREE.Mesh(new THREE.BoxGeometry(L2 * 0.34, 0.12 * scale, 0.20 * scale), FE.frost);
  fCuffFrost.position.set(L2 * 0.75, -0.13 * scale, 0);
  fCuffFrost.rotation.z = 0.16;
  foreGroup.add(fSpar, fVambrace, fDeck, fCuffCarbon, fCuffEnamel, fCuffFrost);

  // Signature angled glowing amber-orange ember optical slit on both sides of the forearm cuff!
  for (const s of [-1, 1]) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.42 * scale, 0.05 * scale, 0.03 * scale), FE.carbon);
    vent.position.set(L2 * 0.26, 0.055 * scale, s * 0.155 * scale);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.11 * scale, 0.022 * scale, 0.015 * scale), FE.ember);
    slit.position.set(L2 * 0.72, -0.04 * scale, s * 0.138 * scale);
    slit.rotation.z = 0.22;
    const hotPin = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * scale, 0.014 * scale, 0.018 * scale, 10), FE.ember);
    hotPin.rotation.x = Math.PI / 2;
    hotPin.position.set(L2 * 0.48, 0.04 * scale, s * 0.156 * scale);
    foreGroup.add(vent, slit, hotPin);
  }

  // Under-slung longitudinal roller MAGAZINE bay tucked underneath the forearm (exact tambor.png!)
  const mag = new THREE.Group();
  mag.position.set(L2 * 0.44, 0.29 * scale, 0);
  const magBody = new THREE.Mesh(new THREE.BoxGeometry(L2 * 0.94, 0.15 * scale, 0.22 * scale), FE.carbon);
  const magShell = new THREE.Mesh(new THREE.BoxGeometry(L2 * 0.90, 0.12 * scale, 0.24 * scale), FE.anodized);
  const magRailL = new THREE.Mesh(new THREE.BoxGeometry(L2 * 0.92, 0.026 * scale, 0.022 * scale), FE.alloy);
  magRailL.position.set(0, 0.01 * scale, 0.126 * scale);
  const magRailR = magRailL.clone();
  magRailR.position.z = -0.126 * scale;
  mag.add(magBody, magShell, magRailL, magRailR);

  // Twin glowing ember latch bars at both ends of the magazine bay
  for (const end of [-1, 1]) {
    for (const s of [-1, 1]) {
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.08 * scale, 0.018 * scale, 0.012 * scale), FE.ember);
      latch.position.set(end * L2 * 0.41, -0.03 * scale, s * 0.126 * scale);
      mag.add(latch);
    }
  }
  foreGroup.add(mag);
  root.add(foreGroup);

  // ---- WRIST BEARING + 4-FINGER RADIAL GRIPPER (exact arm-ref.png closeup!) ----
  const wristGroup = new THREE.Group();
  const wristBearing = makeBearing(0.11 * scale, 0.105 * scale, false);
  wristGroup.add(wristBearing);

  // Central anodized spindle + glowing ember wrist collar
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * scale, 0.055 * scale, 0.28 * scale, 18), FE.anodized);
  spindle.rotation.z = -Math.PI / 2;
  spindle.position.x = 0.14 * scale;
  const emberCollar = new THREE.Mesh(new THREE.TorusGeometry(0.082 * scale, 0.012 * scale, 10, 24), FE.ember);
  emberCollar.rotation.y = Math.PI / 2;
  emberCollar.position.x = 0.16 * scale;
  const toolHub = new THREE.Mesh(new THREE.CylinderGeometry(0.10 * scale, 0.09 * scale, 0.06 * scale, 20), FE.carbon);
  toolHub.rotation.z = -Math.PI / 2;
  toolHub.position.x = 0.28 * scale;
  const toolBrass = new THREE.Mesh(new THREE.CylinderGeometry(0.082 * scale, 0.082 * scale, 0.016 * scale, 20), FE.brass);
  toolBrass.rotation.z = -Math.PI / 2;
  toolBrass.position.x = 0.315 * scale;
  wristGroup.add(spindle, emberCollar, toolHub, toolBrass);

  // 4 articulated fingers (enamel base + frost mid + basalt tip + circular brass joint pins!)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const fg = new THREE.Group();
    fg.rotation.x = a;
    const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.15 * scale, 0.065 * scale, 0.075 * scale), FE.enamel);
    f1.position.set(0.10 * scale, 0.08 * scale, 0);
    f1.rotation.z = 0.22;
    const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.13 * scale, 0.052 * scale, 0.068 * scale), FE.frost);
    f2.position.set(0.22 * scale, 0.115 * scale, 0);
    f2.rotation.z = 0.12;
    const f3 = new THREE.Mesh(new THREE.BoxGeometry(0.08 * scale, 0.044 * scale, 0.058 * scale), FE.basalt);
    f3.position.set(0.32 * scale, 0.11 * scale, 0);
    f3.rotation.z = -0.22;

    // Signature brass-centered dark joint pins at each knuckle (arm-ref.png!)
    for (const [px, py] of [[0.18 * scale, 0.105 * scale], [0.29 * scale, 0.118 * scale]]) {
      const pinC = new THREE.Mesh(new THREE.CylinderGeometry(0.028 * scale, 0.028 * scale, 0.082 * scale, 14), FE.carbon);
      pinC.rotation.x = Math.PI / 2;
      pinC.position.set(px, py, 0);
      const pinB = new THREE.Mesh(new THREE.CylinderGeometry(0.015 * scale, 0.015 * scale, 0.088 * scale, 12), FE.brass);
      pinB.rotation.x = Math.PI / 2;
      pinB.position.set(px, py, 0);
      fg.add(pinC, pinB);
    }
    fg.add(f1, f2, f3);
    wristGroup.add(fg);
  }
  root.add(wristGroup);

  // Exact 2-bone IK solver ported from stage.cpp lines 398-404!
  const tmpAxis = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();
  const tmpElbow = new THREE.Vector3();
  const tmpUp = new THREE.Vector3();
  const tmpZ = new THREE.Vector3();
  const tmpMat = new THREE.Matrix4();

  function orientLink(obj, from, to, poleDir) {
    obj.position.copy(from);
    const xAxis = tmpAxis.subVectors(to, from).normalize();
    const zAxis = tmpZ.crossVectors(xAxis, poleDir).normalize();
    if (zAxis.lengthSq() < 0.001) zAxis.set(0, 0, 1);
    const yAxis = tmpUp.crossVectors(zAxis, xAxis).normalize();
    tmpMat.makeBasis(xAxis, yAxis, zAxis);
    obj.quaternion.setFromRotationMatrix(tmpMat);
  }

  function solvePose(shoulderPos, wristPos, poleDir, aimTarget) {
    hanger.position.copy(shoulderPos);

    const d = tmpAxis.subVectors(wristPos, shoulderPos);
    const maxReach = (L1 + L2) * 0.96;
    const dist = Math.min(Math.max(d.length(), 0.2), maxReach);
    const axis = d.clone().normalize();
    const pole = poleDir.clone().normalize();
    tmpTan.copy(pole).addScaledVector(axis, -pole.dot(axis)).normalize();
    const along = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist);
    const bend = Math.sqrt(Math.max(0.0001, L1 * L1 - along * along));
    tmpElbow.copy(shoulderPos).addScaledVector(axis, along).addScaledVector(tmpTan, bend);

    orientLink(upperGroup, shoulderPos, tmpElbow, tmpTan);
    orientLink(foreGroup, tmpElbow, wristPos, tmpTan);

    // Orient wrist gripper toward aimTarget (e.g. gripping the screen frame!)
    if (aimTarget) {
      orientLink(wristGroup, wristPos, aimTarget, new THREE.Vector3(0, 1, 0));
    } else {
      orientLink(wristGroup, wristPos, wristPos.clone().add(wristPos.clone().sub(tmpElbow)), tmpTan);
    }
  }

  return { root, solvePose };
}

// ---------------------------------------------------------------------------
// 2. FAITHFUL FORA DE EIXO VEINED CELLULAR MEMBRANE TEXTURE (ref_fe_membranas.png)
//    Silky smoky-silver translucent veil with organic branching cellular veins
//    (ZERO stiff wireframe grid triangles!)
// ---------------------------------------------------------------------------
function makeCellularVeinTexture() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');

  // Seed deterministic organic Voronoi cell centers
  const pts = [];
  let seed = 4217;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 42; i++) pts.push({ x: rnd() * S, y: rnd() * S });

  const img = ctx.createImageData(S, S);
  const data = img.data;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let d1 = 1e9, d2 = 1e9;
      for (let i = 0; i < pts.length; i++) {
        // Tileable distance
        let dx = Math.abs(x - pts[i].x); if (dx > S * 0.5) dx = S - dx;
        let dy = Math.abs(y - pts[i].y); if (dy > S * 0.5) dy = S - dy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < d1) { d2 = d1; d1 = dist; }
        else if (dist < d2) { d2 = dist; }
      }
      const edge = d2 - d1;
      // Sharp luminous delicate cellular vein where cells meet + soft translucent veil interior
      const vein = Math.exp(-edge * 0.24);
      const softHalo = Math.exp(-edge * 0.055) * 0.35;
      // Smooth radial fade hitting exact 0 alpha before rectangle boundaries (no flat cutoff!)
      const nx = (x / S - 0.5) * 2;
      const ny = (y / S - 0.5) * 2;
      const radial = Math.hypot(nx, ny);
      const edgeFade = radial >= 0.96 ? 0 : Math.pow(Math.max(0, 1 - radial / 0.96), 1.9);

      const lum = Math.min(1, vein * 0.92 + softHalo + 0.09);
      const idx = (y * S + x) * 4;
      data[idx]     = Math.round((155 + lum * 95));
      data[idx + 1] = Math.round((185 + lum * 68));
      data[idx + 2] = Math.round((210 + lum * 45));
      data[idx + 3] = Math.round(Math.min(255, (vein * 195 + softHalo * 90 + 22) * edgeFade));
    }
  }
  ctx.putImageData(img, 0, 0);

  // Add subtle micro-sparks suspended inside the radial silk envelope (never at rectangle corners)
  ctx.fillStyle = 'rgba(235, 246, 255, 0.72)';
  for (let i = 0; i < 90; i++) {
    const a = rnd() * Math.PI * 2;
    const rad = Math.sqrt(rnd()) * S * 0.42;
    const px = S * 0.5 + Math.cos(a) * rad;
    const py = S * 0.5 + Math.sin(a) * rad;
    ctx.beginPath();
    ctx.arc(px, py, 0.8 + rnd() * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------------------------------------------------------------------
// 3. FAITHFUL SWARM DECORATION (ref_swarm_1.png & ref_swarm_2.png)
//    - Real 3D white computer mouse cursor arrows swarming in space
//    - Deep crimson glowing floor vector-nodes & red perspective corridor portals
// ---------------------------------------------------------------------------
function createCursorArrowGeometry() {
  const s = new THREE.Shape();
  // Classic sharp pointer cursor silhouette oriented along +Y
  s.moveTo(0, 0.068);
  s.lineTo(-0.044, -0.048);
  s.lineTo(-0.011, -0.026);
  s.lineTo(-0.018, -0.066);
  s.lineTo(0.008, -0.066);
  s.lineTo(0.015, -0.024);
  s.lineTo(0.044, -0.026);
  s.closePath();
  const geo = new THREE.ShapeGeometry(s);
  geo.rotateX(Math.PI / 2); // point along +Z so lookAt aims the cursor tip!
  return geo;
}

function createSwarmDecoration() {
  const g = new THREE.Group();

  // Deep crimson perspective corridor portals (exact ref_swarm_2.png!)
  const portalMat = new THREE.LineBasicMaterial({ color: 0xc92232, transparent: true, opacity: 0.34 });
  const portalGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const z = -1.65 - i * 0.78;
    const w = 3.8 + i * 0.12;
    const h = 2.65;
    const pts = [
      new THREE.Vector3(-w / 2, 0.12, z), new THREE.Vector3(-w / 2, h, z),
      new THREE.Vector3(-w / 2, h, z),    new THREE.Vector3(w / 2, h, z),
      new THREE.Vector3(w / 2, h, z),     new THREE.Vector3(w / 2, 0.12, z),
    ];
    portalGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), portalMat));
  }
  // Crimson side perspective rails
  for (const sx of [-1.9, 1.9]) {
    portalGroup.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(sx, 1.35, -1.2), new THREE.Vector3(sx, 1.35, -5.8)]),
      portalMat
    ));
  }
  g.add(portalGroup);

  // Subtle crimson vector-node floor plane (exact ref_swarm_1.png red lines + circle anchors!)
  const floorC = document.createElement('canvas');
  floorC.width = 512; floorC.height = 512;
  const fctx = floorC.getContext('2d');
  fctx.clearRect(0, 0, 512, 512);
  fctx.strokeStyle = 'rgba(205, 22, 36, 0.42)';
  fctx.lineWidth = 2;
  for (let k = 0; k <= 512; k += 128) {
    fctx.beginPath(); fctx.moveTo(k, 0); fctx.lineTo(k, 512); fctx.stroke();
    fctx.beginPath(); fctx.moveTo(0, k); fctx.lineTo(512, k); fctx.stroke();
  }
  fctx.strokeStyle = 'rgba(235, 36, 48, 0.65)';
  fctx.lineWidth = 4;
  for (let gx = 64; gx < 512; gx += 128) {
    for (let gy = 64; gy < 512; gy += 128) {
      fctx.beginPath(); fctx.moveTo(gx - 32, gy); fctx.lineTo(gx + 18, gy); fctx.stroke();
      fctx.beginPath(); fctx.arc(gx + 24, gy, 7, 0, Math.PI * 2); fctx.stroke();
    }
  }
  const floorTex = new THREE.CanvasTexture(floorC);
  floorTex.wrapS = THREE.RepeatWrapping; floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(4, 4);
  const redFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(9.5, 9.5),
    new THREE.MeshBasicMaterial({ map: floorTex, transparent: true, opacity: 0.48, depthWrite: false })
  );
  redFloor.rotation.x = -Math.PI / 2;
  redFloor.position.set(0, 0.03, -2.2);
  g.add(redFloor);

  // 135 real white/pink computer cursor arrows swarming in 3D space (ref_swarm_1.png!)
  const COUNT = 135;
  const cursorGeo = createCursorArrowGeometry();
  const cursorMat = new THREE.MeshBasicMaterial({ color: 0xf4e8ea, side: THREE.DoubleSide, transparent: true, opacity: 0.88 });
  const inst = new THREE.InstancedMesh(cursorGeo, cursorMat, COUNT);
  const seeds = [];
  for (let i = 0; i < COUNT; i++) {
    seeds.push({
      r: 1.55 + Math.random() * 1.35,
      a: Math.random() * Math.PI * 2,
      sp: 0.22 + Math.random() * 0.28,
      y: 0.85 + Math.random() * 1.65,
      ph: Math.random() * Math.PI * 2,
      sc: 0.85 + Math.random() * 0.65,
    });
  }
  g.add(inst);

  const dummy = new THREE.Object3D();
  const ahead = new THREE.Vector3();

  let initialized = false;
  function update(nowSec, reducedMotion = false) {
    if (reducedMotion && initialized) return;
    initialized = true;
    const t = reducedMotion ? 0 : nowSec;
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i];
      const ang = s.a + t * s.sp;
      const x = Math.cos(ang) * s.r;
      // Always stay behind z = -1.78 so cursors frame behind the hero video card (-1.26)
      const z = -2.65 + Math.sin(ang) * Math.min(0.85, s.r * 0.34);
      const y = s.y + Math.sin(t * 1.2 + s.ph) * 0.14;
      dummy.position.set(x, y, z);
      ahead.set(
        Math.cos(ang + 0.12) * s.r,
        y + Math.cos(t * 1.2 + s.ph) * 0.03,
        -2.65 + Math.sin(ang + 0.12) * Math.min(0.85, s.r * 0.34)
      );
      dummy.lookAt(ahead);
      dummy.scale.setScalar(s.sc);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }

  return { group: g, update };
}

// ---------------------------------------------------------------------------
// 4. FAITHFUL SARĀB DECORATION (ref_sarab_1.png & ref_sarab_2.png)
//    - Iconic high-contrast monochrome radial cellular iris lattice dome
//    - Subtle bioluminescent sage-green firefly starlight suspended in space
// ---------------------------------------------------------------------------
function makeSarabLatticeTexture() {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  const cx = S / 2, cy = S / 2;

  // Concentric high-contrast monochrome iris rings at center (exact ref_sarab_2.png!)
  [54, 72, 92, 114, 126].forEach((r, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(245, 248, 250, 0.85)' : 'rgba(215, 224, 232, 0.45)';
    ctx.lineWidth = idx === 4 ? 4 : 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  });

  // 48 sweeping opposing curved cellular petal ribs radiating outward
  const RAYS = 48;
  for (let i = 0; i < RAYS; i++) {
    const a0 = (i / RAYS) * Math.PI * 2;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      for (let t = 0; t <= 1.001; t += 0.04) {
        const rad = 126 + t * 370;
        const ang = a0 + dir * Math.pow(t, 1.15) * 0.52;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      const grad = ctx.createRadialGradient(cx, cy, 126, cx, cy, 496);
      grad.addColorStop(0.0, 'rgba(248, 250, 252, 0.82)');
      grad.addColorStop(0.65, 'rgba(228, 234, 240, 0.48)');
      grad.addColorStop(1.0, 'rgba(200, 210, 220, 0.0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.0;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSarabDecoration() {
  const g = new THREE.Group();

  // Subtle curved monochrome optical-iris lattice behind the Sarāb screen (ref_sarab_2.png)
  const latticePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 4.8),
    new THREE.MeshBasicMaterial({
      map: makeSarabLatticeTexture(),
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  latticePlane.position.set(0, 1.72, -2.85);
  g.add(latticePlane);

  // Subtle sage-green bioluminescent firefly motes (ref_sarab_1.png!)
  const N = 110;
  const pts = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pts[i * 3]     = (Math.random() - 0.5) * 6.5;
    pts[i * 3 + 1] = 0.25 + Math.random() * 2.8;
    pts[i * 3 + 2] = -0.8 - Math.random() * 3.5;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const fireflies = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: 0xa4cf98, size: 0.028, transparent: true, opacity: 0.65 })
  );
  g.add(fireflies);

  function update(dt, nowSec, reducedMotion = false) {
    if (reducedMotion) return;
    latticePlane.rotation.z += dt * 0.035;
    latticePlane.scale.setScalar(1.0 + Math.sin(nowSec * 0.55) * 0.025);
    fireflies.rotation.y += dt * 0.02;
  }

  return { group: g, update };
}

// ---------------------------------------------------------------------------
// 5. FAITHFUL FORA DE EIXO CRIMSON ECLIPSE FIELD (ref_fe_eclipse.png)
// ---------------------------------------------------------------------------
function makeCrimsonEclipseDisc(radius) {
  const g = new THREE.Group();
  const blackCore = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 48),
    new THREE.MeshBasicMaterial({ color: 0x050204 })
  );
  // Crisp asymmetric crescent crimson corona (exact ref_fe_eclipse.png!)
  const rim = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.97, radius * 1.045, 64),
    new THREE.MeshBasicMaterial({ color: 0xe64b5c, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  const brightArc = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.98, radius * 1.06, 48, 1, 0.5, Math.PI * 0.9),
    new THREE.MeshBasicMaterial({ color: 0xffc6cc, transparent: true, opacity: 0.90, side: THREE.DoubleSide })
  );
  brightArc.position.z = 0.002;
  g.add(blackCore, rim, brightArc);
  return g;
}

// ---------------------------------------------------------------------------
// Title Banner Texture for Act 00 (Threshold)
// ---------------------------------------------------------------------------
function drawTitleBannerCanvas(c) {
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);

  // Soft elliptical darkroom scrim (feathers to 0 vertically & horizontally with no rectangular band)
  ctx.save();
  ctx.translate(840, 180);
  ctx.scale(1, 0.21);
  const scrim = ctx.createRadialGradient(0, 0, 120, 0, 0, 820);
  scrim.addColorStop(0.0, 'rgba(7, 10, 15, 0.86)');
  scrim.addColorStop(0.62, 'rgba(7, 10, 15, 0.50)');
  scrim.addColorStop(1.0, 'rgba(7, 10, 15, 0.0)');
  ctx.fillStyle = scrim;
  ctx.beginPath();
  ctx.arc(0, 0, 820, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#e2d4b7';
  ctx.font = `700 26px ${FONT_MONO}`;
  ctx.fillText('AVANS / ST. JOOST  ·  MASTERCLASS  ·  JOÃO AZEVEDO', 840, 82);

  ctx.fillStyle = '#f4f6f9';
  ctx.font = `700 92px ${FONT_SANS}`;
  ctx.fillText('MAKING BEFORE KNOWING', 840, 200);

  ctx.fillStyle = '#c8d2df';
  ctx.font = `400 30px ${FONT_SANS}`;
  ctx.fillText('AI-Assisted Creative Development in Studio Practice', 840, 276);
}

function makeTitleBannerTexture() {
  const c = document.createElement('canvas');
  c.width = 1680;
  c.height = 360;
  drawTitleBannerCanvas(c);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { canvas: c, tex };
}

// ---------------------------------------------------------------------------
// ACT 00: THRESHOLD — Eclipse + Overhead Descending Fora de Eixo Robotic Arms
// ---------------------------------------------------------------------------
export function createThresholdScene() {
  const group = new THREE.Group();

  // Monumental Silver-Noir Eclipse Sphere + Corona
  const eclipseGroup = new THREE.Group();
  eclipseGroup.position.set(0, 1.74, -2.35);
  const darkCore = new THREE.Mesh(new THREE.CircleGeometry(0.76, 64), new THREE.MeshBasicMaterial({ color: 0x05070b }));
  const corona = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.805, 96),
    new THREE.MeshBasicMaterial({ color: 0xdbe8f5, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  const outerHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.81, 1.05, 96),
    new THREE.MeshBasicMaterial({ color: 0x8ad4f5, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
  );
  outerHalo.position.z = -0.02;
  eclipseGroup.add(darkCore, corona, outerHalo);
  group.add(eclipseGroup);

  // Monumental Crisp Title Banner (framed cleanly between wider robotic arms)
  const bannerAssets = makeTitleBannerTexture();
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.05, 0.65),
    new THREE.MeshBasicMaterial({ map: bannerAssets.tex, transparent: true, depthWrite: false })
  );
  banner.position.set(0, 1.74, -1.32);
  group.add(banner);

  // Invisible interactive backdrop hitbox so students can click the eclipse/stage to send "Ready"
  const clickTarget = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 2.8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  clickTarget.position.set(0, 1.66, -1.36);
  clickTarget.userData = { isAct0Backdrop: true };
  group.add(clickTarget);

  // Two FAITHFUL Fora de Eixo Robotic Arms framing left & right without clipping letters
  const armL = createFaithfulForaArm(0.54);
  const armR = createFaithfulForaArm(0.54);
  group.add(armL.root, armR.root);

  const shL = new THREE.Vector3(-2.72, 3.08, -2.25);
  const shR = new THREE.Vector3( 2.72, 3.08, -2.25);
  const poleL = new THREE.Vector3(-0.85, 0.35, -0.45);
  const poleR = new THREE.Vector3( 0.85, 0.35, -0.45);

  function update(dt, nowSec, { headX = 0, reducedMotion = false }) {
    const lean = reducedMotion ? 0 : THREE.MathUtils.clamp(headX, -1, 1);
    eclipseGroup.position.x = THREE.MathUtils.lerp(eclipseGroup.position.x, lean * 0.16, 1 - Math.exp(-3 * dt));
    const pulse = reducedMotion ? 0 : Math.sin(nowSec * 1.1);
    corona.scale.setScalar(1.0 + pulse * 0.014);
    outerHalo.scale.setScalar(1.0 + (reducedMotion ? 0 : Math.sin(nowSec * 1.1 - 0.5)) * 0.028);

    const b = reducedMotion ? 0 : Math.sin(nowSec * 0.7) * 0.055;
    const wL = new THREE.Vector3(-1.84 + lean * 0.05, 1.72 + b, -1.56);
    const wR = new THREE.Vector3( 1.84 + lean * 0.05, 1.72 - b, -1.56);
    armL.solvePose(shL, wL, poleL, new THREE.Vector3(0, 1.72, -1.45));
    armR.solvePose(shR, wR, poleR, new THREE.Vector3(0, 1.72, -1.45));
  }

  function refreshFonts() {
    drawTitleBannerCanvas(bannerAssets.canvas);
    bannerAssets.tex.needsUpdate = true;
  }

  return { group, hitboxes: [clickTarget], update, refreshFonts };
}

// ---------------------------------------------------------------------------
// ACT 01: WHO I AM — 3 Video Monoliths + Adaptive Faithful 3D Artwork Worlds!
//    Focus 0 -> Swarm (Cursor Arrows + Crimson Corridor)
//    Focus 1 -> Sarāb (Monochrome Radial Iris Lattice + Sage Fireflies)
//    Focus 2 -> Fora de Eixo (Overhead Arm + Ruby Core + Crimson Eclipse)
// ---------------------------------------------------------------------------
function drawCardLabelCanvas(c, beat) {
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(12, 17, 24, 0.96)';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = beat.accent;
  ctx.fillRect(0, 0, c.width, 5);

  ctx.fillStyle = beat.accent;
  ctx.font = `700 24px ${FONT_MONO}`;
  ctx.fillText(`${beat.num}  ·  ${beat.tag}`, 34, 52);

  ctx.fillStyle = '#f4f6f9';
  ctx.font = `700 52px ${FONT_SANS}`;
  ctx.fillText(beat.title, 34, 118);

  ctx.fillStyle = '#c8d2df';
  ctx.font = `400 24px ${FONT_SANS}`;
  ctx.fillText(beat.subtitle, 34, 156);
}

function makeCardLabelTexture(beat) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 180;
  drawCardLabelCanvas(c, beat);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { canvas: c, tex };
}

export function createWhoIAmScene() {
  const group = new THREE.Group();
  const beats = ACT_META[1].beats;
  const cards = [];
  const cardHitboxes = [];
  const managedVideos = [];
  const labelAssets = [];
  const targets = [];

  const W = 1.62;
  const VH = 0.91;
  const LH = 0.285;

  beats.forEach((beat, i) => {
    const cg = new THREE.Group();
    const mv = createManagedVideo(beat.video);
    managedVideos.push(mv);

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

    const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, VH + LH + 0.04, 0.036), FE.carbon);
    slab.position.z = -0.022;
    cg.add(slab);

    const lAsset = makeCardLabelTexture(beat);
    labelAssets.push({ beat, ...lAsset });
    const labelMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(W, LH),
      new THREE.MeshBasicMaterial({ map: lAsset.tex })
    );
    labelMesh.position.y = -VH * 0.5;
    labelMesh.userData = { isAct1Card: true, cardIdx: i };
    cg.add(labelMesh);
    cardHitboxes.push(labelMesh);

    const borderMat = new THREE.LineBasicMaterial({ color: new THREE.Color(beat.accent), transparent: true, opacity: 0.45 });
    const border = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(W + 0.055, VH + LH + 0.055, 0.04)),
      borderMat
    );
    border.position.z = -0.015;
    cg.add(border);

    cg.userData = { cardIdx: i, borderMat };
    group.add(cg);
    cards.push(cg);
    targets.push({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1.0 });
  });

  // 3 Faithful Artwork Worlds that swap cleanly with the focused Beat!
  const swarmDec = createSwarmDecoration();
  const sarabDec = createSarabDecoration();
  sarabDec.group.visible = false;

  // Beat 03 Fora de Eixo decoration: right overhead arm + balanced left ruby nucleus & crimson eclipse
  const feDecGroup = new THREE.Group();
  feDecGroup.visible = false;
  const feArm = createFaithfulForaArm(0.54);
  feDecGroup.add(feArm.root);
  const feRuby = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.36, 3),
    new THREE.MeshPhysicalMaterial({
      color: 0x8a1528, emissive: 0x9e1830, emissiveIntensity: 0.65,
      roughness: 0.25, transparent: true, opacity: 0.52, side: THREE.DoubleSide,
    })
  );
  feRuby.position.set(-1.62, 2.08, -2.85);
  const feLeftEclipse = makeCrimsonEclipseDisc(0.56);
  feLeftEclipse.position.set(-1.62, 2.08, -3.12);
  feDecGroup.add(feRuby, feLeftEclipse);

  group.add(swarmDec.group, sarabDec.group, feDecGroup);

  let isActActive = false;
  let lastFocused = -1;

  function syncFocusedVideo(focusIdx) {
    managedVideos.forEach((mv, i) => {
      if (isActActive && i === focusIdx) {
        mv.ensureLoaded();
        mv.video.muted = true;
        if (mv.video.paused) mv.video.play().catch(() => {});
      } else if (!mv.video.paused) {
        mv.video.pause();
      }
    });
  }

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
    swarmDec.group.visible = (focusIdx === 0);
    sarabDec.group.visible = (focusIdx === 1);
    feDecGroup.visible     = (focusIdx === 2);
    if (focusIdx !== lastFocused) {
      lastFocused = focusIdx;
      syncFocusedVideo(focusIdx);
    }
  }
  setFocus(0);

  function setPlayback(active, focusIdx = Math.max(0, lastFocused)) {
    isActActive = Boolean(active);
    syncFocusedVideo(focusIdx);
  }

  const feSh = new THREE.Vector3(2.25, 3.05, -2.20);
  const fePole = new THREE.Vector3(0.85, 0.4, -0.4);

  function update(dt, nowSec, { focusIdx = 0, reducedMotion = false }) {
    setFocus(focusIdx);
    const k = reducedMotion ? 1 : (1 - Math.exp(-8.5 * dt));
    for (let i = 0; i < cards.length; i++) {
      cards[i].position.lerp(targets[i].p, k);
      cards[i].quaternion.slerp(targets[i].q, k);
      cards[i].scale.setScalar(THREE.MathUtils.lerp(cards[i].scale.x, targets[i].s, k));
      cards[i].userData.borderMat.opacity = i === focusIdx ? 0.92 : 0.32;
    }

    if (focusIdx === 0) swarmDec.update(nowSec, reducedMotion);
    else if (focusIdx === 1) sarabDec.update(dt, nowSec, reducedMotion);
    else if (focusIdx === 2) {
      const bob = reducedMotion ? 0 : Math.sin(nowSec * 0.7) * 0.06;
      const w = new THREE.Vector3(1.32, 1.72 + bob, -1.45);
      feArm.solvePose(feSh, w, fePole, new THREE.Vector3(0, 1.66, -1.26));
      if (!reducedMotion) {
        feRuby.rotation.y += dt * 0.3;
        feRuby.scale.setScalar(1.0 + Math.sin(nowSec * 1.4) * 0.05);
        feLeftEclipse.rotation.z -= dt * 0.08;
      }
    }
  }

  function refreshFonts() {
    for (const item of labelAssets) {
      drawCardLabelCanvas(item.canvas, item.beat);
      item.tex.needsUpdate = true;
    }
  }

  return { group, cards, hitboxes: cardHitboxes, setPlayback, update, refreshFonts };
}

// ---------------------------------------------------------------------------
// ACT 02: SESSION OBJECTIVES — 3 Interactive Pillars + Crimson Eclipse Field
// ---------------------------------------------------------------------------
function drawPillarCanvas(canvas, pillar, votes = 0, focused = false, maxVotes = 3) {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, focused ? '#141c27' : '#0c1118');
  g.addColorStop(1, '#070a0f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = pillar.accent;
  ctx.fillRect(0, 0, W, 10);

  ctx.fillStyle = pillar.accent;
  ctx.font = `700 44px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText(pillar.num, 48, 88);

  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(W - 230, 44, 186, 52);
  ctx.strokeStyle = pillar.accent;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(W - 230, 44, 186, 52);
  ctx.fillStyle = pillar.accent;
  ctx.font = `700 24px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText(pillar.tag, W - 137, 79);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#f4f6f9';
  ctx.font = `700 60px ${FONT_SANS}`;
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

  ctx.fillStyle = '#c8d2df';
  ctx.font = `400 32px ${FONT_SANS}`;
  ctx.fillText(pillar.subtitle, 48, y + 66);

  ctx.fillStyle = 'rgba(220, 232, 248, 0.16)';
  ctx.fillRect(48, H - 156, W - 96, 2);

  ctx.fillStyle = votes > 0 ? pillar.accent : '#9aa9bc';
  ctx.font = `700 28px ${FONT_MONO}`;
  ctx.fillText(votes > 0 ? `${votes} CLASS SIGNAL${votes === 1 ? '' : 'S'}` : 'CLICK TO SIGNAL INTEREST', 48, H - 96);

  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(48, H - 64, W - 96, 18);
  if (votes > 0) {
    ctx.fillStyle = pillar.accent;
    const denom = Math.max(3, maxVotes);
    const fillW = Math.min(1, votes / denom) * (W - 96);
    ctx.fillRect(48, H - 64, fillW, 18);
  }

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
      [FE.carbon, FE.carbon, FE.carbon, FE.carbon, frontMat, FE.carbon]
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
    pillarObjs.push({ group: pg, canvas, tex, borderMat, basePos: pg.position.clone() });
  });

  // Faithful Fora de Eixo Crimson Eclipse Constellation (ref_fe_eclipse.png!)
  const eclipseField = new THREE.Group();
  const eclipseNodes = [
    { x: -2.45, y: 2.35, z: -2.55, r: 0.34 },
    { x: -1.65, y: 0.92, z: -2.30, r: 0.20 },
    { x: -0.65, y: 2.68, z: -2.90, r: 0.18 },
    { x:  0.82, y: 2.52, z: -2.65, r: 0.24 },
    { x:  2.35, y: 2.25, z: -2.45, r: 0.38 },
    { x:  1.78, y: 0.88, z: -2.35, r: 0.22 },
    { x: -0.10, y: 0.72, z: -2.75, r: 0.16 },
  ].map((spec, idx) => {
    const disc = makeCrimsonEclipseDisc(spec.r);
    disc.position.set(spec.x, spec.y, spec.z);
    disc.rotation.z = idx * 0.95;
    eclipseField.add(disc);
    return { disc, spec };
  });
  group.add(eclipseField);

  let currentFocus = -1;

  function redrawAllPillars() {
    const maxV = Math.max(3, ...votes);
    for (let i = 0; i < pillarObjs.length; i++) {
      drawPillarCanvas(pillarObjs[i].canvas, pillarsData[i], votes[i], currentFocus === i, maxV);
      pillarObjs[i].tex.needsUpdate = true;
    }
  }

  function resetVotes() {
    for (let i = 0; i < votes.length; i++) votes[i] = 0;
    redrawAllPillars();
  }

  function setVotesArray(arr) {
    if (!Array.isArray(arr)) return;
    let dirty = false;
    for (let i = 0; i < votes.length; i++) {
      const next = Number(arr[i] || 0);
      if (next !== votes[i]) { votes[i] = next; dirty = true; }
    }
    if (dirty) redrawAllPillars();
  }

  function getPillarTopAnchor(pillarIdx, stackSlot = 0) {
    const po = pillarObjs[pillarIdx];
    if (!po) return [0, 2.38, -1.35];
    const scale = po.group.scale.x || 1;
    const offsetX = ((stackSlot % 3) - 1) * 0.26;
    const offsetY = Math.floor(stackSlot / 3) * 0.16;
    return [
      po.group.position.x + offsetX,
      po.group.position.y + (PH * 0.5 * scale) + 0.08 + offsetY,
      po.group.position.z + 0.04,
    ];
  }

  function update(dt, nowSec, { focusIdx = -1, headX = 0, reducedMotion = false }) {
    if (focusIdx !== currentFocus) {
      currentFocus = focusIdx;
      redrawAllPillars();
    }

    const k = reducedMotion ? 1 : (1 - Math.exp(-8 * dt));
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

    // Slow dignified drift of the crimson eclipse constellation (static under reduced motion)
    if (!reducedMotion) {
      eclipseNodes.forEach(({ disc, spec }, i) => {
        disc.position.x = spec.x + Math.sin(nowSec * 0.35 + i) * 0.08 + headX * 0.14;
        disc.position.y = spec.y + Math.cos(nowSec * 0.28 + i * 1.3) * 0.06;
      });
    }
  }

  return { group, hitboxes, votes, resetVotes, setVotesArray, getPillarTopAnchor, update, refreshFonts: redrawAllPillars };
}

// ---------------------------------------------------------------------------
// ACT 03: THE WORK — Monumental Fora de Eixo Live Video + Overhead Articulated
//         Robotic Arms (exact stage.cpp) + Silky Veined Cellular Membranes + Ruby Core
// ---------------------------------------------------------------------------
export function createWorkShowcaseScene({ onSoundChange } = {}) {
  const group = new THREE.Group();
  const clips = ACT_META[3].clips;
  const managedClips = clips.map((c) => createManagedVideo(c.url));
  const posterTextures = clips.map((c) => {
    const t = new THREE.TextureLoader().load(c.poster);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });

  // Monumental 16:9 Cinema Frame elevated cleanly above the 13" bottom editorial card
  const SW = 2.46;
  const SH = 1.384;
  const SCREEN_Y = 1.88;
  const screenGroup = new THREE.Group();
  screenGroup.position.set(0, SCREEN_Y, -1.28);
  group.add(screenGroup);

  const screenMat = new THREE.MeshBasicMaterial({ map: posterTextures[0] });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), screenMat);
  screenMesh.userData = { isWorkScreen: true };
  screenGroup.add(screenMesh);

  // Dark basalt/carbon chassis + left roller drum + right traction drawbar (stage.cpp roller()!)
  const frameBack = new THREE.Mesh(new THREE.BoxGeometry(SW + 0.06, SH + 0.06, 0.045), FE.carbon);
  frameBack.position.z = -0.026;
  const leftDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, SH + 0.08, 22), FE.basalt);
  leftDrum.position.set(-SW * 0.5 - 0.045, 0, -0.015);
  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.058, SH + 0.08, 0.082), FE.anodized);
  rightBar.position.set(SW * 0.5 + 0.045, 0, -0.015);
  screenGroup.add(frameBack, leftDrum, rightBar);

  // Authentic brass end ferrules + glowing amber-orange ember index markers on top & bottom (tambor.png!)
  for (const sy of [-1, 1]) {
    const yTip = sy * (SH * 0.5 + 0.025);
    const lBrass = new THREE.Mesh(new THREE.CylinderGeometry(0.051, 0.051, 0.024, 20), FE.brass);
    lBrass.position.set(-SW * 0.5 - 0.045, yTip, -0.015);
    const lEmber = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.055, 0.014), FE.ember);
    lEmber.position.set(-SW * 0.5 - 0.045, yTip - sy * 0.07, 0.036);
    const rAlloy = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.11, 0.095), FE.alloy);
    rAlloy.position.set(SW * 0.5 + 0.045, yTip - sy * 0.04, -0.015);
    const rEmber = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.06, 0.012), FE.ember);
    rEmber.position.set(SW * 0.5 + 0.045, yTip - sy * 0.04, 0.036);
    screenGroup.add(lBrass, lEmber, rAlloy, rEmber);
  }

  // FAITHFUL 3D DECORATION #1: Two Overhead Articulated Fora de Eixo Robotic Arms gripping left & right sides!
  const armL = createFaithfulForaArm(0.55);
  const armR = createFaithfulForaArm(0.55);
  group.add(armL.root, armR.root);

  const shL = new THREE.Vector3(-2.55, 3.26, -2.15);
  const shR = new THREE.Vector3( 2.55, 3.26, -2.15);
  const poleL = new THREE.Vector3(-0.85, 0.35, -0.35);
  const poleR = new THREE.Vector3( 0.85, 0.35, -0.35);

  // FAITHFUL 3D DECORATION #2: Silky Veined Cellular Translucent Membranes (exact ref_fe_membranas.png — ZERO wireframe!)
  const veinTex = makeCellularVeinTexture();
  const veilMat = new THREE.MeshBasicMaterial({
    map: veinTex,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const veilGeoL = new THREE.PlaneGeometry(1.45, 2.05, 18, 24);
  const veilBaseL = new Float32Array(veilGeoL.attributes.position.array);
  const veilL = new THREE.Mesh(veilGeoL, veilMat);
  veilL.position.set(-1.95, SCREEN_Y, -1.92);
  veilL.rotation.y = 0.38;

  const veilGeoR = new THREE.PlaneGeometry(1.45, 2.05, 18, 24);
  const veilBaseR = new Float32Array(veilGeoR.attributes.position.array);
  const veilR = new THREE.Mesh(veilGeoR, veilMat);
  veilR.position.set(1.95, SCREEN_Y, -1.92);
  veilR.rotation.y = -0.38;
  group.add(veilL, veilR);

  // FAITHFUL 3D DECORATION #3: Folded Translucent Ruby-Crimson Silk Nucleus + Silver Eclipse behind the screen
  const rubyGroup = new THREE.Group();
  rubyGroup.position.set(0, SCREEN_Y, -2.12);
  const rubyMat = new THREE.MeshPhysicalMaterial({
    color: 0x8c1626,
    emissive: 0xb51f36,
    emissiveIntensity: 0.55,
    roughness: 0.28,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rubyOuter = new THREE.Mesh(new THREE.TorusKnotGeometry(0.56, 0.16, 64, 14, 2, 3), rubyMat);
  rubyGroup.add(rubyOuter);
  const eclipseBack = new THREE.Mesh(
    new THREE.RingGeometry(1.24, 1.275, 96),
    new THREE.MeshBasicMaterial({ color: 0xdbe8f5, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
  );
  eclipseBack.position.z = -0.16;
  rubyGroup.add(eclipseBack);
  group.add(rubyGroup);

  let activeClipIdx = 0;
  let isPlaying = true;
  let soundEnabled = false;
  let playPending = false;

  managedClips.forEach((mc, idx) => {
    mc.video.addEventListener('loadeddata', () => {
      if (idx === activeClipIdx && screenMat.map !== mc.tex) {
        screenMat.map = mc.tex;
        screenMat.needsUpdate = true;
      }
    });
  });

  function applyMediaState({ active = false, clipIdx = 0, playing = true, seekTime = null }) {
    const nextClip = clipIdx % managedClips.length;
    const clipChanged = nextClip !== activeClipIdx;
    activeClipIdx = nextClip;
    isPlaying = playing;

    managedClips.forEach((mc, idx) => {
      if (active && idx === activeClipIdx) {
        mc.ensureLoaded();
        mc.video.muted = !soundEnabled;
        const desiredMap = mc.video.readyState >= 2 ? mc.tex : posterTextures[idx];
        if (screenMat.map !== desiredMap) {
          screenMat.map = desiredMap;
          screenMat.needsUpdate = true;
        }
        if (typeof seekTime === 'number' && !Number.isNaN(seekTime) && mc.video.readyState >= 1) {
          if (Math.abs(mc.video.currentTime - seekTime) > 1.2) {
            try { mc.video.currentTime = seekTime; } catch {}
          }
        }
        if (playing) {
          if ((mc.video.paused || clipChanged) && !playPending) {
            playPending = true;
            mc.video.play().then(() => {
              playPending = false;
            }).catch(() => {
              playPending = false;
              const wasSoundOn = soundEnabled;
              mc.video.muted = true;
              soundEnabled = false;
              if (wasSoundOn && onSoundChange) onSoundChange(false, true);
              mc.video.play().catch(() => {});
            });
          }
        } else if (!mc.video.paused) {
          mc.video.pause();
        }
      } else if (!mc.video.paused) {
        mc.video.pause();
      }
    });
  }

  function setSound(on) {
    soundEnabled = Boolean(on);
    const activeVid = managedClips[activeClipIdx]?.video;
    if (activeVid) {
      activeVid.muted = !soundEnabled;
      if (isPlaying && activeVid.paused) {
        activeVid.play().catch(() => {
          soundEnabled = false;
          activeVid.muted = true;
          if (onSoundChange) onSoundChange(false, true);
        });
      }
    }
    return soundEnabled;
  }

  function getCurrentTime() {
    return managedClips[activeClipIdx]?.video?.currentTime || 0;
  }

  function getProgress() {
    const v = managedClips[activeClipIdx]?.video;
    if (!v) return { current: 0, duration: 0 };
    return {
      current: Number.isFinite(v.currentTime) ? v.currentTime : 0,
      duration: Number.isFinite(v.duration) ? v.duration : 0,
    };
  }

  function update(dt, nowSec, { headX = 0, reducedMotion = false }) {
    const sway = reducedMotion ? 0 : (Math.sin(nowSec * 0.55) * 0.03 + THREE.MathUtils.clamp(headX, -0.6, 0.6) * 0.05);
    screenGroup.rotation.y = THREE.MathUtils.lerp(screenGroup.rotation.y, -sway * 0.5, 1 - Math.exp(-3 * dt));

    const bob = reducedMotion ? 0 : Math.sin(nowSec * 0.6) * 0.03;
    const gripL = new THREE.Vector3(-SW * 0.5 - 0.22, SCREEN_Y + bob, -1.36 + sway * 0.5);
    const gripR = new THREE.Vector3( SW * 0.5 + 0.22, SCREEN_Y - bob, -1.36 - sway * 0.5);
    armL.solvePose(shL, gripL, poleL, new THREE.Vector3(-SW * 0.5, SCREEN_Y, -1.28));
    armR.solvePose(shR, gripR, poleR, new THREE.Vector3( SW * 0.5, SCREEN_Y, -1.28));

    if (!reducedMotion) {
      const pL = veilGeoL.attributes.position.array;
      const pR = veilGeoR.attributes.position.array;
      for (let i = 0; i < pL.length; i += 3) {
        const bx = veilBaseL[i], by = veilBaseL[i + 1];
        pL[i + 2] = veilBaseL[i + 2] + Math.sin(by * 2.2 - nowSec * 1.15) * Math.cos(bx * 1.8 + nowSec * 0.6) * 0.14;
        pR[i + 2] = veilBaseR[i + 2] + Math.sin(by * 2.2 - nowSec * 1.15 + 0.9) * Math.cos(bx * 1.8 - nowSec * 0.6) * 0.14;
      }
      veilGeoL.attributes.position.needsUpdate = true;
      veilGeoR.attributes.position.needsUpdate = true;

      rubyOuter.rotation.y += dt * 0.18;
      rubyOuter.rotation.x += dt * 0.09;
      eclipseBack.rotation.z += dt * 0.04;
    }
  }

  return {
    group,
    screenGroup,
    hitboxes: [screenMesh],
    applyMediaState,
    setSound,
    isSoundOn: () => soundEnabled,
    getCurrentTime,
    getProgress,
    update,
  };
}
