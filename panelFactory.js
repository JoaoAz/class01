import * as THREE from 'three';

export const PALETTES = [
  { name: 'Silver Noir',   bg: 0x070a0f, fog: 0x070a0f, rim: 0x8ad4f5, grid: 0x1a2636, ambient: 0x62748b },
  { name: 'Nordic Fjord',  bg: 0x060c13, fog: 0x08121c, rim: 0x8ad4f5, grid: 0x1b3348, ambient: 0x6a8ba8 },
  { name: 'Warm Obsidian', bg: 0x0d0a0c, fog: 0x110c0f, rim: 0xe2d4b7, grid: 0x35252b, ambient: 0x8e7279 },
];

const FONT_SANS = '"Schibsted Grotesk", system-ui, -apple-system, sans-serif';
const FONT_MONO = '"IBM Plex Mono", Consolas, monospace';

export function createConsoleButton(label, action, width = 0.22, accent = '#8ad4f5') {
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
    ctx.fillStyle = curHover ? '#141c27' : (curActive ? '#23201b' : '#0c1118');
    ctx.fillRect(0, 0, 380, 120);
    ctx.strokeStyle = curHover ? '#f4f6f9' : curAccent;
    ctx.lineWidth = (curHover || curActive) ? 6 : 3;
    ctx.strokeRect(4, 4, 372, 112);
    ctx.fillStyle = (curHover || curActive) ? '#f4f6f9' : curAccent;
    ctx.font = `700 26px ${FONT_MONO}`;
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
    redraw() {
      redraw();
      tex.needsUpdate = true;
    },
    setHover(state) {
      if (curHover === state) return;
      curHover = state;
      redraw();
      tex.needsUpdate = true;
    },
    setAppearance(nextLabel, nextAccent, active = false) {
      if (curLabel === nextLabel && curAccent === nextAccent && curActive === active) return;
      curLabel = nextLabel;
      curAccent = nextAccent;
      curActive = active;
      redraw();
      tex.needsUpdate = true;
    },
  };
  return mesh;
}

export function createConsoleStatusBar(width = 1.18) {
  const H = 0.096;
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 104;
  const ctx = canvas.getContext('2d');

  let state = {
    cue: '00 · OPEN',
    headline: 'Making Before Knowing',
    status: 'Connecting…',
    connected: false,
    students: 0,
    soundLabel: '',
  };

  function redraw() {
    ctx.fillStyle = '#0c1118';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#4f4a3f';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);

    // Sync status indicator dot
    ctx.fillStyle = state.connected ? '#7be8b8' : '#f090a2';
    ctx.beginPath();
    ctx.arc(34, 52, 10, 0, Math.PI * 2);
    ctx.fill();

    // Act cue + headline
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e2d4b7';
    ctx.font = `700 22px ${FONT_MONO}`;
    ctx.fillText(state.cue.slice(0, 26), 58, 34);

    ctx.fillStyle = '#f4f6f9';
    ctx.font = `600 25px ${FONT_SANS}`;
    const trimmed = state.headline.length > 52 ? `${state.headline.slice(0, 51)}…` : state.headline;
    ctx.fillText(trimmed, 58, 72);

    // Right status readout: student count, sync state, optional audio cue
    ctx.textAlign = 'right';
    ctx.fillStyle = '#c8d2df';
    ctx.font = `400 22px ${FONT_MONO}`;
    const rightTop = `${state.students} student${state.students === 1 ? '' : 's'} · ${state.status}`;
    ctx.fillText(rightTop, canvas.width - 28, 34);
    if (state.soundLabel) {
      ctx.fillStyle = state.soundLabel.includes('On') ? '#e2d4b7' : '#9aa9bc';
      ctx.fillText(state.soundLabel, canvas.width - 28, 72);
    }
  }
  redraw();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, H), mat);
  mesh.userData = {
    update(next) {
      state = { ...state, ...next };
      redraw();
      tex.needsUpdate = true;
    },
    redraw() {
      redraw();
      tex.needsUpdate = true;
    },
  };
  return mesh;
}

export function createSpatialBeacon({
  tag = 'STUDENT',
  note = '',
  color = '#7be8b8',
  compact = false,
  badgeOffsetY = 0.24,
}) {
  const group = new THREE.Group();
  const c = new THREE.Color(color);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(compact ? 0.024 : 0.030, 16, 16),
    new THREE.MeshBasicMaterial({ color: c })
  );
  group.add(core);

  const ringMat = new THREE.MeshBasicMaterial({
    color: c, transparent: true, opacity: 0.9, side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.044, 0.058, 32), ringMat);
  group.add(ring);

  const stemH = Math.max(0.08, badgeOffsetY - 0.07);
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.003, 0.003, stemH, 8),
    new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85 })
  );
  stem.position.y = stemH * 0.5;
  group.add(stem);

  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 520;
  labelCanvas.height = 136;
  const ctx = labelCanvas.getContext('2d');
  ctx.fillStyle = 'rgba(12, 17, 24, 0.96)';
  ctx.fillRect(6, 6, 508, 124);
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, 508, 124);

  ctx.fillStyle = color;
  ctx.font = `700 28px ${FONT_MONO}`;
  ctx.fillText(tag, 26, note ? 48 : 80);

  if (note) {
    ctx.fillStyle = '#f4f6f9';
    ctx.font = `600 38px ${FONT_SANS}`;
    ctx.fillText(note.slice(0, 22), 26, 102);
  }

  const tex = new THREE.CanvasTexture(labelCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const badgeMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const badge = new THREE.Sprite(badgeMat);
  badge.scale.set(compact ? 0.50 : 0.60, compact ? 0.132 : 0.158, 1);
  badge.position.set(0, badgeOffsetY, 0);
  badge.renderOrder = 12;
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

export function disposeObject3D(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry && typeof obj.geometry.dispose === 'function') {
      obj.geometry.dispose();
    }
    const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
    for (const m of mats) {
      if (m.map && typeof m.map.dispose === 'function') m.map.dispose();
      if (typeof m.dispose === 'function') m.dispose();
    }
  });
}
