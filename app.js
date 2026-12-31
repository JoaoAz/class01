import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { PALETTES, PANEL_SPECS, createSpatialPanel, createConsoleButton } from './panelFactory.js';
import { LiveSyncClient } from './syncTransport.js';

// ---------------------------------------------------------------------------
// 1. Role, Room & DOM Elements
// ---------------------------------------------------------------------------
const params = new URLSearchParams(window.location.search);
let role = params.get('role') === 'host' ? 'host' : 'viewer';
const roomCode = (params.get('room') || 'class01').replace(/[^a-zA-Z0-9_-]/g, '') || 'class01';

let viewerCamMode = 'director'; // 'director' | 'orbit' | 'pov'
let currentLayout = 'arc';      // 'arc' | 'corridor' | 'ring'
let currentPalette = 0;
let focusedPanel = -1;
let xrMode = 'desktop';         // 'desktop' | 'vr' | 'mr'
let hostOnline = false;
let hostModeRemote = 'desktop';
let transportConnected = false;
let transportLabel = 'Connecting…';

const canvas = document.getElementById('stage');
const statusDot = document.getElementById('statusDot');
const roleBadge = document.getElementById('roleBadge');
const statusText = document.getElementById('statusText');
const presenceText = document.getElementById('presenceText');
const hostControls = document.getElementById('hostControls');
const viewerControls = document.getElementById('viewerControls');
const bottomHint = document.getElementById('bottomHint');
const btnMR = document.getElementById('btnMR');
const btnVR = document.getElementById('btnVR');
const btnLayout = document.getElementById('btnLayout');
const btnPalette = document.getElementById('btnPalette');
const btnReset = document.getElementById('btnReset');
const urlDrawer = document.getElementById('urlDrawer');
const toastEl = document.getElementById('toast');

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

// ---------------------------------------------------------------------------
// 2. Three.js Renderer, Scene, Camera, Lighting (Fora de Eixo Architecture)
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');

const scene = new THREE.Scene();
scene.background = new THREE.Color(PALETTES[0].bg);
scene.fog = new THREE.FogExp2(PALETTES[0].fog, 0.085);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.05, 80);
camera.position.set(0, 2.02, 3.25);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.set(0, 1.50, -1.45);
controls.maxPolarAngle = Math.PI * 0.54;
controls.minDistance = 0.9;
controls.maxDistance = 11.5;
controls.enabled = false;

const ambientLight = new THREE.AmbientLight(PALETTES[0].ambient, 0.95);
scene.add(ambientLight);
const keyLight = new THREE.DirectionalLight(0xd9eeff, 1.15);
keyLight.position.set(2.5, 5.2, 2.0);
scene.add(keyLight);

const envGroup = new THREE.Group();
scene.add(envGroup);

const floorGrid = new THREE.GridHelper(24, 48, PALETTES[0].grid, 0x131d2a);
floorGrid.position.y = 0.001;
floorGrid.material.transparent = true;
floorGrid.material.opacity = 0.65;
envGroup.add(floorGrid);

const platformGroup = new THREE.Group();
scene.add(platformGroup);

const glassDisc = new THREE.Mesh(
  new THREE.CylinderGeometry(0.75, 0.75, 0.025, 64),
  new THREE.MeshPhysicalMaterial({
    color: 0x0b121c, roughness: 0.18, metalness: 0.2,
    transparent: true, opacity: 0.72,
  })
);
glassDisc.position.y = 0.012;
platformGroup.add(glassDisc);

const rimMat = new THREE.MeshBasicMaterial({ color: PALETTES[0].rim });
const glassRim = new THREE.Mesh(new THREE.TorusGeometry(0.755, 0.008, 12, 96), rimMat);
glassRim.rotation.x = Math.PI / 2;
glassRim.position.y = 0.025;
platformGroup.add(glassRim);

const eclipseGroup = new THREE.Group();
eclipseGroup.position.set(0, 2.35, -8.5);
const eclipseCore = new THREE.Mesh(
  new THREE.CircleGeometry(1.42, 64),
  new THREE.MeshBasicMaterial({ color: 0x04070c })
);
const eclipseRingMat = new THREE.MeshBasicMaterial({
  color: PALETTES[0].rim, transparent: true, opacity: 0.52, side: THREE.DoubleSide,
});
const eclipseRing = new THREE.Mesh(new THREE.RingGeometry(1.41, 1.50, 96), eclipseRingMat);
eclipseGroup.add(eclipseCore, eclipseRing);
envGroup.add(eclipseGroup);

const moteCount = 260;
const motePos = new Float32Array(moteCount * 3);
for (let i = 0; i < moteCount; i++) {
  motePos[i * 3 + 0] = (Math.random() - 0.5) * 14;
  motePos[i * 3 + 1] = 0.3 + Math.random() * 4.5;
  motePos[i * 3 + 2] = (Math.random() - 0.5) * 14 - 1.5;
}
const moteGeo = new THREE.BufferGeometry();
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
const moteMat = new THREE.PointsMaterial({
  color: PALETTES[0].rim, size: 0.022, transparent: true, opacity: 0.38,
});
const motes = new THREE.Points(moteGeo, moteMat);
envGroup.add(motes);

// ---------------------------------------------------------------------------
// 3. The 5 Spatial Panels + Target Interpolation Buffers
// ---------------------------------------------------------------------------
const panels = [];
const panelHitboxes = [];
const panelTargets = [];

for (const spec of PANEL_SPECS) {
  const panel = createSpatialPanel(spec);
  scene.add(panel);
  panels.push(panel);
  panelHitboxes.push(panel.userData.slab);
  panelTargets.push({
    p: new THREE.Vector3(0, 1.54, -2.6),
    q: new THREE.Quaternion(),
    s: 1.0,
    grab: -1,
  });
}

function computeLayoutTargets(layoutName) {
  const n = panels.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const dummy = new THREE.Object3D();

    if (layoutName === 'arc') {
      const t = (i / (n - 1)) * 2 - 1;
      const angle = t * 1.01;
      const r = 3.15;
      pos.set(Math.sin(angle) * r, 1.54, -Math.cos(angle) * r + 0.15);
      dummy.position.copy(pos);
      dummy.lookAt(0, 1.54, 0.15);
      quat.copy(dummy.quaternion);
    } else if (layoutName === 'corridor') {
      const side = i % 2 === 0 ? -1 : 1;
      pos.set(side * 1.32, 1.50, -1.45 - i * 1.05);
      dummy.position.copy(pos);
      dummy.lookAt(0, 1.50, pos.z + 1.55);
      quat.copy(dummy.quaternion);
    } else if (layoutName === 'ring') {
      const angle = (i / n) * Math.PI * 2;
      const r = 2.65;
      pos.set(Math.sin(angle) * r, 1.54, -Math.cos(angle) * r);
      dummy.position.copy(pos);
      dummy.lookAt(0, 1.54, 0);
      quat.copy(dummy.quaternion);
    }
    out.push({ p: pos, q: quat, s: 1.0 });
  }
  return out;
}

function applyFormation(layoutName, snap = false) {
  currentLayout = layoutName;
  focusedPanel = -1;
  const targets = computeLayoutTargets(layoutName);
  for (let i = 0; i < panels.length; i++) {
    panelTargets[i].p.copy(targets[i].p);
    panelTargets[i].q.copy(targets[i].q);
    panelTargets[i].s = targets[i].s;
    panelTargets[i].grab = -1;
    if (snap) {
      panels[i].position.copy(targets[i].p);
      panels[i].quaternion.copy(targets[i].q);
      panels[i].scale.setScalar(targets[i].s);
    }
  }
  const nice = layoutName.charAt(0).toUpperCase() + layoutName.slice(1);
  btnLayout.textContent = `Layout: ${nice}`;
}

function focusPanel(idx) {
  if (focusedPanel === idx) {
    applyFormation(currentLayout, false);
    return;
  }
  focusedPanel = idx;
  const base = computeLayoutTargets(currentLayout);
  for (let i = 0; i < panels.length; i++) {
    if (i === idx) {
      panelTargets[i].p.set(0, 1.54, -1.65);
      panelTargets[i].q.set(0, 0, 0, 1);
      panelTargets[i].s = 1.38;
    } else {
      panelTargets[i].p.copy(base[i].p).multiplyScalar(1.18);
      panelTargets[i].p.y = 1.50;
      panelTargets[i].q.copy(base[i].q);
      panelTargets[i].s = 0.82;
    }
  }
}

function applyPalette(idx) {
  currentPalette = ((idx % PALETTES.length) + PALETTES.length) % PALETTES.length;
  const pal = PALETTES[currentPalette];
  if (xrMode !== 'mr') {
    scene.background = new THREE.Color(pal.bg);
    scene.fog = new THREE.FogExp2(pal.fog, 0.085);
  }
  ambientLight.color.setHex(pal.ambient);
  rimMat.color.setHex(pal.rim);
  eclipseRingMat.color.setHex(pal.rim);
  moteMat.color.setHex(pal.rim);
  floorGrid.material.color?.setHex?.(pal.grid);
  btnPalette.textContent = `Palette: ${pal.name}`;
}

applyFormation('arc', true);

// ---------------------------------------------------------------------------
// 4. Floating In-VR / MR Waist Console
// ---------------------------------------------------------------------------
const vrConsole = new THREE.Group();
vrConsole.position.set(0, 0.88, -0.78);
vrConsole.rotation.x = -0.45;
vrConsole.visible = false;
scene.add(vrConsole);

const consoleButtons = [];
const btnDefs = [
  ['ARC', 'arc', '#42BEFF'],
  ['CORRIDOR', 'corridor', '#42BEFF'],
  ['RING', 'ring', '#42BEFF'],
  ['PALETTE', 'palette', '#E2D4B7'],
  ['RESET', 'reset', '#E66A84'],
];
btnDefs.forEach(([label, action, color], i) => {
  const b = createConsoleButton(label, action, 0.21, color);
  b.position.x = (i - 2) * 0.23;
  vrConsole.add(b);
  consoleButtons.push(b);
});

// ---------------------------------------------------------------------------
// 5. Remote Host Avatar (Visible to Desktop Viewers)
// ---------------------------------------------------------------------------
const remoteAvatar = new THREE.Group();
remoteAvatar.visible = false;
scene.add(remoteAvatar);

const headGroup = new THREE.Group();
const headRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.11, 0.005, 12, 48),
  new THREE.MeshBasicMaterial({ color: 0x42beff, transparent: true, opacity: 0.72 })
);
headRing.rotation.x = Math.PI / 2;
const visorArc = new THREE.Mesh(
  new THREE.CylinderGeometry(0.115, 0.115, 0.055, 24, 1, true, Math.PI * 0.72, Math.PI * 0.56),
  new THREE.MeshBasicMaterial({ color: 0x42beff, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
);
headGroup.add(headRing, visorArc);
remoteAvatar.add(headGroup);

const JOINT_NAMES = [
  'wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip',
  'index-finger-metacarpal', 'index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate', 'index-finger-phalanx-distal', 'index-finger-tip',
  'middle-finger-metacarpal', 'middle-finger-phalanx-proximal', 'middle-finger-phalanx-intermediate', 'middle-finger-phalanx-distal', 'middle-finger-tip',
  'ring-finger-metacarpal', 'ring-finger-phalanx-proximal', 'ring-finger-phalanx-intermediate', 'ring-finger-phalanx-distal', 'ring-finger-tip',
  'pinky-finger-metacarpal', 'pinky-finger-phalanx-proximal', 'pinky-finger-phalanx-intermediate', 'pinky-finger-phalanx-distal', 'pinky-finger-tip',
];

function createHandVisual() {
  const g = new THREE.Group();
  g.visible = false;

  const orbMat = new THREE.MeshBasicMaterial({ color: 0x42beff });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 16), orbMat);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x42beff, transparent: true, opacity: 0.7, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.032, 0.040, 24), ringMat);
  ring.rotation.x = Math.PI / 2;
  g.add(orb, ring);

  const rayGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -3.5),
  ]);
  const rayMat = new THREE.LineBasicMaterial({ color: 0x42beff, transparent: true, opacity: 0.65 });
  const ray = new THREE.Line(rayGeo, rayMat);
  g.add(ray);

  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 12), new THREE.MeshBasicMaterial({ color: 0xe2d4b7 }));
  dot.position.set(0, 0, -2.5);
  g.add(dot);

  const jointBuf = new Float32Array(JOINT_NAMES.length * 3);
  const jointGeo = new THREE.BufferGeometry();
  jointGeo.setAttribute('position', new THREE.BufferAttribute(jointBuf, 3));
  const jointPts = new THREE.Points(
    jointGeo,
    new THREE.PointsMaterial({ color: 0x76e0ff, size: 0.018, transparent: true, opacity: 0.95 })
  );
  jointPts.visible = false;
  scene.add(jointPts);

  g.userData = { orbMat, ringMat, ray, rayMat, dot, jointPts, jointGeo, jointBuf };
  return g;
}

const remoteHands = [createHandVisual(), createHandVisual()];
remoteAvatar.add(remoteHands[0], remoteHands[1]);

const remoteTarget = {
  headP: new THREE.Vector3(0, 1.6, 0),
  headQ: new THREE.Quaternion(),
  hands: [
    { active: false, pinch: false, p: new THREE.Vector3(), q: new THREE.Quaternion(), hitDist: 3.5, hit: -1, joints: null },
    { active: false, pinch: false, p: new THREE.Vector3(), q: new THREE.Quaternion(), hitDist: 3.5, hit: -1, joints: null },
  ],
};

// ---------------------------------------------------------------------------
// 6. Quest 3 WebXR Controllers + Hand Tracking Manipulation
// ---------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const tmpMat4 = new THREE.Matrix4();
const tmpVec3A = new THREE.Vector3();
const tmpVec3B = new THREE.Vector3();
const tmpQuatA = new THREE.Quaternion();

const xrHands = [0, 1].map((idx) => {
  const controller = renderer.xr.getController(idx);
  const hand = renderer.xr.getHand(idx);
  scene.add(controller);
  scene.add(hand);

  const vis = createHandVisual();
  vis.visible = true;
  controller.add(vis);

  const localJointBuf = new Float32Array(JOINT_NAMES.length * 3);
  const localJointGeo = new THREE.BufferGeometry();
  localJointGeo.setAttribute('position', new THREE.BufferAttribute(localJointBuf, 3));
  const localJointPts = new THREE.Points(
    localJointGeo,
    new THREE.PointsMaterial({ color: 0x76e0ff, size: 0.016, transparent: true, opacity: 0.9 })
  );
  localJointPts.visible = false;
  scene.add(localJointPts);

  const state = {
    idx, controller, hand, vis, localJointPts, localJointGeo, localJointBuf,
    connected: false, inputSource: null,
    isGrabbing: false, grabPanelId: -1, grabOffsetMatrix: new THREE.Matrix4(),
    hoverPanelId: -1, hoverConsoleBtn: null, hitDist: 3.5, hasHandJoints: false,
  };

  controller.addEventListener('connected', (e) => {
    state.connected = true;
    state.inputSource = e.data;
    vis.visible = true;
  });
  controller.addEventListener('disconnected', () => {
    releaseHandGrab(state);
    state.connected = false;
    state.inputSource = null;
    vis.visible = false;
    localJointPts.visible = false;
  });

  controller.addEventListener('selectstart', () => onXRPress(state));
  controller.addEventListener('selectend', () => releaseHandGrab(state));
  controller.addEventListener('squeezestart', () => onXRPress(state));
  controller.addEventListener('squeezeend', () => releaseHandGrab(state));

  return state;
});

const twoHand = {
  active: false, panelId: -1, initialDist: 1, initialScale: 1,
  initialMid: new THREE.Vector3(), initialPanelPos: new THREE.Vector3(),
  initialAngle: 0, initialPanelQuat: new THREE.Quaternion(),
};

function getControllerRay(ctrl) {
  tmpMat4.identity().extractRotation(ctrl.matrixWorld);
  const origin = new THREE.Vector3().setFromMatrixPosition(ctrl.matrixWorld);
  const dir = new THREE.Vector3(0, 0, -1).applyMatrix4(tmpMat4).normalize();
  return { origin, dir };
}

function onXRPress(handState) {
  if (role !== 'host') return;
  const { origin, dir } = getControllerRay(handState.controller);
  raycaster.set(origin, dir);

  if (vrConsole.visible) {
    const btnHits = raycaster.intersectObjects(consoleButtons, false);
    if (btnHits.length > 0) {
      triggerConsoleAction(btnHits[0].object.userData.action);
      return;
    }
  }

  let hitPanelId = -1;
  const hits = raycaster.intersectObjects(panelHitboxes, false);
  if (hits.length > 0) {
    hitPanelId = hits[0].object.userData.panelId;
  } else {
    for (let i = 0; i < panels.length; i++) {
      if (origin.distanceTo(panels[i].position) < 0.52) {
        hitPanelId = i;
        break;
      }
    }
  }
  if (hitPanelId === -1) return;

  handState.isGrabbing = true;
  handState.grabPanelId = hitPanelId;
  focusedPanel = -1;

  const other = xrHands[1 - handState.idx];
  if (other.isGrabbing && other.grabPanelId === hitPanelId) {
    const pA = new THREE.Vector3().setFromMatrixPosition(xrHands[0].controller.matrixWorld);
    const pB = new THREE.Vector3().setFromMatrixPosition(xrHands[1].controller.matrixWorld);
    twoHand.active = true;
    twoHand.panelId = hitPanelId;
    twoHand.initialDist = Math.max(0.08, pA.distanceTo(pB));
    twoHand.initialScale = panels[hitPanelId].scale.x;
    twoHand.initialMid.addVectors(pA, pB).multiplyScalar(0.5);
    twoHand.initialPanelPos.copy(panels[hitPanelId].position);
    twoHand.initialAngle = Math.atan2(pB.z - pA.z, pB.x - pA.x);
    twoHand.initialPanelQuat.copy(panels[hitPanelId].quaternion);
    return;
  }

  const panel = panels[hitPanelId];
  handState.controller.updateMatrixWorld(true);
  panel.updateMatrixWorld(true);
  const invCtrl = handState.controller.matrixWorld.clone().invert();
  handState.grabOffsetMatrix.multiplyMatrices(invCtrl, panel.matrixWorld);
  panelTargets[hitPanelId].grab = handState.idx;
}

function releaseHandGrab(handState) {
  if (!handState.isGrabbing) return;
  const pid = handState.grabPanelId;
  handState.isGrabbing = false;
  handState.grabPanelId = -1;

  if (twoHand.active && twoHand.panelId === pid) {
    twoHand.active = false;
    twoHand.panelId = -1;
    const other = xrHands[1 - handState.idx];
    if (other.isGrabbing && other.grabPanelId === pid) {
      const panel = panels[pid];
      other.controller.updateMatrixWorld(true);
      panel.updateMatrixWorld(true);
      const invCtrl = other.controller.matrixWorld.clone().invert();
      other.grabOffsetMatrix.multiplyMatrices(invCtrl, panel.matrixWorld);
    }
  }
  if (pid >= 0 && panelTargets[pid].grab === handState.idx) {
    panelTargets[pid].grab = -1;
  }
  broadcastHost(true);
}

function triggerConsoleAction(act) {
  if (act === 'arc' || act === 'corridor' || act === 'ring') {
    applyFormation(act, false);
    showToast(`Formation: ${act.toUpperCase()}`);
  } else if (act === 'palette') {
    applyPalette(currentPalette + 1);
    showToast(`Palette: ${PALETTES[currentPalette].name}`);
  } else if (act === 'reset') {
    applyFormation('arc', false);
    applyPalette(0);
    showToast('Stage reset');
  }
  broadcastHost(true);
}

// ---------------------------------------------------------------------------
// 7. Desktop Host Mouse/Keyboard Manipulation
// ---------------------------------------------------------------------------
const mouseNdc = new THREE.Vector2();
const dragPlane = new THREE.Plane();
const dragHitPoint = new THREE.Vector3();
const dragOffset = new THREE.Vector3();
let desktopGrabId = -1;
let desktopHoverId = -1;
let desktopRayHit = new THREE.Vector3(0, 1.5, -2.5);

function updateMouseNdc(e) {
  const rect = canvas.getBoundingClientRect();
  mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

canvas.addEventListener('pointerdown', (e) => {
  if (role !== 'host' || renderer.xr.isPresenting || e.button !== 0) return;
  updateMouseNdc(e);
  raycaster.setFromCamera(mouseNdc, camera);
  const hits = raycaster.intersectObjects(panelHitboxes, false);
  if (hits.length > 0) {
    desktopGrabId = hits[0].object.userData.panelId;
    focusedPanel = -1;
    const panel = panels[desktopGrabId];
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    dragPlane.setFromNormalAndCoplanarPoint(camDir.negate(), hits[0].point);
    dragOffset.subVectors(panel.position, hits[0].point);
    panelTargets[desktopGrabId].grab = 1;
    canvas.setPointerCapture(e.pointerId);
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (role !== 'host' || renderer.xr.isPresenting) return;
  updateMouseNdc(e);
  raycaster.setFromCamera(mouseNdc, camera);

  if (desktopGrabId >= 0) {
    if (raycaster.ray.intersectPlane(dragPlane, dragHitPoint)) {
      const nextPos = dragHitPoint.clone().add(dragOffset);
      nextPos.y = Math.max(0.45, Math.min(3.5, nextPos.y));
      panels[desktopGrabId].position.copy(nextPos);
      panelTargets[desktopGrabId].p.copy(nextPos);
      desktopRayHit.copy(nextPos);
    }
    return;
  }

  const hits = raycaster.intersectObjects(panelHitboxes, false);
  if (hits.length > 0) {
    desktopHoverId = hits[0].object.userData.panelId;
    desktopRayHit.copy(hits[0].point);
    canvas.style.cursor = 'grab';
  } else {
    desktopHoverId = -1;
    raycaster.ray.at(3.2, desktopRayHit);
    canvas.style.cursor = 'default';
  }
});

canvas.addEventListener('pointerup', () => {
  if (desktopGrabId >= 0) {
    panelTargets[desktopGrabId].grab = -1;
    desktopGrabId = -1;
    canvas.style.cursor = 'default';
    broadcastHost(true);
  }
});

canvas.addEventListener('wheel', (e) => {
  if (role !== 'host' || renderer.xr.isPresenting) return;
  const id = desktopGrabId >= 0 ? desktopGrabId : desktopHoverId;
  if (id < 0) return;
  e.preventDefault();
  const panel = panels[id];
  const dir = new THREE.Vector3().subVectors(panel.position, camera.position).normalize();
  const delta = -Math.sign(e.deltaY) * 0.16;
  panel.position.addScaledVector(dir, delta);
  if (panel.position.distanceTo(camera.position) < 0.7) {
    panel.position.copy(camera.position).addScaledVector(dir, 0.7);
  }
  panelTargets[id].p.copy(panel.position);
}, { passive: false });

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'h') {
    document.body.classList.toggle('hud-hidden');
    return;
  }
  if (role === 'viewer') {
    if (k === '1') setViewerCamera('director');
    if (k === '2') setViewerCamera('orbit');
    if (k === '3') setViewerCamera('pov');
    return;
  }
  const activeId = desktopGrabId >= 0 ? desktopGrabId : desktopHoverId;
  if (k === 'q' && activeId >= 0) {
    panels[activeId].rotateY(0.14);
    panelTargets[activeId].q.copy(panels[activeId].quaternion);
  } else if (k === 'e' && activeId >= 0) {
    panels[activeId].rotateY(-0.14);
    panelTargets[activeId].q.copy(panels[activeId].quaternion);
  } else if ((k === '=' || k === '+' || k === ']') && activeId >= 0) {
    const ns = Math.min(2.2, panels[activeId].scale.x + 0.08);
    panels[activeId].scale.setScalar(ns);
    panelTargets[activeId].s = ns;
  } else if ((k === '-' || k === '[') && activeId >= 0) {
    const ns = Math.max(0.5, panels[activeId].scale.x - 0.08);
    panels[activeId].scale.setScalar(ns);
    panelTargets[activeId].s = ns;
  } else if (k === 'r') {
    triggerConsoleAction('reset');
  } else if (k === 'l') {
    const next = currentLayout === 'arc' ? 'corridor' : currentLayout === 'corridor' ? 'ring' : 'arc';
    triggerConsoleAction(next);
  } else if (k === 'p') {
    triggerConsoleAction('palette');
  } else if (['1', '2', '3', '4', '5'].includes(k)) {
    focusPanel(Number(k) - 1);
    broadcastHost(true);
  }
});

// ---------------------------------------------------------------------------
// 8. Dual-Mode Live Sync (Local LAN WSS OR Online GitHub Pages / Vercel MQTT-WSS)
// ---------------------------------------------------------------------------
let lastSendTime = 0;
let recvCount = 0;
let lastHzTime = performance.now();
let measuredHz = 0;

function applyRemoteState(st, snap) {
  if (st.mode) hostModeRemote = st.mode;
  if (st.host?.mode) hostModeRemote = st.host.mode;
  if (st.layout && st.layout !== currentLayout) {
    currentLayout = st.layout;
    btnLayout.textContent = `Layout: ${currentLayout.charAt(0).toUpperCase() + currentLayout.slice(1)}`;
  }
  if (st.palette !== undefined && st.palette !== currentPalette) {
    applyPalette(st.palette);
  }
  if (st.focusedPanel !== undefined) focusedPanel = st.focusedPanel;

  if (Array.isArray(st.panels)) {
    for (const rp of st.panels) {
      const t = panelTargets[rp.id];
      if (!t) continue;
      t.p.set(rp.p[0], rp.p[1], rp.p[2]);
      t.q.set(rp.q[0], rp.q[1], rp.q[2], rp.q[3]);
      t.s = rp.s ?? 1.0;
      t.grab = rp.grab ?? -1;
      if (snap) {
        panels[rp.id].position.copy(t.p);
        panels[rp.id].quaternion.copy(t.q);
        panels[rp.id].scale.setScalar(t.s);
      }
    }
  }

  const h = st.host || st;
  if (h.head && h.head.p && h.head.q) {
    remoteTarget.headP.set(h.head.p[0], h.head.p[1], h.head.p[2]);
    remoteTarget.headQ.set(h.head.q[0], h.head.q[1], h.head.q[2], h.head.q[3]);
    if (snap) {
      headGroup.position.copy(remoteTarget.headP);
      headGroup.quaternion.copy(remoteTarget.headQ);
    }
  }
  if (Array.isArray(h.hands)) {
    for (let i = 0; i < 2; i++) {
      const rh = h.hands[i];
      if (!rh) continue;
      const rt = remoteTarget.hands[i];
      rt.active = Boolean(rh.active);
      rt.pinch = Boolean(rh.pinch);
      rt.hit = rh.hit ?? -1;
      rt.hitDist = rh.hitDist ?? 3.5;
      rt.joints = rh.joints || null;
      if (rh.p) rt.p.set(rh.p[0], rh.p[1], rh.p[2]);
      if (rh.q) rt.q.set(rh.q[0], rh.q[1], rh.q[2], rh.q[3]);
      if (snap) {
        remoteHands[i].position.copy(rt.p);
        remoteHands[i].quaternion.copy(rt.q);
      }
    }
  }
  if (role === 'viewer') remoteAvatar.visible = true;
}

const sync = new LiveSyncClient({
  room: roomCode,
  role,
  onStatus: ({ connected, label }) => {
    transportConnected = connected;
    transportLabel = label;
    updateHudState();
    if (connected && role === 'host') broadcastHost(true);
  },
  onSnapshot: (st) => {
    if (role === 'viewer') applyRemoteState(st, true);
  },
  onSync: (msg) => {
    if (role === 'viewer') {
      recvCount++;
      applyRemoteState(msg, false);
    }
  },
  onPresence: ({ viewers, hostActive, hostMode }) => {
    hostOnline = hostActive;
    hostModeRemote = hostMode || hostModeRemote;
    presenceText.textContent = `${viewers} viewer${viewers === 1 ? '' : 's'} · ${hostActive ? `host live (${hostModeRemote.toUpperCase()})` : 'waiting for host'}`;
    if (role === 'viewer') remoteAvatar.visible = hostActive;
  },
  onHostOffline: () => {
    hostOnline = false;
    if (role === 'viewer') remoteAvatar.visible = false;
  },
});

const r4 = (v) => Math.round(v * 10000) / 10000;
const r3 = (v) => Math.round(v * 1000) / 1000;

function broadcastHost(force = false) {
  if (role !== 'host' || !transportConnected) return;
  const now = performance.now();
  const minInterval = sync.transport === 'local' ? 33 : 42; // ~30 Hz local, ~24 Hz public internet
  if (!force && now - lastSendTime < minInterval) return;
  lastSendTime = now;

  const headCam = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
  headCam.getWorldPosition(tmpVec3A);
  headCam.getWorldQuaternion(tmpQuatA);

  const handsPayload = [0, 1].map((i) => {
    if (renderer.xr.isPresenting) {
      const hs = xrHands[i];
      if (!hs.connected) return { active: false };
      const p = new THREE.Vector3().setFromMatrixPosition(hs.controller.matrixWorld);
      const q = new THREE.Quaternion().setFromRotationMatrix(
        tmpMat4.identity().extractRotation(hs.controller.matrixWorld)
      );
      let joints = null;
      if (hs.hasHandJoints) {
        joints = [];
        for (let j = 0; j < hs.localJointBuf.length; j++) joints.push(r3(hs.localJointBuf[j]));
      }
      return {
        active: true,
        pinch: hs.isGrabbing,
        p: [r4(p.x), r4(p.y), r4(p.z)],
        q: [r4(q.x), r4(q.y), r4(q.z), r4(q.w)],
        hit: hs.isGrabbing ? hs.grabPanelId : hs.hoverPanelId,
        hitDist: r3(hs.hitDist),
        joints,
      };
    } else if (i === 1) {
      const origin = new THREE.Vector3(0.28, 1.28, 0.18);
      const dummy = new THREE.Object3D();
      dummy.position.copy(origin);
      dummy.lookAt(desktopRayHit);
      dummy.rotateY(Math.PI);
      return {
        active: true,
        pinch: desktopGrabId >= 0,
        p: [r4(origin.x), r4(origin.y), r4(origin.z)],
        q: [r4(dummy.quaternion.x), r4(dummy.quaternion.y), r4(dummy.quaternion.z), r4(dummy.quaternion.w)],
        hit: desktopGrabId >= 0 ? desktopGrabId : desktopHoverId,
        hitDist: r3(origin.distanceTo(desktopRayHit)),
        joints: null,
      };
    }
    return { active: false };
  });

  const panelsPayload = panels.map((pl, id) => ({
    id,
    p: [r4(pl.position.x), r4(pl.position.y), r4(pl.position.z)],
    q: [r4(pl.quaternion.x), r4(pl.quaternion.y), r4(pl.quaternion.z), r4(pl.quaternion.w)],
    s: r3(pl.scale.x),
    grab: panelTargets[id].grab,
  }));

  sync.sendHostState({
    mode: xrMode,
    head: {
      p: [r4(tmpVec3A.x), r4(tmpVec3A.y), r4(tmpVec3A.z)],
      q: [r4(tmpQuatA.x), r4(tmpQuatA.y), r4(tmpQuatA.z), r4(tmpQuatA.w)],
    },
    hands: handsPayload,
    panels: panelsPayload,
    layout: currentLayout,
    palette: currentPalette,
    focusedPanel,
  }, force);
}

// ---------------------------------------------------------------------------
// 9. WebXR Session Launch (Passthrough MR + Immersive VR)
// ---------------------------------------------------------------------------
async function checkXRSupport() {
  if (!navigator.xr) {
    btnMR.textContent = 'WebXR N/A (Desktop)';
    btnVR.textContent = 'Use Mouse / Quest';
    return;
  }
  try {
    const arOk = await navigator.xr.isSessionSupported('immersive-ar');
    const vrOk = await navigator.xr.isSessionSupported('immersive-vr');
    btnMR.disabled = !arOk;
    btnVR.disabled = !vrOk;
    if (!arOk) btnMR.textContent = 'MR (Quest 3 Only)';
    if (!vrOk) btnVR.textContent = 'VR (Headset Only)';
  } catch {
    btnMR.disabled = true;
    btnVR.disabled = true;
  }
}

async function startXR(mode) {
  if (!navigator.xr) return;
  try {
    const session = await navigator.xr.requestSession(mode, {
      optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'],
    });
    xrMode = mode === 'immersive-ar' ? 'mr' : 'vr';
    vrConsole.visible = true;

    if (xrMode === 'mr') {
      scene.background = null;
      scene.fog = null;
      envGroup.visible = false;
      renderer.setClearAlpha(0);
    } else {
      envGroup.visible = true;
      renderer.setClearAlpha(1);
      applyPalette(currentPalette);
    }

    session.addEventListener('end', () => {
      xrMode = 'desktop';
      vrConsole.visible = false;
      envGroup.visible = true;
      renderer.setClearAlpha(1);
      applyPalette(currentPalette);
      for (const hs of xrHands) {
        releaseHandGrab(hs);
        hs.localJointPts.visible = false;
      }
      broadcastHost(true);
      updateHudState();
    });

    await renderer.xr.setSession(session);
    updateHudState();
    broadcastHost(true);
  } catch (err) {
    showToast(`XR failed: ${err.message}`);
  }
}

btnMR.addEventListener('click', () => startXR('immersive-ar'));
btnVR.addEventListener('click', () => startXR('immersive-vr'));

// ---------------------------------------------------------------------------
// 10. UI Wiring & Share URLs
// ---------------------------------------------------------------------------
function setViewerCamera(mode) {
  viewerCamMode = mode;
  document.getElementById('btnCamDirector').classList.toggle('active', mode === 'director');
  document.getElementById('btnCamOrbit').classList.toggle('active', mode === 'orbit');
  document.getElementById('btnCamPov').classList.toggle('active', mode === 'pov');
  controls.enabled = (role === 'viewer' && mode === 'orbit');
  if (mode === 'orbit') controls.target.set(0, 1.50, -1.45);
  showToast(`Camera: ${mode.toUpperCase()}`);
}

function setRole(nextRole) {
  role = nextRole;
  const u = new URL(window.location.href);
  if (role === 'host') u.searchParams.set('role', 'host');
  else u.searchParams.delete('role');
  window.history.replaceState({}, '', u);

  sync.setRole(role);
  if (role === 'host') {
    controls.enabled = false;
    remoteAvatar.visible = false;
    camera.position.set(0, 1.65, 2.35);
    camera.lookAt(0, 1.52, -2.0);
    checkXRSupport();
    broadcastHost(true);
  } else {
    setViewerCamera(viewerCamMode);
    remoteAvatar.visible = hostOnline;
  }
  updateHudState();
}

function updateHudState() {
  const isHost = role === 'host';
  hostControls.style.display = isHost ? 'flex' : 'none';
  viewerControls.style.display = isHost ? 'none' : 'flex';
  roleBadge.textContent = isHost ? `HOST · ${xrMode.toUpperCase()}` : 'VIEWER';
  roleBadge.className = `role-badge ${isHost ? '' : 'viewer'}`;

  statusDot.className = 'dot ' + (transportConnected ? (isHost ? 'host' : 'live') : 'warn');
  statusText.textContent = transportConnected
    ? (isHost ? `${transportLabel} · Live` : (measuredHz > 0 ? `Synced · ${measuredHz} Hz` : transportLabel))
    : transportLabel;

  bottomHint.innerHTML = isHost
    ? '<strong>HOST</strong> · Quest 3: pinch/trigger to grab, both hands to scale · PC: <strong>drag</strong> panel, <strong>scroll</strong> depth, <strong>Q/E</strong> rotate, <strong>1–5</strong> focus, <strong>R</strong> reset'
    : '<strong>VIEWER</strong> · Live mirror of Quest 3 manipulation · <strong>1</strong> Director · <strong>2</strong> Free Orbit (drag/zoom) · <strong>3</strong> Host POV · <strong>H</strong> Hide HUD';
}

btnLayout.addEventListener('click', () => {
  const next = currentLayout === 'arc' ? 'corridor' : currentLayout === 'corridor' ? 'ring' : 'arc';
  triggerConsoleAction(next);
});
btnPalette.addEventListener('click', () => triggerConsoleAction('palette'));
btnReset.addEventListener('click', () => triggerConsoleAction('reset'));
document.getElementById('btnSwitchViewer').addEventListener('click', () => setRole('viewer'));
document.getElementById('btnSwitchHost').addEventListener('click', () => setRole('host'));
document.getElementById('btnCamDirector').addEventListener('click', () => setViewerCamera('director'));
document.getElementById('btnCamOrbit').addEventListener('click', () => setViewerCamera('orbit'));
document.getElementById('btnCamPov').addEventListener('click', () => setViewerCamera('pov'));
document.getElementById('btnHideHud').addEventListener('click', () => document.body.classList.toggle('hud-hidden'));

const toggleDrawer = () => urlDrawer.classList.toggle('hidden');
document.getElementById('btnShare').addEventListener('click', toggleDrawer);
document.getElementById('btnShareV').addEventListener('click', toggleDrawer);
document.getElementById('btnCloseDrawer').addEventListener('click', () => urlDrawer.classList.add('hidden'));

function populateShareUrls(localInfo) {
  document.getElementById('roomCodeLabel').textContent = roomCode;
  if (localInfo && localInfo.hostUrl) {
    document.getElementById('hostUrlText').textContent = localInfo.hostUrl;
    document.getElementById('viewerUrlText').textContent = localInfo.viewerUrl;
    return;
  }
  const base = `${window.location.origin}${window.location.pathname}`;
  const roomQ = roomCode === 'class01' ? '' : `room=${roomCode}`;
  const hostUrl = roomQ ? `${base}?role=host&${roomQ}` : `${base}?role=host`;
  const viewerUrl = roomQ ? `${base}?${roomQ}` : base;
  document.getElementById('hostUrlText').textContent = hostUrl;
  document.getElementById('viewerUrlText').textContent = viewerUrl;
}

// ---------------------------------------------------------------------------
// 11. Main Render & Simulation Loop
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();
const directorPos = new THREE.Vector3(0.0, 2.02, 3.25);
const directorLook = new THREE.Vector3(0, 1.50, -1.65);
const desiredLook = new THREE.Vector3(0, 1.50, -1.65);

function updateHandVisual(vis, active, pinch, hitDist, hitPanel) {
  vis.visible = active;
  if (!active) return;
  const col = pinch ? 0xe2d4b7 : (hitPanel >= 0 ? 0x76e0ff : 0x42beff);
  vis.userData.orbMat.color.setHex(col);
  vis.userData.ringMat.color.setHex(col);
  vis.userData.rayMat.color.setHex(col);
  vis.userData.rayMat.opacity = pinch ? 0.95 : (hitPanel >= 0 ? 0.8 : 0.35);

  const posAttr = vis.userData.ray.geometry.attributes.position;
  posAttr.setXYZ(1, 0, 0, -hitDist);
  posAttr.needsUpdate = true;
  vis.userData.dot.position.set(0, 0, -hitDist);
  vis.userData.dot.visible = hitPanel >= 0 || pinch;
}

renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, clock.getDelta());
  const now = performance.now();

  if (now - lastHzTime >= 1000) {
    measuredHz = recvCount;
    recvCount = 0;
    lastHzTime = now;
    if (role === 'viewer' && transportConnected) {
      statusText.textContent = measuredHz > 0 ? `Synced · ${measuredHz} Hz` : transportLabel;
    }
  }

  motes.rotation.y += dt * 0.018;

  if (role === 'host') {
    const smooth = 1 - Math.exp(-9 * dt);

    if (renderer.xr.isPresenting) {
      for (const hs of xrHands) {
        if (!hs.connected) continue;
        hs.controller.updateMatrixWorld(true);

        hs.hasHandJoints = false;
        if (hs.hand && hs.hand.joints && Object.keys(hs.hand.joints).length > 0) {
          let validCount = 0;
          for (let j = 0; j < JOINT_NAMES.length; j++) {
            const jt = hs.hand.joints[JOINT_NAMES[j]];
            if (jt && jt.visible) {
              hs.localJointBuf[j * 3 + 0] = jt.position.x;
              hs.localJointBuf[j * 3 + 1] = jt.position.y;
              hs.localJointBuf[j * 3 + 2] = jt.position.z;
              validCount++;
            }
          }
          if (validCount > 5) {
            hs.hasHandJoints = true;
            hs.localJointGeo.attributes.position.needsUpdate = true;
            hs.localJointPts.visible = true;
          }
        }
        if (!hs.hasHandJoints) hs.localJointPts.visible = false;

        if (hs.isGrabbing && hs.grabPanelId >= 0 && !twoHand.active && hs.inputSource?.gamepad) {
          const axes = hs.inputSource.gamepad.axes;
          const sx = axes.length >= 4 ? axes[2] : axes[0] || 0;
          const sy = axes.length >= 4 ? axes[3] : axes[1] || 0;
          if (Math.abs(sy) > 0.18) {
            hs.grabOffsetMatrix.elements[14] = THREE.MathUtils.clamp(
              hs.grabOffsetMatrix.elements[14] + sy * dt * 1.6,
              -5.0, -0.45
            );
          }
          if (Math.abs(sx) > 0.25) {
            const pid = hs.grabPanelId;
            const ns = THREE.MathUtils.clamp(panels[pid].scale.x + sx * dt * 0.9, 0.5, 2.2);
            panels[pid].scale.setScalar(ns);
            panelTargets[pid].s = ns;
          }
        }

        const { origin, dir } = getControllerRay(hs.controller);
        raycaster.set(origin, dir);
        hs.hoverPanelId = -1;
        hs.hitDist = 3.5;

        if (!hs.isGrabbing) {
          if (vrConsole.visible) {
            const bh = raycaster.intersectObjects(consoleButtons, false);
            const hitBtn = bh.length > 0 ? bh[0].object : null;
            if (hs.hoverConsoleBtn && hs.hoverConsoleBtn !== hitBtn) {
              hs.hoverConsoleBtn.userData.setHover(false);
            }
            if (hitBtn) {
              hitBtn.userData.setHover(true);
              hs.hitDist = bh[0].distance;
            }
            hs.hoverConsoleBtn = hitBtn;
          }
          const ph = raycaster.intersectObjects(panelHitboxes, false);
          if (ph.length > 0) {
            hs.hoverPanelId = ph[0].object.userData.panelId;
            hs.hitDist = ph[0].distance;
          }
        } else if (hs.grabPanelId >= 0) {
          hs.hitDist = origin.distanceTo(panels[hs.grabPanelId].position);
        }

        updateHandVisual(hs.vis, true, hs.isGrabbing, hs.hitDist, hs.isGrabbing ? hs.grabPanelId : hs.hoverPanelId);
      }

      if (twoHand.active && twoHand.panelId >= 0) {
        const pid = twoHand.panelId;
        const pA = new THREE.Vector3().setFromMatrixPosition(xrHands[0].controller.matrixWorld);
        const pB = new THREE.Vector3().setFromMatrixPosition(xrHands[1].controller.matrixWorld);
        const dist = Math.max(0.08, pA.distanceTo(pB));
        const ns = THREE.MathUtils.clamp(twoHand.initialScale * (dist / twoHand.initialDist), 0.45, 2.4);

        const mid = tmpVec3A.addVectors(pA, pB).multiplyScalar(0.5);
        const deltaMid = tmpVec3B.subVectors(mid, twoHand.initialMid);
        panels[pid].position.copy(twoHand.initialPanelPos).add(deltaMid);
        panels[pid].scale.setScalar(ns);

        const angle = Math.atan2(pB.z - pA.z, pB.x - pA.x);
        const yawQ = tmpQuatA.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -(angle - twoHand.initialAngle));
        panels[pid].quaternion.multiplyQuaternions(yawQ, twoHand.initialPanelQuat);

        panelTargets[pid].p.copy(panels[pid].position);
        panelTargets[pid].q.copy(panels[pid].quaternion);
        panelTargets[pid].s = ns;
      } else {
        for (const hs of xrHands) {
          if (hs.isGrabbing && hs.grabPanelId >= 0) {
            const pid = hs.grabPanelId;
            const worldMat = tmpMat4.multiplyMatrices(hs.controller.matrixWorld, hs.grabOffsetMatrix);
            const p = new THREE.Vector3();
            const q = new THREE.Quaternion();
            const s = new THREE.Vector3();
            worldMat.decompose(p, q, s);
            panels[pid].position.copy(p);
            panels[pid].quaternion.copy(q);
            panelTargets[pid].p.copy(p);
            panelTargets[pid].q.copy(q);
          }
        }
      }
    }

    for (let i = 0; i < panels.length; i++) {
      const grabbed = (desktopGrabId === i) || xrHands.some((h) => h.isGrabbing && h.grabPanelId === i);
      if (!grabbed) {
        panels[i].position.lerp(panelTargets[i].p, smooth);
        panels[i].quaternion.slerp(panelTargets[i].q, smooth);
        panels[i].scale.setScalar(THREE.MathUtils.lerp(panels[i].scale.x, panelTargets[i].s, smooth));
      }
      const hovered = (desktopHoverId === i) || xrHands.some((h) => h.hoverPanelId === i);
      const bMat = panels[i].userData.borderMat;
      if (grabbed) {
        bMat.color.setHex(0xe2d4b7);
        bMat.opacity = 1.0;
      } else if (hovered) {
        bMat.color.setHex(0x76e0ff);
        bMat.opacity = 0.92;
      } else {
        bMat.color.copy(panels[i].userData.baseColor);
        bMat.opacity = 0.42;
      }
    }

    broadcastHost(false);
  } else {
    const kPanel = 1 - Math.exp(-16 * dt);
    const kAvatar = 1 - Math.exp(-18 * dt);
    let activePanelPos = null;

    for (let i = 0; i < panels.length; i++) {
      const t = panelTargets[i];
      panels[i].position.lerp(t.p, kPanel);
      panels[i].quaternion.slerp(t.q, kPanel);
      panels[i].scale.setScalar(THREE.MathUtils.lerp(panels[i].scale.x, t.s, kPanel));

      const isGrab = t.grab >= 0;
      const isHover = remoteTarget.hands.some((h) => h.active && h.hit === i);
      const bMat = panels[i].userData.borderMat;
      if (isGrab) {
        bMat.color.setHex(0xe2d4b7);
        bMat.opacity = 1.0;
        activePanelPos = panels[i].position;
      } else if (isHover) {
        bMat.color.setHex(0x76e0ff);
        bMat.opacity = 0.92;
      } else {
        bMat.color.copy(panels[i].userData.baseColor);
        bMat.opacity = 0.42;
      }
    }

    headGroup.position.lerp(remoteTarget.headP, kAvatar);
    headGroup.quaternion.slerp(remoteTarget.headQ, kAvatar);
    headGroup.visible = (viewerCamMode !== 'pov') && (hostModeRemote !== 'desktop');

    for (let i = 0; i < 2; i++) {
      const rt = remoteTarget.hands[i];
      const hv = remoteHands[i];
      hv.position.lerp(rt.p, kAvatar);
      hv.quaternion.slerp(rt.q, kAvatar);
      updateHandVisual(hv, rt.active, rt.pinch, rt.hitDist, rt.hit);

      if (rt.active && Array.isArray(rt.joints) && rt.joints.length === JOINT_NAMES.length * 3) {
        const buf = hv.userData.jointBuf;
        for (let j = 0; j < buf.length; j++) {
          buf[j] = THREE.MathUtils.lerp(buf[j], rt.joints[j], kAvatar);
        }
        hv.userData.jointGeo.attributes.position.needsUpdate = true;
        hv.userData.jointPts.visible = true;
      } else {
        hv.userData.jointPts.visible = false;
      }
    }

    if (viewerCamMode === 'director') {
      if (activePanelPos) {
        desiredLook.copy(activePanelPos).lerp(new THREE.Vector3(0, 1.50, -1.55), 0.45);
      } else if (focusedPanel >= 0) {
        desiredLook.copy(panels[focusedPanel].position);
      } else {
        desiredLook.set(0, 1.50, -1.55);
      }
      const breatheX = Math.sin(now * 0.00028) * 0.18;
      const desiredPos = tmpVec3A.set(breatheX, 2.02, 3.25);
      if (currentLayout === 'corridor') desiredPos.set(0.0, 1.86, 1.85);
      if (currentLayout === 'ring') desiredPos.set(0.45 + breatheX, 2.28, 3.65);

      directorPos.lerp(desiredPos, 1 - Math.exp(-2.8 * dt));
      directorLook.lerp(desiredLook, 1 - Math.exp(-4.0 * dt));
      camera.position.copy(directorPos);
      camera.lookAt(directorLook);
    } else if (viewerCamMode === 'orbit') {
      controls.update();
    } else if (viewerCamMode === 'pov') {
      const kPov = 1 - Math.exp(-5.0 * dt);
      camera.position.lerp(remoteTarget.headP, kPov);
      camera.quaternion.slerp(remoteTarget.headQ, kPov);
    }
  }

  renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Boot
setRole(role);
sync.start().then((localInfo) => populateShareUrls(localInfo));
