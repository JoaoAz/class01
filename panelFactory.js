import * as THREE from 'three';

export const PALETTES = [
  { name: 'Silver Noir',  bg: 0x070a0f, fog: 0x070a0f, rim: 0x5ec4f0, grid: 0x1a2636, ambient: 0x62748b },
  { name: 'Nordic Fjord', bg: 0x060c13, fog: 0x08121c, rim: 0x76e0ff, grid: 0x1b3348, ambient: 0x6a8ba8 },
  { name: 'Warm Obsidian',bg: 0x0d0a0c, fog: 0x110c0f, rim: 0xe2d4b7, grid: 0x35252b, ambient: 0x8e7279 },
];

export const PANEL_SPECS = [
  {
    id: 0,
    num: '01',
    kicker: 'ACT I · THE ENCOUNTER',
    posterTitle: 'MAKING BEFORE KNOWING',
    headline: 'AI-assisted development collapses the distance between intuition and live systems.',
    editorial: 'Fora de Eixo (9m 31s) — native C++20, Direct3D 11, HLSL raymarching, Rust + Rapier 3D, OpenXR. Built by one artist directing AI agents.',
    accent: '#5EC4F0',
    image: './assets/fe_robots.jpg',
  },
  {
    id: 1,
    num: '02',
    kicker: 'ACT I · PHD RESEARCH MIRROR',
    posterTitle: 'CAUSAL OPACITY & AGENCY',
    headline: 'Studying agency inside opaque spaces — by working with opaque AI systems.',
    editorial: 'Direct obedience feels mechanical ("I control it"). Disconnection feels broken. Coherent yet unreadable rules trigger perceived agency ("it has a will of its own").',
    accent: '#E2D4B7',
    image: './assets/closing_hero.jpg',
  },
  {
    id: 2,
    num: '03',
    kicker: 'ACT III · THE METHODOLOGY',
    posterTitle: 'THE 7-PHASE LOOP',
    headline: 'Directing by perception, metaphor, subtraction, and embodied trial.',
    editorial: 'Lineage → Clarify intent → Early tunable prototype → Experience in the body → Sculpt by subtraction → Freeze reversible state → Carry forward.',
    accent: '#5EC4F0',
    image: './assets/fe_climax.jpg',
  },
  {
    id: 3,
    num: '04',
    kicker: 'CASE STUDY 01 · SWARM & SARAB',
    posterTitle: 'PROTOTYPING TO THINK',
    headline: 'Build an interactive prototype in one day to discover what the work actually wants.',
    editorial: 'When an early trial contradicts your assumption, revise the artistic brief — do not force an abstract diagram onto living perception.',
    accent: '#D95B74',
    image: './assets/lin_swarm.jpg',
  },
  {
    id: 4,
    num: '05',
    kicker: 'CASE STUDY 02 · FORA DE EIXO',
    posterTitle: '17 REVERSIBLE ITERATIONS',
    headline: 'Reversibility turns technical anxiety into artistic courage.',
    editorial: '"Save this version before we continue." Five chromatic worlds, soft-body inertia, and automated verification free the artist to take real aesthetic risks.',
    accent: '#5EC4F0',
    image: './assets/umbra_previa.jpg',
  },
];

function wrapText(ctx, text, maxW) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// Poster-not-Paragraph panel canvas: monumental artwork + crisp bold title readable even on 13" screens!
function drawPanelCanvas(canvas, spec, img) {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#090D14';
  ctx.fillRect(0, 0, W, H);

  // Full-bleed artwork (occupies top ~74% cleanly, blending softly into dark exhibition base)
  if (img) {
    const scale = Math.max(W / img.width, H / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2 - 20, dw, dh);
  } else {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0F1824');
    g.addColorStop(1, '#070A10');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // Cinematic bottom gradient scrim for effortless poster contrast
  const grad = ctx.createLinearGradient(0, H * 0.34, 0, H);
  grad.addColorStop(0.0, 'rgba(7, 10, 15, 0.04)');
  grad.addColorStop(0.55, 'rgba(7, 10, 15, 0.72)');
  grad.addColorStop(1.0, 'rgba(7, 10, 15, 0.98)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Top hairline architectural bar
  ctx.fillStyle = spec.accent;
  ctx.fillRect(0, 0, W, 6);

  // Clean monumental index badge top-left
  ctx.fillStyle = 'rgba(7, 10, 15, 0.82)';
  ctx.fillRect(46, 36, 106, 62);
  ctx.strokeStyle = spec.accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(46, 36, 106, 62);
  ctx.fillStyle = '#F5F7FA';
  ctx.font = '700 36px Consolas, "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.num, 99, 69);

  // Kicker + Oversized Poster Title (legible even in peripheral view on a 13" laptop!)
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = spec.accent;
  ctx.font = '700 28px Consolas, "JetBrains Mono", monospace';
  ctx.fillText(spec.kicker, 52, H - 178);

  ctx.fillStyle = '#F7F9FC';
  ctx.font = '800 84px "Segoe UI", system-ui, -apple-system, sans-serif';
  const titleLines = wrapText(ctx, spec.posterTitle, W - 104);
  let y = H - 88;
  if (titleLines.length > 1) y = H - 118;
  for (const line of titleLines.slice(0, 2)) {
    ctx.fillText(line, 52, y);
    y += 88;
  }

  // Crisp frame
  ctx.strokeStyle = 'rgba(220, 232, 248, 0.24)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, W - 4, H - 4);
}

function makeBackTexture(spec) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0A0F18';
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = 'rgba(180, 205, 230, 0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 300);

  ctx.fillStyle = spec.accent;
  ctx.font = '700 22px Consolas, monospace';
  ctx.fillText(`ARTEFACT ${spec.num}`, 34, 62);
  ctx.fillStyle = 'rgba(240, 245, 250, 0.78)';
  ctx.font = '700 32px "Segoe UI", sans-serif';
  ctx.fillText(spec.posterTitle, 34, 118);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSpatialPanel(spec) {
  const group = new THREE.Group();
  group.userData = { panelId: spec.id, spec };

  // Slightly larger architectural 16:10 slab for stronger 13" hero presence
  const W = 1.62;
  const H = 1.00;
  const D = 0.032;

  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 790;
  drawPanelCanvas(canvas, spec, null);

  const frontTex = new THREE.CanvasTexture(canvas);
  frontTex.colorSpace = THREE.SRGBColorSpace;
  frontTex.anisotropy = 8;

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

  const slabGeo = new THREE.BoxGeometry(W, H, D);
  const slab = new THREE.Mesh(slabGeo, [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat]);
  slab.userData = { panelId: spec.id, isPanelHitbox: true };
  group.add(slab);

  const borderGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(W + 0.024, H + 0.024, D + 0.01));
  const borderMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(spec.accent),
    transparent: true,
    opacity: 0.45,
  });
  const border = new THREE.LineSegments(borderGeo, borderMat);
  group.add(border);

  group.userData.slab = slab;
  group.userData.borderMat = borderMat;
  group.userData.baseColor = new THREE.Color(spec.accent);

  return group;
}

export function createConsoleButton(label, action, width = 0.22, accent = '#5EC4F0') {
  const H = 0.082;
  const canvas = document.createElement('canvas');
  canvas.width = 380;
  canvas.height = 120;
  const ctx = canvas.getContext('2d');
  let curLabel = label;
  let curAccent = accent;
  let curHover = false;
  let curActive = false;

  function redraw() {
    ctx.fillStyle = curHover ? '#163047' : (curActive ? '#122638' : '#0B111B');
    ctx.fillRect(0, 0, 380, 120);
    ctx.strokeStyle = curHover ? '#FFFFFF' : curAccent;
    ctx.lineWidth = (curHover || curActive) ? 7 : 3;
    ctx.strokeRect(4, 4, 372, 112);
    ctx.fillStyle = (curHover || curActive) ? '#FFFFFF' : curAccent;
    ctx.font = '700 27px Consolas, "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(curLabel, 190, 62);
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
    setAppearance(nextLabel, nextAccent, active = false) {
      curLabel = nextLabel;
      curAccent = nextAccent;
      curActive = active;
      redraw();
      tex.needsUpdate = true;
    },
  };
  return mesh;
}

export function createSpatialBeacon({ tag = 'STUDENT', note = '', color = '#3DE09A' }) {
  const group = new THREE.Group();
  const c = new THREE.Color(color);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 18, 18),
    new THREE.MeshBasicMaterial({ color: c })
  );
  group.add(core);

  const ringMat = new THREE.MeshBasicMaterial({
    color: c, transparent: true, opacity: 0.9, side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.048, 0.064, 36), ringMat);
  group.add(ring);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0035, 0.0035, 0.18, 8),
    new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9 })
  );
  stem.position.y = 0.09;
  group.add(stem);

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
