import * as THREE from 'three';

export const PALETTES = [
  { name: 'Silver Noir',      bg: 0x070a0f, fog: 0x070a0f, grid: 0x2a3b4f, rim: 0x42beff, accent: '#42BEFF', ambient: 0x8ea4be },
  { name: 'Nordic Fjord',     bg: 0x07131e, fog: 0x07131e, grid: 0x2b506c, rim: 0x76d4ff, accent: '#76D4FF', ambient: 0x8cb8d8 },
  { name: 'Velvet Bordeaux',  bg: 0x14070c, fog: 0x14070c, grid: 0x522130, rim: 0xe66a84, accent: '#E66A84', ambient: 0xc28a97 },
  { name: 'Champagne Slate',  bg: 0x11100d, fog: 0x11100d, grid: 0x4d473c, rim: 0xe2d4b7, accent: '#E2D4B7', ambient: 0xc9beab },
];

export const PANEL_SPECS = [
  {
    id: 0,
    num: '01',
    kicker: 'ACT I · THE ENCOUNTER',
    title: 'Making Before Knowing',
    body: 'AI-assisted creative development collapses the distance between artistic intuition and working, testable spatial systems.',
    foot: 'Fora de Eixo · Native C++20 / D3D11 / Rust · Zero Engine',
    accent: '#42BEFF',
    image: './assets/fe_robots.jpg',
  },
  {
    id: 1,
    num: '02',
    kicker: 'ACT I · PHD RESEARCH MIRROR',
    title: 'Causal Opacity & Agency',
    body: 'Reactive → “I control it.”   Pre-programmed → “It is broken.”\nStructured Opacity → “It seems to have a will of its own.”',
    foot: 'Studying opaque spaces by collaborating with opaque AI agents',
    accent: '#76D4FF',
    image: './assets/closing_hero.jpg',
  },
  {
    id: 2,
    num: '03',
    kicker: 'ACT III · THE METHODOLOGY',
    title: 'The 7-Phase Embodied Loop',
    body: '01 Lineage → 02 Clarify & Invite Doubt → [ 03 Prototype ↔ 04 Test in Body ↔ 05 Sculpt by Refusal ] → 06 Freeze → 07 Reframe',
    foot: 'Artist owns intention, criteria & refusal · Agent owns execution',
    accent: '#E2D4B7',
    image: './assets/fe_climax.jpg',
  },
  {
    id: 3,
    num: '04',
    kicker: 'CASE STUDY 01 · SWARM (WEBXR)',
    title: 'Prototyping to Think in 1 Day',
    body: '08:55 Three sentences → 10:28 “A cursor clicks, it doesn’t slide” → 14:45 Move viewer to crossroads & gradually take control away.',
    foot: 'The decisive artistic concept arrived AFTER entering the prototype',
    accent: '#E66A84',
    image: './assets/lin_swarm.jpg',
  },
  {
    id: 4,
    num: '05',
    kicker: 'CASE STUDY 03 · FORA DE EIXO',
    title: '17 Reversible Iterations',
    body: '“Save this version before we continue.” Five chromatic worlds, soft-body Rapier 3D inertia & automated 90 Hz verification.',
    foot: 'Reversibility turns technical anxiety into artistic courage',
    accent: '#42BEFF',
    image: './assets/umbra_previa.jpg',
  },
];

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const paragraphs = text.split('\n');
  let cy = y;
  for (const para of paragraphs) {
    const words = para.split(' ');
    let line = '';
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, cy);
        line = words[i];
        cy += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, cy);
      cy += lineHeight;
    }
  }
}

function drawPanelCanvas(canvas, spec, img) {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext('2d');

  // Obsidian background
  ctx.fillStyle = '#0B1018';
  ctx.fillRect(0, 0, W, H);

  // Top image hero (52% height)
  const imgH = Math.round(H * 0.54);
  if (img) {
    const scale = Math.max(W / img.width, imgH / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, imgH);
    ctx.clip();
    ctx.drawImage(img, (W - dw) / 2, (imgH - dh) / 2, dw, dh);
    // Subtle bottom fade into obsidian card
    const grad = ctx.createLinearGradient(0, imgH - 130, 0, imgH);
    grad.addColorStop(0, 'rgba(11, 16, 24, 0)');
    grad.addColorStop(1, 'rgba(11, 16, 24, 1)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, imgH - 130, W, 130);
    ctx.restore();
  } else {
    const grad = ctx.createLinearGradient(0, 0, W, imgH);
    grad.addColorStop(0, '#121B28');
    grad.addColorStop(1, '#0B1018');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, imgH);
  }

  // Top accent bar
  ctx.fillStyle = spec.accent;
  ctx.fillRect(0, 0, W, 8);

  // Index pill top-right
  ctx.fillStyle = 'rgba(7, 10, 15, 0.78)';
  ctx.fillRect(W - 116, 28, 84, 52);
  ctx.strokeStyle = spec.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(W - 116, 28, 84, 52);
  ctx.fillStyle = spec.accent;
  ctx.font = '700 28px Consolas, "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.num, W - 74, 55);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Kicker
  ctx.fillStyle = spec.accent;
  ctx.font = '700 22px Consolas, "JetBrains Mono", monospace';
  ctx.fillText(spec.kicker, 56, imgH + 28);

  // Title
  ctx.fillStyle = '#F3F5F8';
  ctx.font = '700 50px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(spec.title, 56, imgH + 92);

  // Body
  ctx.fillStyle = '#B4C1D1';
  ctx.font = '400 27px "Segoe UI", system-ui, sans-serif';
  wrapText(ctx, spec.body, 56, imgH + 146, W - 112, 40);

  // Hairline + Footer
  ctx.strokeStyle = 'rgba(180, 198, 220, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(56, H - 64);
  ctx.lineTo(W - 56, H - 64);
  ctx.stroke();

  ctx.fillStyle = '#8295AC';
  ctx.font = '600 20px Consolas, "JetBrains Mono", monospace';
  ctx.fillText(spec.foot, 56, H - 28);

  // Subtle architectural border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, W - 4, H - 4);
}

function makeBackTexture(spec) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#090D14';
  ctx.fillRect(0, 0, 512, 288);
  ctx.strokeStyle = 'rgba(160, 185, 210, 0.15)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 492, 268);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.font = '700 120px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.num, 256, 130);
  ctx.fillStyle = 'rgba(155, 175, 200, 0.45)';
  ctx.font = '600 15px Consolas, monospace';
  ctx.fillText(`FORA DE EIXO STAGE · ${spec.title.toUpperCase()}`, 256, 232);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSpatialPanel(spec) {
  const W = 1.28;
  const H = 0.72;
  const D = 0.022;

  const group = new THREE.Group();
  group.name = `panel_${spec.id}`;
  group.userData = { panelId: spec.id, spec };

  // Front crisp CanvasTexture
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  drawPanelCanvas(canvas, spec, null);

  const frontTex = new THREE.CanvasTexture(canvas);
  frontTex.colorSpace = THREE.SRGBColorSpace;
  frontTex.anisotropy = 8;

  // Load real artwork still asynchronously and refresh texture
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    drawPanelCanvas(canvas, spec, img);
    frontTex.needsUpdate = true;
  };
  img.src = spec.image;

  const backTex = makeBackTexture(spec);

  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0x182230, metalness: 0.5, roughness: 0.45,
  });
  const frontMat = new THREE.MeshBasicMaterial({ map: frontTex });
  const backMat = new THREE.MeshBasicMaterial({ map: backTex });

  // Box with 6 materials: +x, -x, +y, -y, +z (front), -z (back)
  const slabGeo = new THREE.BoxGeometry(W, H, D);
  const slab = new THREE.Mesh(slabGeo, [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat]);
  slab.userData = { panelId: spec.id, isPanelHitbox: true };
  group.add(slab);

  // Luminous interactive frame halo (changes color on hover / grab!)
  const borderGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(W + 0.024, H + 0.024, D + 0.01));
  const borderMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(spec.accent),
    transparent: true,
    opacity: 0.42,
  });
  const border = new THREE.LineSegments(borderGeo, borderMat);
  group.add(border);

  // Subtle corner ticks for architectural feel
  group.userData.slab = slab;
  group.userData.borderMat = borderMat;
  group.userData.baseColor = new THREE.Color(spec.accent);

  return group;
}

export function createConsoleButton(label, action, width = 0.22, accent = '#42BEFF') {
  const H = 0.085;
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 120;
  const ctx = canvas.getContext('2d');
  let curLabel = label;
  let curAccent = accent;
  let curHover = false;

  function redraw() {
    ctx.fillStyle = curHover ? '#13283B' : '#0B111B';
    ctx.fillRect(0, 0, 360, 120);
    ctx.strokeStyle = curHover ? '#FFFFFF' : curAccent;
    ctx.lineWidth = curHover ? 6 : 3;
    ctx.strokeRect(4, 4, 352, 112);
    ctx.fillStyle = curHover ? '#FFFFFF' : curAccent;
    ctx.font = '700 28px Consolas, "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(curLabel, 180, 62);
  }
  redraw();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, H), mat);
  mesh.userData = {
    isConsoleBtn: true,
    action,
    setHover(state) {
      if (curHover === state) return;
      curHover = state;
      redraw();
      tex.needsUpdate = true;
    },
    setAppearance(nextLabel, nextAccent) {
      curLabel = nextLabel;
      curAccent = nextAccent;
      redraw();
      tex.needsUpdate = true;
    },
  };
  return mesh;
}

export function createSpatialBeacon({ tag = 'STUDENT', note = '', color = '#3DE09A' }) {
  const group = new THREE.Group();
  const c = new THREE.Color(color);

  // Glowing center orb
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 18, 18),
    new THREE.MeshBasicMaterial({ color: c })
  );
  group.add(core);

  // Expanding pulse ring
  const ringMat = new THREE.MeshBasicMaterial({
    color: c, transparent: true, opacity: 0.9, side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.048, 0.062, 36), ringMat);
  group.add(ring);

  // Vertical stem + billboard tag badge above the beacon
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0035, 0.0035, 0.18, 8),
    new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9 })
  );
  stem.position.y = 0.09;
  group.add(stem);

  // Crisp floating label sprite
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 560;
  labelCanvas.height = 148;
  const ctx = labelCanvas.getContext('2d');
  ctx.fillStyle = 'rgba(6, 10, 16, 0.96)';
  ctx.fillRect(6, 6, 548, 136);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 548, 136);

  ctx.fillStyle = color;
  ctx.font = '700 32px Consolas, "JetBrains Mono", monospace';
  ctx.fillText(tag, 28, note ? 52 : 84);

  if (note) {
    ctx.fillStyle = '#F7F9FC';
    ctx.font = '700 42px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(note.slice(0, 22), 28, 112);
  }

  const tex = new THREE.CanvasTexture(labelCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const badgeMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const badge = new THREE.Sprite(badgeMat);
  badge.scale.set(0.68, 0.18, 1);
  badge.position.set(0, 0.27, 0);
  badge.renderOrder = 20;
  group.add(badge);

  group.userData = {
    createdAt: performance.now(),
    durationMs: 14000,
    ring,
    ringMat,
    core,
    badgeMat,
  };
  return group;
}
