import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import {
  PALETTES,
  PANEL_SPECS,
  createSpatialPanel,
  createConsoleButton,
  createSpatialBeacon,
} from './panelFactory.js';
import {
  SCENE_META,
  createElasticMembraneScene,
  createSwarmScene,
  createSubtractionScene,
} from './scenes.js';
import { LiveSyncClient } from './syncTransport.js';
import {
  unlockHostWithPasscode,
  restoreCachedHostKey,
  clearCachedHostKey,
} from './hostAuth.js';

// ---------------------------------------------------------------------------
// 1. Role, Room, Permissions & DOM Elements (Safe Viewer-by-Default)
// ---------------------------------------------------------------------------
const params = new URLSearchParams(window.location.search);
const wantsHostOnLoad = params.get('role') === 'host';
const roomCode = (params.get('room') || 'class01').replace(/[^a-zA-Z0-9_-]/g, '') || 'class01';

// Extract optional #auth=<passcode> bookmark fragment and strip it immediately
let hashAuthPasscode = '';
if (window.location.hash && window.location.hash.length > 1) {
  const hashParams = new URLSearchParams(window.location.hash.slice(1));
  hashAuthPasscode = (hashParams.get('auth') || '').trim();
  if (hashAuthPasscode) {
    hashParams.delete('auth');
    const cleanUrl = new URL(window.location.href);
    cleanUrl.hash = hashParams.toString() ? `#${hashParams.toString()}` : '';
    window.history.replaceState({}, '', cleanUrl);
  }
}

let role = 'viewer';
let hostPrivateKey = null;
let cachedLocalInfo = null;
let hostUrlRevealed = false;
let currentViewerUrl = '';
let currentHostUrl = '';

let viewerCamMode = 'director'; // 'director' | 'orbit' | 'pov'
let currentSceneIdx = 0;        // 0: Stage | 1: Opacity | 2: Swarm | 3: Subtract
let sceneState = {
  regime: 1,                    // Act 02: 0 Fixed | 1 Structured Opacity | 2 Non-Contingent
  metaphor: 0,                  // Act 03: 0 Drift | 1 Tension | 2 Hesitation
  layers: [true, true, true, true], // Act 04: 4 cliché layers
};
let lastStrippedLayer = -1;

let currentLayout = 'arc';
let currentPalette = 0;
let focusedPanel = 0;           // Start with Hero Focus on Panel 01 for instant 13" legibility!
let interactiveMode = 'signal'; // 'locked' | 'signal' | 'interactive'
let xrMode = 'desktop';         // 'desktop' | 'vr' | 'mr'
let hostOnline = false;
let hostModeRemote = 'desktop';
let transportConnected = false;
let transportLabel = 'Connecting…';
let selectedPingTag = 'Look here';

const canvas = document.getElementById('stage');
const statusDot = document.getElementById('statusDot');
const roleBadge = document.getElementById('roleBadge');
const statusText = document.getElementById('statusText');
const presenceText = document.getElementById('presenceText');
const studentPermPill = document.getElementById('studentPermPill');
const studentPermText = document.getElementById('studentPermText');
const hostControls = document.getElementById('hostControls');
const viewerControls = document.getElementById('viewerControls');
const signalBar = document.getElementById('signalBar');
const customNoteInput = document.getElementById('customNoteInput');
const bottomActionHint = document.getElementById('bottomActionHint');

const edKicker = document.getElementById('edKicker');
const edBadges = document.getElementById('edBadges');
const edHeadline = document.getElementById('edHeadline');
const edBody = document.getElementById('edBody');

const btnMR = document.getElementById('btnMR');
const btnVR = document.getElementById('btnVR');
const btnSceneAction = document.getElementById('btnSceneAction');
const btnInteractive = document.getElementById('btnInteractive');
const btnClearPings = document.getElementById('btnClearPings');
const btnReset = document.getElementById('btnReset');
const sceneBtns = [...document.querySelectorAll('.scene-btn')];

const urlDrawer = document.getElementById('urlDrawer');
const hostPrivateSection = document.getElementById('hostPrivateSection');
const hostUrlText = document.getElementById('hostUrlText');
const viewerUrlText = document.getElementById('viewerUrlText');
const btnRevealHostUrl = document.getElementById('btnRevealHostUrl');
const btnCopyHostUrl = document.getElementById('btnCopyHostUrl');
const btnCopyViewerUrl = document.getElementById('btnCopyViewerUrl');
const btnSignOutHost = document.getElementById('btnSignOutHost');

const hostAuthModal = document.getElementById('hostAuthModal');
const hostAuthForm = document.getElementById('hostAuthForm');
const hostPasscodeInput = document.getElementById('hostPasscodeInput');
const hostRememberCheck = document.getElementById('hostRememberCheck');
const hostAuthError = document.getElementById('hostAuthError');
const btnCancelHostAuth = document.getElementById('btnCancelHostAuth');
const btnSubmitHostAuth = document.getElementById('btnSubmitHostAuth');
const toastEl = document.getElementById('toast');

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

// ---------------------------------------------------------------------------
// 2. Three.js Renderer, Scene, Camera, Lighting (Gallery / Post-Contemporary)
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');

const scene = new THREE.Scene();
scene.background = new THREE.Color(PALETTES[0].bg);
scene.fog = new THREE.FogExp2(PALETTES[0].fog, 0.082);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.05, 80);
camera.position.set(0, 1.66, 2.25);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.set(0, 1.48, -1.35);
controls.maxPolarAngle = Math.PI * 0.54;
controls.minDistance = 0.85;
controls.maxDistance = 10.5;
controls.enabled = false;

const ambientLight = new THREE.AmbientLight(PALETTES[0].ambient, 1.05);
scene.add(ambientLight);
const keyLight = new THREE.DirectionalLight(0xeef5ff, 1.25);
keyLight.position.set(2.4, 5.0, 2.2);
scene.add(keyLight);
const fillLight = new THREE.PointLight(0xe2d4b7, 0.9, 12);
fillLight.position.set(-2.5, 2.2, 0.8);
scene.add(fillLight);

// Subtle architectural gallery floor + Fora de Eixo glass platform
const envGroup = new THREE.Group();
scene.add(envGroup);

const floorGrid = new THREE.GridHelper(22, 44, PALETTES[0].grid, 0x101722);
floorGrid.position.y = 0.001;
floorGrid.material.transparent = true;
floorGrid.material.opacity = 0.36;
envGroup.add(floorGrid);

const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

const platformGroup = new THREE.Group();
scene.add(platformGroup);
const glassDisc = new THREE.Mesh(
  new THREE.CylinderGeometry(0.76, 0.76, 0.022, 64),
  new THREE.MeshPhysicalMaterial({
    color: 0x0b1119, roughness: 0.22, metalness: 0.2,
    transparent: true, opacity: 0.68,
  })
);
glassDisc.position.y = 0.011;
platformGroup.add(glassDisc);

const rimMat = new THREE.MeshBasicMaterial({ color: PALETTES[0].rim, transparent: true, opacity: 0.55 });
const glassRim = new THREE.Mesh(new THREE.TorusGeometry(0.765, 0.006, 12, 96), rimMat);
glassRim.rotation.x = Math.PI / 2;
glassRim.position.y = 0.022;
platformGroup.add(glassRim);

// Subtle floating dust motes (restrained atmosphere)
const moteCount = 140;
const motePos = new Float32Array(moteCount * 3);
for (let i = 0; i < moteCount; i++) {
  motePos[i * 3] = (Math.random() - 0.5) * 14;
  motePos[i * 3 + 1] = 0.4 + Math.random() * 4.2;
  motePos[i * 3 + 2] = (Math.random() - 0.5) * 14 - 1.5;
}
const moteGeo = new THREE.BufferGeometry();
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
const moteMat = new THREE.PointsMaterial({ color: PALETTES[0].rim, size: 0.018, transparent: true, opacity: 0.35 });
const motes = new THREE.Points(moteGeo, moteMat);
envGroup.add(motes);

// ---------------------------------------------------------------------------
// 3. The 4 Distinct Spatial Acts (Variable Form Potentiating Content)
// ---------------------------------------------------------------------------
// ACT 01: Monolith Poster Stage (5 panels with Hero Auto-Framing for 13" screens)
const act01Group = new THREE.Group();
scene.add(act01Group);

const panels = PANEL_SPECS.map((spec) => {
  const p = createSpatialPanel(spec);
  act01Group.add(p);
  return p;
});
const panelHitboxes = panels.map((p) => p.userData.slab);
const panelTargets = panels.map(() => ({
  p: new THREE.Vector3(),
  q: new THREE.Quaternion(),
  s: 1.0,
  grab: -1,
  studentOwner: null,
  studentColor: '#3DE09A',
  studentUntil: 0,
}));

// ACT 02: Fora de Eixo Live — Elastic Cellular Membranes & Causal Opacity
const act02Scene = createElasticMembraneScene();
act02Scene.group.visible = false;
scene.add(act02Scene.group);

// ACT 03: Swarm Live — 260 Kinetic Shards Driven by Metaphors
const act03Scene = createSwarmScene();
act03Scene.group.visible = false;
scene.add(act03Scene.group);

// ACT 04: Sculpting by Subtraction — 4 Statistical Gravity Clichés + Pure Core
const act04Scene = createSubtractionScene();
act04Scene.group.visible = false;
scene.add(act04Scene.group);

function computeLayoutTargets(layoutName) {
  const out = [];
  const count = panels.length;
  for (let i = 0; i < count; i++) {
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    if (layoutName === 'corridor') {
      const side = i % 2 === 0 ? -1 : 1;
      const depth = Math.floor(i / 2);
      p.set(side * 1.48, 1.50, -1.25 - depth * 1.65);
      q.setFromEuler(new THREE.Euler(0, -side * 0.56, 0));
    } else if (layoutName === 'ring') {
      const angle = (i / count) * Math.PI * 2;
      p.set(Math.sin(angle) * 2.55, 1.50, -Math.cos(angle) * 2.55);
      q.setFromEuler(new THREE.Euler(0, -angle, 0));
    } else {
      const t = (i / (count - 1)) * 2 - 1;
      const angle = t * 0.98;
      p.set(Math.sin(angle) * 3.15, 1.50, -Math.cos(angle) * 3.15 + 0.12);
      q.setFromEuler(new THREE.Euler(0, -angle, 0));
    }
    out.push({ p, q, s: 1.0 });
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
    panelTargets[i].studentOwner = null;
    if (snap) {
      panels[i].position.copy(targets[i].p);
      panels[i].quaternion.copy(targets[i].q);
      panels[i].scale.setScalar(targets[i].s);
    }
  }
  updateEditorialCard();
}

// Hero Framing: brings the active panel up-close & monumental for 13" screens while flanking context curves behind!
function focusPanel(idx, snap = false) {
  if (idx < 0 || idx >= panels.length) {
    applyFormation(currentLayout, snap);
    return;
  }
  focusedPanel = idx;
  const others = [];
  for (let i = 0; i < panels.length; i++) if (i !== idx) others.push(i);

  for (let i = 0; i < panels.length; i++) {
    panelTargets[i].studentOwner = null;
    if (i === idx) {
      panelTargets[i].p.set(0, 1.65, -1.28);
      panelTargets[i].q.set(0, 0, 0, 1);
      panelTargets[i].s = 1.22;
    } else {
      const slot = others.indexOf(i); // 0, 1, 2, 3 -> place 2 left, 2 right in curved gallery backdrop
      const side = slot < 2 ? -1 : 1;
      const tier = slot < 2 ? (1 - slot) : (slot - 2); // 0 inner flank, 1 outer flank
      const x = side * (1.86 + tier * 1.18);
      const z = -2.42 - tier * 0.42;
      const yaw = -side * (0.34 + tier * 0.22);
      panelTargets[i].p.set(x, 1.60, z);
      panelTargets[i].q.setFromEuler(new THREE.Euler(0, yaw, 0));
      panelTargets[i].s = 0.72;
    }
    if (snap) {
      panels[i].position.copy(panelTargets[i].p);
      panels[i].quaternion.copy(panelTargets[i].q);
      panels[i].scale.setScalar(panelTargets[i].s);
    }
  }
  updateEditorialCard();
}

function applyPalette(idx) {
  currentPalette = ((idx % PALETTES.length) + PALETTES.length) % PALETTES.length;
  const pal = PALETTES[currentPalette];
  if (xrMode !== 'mr') {
    scene.background = new THREE.Color(pal.bg);
    scene.fog = new THREE.FogExp2(pal.fog, 0.082);
  }
  ambientLight.color.setHex(pal.ambient);
  rimMat.color.setHex(pal.rim);
  moteMat.color.setHex(pal.rim);
  floorGrid.material.color?.setHex?.(pal.grid);
}

// ---------------------------------------------------------------------------
// 4. Bidirectional 3D Student Beacons + Remote Student Field Forces & Rays
// ---------------------------------------------------------------------------
const activeBeacons = [];
const studentFieldPoints = new Map(); // senderId -> { pos: Vector3, color, lastSeen }

function spawnBeacon({ panelId = -1, localP = null, p = [0, 1.5, -1.3], tag = 'STUDENT', note = '', color = '#3DE09A', sceneIdx = currentSceneIdx }) {
  const beacon = createSpatialBeacon({ tag, note, color });
  if (currentSceneIdx === 0 && panelId >= 0 && panels[panelId] && Array.isArray(localP)) {
    beacon.position.set(localP[0], localP[1], localP[2] + 0.025);
    panels[panelId].add(beacon);
    beacon.userData.parentObj = panels[panelId];
  } else {
    beacon.position.set(p[0], p[1], p[2]);
    scene.add(beacon);
    beacon.userData.parentObj = scene;
  }
  activeBeacons.push(beacon);
  while (activeBeacons.length > 16) {
    const old = activeBeacons.shift();
    old.userData.parentObj?.remove(old);
  }

  // Living artefact reaction to student beacons!
  if (currentSceneIdx === 1) {
    act02Scene.addImpulse(new THREE.Vector3(p[0], p[1], p[2]), 1.35);
  }
}

function clearAllBeacons() {
  while (activeBeacons.length) {
    const b = activeBeacons.pop();
    b.userData.parentObj?.remove(b);
  }
}

const studentRays = new Map();
function updateStudentRay(senderId, colorHex, originArr, hitArr, active) {
  let rec = studentRays.get(senderId);
  if (!active) {
    if (rec) {
      rec.line.visible = false;
      rec.dot.visible = false;
    }
    return;
  }
  if (!rec) {
    const col = new THREE.Color(colorHex || '#3DE09A');
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const mat = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.85 });
    const line = new THREE.Line(geo, mat);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 14), new THREE.MeshBasicMaterial({ color: col }));
    scene.add(line);
    scene.add(dot);
    rec = { line, dot, mat, lastSeen: 0 };
    studentRays.set(senderId, rec);
  }
  const attr = rec.line.geometry.attributes.position;
  attr.setXYZ(0, originArr[0], originArr[1], originArr[2]);
  attr.setXYZ(1, hitArr[0], hitArr[1], hitArr[2]);
  attr.needsUpdate = true;
  rec.dot.position.set(hitArr[0], hitArr[1], hitArr[2]);
  rec.line.visible = true;
  rec.dot.visible = true;
  rec.lastSeen = performance.now();
}

// ---------------------------------------------------------------------------
// 5. Floating In-VR / MR Waist Console (4 Acts + Live Act Control + Student Perms)
// ---------------------------------------------------------------------------
const vrConsole = new THREE.Group();
vrConsole.position.set(0, 0.86, -0.76);
vrConsole.rotation.x = -0.45;
vrConsole.visible = false;
scene.add(vrConsole);

const consoleButtons = [];
const vrSceneBtns = [];
SCENE_META.forEach((meta, i) => {
  const b = createConsoleButton(meta.shortLabel, `scene_${i}`, 0.255, '#E2D4B7');
  b.position.set((i - 1.5) * 0.275, 0.056, 0);
  vrConsole.add(b);
  consoleButtons.push(b);
  vrSceneBtns.push(b);
});

const vrActionBtn = createConsoleButton('FOCUS NEXT', 'scene_action', 0.36, '#E2D4B7');
vrActionBtn.position.set(-0.34, -0.056, 0);
vrConsole.add(vrActionBtn);
consoleButtons.push(vrActionBtn);

const vrPermBtn = createConsoleButton('STUDENTS: SIGNAL', 'toggle_interactive', 0.41, '#5EC4F0');
vrPermBtn.position.set(0.07, -0.056, 0);
vrConsole.add(vrPermBtn);
consoleButtons.push(vrPermBtn);

const vrClearBtn = createConsoleButton('CLEAR', 'clear_pings', 0.20, '#D95B74');
vrClearBtn.position.set(0.40, -0.056, 0);
vrConsole.add(vrClearBtn);
consoleButtons.push(vrClearBtn);

// ---------------------------------------------------------------------------
// 6. Multi-Scene State + 2D Editorial Card (Razor-Sharp on 13" Laptops!)
// ---------------------------------------------------------------------------
function updateEditorialCard() {
  const meta = SCENE_META[currentSceneIdx];
  edBadges.innerHTML = '';

  if (currentSceneIdx === 0) {
    if (focusedPanel >= 0 && PANEL_SPECS[focusedPanel]) {
      const sp = PANEL_SPECS[focusedPanel];
      edKicker.textContent = `${sp.num} / 05 · ${sp.kicker}`;
      edHeadline.textContent = sp.headline;
      edBody.textContent = sp.editorial;
    } else {
      edKicker.textContent = meta.kicker;
      edHeadline.textContent = meta.headline;
      edBody.textContent = meta.body;
    }
    PANEL_SPECS.forEach((sp, i) => {
      const chip = document.createElement('span');
      chip.className = 'state-chip' + (focusedPanel === i ? ' on' : '');
      chip.textContent = sp.num;
      edBadges.appendChild(chip);
    });
    btnSceneAction.textContent = focusedPanel >= 0 ? `Next (${focusedPanel + 1}/5)` : 'Focus 01';
    vrActionBtn.userData.setAppearance(focusedPanel >= 0 ? `FOCUS ${focusedPanel + 1}/5` : 'FOCUS 01', '#E2D4B7', false);
  } else if (currentSceneIdx === 1) {
    const reg = meta.regimes[sceneState.regime] || meta.regimes[1];
    edKicker.textContent = `${meta.kicker} · ${reg.name}`;
    edHeadline.textContent = reg.headline;
    edBody.textContent = reg.body;
    meta.regimes.forEach((r, i) => {
      const chip = document.createElement('span');
      chip.className = 'state-chip' + (sceneState.regime === i ? ' on' : '');
      chip.textContent = r.tag;
      edBadges.appendChild(chip);
    });
    btnSceneAction.textContent = `Regime: ${reg.tag} (M)`;
    vrActionBtn.userData.setAppearance(`REGIME: ${reg.tag}`, reg.color, true);
  } else if (currentSceneIdx === 2) {
    const met = meta.metaphors[sceneState.metaphor] || meta.metaphors[0];
    edKicker.textContent = `${meta.kicker} · ${met.name}`;
    edHeadline.textContent = met.headline;
    edBody.textContent = met.body;
    meta.metaphors.forEach((m, i) => {
      const chip = document.createElement('span');
      chip.className = 'state-chip' + (sceneState.metaphor === i ? ' on' : '');
      chip.textContent = m.tag;
      edBadges.appendChild(chip);
    });
    btnSceneAction.textContent = `Metaphor: ${met.tag} (M)`;
    vrActionBtn.userData.setAppearance(`SWARM: ${met.tag}`, met.color, true);
  } else {
    const rem = sceneState.layers.filter(Boolean).length;
    edKicker.textContent = meta.kicker;
    if (rem === 0) {
      edHeadline.textContent = 'Essence revealed — authorship lives in what you refuse.';
      edBody.textContent = 'All four layers of statistical gravity have been subtracted. What remains is stillness, proportion, and human judgment.';
    } else if (lastStrippedLayer >= 0 && meta.layerDefs[lastStrippedLayer]) {
      edHeadline.textContent = `Subtracted: ${meta.layerDefs[lastStrippedLayer].name}`;
      edBody.textContent = `${meta.layerDefs[lastStrippedLayer].critique} (${rem} excess layer${rem === 1 ? '' : 's'} remaining.)`;
    } else {
      edHeadline.textContent = meta.headline;
      edBody.textContent = meta.body;
    }
    const chip = document.createElement('span');
    chip.className = 'state-chip' + (rem === 0 ? ' on' : '');
    chip.textContent = rem === 0 ? 'PURE ESSENCE' : `${rem} / 4 CLICHÉS`;
    edBadges.appendChild(chip);
    btnSceneAction.textContent = rem > 0 ? `Strip Layer (${rem})` : 'Restore Clichés';
    vrActionBtn.userData.setAppearance(rem > 0 ? `STRIP (${rem})` : 'RESTORE', rem > 0 ? '#D95B74' : '#E2D4B7', rem === 0);
  }
}

function applyScene(idx, silent = false) {
  const next = Math.max(0, Math.min(SCENE_META.length - 1, idx));
  const changed = next !== currentSceneIdx;
  currentSceneIdx = next;

  act01Group.visible = (currentSceneIdx === 0);
  act02Scene.group.visible = (currentSceneIdx === 1);
  act03Scene.group.visible = (currentSceneIdx === 2);
  act04Scene.group.visible = (currentSceneIdx === 3);

  if (changed) {
    clearAllBeacons();
    lastStrippedLayer = -1;
    if (studentGrabId >= 0) endStudentGrab();
  }

  sceneBtns.forEach((b) => b.classList.toggle('scene-active', Number(b.dataset.scene) === currentSceneIdx));
  vrSceneBtns.forEach((b, i) => b.userData.setAppearance(SCENE_META[i].shortLabel, i === currentSceneIdx ? '#E2D4B7' : '#5EC4F0', i === currentSceneIdx));

  updateEditorialCard();
  updateHudState();
  if (!silent) showToast(`Act ${SCENE_META[currentSceneIdx].shortLabel}`);
}

function stripNextOrSpecificLayer(layerIdx = -1, actorLabel = '') {
  let target = layerIdx;
  if (target < 0 || !sceneState.layers[target]) {
    target = sceneState.layers.findIndex((v) => v);
  }
  if (target < 0) {
    // Restore all 4 cliché layers for re-running the demo!
    sceneState.layers = [true, true, true, true];
    lastStrippedLayer = -1;
    updateEditorialCard();
    showToast('Restored all 4 Statistical Gravity layers');
    return;
  }
  sceneState.layers[target] = false;
  lastStrippedLayer = target;
  updateEditorialCard();
  const name = SCENE_META[3].layerDefs[target]?.name || `Layer ${target + 1}`;
  showToast(actorLabel ? `${actorLabel} subtracted: ${name}` : `Subtracted: ${name}`);
}

function applyInteractiveMode(mode, silent = false) {
  interactiveMode = mode;
  if (mode === 'interactive') {
    btnInteractive.textContent = 'Co-Edit (I)';
    btnInteractive.className = 'mode-coedit';
    vrPermBtn.userData.setAppearance('STUDENTS: CO-EDIT', '#3DE09A', true);
    studentPermPill.className = 'pill interactive-on';
    studentPermText.textContent = 'CO-EDIT ON · Interact or ping';
  } else if (mode === 'signal') {
    btnInteractive.textContent = 'Signal (I)';
    btnInteractive.className = 'mode-signal';
    vrPermBtn.userData.setAppearance('STUDENTS: SIGNAL', '#5EC4F0', false);
    studentPermPill.className = 'pill signal-on';
    studentPermText.textContent = 'SIGNAL ON · Click to ping';
  } else {
    btnInteractive.textContent = 'Locked (I)';
    btnInteractive.className = '';
    vrPermBtn.userData.setAppearance('STUDENTS: LOCKED', '#8A99AE', false);
    studentPermPill.className = 'pill';
    studentPermText.textContent = 'OBSERVING · Stage locked by Host';
  }

  if (mode !== 'interactive') {
    for (const t of panelTargets) t.studentOwner = null;
    if (studentGrabId >= 0) endStudentGrab();
  }
  updateHudState();
  if (!silent) {
    const label = mode === 'interactive' ? 'CO-EDIT (students interact + ping)' : mode === 'signal' ? 'SIGNAL (students drop 3D beacons)' : 'LOCKED (observe only)';
    showToast(`Students: ${label}`);
  }
}

// ---------------------------------------------------------------------------
// 7. Remote Host Avatar (Visible to Desktop Viewers)
// ---------------------------------------------------------------------------
const remoteAvatar = new THREE.Group();
remoteAvatar.visible = false;
scene.add(remoteAvatar);

const headGroup = new THREE.Group();
const headRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.11, 0.005, 12, 48),
  new THREE.MeshBasicMaterial({ color: 0x5ec4f0, transparent: true, opacity: 0.72 })
);
headRing.rotation.x = Math.PI / 2;
const visorArc = new THREE.Mesh(
  new THREE.TorusGeometry(0.115, 0.008, 10, 24, Math.PI * 0.55),
  new THREE.MeshBasicMaterial({ color: 0xe2d4b7, transparent: true, opacity: 0.85 })
);
visorArc.rotation.x = Math.PI / 2;
visorArc.rotation.z = Math.PI * 0.72;
headGroup.add(headRing, visorArc);
headGroup.position.set(0, 1.62, 0);
remoteAvatar.add(headGroup);

const JOINT_NAMES = [
  'wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip',
  'index-finger-metacarpal', 'index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate', 'index-finger-phalanx-distal', 'index-finger-tip',
  'middle-finger-phalanx-proximal', 'middle-finger-tip', 'ring-finger-phalanx-proximal', 'ring-finger-tip', 'pinky-finger-tip',
];

function createRemoteHandVisual() {
  const g = new THREE.Group();
  const orbMat = new THREE.MeshBasicMaterial({ color: 0x5ec4f0 });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 16), orbMat);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x5ec4f0, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.032, 0.044, 24), ringMat);
  ring.rotation.x = Math.PI / 2;
  g.add(orb, ring);

  const rayGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -4)]);
  const rayMat = new THREE.LineBasicMaterial({ color: 0x5ec4f0, transparent: true, opacity: 0.7 });
  const ray = new THREE.Line(rayGeo, rayMat);
  g.add(ray);

  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 12), new THREE.MeshBasicMaterial({ color: 0xe2d4b7 }));
  dot.visible = false;
  g.add(dot);

  const jointBuf = new Float32Array(JOINT_NAMES.length * 3);
  const jointGeo = new THREE.BufferGeometry();
  jointGeo.setAttribute('position', new THREE.BufferAttribute(jointBuf, 3));
  const jointPts = new THREE.Points(jointGeo, new THREE.PointsMaterial({ color: 0x9de4ff, size: 0.018 }));
  jointPts.visible = false;
  scene.add(jointPts);

  g.userData = { orbMat, ringMat, ray, rayMat, dot, jointGeo, jointBuf, jointPts };
  g.visible = false;
  remoteAvatar.add(g);
  return g;
}

const remoteHands = [createRemoteHandVisual(), createRemoteHandVisual()];
const remoteTarget = {
  headP: new THREE.Vector3(0, 1.62, 0),
  headQ: new THREE.Quaternion(),
  hands: [
    { active: false, pinch: false, p: new THREE.Vector3(), q: new THREE.Quaternion(), hit: -1, hitDist: 3.5, joints: null },
    { active: false, pinch: false, p: new THREE.Vector3(), q: new THREE.Quaternion(), hit: -1, hitDist: 3.5, joints: null },
  ],
};

// ---------------------------------------------------------------------------
// 8. Quest 3 Host Controllers + Hand Tracking (Full 4-Act Interaction!)
// ---------------------------------------------------------------------------
const xrHands = [];
const twoHand = {
  active: false,
  panelId: -1,
  initialDist: 1,
  initialScale: 1,
  initialMid: new THREE.Vector3(),
  initialPanelPos: new THREE.Vector3(),
  initialAngle: 0,
  initialPanelQuat: new THREE.Quaternion(),
};

const raycaster = new THREE.Raycaster();
const tmpMat4 = new THREE.Matrix4();
const tmpVec3A = new THREE.Vector3();
const tmpVec3B = new THREE.Vector3();
const tmpQuatA = new THREE.Quaternion();

function setupXRHand(idx) {
  const controller = renderer.xr.getController(idx);
  const hand = renderer.xr.getHand(idx);

  const rayGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -4.5)]);
  const rayMat = new THREE.LineBasicMaterial({ color: 0x5ec4f0, transparent: true, opacity: 0.72 });
  const rayLine = new THREE.Line(rayGeo, rayMat);
  controller.add(rayLine);

  const reticle = new THREE.Mesh(
    new THREE.SphereGeometry(0.016, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xe2d4b7 })
  );
  reticle.visible = false;
  controller.add(reticle);

  const gripOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0x5ec4f0, transparent: true, opacity: 0.75 })
  );
  controller.add(gripOrb);

  const localJointBuf = new Float32Array(JOINT_NAMES.length * 3);
  const localJointGeo = new THREE.BufferGeometry();
  localJointGeo.setAttribute('position', new THREE.BufferAttribute(localJointBuf, 3));
  const localJointPts = new THREE.Points(localJointGeo, new THREE.PointsMaterial({ color: 0x8be2ff, size: 0.015 }));
  localJointPts.visible = false;
  scene.add(localJointPts);

  scene.add(controller);
  scene.add(hand);

  const state = {
    idx,
    controller,
    hand,
    inputSource: null,
    connected: false,
    isGrabbing: false,
    grabPanelId: -1,
    grabOffsetMatrix: new THREE.Matrix4(),
    hoverPanelId: -1,
    hitDist: 4.5,
    rayLine,
    rayMat,
    reticle,
    gripOrb,
    localJointGeo,
    localJointBuf,
    localJointPts,
    hasHandJoints: false,
  };

  controller.addEventListener('connected', (e) => { state.inputSource = e.data; state.connected = true; });
  controller.addEventListener('disconnected', () => {
    state.inputSource = null; state.connected = false; state.localJointPts.visible = false;
    releaseHandGrab(state);
  });

  const onStart = () => startHandAction(state);
  const onEnd = () => releaseHandGrab(state);
  controller.addEventListener('selectstart', onStart);
  controller.addEventListener('selectend', onEnd);
  controller.addEventListener('squeezestart', onStart);
  controller.addEventListener('squeezeend', onEnd);
  hand.addEventListener('pinchstart', onStart);
  hand.addEventListener('pinchend', onEnd);

  xrHands.push(state);
}

setupXRHand(0);
setupXRHand(1);

function getControllerRay(ctrl) {
  tmpMat4.identity().extractRotation(ctrl.matrixWorld);
  const origin = new THREE.Vector3().setFromMatrixPosition(ctrl.matrixWorld);
  const dir = new THREE.Vector3(0, 0, -1).applyMatrix4(tmpMat4).normalize();
  return { origin, dir };
}

function startHandAction(handState) {
  if (role !== 'host') return;
  const { origin, dir } = getControllerRay(handState.controller);
  raycaster.set(origin, dir);

  // 1. Check floating Quest 3 waist console buttons first!
  if (vrConsole.visible) {
    const cHits = raycaster.intersectObjects(consoleButtons, false);
    if (cHits.length > 0) {
      triggerConsoleAction(cHits[0].object.userData.action);
      return;
    }
  }

  // 2. Scene-specific living artefact interaction in Quest 3!
  if (currentSceneIdx === 1) {
    const mHits = raycaster.intersectObjects(act02Scene.hitboxes, false);
    if (mHits.length > 0) act02Scene.addImpulse(mHits[0].point, 1.45);
    handState.isGrabbing = true;
    return;
  }
  if (currentSceneIdx === 2) {
    handState.isGrabbing = true; // Pinch pulls swarm tightly!
    return;
  }
  if (currentSceneIdx === 3) {
    const sHits = raycaster.intersectObjects(act04Scene.hitboxes, false);
    if (sHits.length > 0) {
      const li = sHits[0].object.userData.layerIdx;
      if (sceneState.layers[li]) {
        stripNextOrSpecificLayer(li);
        broadcastHost(true);
        return;
      }
    }
    return;
  }

  // 3. Act 01: Grab spatial panels!
  let hitPanelId = -1;
  const hits = raycaster.intersectObjects(panelHitboxes, false);
  if (hits.length > 0) {
    hitPanelId = hits[0].object.userData.panelId;
  } else {
    for (let i = 0; i < panels.length; i++) {
      if (origin.distanceTo(panels[i].position) < 0.52) { hitPanelId = i; break; }
    }
  }
  if (hitPanelId === -1) return;

  panelTargets[hitPanelId].studentOwner = null;
  handState.isGrabbing = true;
  handState.grabPanelId = hitPanelId;
  focusedPanel = hitPanelId;
  updateEditorialCard();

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
  broadcastHost(true);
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
  if (act.startsWith('scene_')) {
    if (act === 'scene_action') {
      if (currentSceneIdx === 0) {
        focusPanel((focusedPanel + 1) % panels.length, false);
      } else if (currentSceneIdx === 1) {
        sceneState.regime = (sceneState.regime + 1) % 3;
        updateEditorialCard();
        showToast(`Regime: ${SCENE_META[1].regimes[sceneState.regime].name}`);
      } else if (currentSceneIdx === 2) {
        sceneState.metaphor = (sceneState.metaphor + 1) % 3;
        updateEditorialCard();
        showToast(`Metaphor: ${SCENE_META[2].metaphors[sceneState.metaphor].name}`);
      } else if (currentSceneIdx === 3) {
        stripNextOrSpecificLayer(-1);
      }
    } else {
      const idx = Number(act.replace('scene_', ''));
      applyScene(idx, false);
    }
  } else if (act === 'palette') {
    applyPalette(currentPalette + 1);
    showToast(`Palette: ${PALETTES[currentPalette].name}`);
  } else if (act === 'reset') {
    sceneState = { regime: 1, metaphor: 0, layers: [true, true, true, true] };
    lastStrippedLayer = -1;
    applyPalette(0);
    focusPanel(0, false);
    clearAllBeacons();
    sync.sendClearPings();
    updateEditorialCard();
    showToast('Stage reset');
  } else if (act === 'toggle_interactive') {
    const next = interactiveMode === 'signal' ? 'interactive' : interactiveMode === 'interactive' ? 'locked' : 'signal';
    applyInteractiveMode(next, false);
  } else if (act === 'clear_pings') {
    clearAllBeacons();
    sync.sendClearPings();
    showToast('Cleared student beacons');
  }
  broadcastHost(true);
}

// ---------------------------------------------------------------------------
// 9. Desktop Mouse/Keyboard Interaction (Host + Bidirectional Student)
// ---------------------------------------------------------------------------
const mouseNdc = new THREE.Vector2();
const dragPlane = new THREE.Plane();
const dragOffset = new THREE.Vector3();
const dragHitPoint = new THREE.Vector3();
const desktopRayHit = new THREE.Vector3(0, 1.5, -1.4);

let desktopGrabId = -1;
let desktopHoverId = -1;
let desktopFieldDown = false;

let studentDownPanelId = -1;
let studentGrabId = -1;
let studentHoverId = -1;
let studentFieldDragging = false;
let pointerDownXY = null;
let lastStudentEmit = 0;

function updateMouseNdc(e) {
  const rect = canvas.getBoundingClientRect();
  mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

const r3 = (v) => Math.round(v * 1000) / 1000;
const r4 = (v) => Math.round(v * 10000) / 10000;

function getStudentNoteText() {
  const custom = customNoteInput.value.trim();
  return custom || selectedPingTag || 'Look here';
}

function getActiveArtefactHitboxes() {
  if (currentSceneIdx === 0) return panelHitboxes;
  if (currentSceneIdx === 1) return act02Scene.hitboxes;
  if (currentSceneIdx === 2) return act03Scene.hitboxes;
  return act04Scene.hitboxes.filter((m) => sceneState.layers[m.userData.layerIdx]);
}

function emitStudentPanelTransform(pid, active, force = false) {
  const now = performance.now();
  if (!force && now - lastStudentEmit < 40) return;
  lastStudentEmit = now;
  const pl = panels[pid];
  const camP = camera.position;
  sync.sendStudentPanel({
    panelId: pid,
    active,
    p: [r4(pl.position.x), r4(pl.position.y), r4(pl.position.z)],
    q: [r4(pl.quaternion.x), r4(pl.quaternion.y), r4(pl.quaternion.z), r4(pl.quaternion.w)],
    s: r3(pl.scale.x),
    rayOrigin: [r3(camP.x), r3(camP.y - 0.15), r3(camP.z)],
    rayHit: [r3(pl.position.x), r3(pl.position.y), r3(pl.position.z)],
  });
}

function emitStudentFieldTouch(worldPt, active, force = false) {
  const now = performance.now();
  if (!force && now - lastStudentEmit < 45) return;
  lastStudentEmit = now;
  sync.sendStudentInteract({
    kind: 'field',
    sceneIdx: currentSceneIdx,
    active,
    p: [r3(worldPt.x), r3(worldPt.y), r3(worldPt.z)],
    rayOrigin: [r3(camera.position.x), r3(camera.position.y - 0.12), r3(camera.position.z)],
  });
}

function endStudentGrab() {
  if (studentGrabId >= 0) {
    emitStudentPanelTransform(studentGrabId, false, true);
    panelTargets[studentGrabId].studentOwner = null;
    studentGrabId = -1;
  }
  if (studentFieldDragging) {
    emitStudentFieldTouch(new THREE.Vector3(), false, true);
    studentFieldDragging = false;
  }
  studentDownPanelId = -1;
  canvas.style.cursor = 'default';
  controls.enabled = (role === 'viewer' && viewerCamMode === 'orbit');
}

canvas.addEventListener('pointerdown', (e) => {
  if (renderer.xr.isPresenting || e.button !== 0) return;
  updateMouseNdc(e);
  raycaster.setFromCamera(mouseNdc, camera);

  if (role === 'host') {
    if (currentSceneIdx === 0) {
      const hits = raycaster.intersectObjects(panelHitboxes, false);
      if (hits.length > 0) {
        const hit = hits[0];
        const pid = hit.object.userData.panelId;
        desktopGrabId = pid;
        focusedPanel = pid;
        panelTargets[pid].grab = 1;
        panelTargets[pid].studentOwner = null;
        const camDir = new THREE.Vector3();
        camera.getWorldDirection(camDir);
        dragPlane.setFromNormalAndCoplanarPoint(camDir.negate(), hit.point);
        dragOffset.subVectors(panels[pid].position, hit.point);
        canvas.style.cursor = 'grabbing';
        updateEditorialCard();
        broadcastHost(true);
      }
      return;
    }
    if (currentSceneIdx === 1 || currentSceneIdx === 2) {
      const hits = raycaster.intersectObjects(getActiveArtefactHitboxes(), false);
      if (hits.length > 0) {
        desktopFieldDown = true;
        desktopRayHit.copy(hits[0].point);
        if (currentSceneIdx === 1) act02Scene.addImpulse(hits[0].point, 1.4);
        broadcastHost(true);
      }
      return;
    }
    if (currentSceneIdx === 3) {
      const hits = raycaster.intersectObjects(getActiveArtefactHitboxes(), false);
      if (hits.length > 0) {
        stripNextOrSpecificLayer(hits[0].object.userData.layerIdx);
        broadcastHost(true);
      }
    }
    return;
  }

  // ---- STUDENT (VIEWER) ----
  pointerDownXY = { x: e.clientX, y: e.clientY };
  if (interactiveMode === 'interactive') {
    if (currentSceneIdx === 0) {
      const hits = raycaster.intersectObjects(panelHitboxes, false);
      if (hits.length > 0) {
        const pid = hits[0].object.userData.panelId;
        if (panelTargets[pid].grab < 0) {
          studentDownPanelId = pid;
          const panel = panels[pid];
          const camDir = new THREE.Vector3();
          camera.getWorldDirection(camDir);
          dragPlane.setFromNormalAndCoplanarPoint(camDir.negate(), hits[0].point);
          dragOffset.subVectors(panel.position, hits[0].point);
          controls.enabled = false;
          canvas.setPointerCapture(e.pointerId);
        }
      }
    } else if (currentSceneIdx === 1 || currentSceneIdx === 2) {
      const hits = raycaster.intersectObjects(getActiveArtefactHitboxes(), false);
      if (hits.length > 0) {
        studentFieldDragging = true;
        controls.enabled = false;
        studentFieldPoints.set(sync.clientId, { pos: hits[0].point.clone(), color: sync.color, lastSeen: performance.now() });
        emitStudentFieldTouch(hits[0].point, true, true);
      }
    }
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (renderer.xr.isPresenting) return;
  updateMouseNdc(e);
  raycaster.setFromCamera(mouseNdc, camera);

  if (role === 'host') {
    if (currentSceneIdx === 0) {
      if (desktopGrabId >= 0) {
        if (raycaster.ray.intersectPlane(dragPlane, dragHitPoint)) {
          const nextPos = dragHitPoint.clone().add(dragOffset);
          nextPos.y = Math.max(0.45, Math.min(3.4, nextPos.y));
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
        raycaster.ray.at(3.0, desktopRayHit);
        canvas.style.cursor = 'default';
      }
      return;
    }

    const hits = raycaster.intersectObjects(getActiveArtefactHitboxes(), false);
    if (hits.length > 0) {
      desktopRayHit.copy(hits[0].point);
      canvas.style.cursor = currentSceneIdx === 3 ? 'pointer' : 'crosshair';
    } else {
      raycaster.ray.at(3.0, desktopRayHit);
      canvas.style.cursor = 'default';
    }
    return;
  }

  // ---- STUDENT (VIEWER) ----
  if (interactiveMode === 'interactive') {
    if (currentSceneIdx === 0 && studentDownPanelId >= 0 && pointerDownXY) {
      const moved = Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y);
      if (studentGrabId < 0 && moved > 6) {
        if (panelTargets[studentDownPanelId].grab >= 0) { studentDownPanelId = -1; return; }
        studentGrabId = studentDownPanelId;
        canvas.style.cursor = 'grabbing';
      }
      if (studentGrabId >= 0 && raycaster.ray.intersectPlane(dragPlane, dragHitPoint)) {
        const nextPos = dragHitPoint.clone().add(dragOffset);
        nextPos.y = Math.max(0.45, Math.min(3.4, nextPos.y));
        panels[studentGrabId].position.copy(nextPos);
        panelTargets[studentGrabId].p.copy(nextPos);
        emitStudentPanelTransform(studentGrabId, true, false);
      }
      return;
    }
    if (studentFieldDragging && (currentSceneIdx === 1 || currentSceneIdx === 2)) {
      const hits = raycaster.intersectObjects(getActiveArtefactHitboxes(), false);
      if (hits.length > 0) {
        studentFieldPoints.set(sync.clientId, { pos: hits[0].point.clone(), color: sync.color, lastSeen: performance.now() });
        emitStudentFieldTouch(hits[0].point, true, false);
      }
      return;
    }
  }

  if (interactiveMode !== 'locked') {
    const hits = raycaster.intersectObjects(getActiveArtefactHitboxes(), false);
    if (currentSceneIdx === 0) {
      studentHoverId = hits.length > 0 ? hits[0].object.userData.panelId : -1;
      canvas.style.cursor = studentHoverId >= 0 ? (interactiveMode === 'interactive' ? 'grab' : 'crosshair') : 'default';
    } else {
      studentHoverId = -1;
      canvas.style.cursor = hits.length > 0 ? 'crosshair' : 'default';
    }
  } else {
    studentHoverId = -1;
    canvas.style.cursor = 'default';
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (role === 'host') {
    desktopFieldDown = false;
    if (desktopGrabId >= 0) {
      panelTargets[desktopGrabId].grab = -1;
      desktopGrabId = -1;
      canvas.style.cursor = 'default';
      broadcastHost(true);
    }
    return;
  }

  const wasDragging = studentGrabId >= 0;
  const wasField = studentFieldDragging;
  const moved = pointerDownXY ? Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y) : 999;

  if (wasDragging || wasField) endStudentGrab();

  if (!wasDragging && pointerDownXY && moved <= 6 && interactiveMode !== 'locked') {
    updateMouseNdc(e);
    raycaster.setFromCamera(mouseNdc, camera);
    const note = getStudentNoteText();
    const hits = raycaster.intersectObjects(getActiveArtefactHitboxes(), false);

    // Act 04 Co-Edit: Student click directly subtracts the clicked cliché layer!
    if (currentSceneIdx === 3 && interactiveMode === 'interactive' && hits.length > 0) {
      const li = hits[0].object.userData.layerIdx;
      sync.sendStudentInteract({ kind: 'strip_layer', layerIdx: li });
      showToast(`Requested removal of ${SCENE_META[3].layerDefs[li]?.name || 'layer'}`);
      pointerDownXY = null;
      return;
    }

    if (hits.length > 0) {
      const worldPt = hits[0].point.clone();
      let ping;
      if (currentSceneIdx === 0) {
        const pid = hits[0].object.userData.panelId;
        const localPt = panels[pid].worldToLocal(worldPt.clone());
        ping = {
          panelId: pid,
          localP: [r3(localPt.x), r3(localPt.y), r3(localPt.z)],
          p: [r3(worldPt.x), r3(worldPt.y), r3(worldPt.z)],
          note,
          sceneIdx: currentSceneIdx,
        };
      } else {
        ping = {
          panelId: -1,
          p: [r3(worldPt.x), r3(worldPt.y), r3(worldPt.z)],
          note,
          sceneIdx: currentSceneIdx,
        };
      }
      spawnBeacon({ ...ping, tag: sync.shortTag, color: sync.color });
      sync.sendStudentPing(ping);
      showToast(`Ping sent to Host: "${note}"`);
    } else if (raycaster.ray.intersectPlane(floorPlane, dragHitPoint) && dragHitPoint.length() < 8) {
      const ping = { panelId: -1, p: [r3(dragHitPoint.x), 0.04, r3(dragHitPoint.z)], note, sceneIdx: currentSceneIdx };
      spawnBeacon({ ...ping, tag: sync.shortTag, color: sync.color });
      sync.sendStudentPing(ping);
      showToast(`Stage ping sent: "${note}"`);
    }
  }

  pointerDownXY = null;
  studentDownPanelId = -1;
});

canvas.addEventListener('wheel', (e) => {
  if (renderer.xr.isPresenting || currentSceneIdx !== 0) return;
  if (role === 'host' && desktopGrabId >= 0) {
    e.preventDefault();
    const panel = panels[desktopGrabId];
    const dir = new THREE.Vector3().subVectors(panel.position, camera.position).normalize();
    panel.position.addScaledVector(dir, -Math.sign(e.deltaY) * 0.16);
    if (panel.position.distanceTo(camera.position) < 0.7) panel.position.copy(camera.position).addScaledVector(dir, 0.7);
    panelTargets[desktopGrabId].p.copy(panel.position);
  } else if (role === 'viewer' && interactiveMode === 'interactive' && studentGrabId >= 0) {
    e.preventDefault();
    const panel = panels[studentGrabId];
    const dir = new THREE.Vector3().subVectors(panel.position, camera.position).normalize();
    panel.position.addScaledVector(dir, -Math.sign(e.deltaY) * 0.16);
    if (panel.position.distanceTo(camera.position) < 0.7) panel.position.copy(camera.position).addScaledVector(dir, 0.7);
    panelTargets[studentGrabId].p.copy(panel.position);
    emitStudentPanelTransform(studentGrabId, true, false);
  }
}, { passive: false });

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();

  if ((e.ctrlKey || e.metaKey) && e.shiftKey && k === 'h') {
    e.preventDefault();
    if (role === 'host') return;
    if (hostPrivateKey) {
      setRole('host');
      showToast('Host control restored');
    } else {
      restoreCachedHostKey().then((cached) => {
        if (cached) {
          hostPrivateKey = cached;
          sync.setHostAuth(cached);
          setRole('host');
          showToast('Host authorized (saved device)');
        } else {
          openHostAuthModal();
        }
      });
    }
    return;
  }

  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (!hostAuthModal.classList.contains('hidden')) {
    if (k === 'escape') closeHostAuthModal(true);
    return;
  }
  if (k === 'h') {
    document.body.classList.toggle('hud-hidden');
    return;
  }
  if (role === 'viewer') {
    if (k === '1') setViewerCamera('director');
    if (k === '2') setViewerCamera('orbit');
    if (k === '3') setViewerCamera('pov');
    if (currentSceneIdx === 0 && interactiveMode === 'interactive') {
      const sid = studentGrabId >= 0 ? studentGrabId : studentHoverId;
      if (sid >= 0 && panelTargets[sid].grab < 0) {
        if (k === 'q') { panels[sid].rotateY(0.14); panelTargets[sid].q.copy(panels[sid].quaternion); emitStudentPanelTransform(sid, true, true); }
        else if (k === 'e') { panels[sid].rotateY(-0.14); panelTargets[sid].q.copy(panels[sid].quaternion); emitStudentPanelTransform(sid, true, true); }
        else if (k === '=' || k === '+' || k === ']') { const ns = Math.min(2.2, panels[sid].scale.x + 0.08); panels[sid].scale.setScalar(ns); panelTargets[sid].s = ns; emitStudentPanelTransform(sid, true, true); }
        else if (k === '-' || k === '[') { const ns = Math.max(0.5, panels[sid].scale.x - 0.08); panels[sid].scale.setScalar(ns); panelTargets[sid].s = ns; emitStudentPanelTransform(sid, true, true); }
      }
    }
    return;
  }

  // Host keyboard controls
  const activeId = desktopGrabId >= 0 ? desktopGrabId : desktopHoverId;
  if (k === 'i') triggerConsoleAction('toggle_interactive');
  else if (k === 'm' || k === ' ') { e.preventDefault(); triggerConsoleAction('scene_action'); }
  else if (k === 'r') triggerConsoleAction('reset');
  else if (k === 'p') triggerConsoleAction('palette');
  else if (k === 'l' && currentSceneIdx === 0) {
    const next = currentLayout === 'arc' ? 'corridor' : currentLayout === 'corridor' ? 'ring' : 'arc';
    applyFormation(next, false);
    broadcastHost(true);
  } else if (['1', '2', '3', '4', '5'].includes(k)) {
    if (currentSceneIdx === 0) {
      focusPanel(Number(k) - 1, false);
      broadcastHost(true);
    } else if (Number(k) <= 4) {
      applyScene(Number(k) - 1, false);
      broadcastHost(true);
    }
  } else if (currentSceneIdx === 0 && activeId >= 0) {
    if (k === 'q') { panels[activeId].rotateY(0.14); panelTargets[activeId].q.copy(panels[activeId].quaternion); }
    else if (k === 'e') { panels[activeId].rotateY(-0.14); panelTargets[activeId].q.copy(panels[activeId].quaternion); }
    else if (k === '=' || k === '+' || k === ']') { const ns = Math.min(2.2, panels[activeId].scale.x + 0.08); panels[activeId].scale.setScalar(ns); panelTargets[activeId].s = ns; }
    else if (k === '-' || k === '[') { const ns = Math.max(0.5, panels[activeId].scale.x - 0.08); panels[activeId].scale.setScalar(ns); panelTargets[activeId].s = ns; }
  }
});

// ---------------------------------------------------------------------------
// 10. Bidirectional Sync Client Wiring (ECDSA P-256 Verified)
// ---------------------------------------------------------------------------
let lastSendTime = 0;
let recvCount = 0;
let lastHzTime = performance.now();
let measuredHz = 0;

function applyRemoteState(st, snap) {
  if (st.mode) hostModeRemote = st.mode;
  if (st.host?.mode) hostModeRemote = st.host.mode;
  if (st.palette !== undefined && st.palette !== currentPalette) applyPalette(st.palette);
  if (st.interactiveMode && st.interactiveMode !== interactiveMode) applyInteractiveMode(st.interactiveMode, false);

  let editorialChanged = false;
  if (st.sceneIdx !== undefined && st.sceneIdx !== currentSceneIdx) {
    applyScene(st.sceneIdx, false);
    editorialChanged = true;
  }
  if (st.sceneState) {
    if (st.sceneState.regime !== undefined && st.sceneState.regime !== sceneState.regime) {
      sceneState.regime = st.sceneState.regime;
      editorialChanged = true;
    }
    if (st.sceneState.metaphor !== undefined && st.sceneState.metaphor !== sceneState.metaphor) {
      sceneState.metaphor = st.sceneState.metaphor;
      editorialChanged = true;
    }
    if (Array.isArray(st.sceneState.layers)) {
      for (let i = 0; i < 4; i++) {
        if (sceneState.layers[i] !== Boolean(st.sceneState.layers[i])) {
          if (sceneState.layers[i] && !st.sceneState.layers[i]) lastStrippedLayer = i;
          sceneState.layers[i] = Boolean(st.sceneState.layers[i]);
          editorialChanged = true;
        }
      }
    }
  }
  if (st.focusedPanel !== undefined && st.focusedPanel !== focusedPanel) {
    focusedPanel = st.focusedPanel;
    editorialChanged = true;
  }
  if (editorialChanged) updateEditorialCard();

  if (Array.isArray(st.panels)) {
    for (const rp of st.panels) {
      const t = panelTargets[rp.id];
      if (!t) continue;
      if (role === 'viewer' && studentGrabId === rp.id && (rp.grab ?? -1) >= 0) {
        endStudentGrab();
        showToast(`Host took control of Panel 0${rp.id + 1}`);
      }
      if (role === 'viewer' && studentGrabId === rp.id && (rp.grab ?? -1) < 0) continue;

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
    presenceText.textContent = `${viewers} student${viewers === 1 ? '' : 's'} · ${hostActive ? 'host live' : 'waiting for host'}`;
    if (role === 'viewer') remoteAvatar.visible = hostActive;
  },
  onHostOffline: () => {
    hostOnline = false;
    if (role === 'viewer') remoteAvatar.visible = false;
  },
  onStudentPing: (msg) => {
    if (interactiveMode === 'locked') return;
    spawnBeacon(msg);
    if (role === 'host') showToast(`${msg.tag || 'Student'} pinged: "${msg.note || 'Look here'}"`);
  },
  onStudentPanel: (msg) => {
    if (interactiveMode !== 'interactive' || currentSceneIdx !== 0) return;
    const pid = msg.panelId;
    if (pid === undefined || pid < 0 || pid >= panels.length) return;
    const hostHolding = (role === 'host') && (
      desktopGrabId === pid || xrHands.some((h) => h.isGrabbing && h.grabPanelId === pid)
    );
    if (hostHolding || panelTargets[pid].grab >= 0) return;

    const t = panelTargets[pid];
    if (Array.isArray(msg.p)) t.p.set(msg.p[0], msg.p[1], msg.p[2]);
    if (Array.isArray(msg.q)) t.q.set(msg.q[0], msg.q[1], msg.q[2], msg.q[3]);
    if (msg.s !== undefined) t.s = msg.s;

    if (msg.active) {
      t.studentOwner = msg.sender || 'student';
      t.studentColor = msg.color || '#3DE09A';
      t.studentUntil = performance.now() + 900;
      if (Array.isArray(msg.rayOrigin) && Array.isArray(msg.rayHit)) {
        updateStudentRay(t.studentOwner, t.studentColor, msg.rayOrigin, msg.rayHit, true);
      }
    } else {
      t.studentOwner = null;
      updateStudentRay(msg.sender || 'student', t.studentColor, [0, 0, 0], [0, 0, 0], false);
    }
  },
  onStudentInteract: (msg) => {
    if (interactiveMode !== 'interactive') return;
    if (msg.kind === 'field' && Array.isArray(msg.p)) {
      if (msg.active) {
        const pt = new THREE.Vector3(msg.p[0], msg.p[1], msg.p[2]);
        studentFieldPoints.set(msg.sender || 'student', { pos: pt, color: msg.color || '#3DE09A', lastSeen: performance.now() });
        if (currentSceneIdx === 1) act02Scene.addImpulse(pt, 0.75);
        if (Array.isArray(msg.rayOrigin)) {
          updateStudentRay(msg.sender || 'student', msg.color || '#3DE09A', msg.rayOrigin, msg.p, true);
        }
      } else {
        studentFieldPoints.delete(msg.sender || 'student');
        updateStudentRay(msg.sender || 'student', msg.color || '#3DE09A', [0, 0, 0], [0, 0, 0], false);
      }
    } else if (msg.kind === 'strip_layer' && role === 'host' && currentSceneIdx === 3) {
      const li = msg.layerIdx;
      if (typeof li === 'number' && sceneState.layers[li]) {
        stripNextOrSpecificLayer(li, msg.tag || 'Student');
        broadcastHost(true);
      }
    }
  },
  onClearPings: () => {
    clearAllBeacons();
  },
});

function broadcastHost(force = false) {
  if (role !== 'host' || !transportConnected) return;
  const now = performance.now();
  const minInterval = sync.transport === 'local' ? 33 : 42;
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
        pinch: desktopGrabId >= 0 || desktopFieldDown,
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
    sceneIdx: currentSceneIdx,
    sceneState: { regime: sceneState.regime, metaphor: sceneState.metaphor, layers: [...sceneState.layers] },
    head: {
      p: [r4(tmpVec3A.x), r4(tmpVec3A.y), r4(tmpVec3A.z)],
      q: [r4(tmpQuatA.x), r4(tmpQuatA.y), r4(tmpQuatA.z), r4(tmpQuatA.w)],
    },
    hands: handsPayload,
    panels: panelsPayload,
    layout: currentLayout,
    palette: currentPalette,
    focusedPanel,
    interactiveMode,
  }, force);
}

// ---------------------------------------------------------------------------
// 11. WebXR Session Launch (Passthrough MR + Immersive VR)
// ---------------------------------------------------------------------------
async function checkXRSupport() {
  if (!navigator.xr) {
    btnMR.textContent = 'MR (Quest)';
    btnVR.textContent = 'VR';
    return;
  }
  try {
    const arOk = await navigator.xr.isSessionSupported('immersive-ar');
    const vrOk = await navigator.xr.isSessionSupported('immersive-vr');
    btnMR.disabled = !arOk;
    btnVR.disabled = !vrOk;
    btnMR.textContent = arOk ? 'Enter MR' : 'MR (Quest)';
    btnVR.textContent = vrOk ? 'Enter VR' : 'VR';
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
// 12. UI Wiring & Cryptographic Host Authorization
// ---------------------------------------------------------------------------
function setViewerCamera(mode, silent = false) {
  viewerCamMode = mode;
  document.getElementById('btnCamDirector').classList.toggle('active', mode === 'director');
  document.getElementById('btnCamOrbit').classList.toggle('active', mode === 'orbit');
  document.getElementById('btnCamPov').classList.toggle('active', mode === 'pov');
  controls.enabled = (role === 'viewer' && mode === 'orbit' && studentGrabId < 0);
  if (mode === 'orbit') controls.target.set(0, 1.48, -1.35);
  if (!silent) showToast(`Camera: ${mode.toUpperCase()}`);
}

function stripHostQueryParam() {
  const u = new URL(window.location.href);
  if (u.searchParams.has('role')) {
    u.searchParams.delete('role');
    window.history.replaceState({}, '', u);
  }
}

function openHostAuthModal(errorMsg = '') {
  hostAuthError.textContent = errorMsg;
  hostPasscodeInput.value = '';
  hostAuthModal.classList.remove('hidden');
  setTimeout(() => hostPasscodeInput.focus(), 40);
}

function closeHostAuthModal(stripUrl = true) {
  hostAuthModal.classList.add('hidden');
  hostAuthError.textContent = '';
  hostPasscodeInput.value = '';
  if (stripUrl && role !== 'host') stripHostQueryParam();
}

function setRole(nextRole, silent = false) {
  if (nextRole === 'host' && !hostPrivateKey) {
    openHostAuthModal();
    return;
  }
  role = nextRole === 'host' ? 'host' : 'viewer';
  const u = new URL(window.location.href);
  if (role === 'host') u.searchParams.set('role', 'host');
  else u.searchParams.delete('role');
  window.history.replaceState({}, '', u);

  sync.setRole(role);
  if (role === 'host') {
    if (studentGrabId >= 0) endStudentGrab();
    controls.enabled = false;
    remoteAvatar.visible = false;
    checkXRSupport();
    broadcastHost(true);
  } else {
    hostUrlRevealed = false;
    setViewerCamera(viewerCamMode, silent);
    remoteAvatar.visible = hostOnline;
  }
  populateShareUrls(cachedLocalInfo);
  updateHudState();
}

function updateHudState() {
  const isHost = role === 'host';
  hostControls.style.display = isHost ? 'flex' : 'none';
  viewerControls.style.display = isHost ? 'none' : 'flex';
  studentPermPill.style.display = isHost ? 'none' : 'inline-flex';
  signalBar.classList.toggle('hidden', isHost || interactiveMode === 'locked');

  const meta = SCENE_META[currentSceneIdx];
  roleBadge.textContent = isHost ? `HOST · ${xrMode.toUpperCase()}` : meta.shortLabel;
  roleBadge.className = `role-badge ${isHost ? '' : 'viewer'}`;

  statusDot.className = 'dot ' + (transportConnected ? (isHost ? 'host' : 'live') : 'warn');
  // Keep technical relay info out of student view for clean 13" gallery polish
  if (isHost) {
    statusText.textContent = transportConnected ? `${transportLabel} · Live` : transportLabel;
  } else {
    statusText.textContent = transportConnected ? sync.shortTag : 'Connecting…';
    document.getElementById('statusPill').title = transportConnected ? `${transportLabel} · ${measuredHz} Hz` : transportLabel;
  }

  if (isHost) {
    bottomActionHint.textContent = 'M act control · I student mode · R reset';
  } else if (interactiveMode === 'interactive') {
    bottomActionHint.textContent = currentSceneIdx === 3
      ? 'Click cliché layer to remove · 1/2/3 cam'
      : 'Drag to co-edit · Click to ping · 1/2/3 cam';
  } else if (interactiveMode === 'signal') {
    bottomActionHint.textContent = 'Click artefact to ping · 1/2/3 cam';
  } else {
    bottomActionHint.textContent = 'Observing · 1/2/3 camera';
  }
}

const chips = [...document.querySelectorAll('.chip')];
chips.forEach((chip) => {
  chip.addEventListener('click', () => {
    chips.forEach((c) => c.classList.remove('selected'));
    chip.classList.add('selected');
    selectedPingTag = chip.dataset.note;
    customNoteInput.value = '';
  });
});

sceneBtns.forEach((b) => {
  b.addEventListener('click', () => triggerConsoleAction(`scene_${b.dataset.scene}`));
});
btnSceneAction.addEventListener('click', () => triggerConsoleAction('scene_action'));
btnInteractive.addEventListener('click', () => triggerConsoleAction('toggle_interactive'));
btnClearPings.addEventListener('click', () => triggerConsoleAction('clear_pings'));
btnReset.addEventListener('click', () => triggerConsoleAction('reset'));
document.getElementById('btnSwitchViewer').addEventListener('click', () => {
  setRole('viewer', true);
  showToast('Student Preview · Press Ctrl+Shift+H to return to Host');
});
document.getElementById('btnCamDirector').addEventListener('click', () => setViewerCamera('director'));
document.getElementById('btnCamOrbit').addEventListener('click', () => setViewerCamera('orbit'));
document.getElementById('btnCamPov').addEventListener('click', () => setViewerCamera('pov'));
document.getElementById('btnHideHud').addEventListener('click', () => document.body.classList.toggle('hud-hidden'));

const toggleDrawer = () => {
  populateShareUrls(cachedLocalInfo);
  urlDrawer.classList.toggle('hidden');
};
document.getElementById('btnShare').addEventListener('click', toggleDrawer);
document.getElementById('btnShareV').addEventListener('click', toggleDrawer);
document.getElementById('btnCloseDrawer').addEventListener('click', () => {
  hostUrlRevealed = false;
  urlDrawer.classList.add('hidden');
});

async function copyText(str, label) {
  try {
    await navigator.clipboard.writeText(str);
    showToast(`${label} copied`);
  } catch {
    showToast('Copy failed — select link manually');
  }
}

btnCopyViewerUrl.addEventListener('click', () => { if (currentViewerUrl) copyText(currentViewerUrl, 'Student link'); });
btnCopyHostUrl.addEventListener('click', () => { if (role === 'host' && hostPrivateKey && currentHostUrl) copyText(currentHostUrl, 'Private Host link'); });
btnRevealHostUrl.addEventListener('click', () => {
  if (role !== 'host' || !hostPrivateKey) return;
  hostUrlRevealed = !hostUrlRevealed;
  hostUrlText.textContent = hostUrlRevealed ? currentHostUrl : '••••••••••••••••••••••••••••••••';
  btnRevealHostUrl.textContent = hostUrlRevealed ? 'Hide' : 'Reveal';
});
btnSignOutHost.addEventListener('click', () => {
  clearCachedHostKey();
  hostPrivateKey = null;
  sync.setHostAuth(null);
  hostUrlRevealed = false;
  urlDrawer.classList.add('hidden');
  setRole('viewer', true);
  showToast('Host locked & forgotten on this device');
});

btnCancelHostAuth.addEventListener('click', () => closeHostAuthModal(true));
hostAuthForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const code = hostPasscodeInput.value.trim();
  if (!code) { hostAuthError.textContent = 'Please enter the Host passcode.'; return; }
  btnSubmitHostAuth.disabled = true;
  btnSubmitHostAuth.textContent = 'Verifying…';
  hostAuthError.textContent = '';
  try {
    const privKey = await unlockHostWithPasscode(code, hostRememberCheck.checked);
    hostPrivateKey = privKey;
    sync.setHostAuth(privKey);
    closeHostAuthModal(false);
    setRole('host');
    showToast('Host authorized · ECDSA P-256 verified');
  } catch {
    hostAuthError.textContent = 'Invalid host passcode. Access denied.';
    hostPasscodeInput.select();
  } finally {
    btnSubmitHostAuth.disabled = false;
    btnSubmitHostAuth.textContent = 'Unlock Host';
  }
});

function populateShareUrls(localInfo) {
  cachedLocalInfo = localInfo;
  document.getElementById('roomCodeLabel').textContent = roomCode;
  const base = (localInfo && localInfo.viewerUrl)
    ? localInfo.viewerUrl
    : `${window.location.origin}${window.location.pathname}`;
  const roomQ = roomCode === 'class01' ? '' : `room=${roomCode}`;
  currentViewerUrl = roomQ ? `${base}${base.includes('?') ? '&' : '?'}${roomQ}` : base;
  viewerUrlText.textContent = currentViewerUrl;

  if (role === 'host' && hostPrivateKey) {
    currentHostUrl = roomQ
      ? `${base}${base.includes('?') ? '&' : '?'}role=host&${roomQ}`
      : `${base}${base.includes('?') ? '&' : '?'}role=host`;
    hostPrivateSection.style.display = 'block';
    hostUrlText.textContent = hostUrlRevealed ? currentHostUrl : '••••••••••••••••••••••••••••••••';
    btnRevealHostUrl.textContent = hostUrlRevealed ? 'Hide' : 'Reveal';
  } else {
    currentHostUrl = '';
    hostPrivateSection.style.display = 'none';
    hostUrlText.textContent = '';
  }
}

// ---------------------------------------------------------------------------
// 13. Main Render & Living Artefact Simulation Loop
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();
const directorPos = new THREE.Vector3(0.0, 1.66, 2.25);
const directorLook = new THREE.Vector3(0, 1.48, -1.35);
const desiredPos = new THREE.Vector3();
const desiredLook = new THREE.Vector3();

function updateHandVisual(vis, active, pinch, hitDist, hitPanel) {
  vis.visible = active;
  if (!active) return;
  const col = pinch ? 0xe2d4b7 : (hitPanel >= 0 ? 0x76e0ff : 0x5ec4f0);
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
  const nowSec = now * 0.001;

  if (now - lastHzTime >= 1000) {
    measuredHz = recvCount;
    recvCount = 0;
    lastHzTime = now;
  }

  motes.rotation.y += dt * 0.015;

  // Animate & auto-expire 3D beacons
  const beaconWorldPositions = [];
  for (let i = activeBeacons.length - 1; i >= 0; i--) {
    const b = activeBeacons[i];
    const age = now - b.userData.createdAt;
    const dur = b.userData.durationMs;
    if (age >= dur) {
      b.userData.parentObj?.remove(b);
      activeBeacons.splice(i, 1);
      continue;
    }
    const pulse = (age % 1400) / 1400;
    b.userData.ring.scale.setScalar(0.8 + pulse * 1.9);
    const fadeOut = age > dur - 2500 ? Math.max(0, (dur - age) / 2500) : 1.0;
    b.userData.ringMat.opacity = (1 - pulse) * 0.9 * fadeOut;
    b.userData.badgeMat.opacity = fadeOut;
    const wp = new THREE.Vector3();
    b.getWorldPosition(wp);
    beaconWorldPositions.push(wp);
  }

  // Timeout stale student rays & field touches
  for (const [sid, rec] of studentRays.entries()) {
    if (now - rec.lastSeen > 850) { rec.line.visible = false; rec.dot.visible = false; }
  }
  for (const [sid, f] of studentFieldPoints.entries()) {
    if (now - f.lastSeen > 850) studentFieldPoints.delete(sid);
  }

  // Collect live 3D attractors (Quest 3 hands / Desktop Host pointer / Student Co-Edit touches)
  const liveAttractors = [];
  if (role === 'host') {
    if (renderer.xr.isPresenting) {
      for (const hs of xrHands) {
        if (hs.connected) {
          const p = new THREE.Vector3().setFromMatrixPosition(hs.controller.matrixWorld);
          liveAttractors.push({ pos: p, pinch: hs.isGrabbing, strength: hs.isGrabbing ? 1.45 : 1.0 });
        }
      }
    } else {
      liveAttractors.push({ pos: desktopRayHit.clone(), pinch: desktopFieldDown, strength: desktopFieldDown ? 1.4 : 0.9 });
    }
  } else {
    for (const rh of remoteTarget.hands) {
      if (rh.active) {
        // Project remote hand ray endpoint into the artefact zone
        const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(rh.q);
        const pt = rh.p.clone().addScaledVector(dir, Math.min(rh.hitDist || 1.8, 2.2));
        liveAttractors.push({ pos: pt, pinch: rh.pinch, strength: rh.pinch ? 1.4 : 1.0 });
      }
    }
  }
  for (const f of studentFieldPoints.values()) {
    liveAttractors.push({ pos: f.pos, pinch: true, strength: 1.2 });
  }

  // Update active living 3D artefact scene!
  if (currentSceneIdx === 1) {
    act02Scene.update(dt, nowSec, { regime: sceneState.regime, attractors: liveAttractors });
  } else if (currentSceneIdx === 2) {
    act03Scene.update(dt, nowSec, { metaphor: sceneState.metaphor, attractors: liveAttractors, beacons: beaconWorldPositions });
  } else if (currentSceneIdx === 3) {
    act04Scene.update(dt, nowSec, { layerState: sceneState.layers });
  }

  // ---------------- HOST SIMULATION ----------------
  if (role === 'host') {
    if (renderer.xr.isPresenting) {
      const frame = renderer.xr.getFrame();
      const refSpace = renderer.xr.getReferenceSpace();

      if (vrConsole.visible) {
        const xrCam = renderer.xr.getCamera();
        xrCam.getWorldPosition(tmpVec3A);
        xrCam.getWorldDirection(tmpVec3B);
        tmpVec3B.y = 0;
        if (tmpVec3B.lengthSq() > 0.0001) tmpVec3B.normalize();
        else tmpVec3B.set(0, 0, -1);
        const targetConsolePos = tmpVec3A.clone().addScaledVector(tmpVec3B, 0.72);
        targetConsolePos.y = Math.max(0.75, tmpVec3A.y - 0.56);
        vrConsole.position.lerp(targetConsolePos, 1 - Math.exp(-3.5 * dt));
        vrConsole.lookAt(tmpVec3A.x, vrConsole.position.y + 0.35, tmpVec3A.z);
      }

      for (const b of consoleButtons) b.userData.setHover(false);

      for (const hs of xrHands) {
        if (!hs.connected) continue;
        hs.hasHandJoints = false;
        if (frame && refSpace && hs.inputSource?.hand) {
          let filled = 0;
          for (let j = 0; j < JOINT_NAMES.length; j++) {
            const jSpace = hs.inputSource.hand.get(JOINT_NAMES[j]);
            const pose = jSpace ? frame.getJointPose(jSpace, refSpace) : null;
            if (pose) {
              hs.localJointBuf[j * 3] = pose.transform.position.x;
              hs.localJointBuf[j * 3 + 1] = pose.transform.position.y;
              hs.localJointBuf[j * 3 + 2] = pose.transform.position.z;
              filled++;
            }
          }
          if (filled >= 5) {
            hs.hasHandJoints = true;
            hs.localJointGeo.attributes.position.needsUpdate = true;
            hs.localJointPts.visible = true;
          } else hs.localJointPts.visible = false;
        } else hs.localJointPts.visible = false;

        const { origin, dir } = getControllerRay(hs.controller);
        raycaster.set(origin, dir);

        let hitD = 4.2;
        hs.hoverPanelId = -1;
        if (vrConsole.visible) {
          const ch = raycaster.intersectObjects(consoleButtons, false);
          if (ch.length > 0) { ch[0].object.userData.setHover(true); hitD = ch[0].distance; }
        }
        if (currentSceneIdx === 0 && !hs.isGrabbing) {
          const ph = raycaster.intersectObjects(panelHitboxes, false);
          if (ph.length > 0 && ph[0].distance < hitD) {
            hs.hoverPanelId = ph[0].object.userData.panelId;
            hitD = ph[0].distance;
          }
        }
        hs.hitDist = hitD;
        const posAttr = hs.rayLine.geometry.attributes.position;
        posAttr.setXYZ(1, 0, 0, -hitD);
        posAttr.needsUpdate = true;
        hs.reticle.position.set(0, 0, -hitD);
        hs.reticle.visible = hs.hoverPanelId >= 0 || hitD < 3.8;
        hs.rayMat.color.setHex(hs.isGrabbing ? 0xe2d4b7 : (hs.hoverPanelId >= 0 ? 0x76e0ff : 0x5ec4f0));
        hs.gripOrb.material.color.setHex(hs.isGrabbing ? 0xe2d4b7 : 0x5ec4f0);

        if (currentSceneIdx === 0 && hs.isGrabbing && hs.grabPanelId >= 0 && !twoHand.active) {
          const panel = panels[hs.grabPanelId];
          const gp = hs.inputSource?.gamepad;
          if (gp && gp.axes && gp.axes.length >= 4) {
            const axX = Math.abs(gp.axes[2]) > 0.15 ? gp.axes[2] : 0;
            const axY = Math.abs(gp.axes[3]) > 0.15 ? gp.axes[3] : 0;
            if (axY !== 0) {
              const curZ = hs.grabOffsetMatrix.elements[14];
              hs.grabOffsetMatrix.elements[14] = THREE.MathUtils.clamp(curZ + axY * dt * 1.4, -4.5, -0.35);
            }
            if (axX !== 0) {
              const ns = THREE.MathUtils.clamp(panel.scale.x + axX * dt * 0.9, 0.5, 2.2);
              panel.scale.setScalar(ns);
              panelTargets[hs.grabPanelId].s = ns;
            }
          }
          hs.controller.updateMatrixWorld(true);
          tmpMat4.multiplyMatrices(hs.controller.matrixWorld, hs.grabOffsetMatrix);
          tmpMat4.decompose(tmpVec3A, tmpQuatA, tmpVec3B);
          panel.position.copy(tmpVec3A);
          panel.quaternion.copy(tmpQuatA);
          panelTargets[hs.grabPanelId].p.copy(tmpVec3A);
          panelTargets[hs.grabPanelId].q.copy(tmpQuatA);
        }
      }

      if (currentSceneIdx === 0 && twoHand.active && twoHand.panelId >= 0) {
        const pA = new THREE.Vector3().setFromMatrixPosition(xrHands[0].controller.matrixWorld);
        const pB = new THREE.Vector3().setFromMatrixPosition(xrHands[1].controller.matrixWorld);
        const dist = Math.max(0.08, pA.distanceTo(pB));
        const mid = pA.clone().add(pB).multiplyScalar(0.5);
        const ratio = dist / twoHand.initialDist;
        const angle = Math.atan2(pB.z - pA.z, pB.x - pA.x);

        const panel = panels[twoHand.panelId];
        panel.position.copy(twoHand.initialPanelPos).add(mid.sub(twoHand.initialMid));
        const ns = THREE.MathUtils.clamp(twoHand.initialScale * ratio, 0.45, 2.4);
        panel.scale.setScalar(ns);
        const deltaQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -(angle - twoHand.initialAngle));
        panel.quaternion.copy(deltaQ).multiply(twoHand.initialPanelQuat);

        panelTargets[twoHand.panelId].p.copy(panel.position);
        panelTargets[twoHand.panelId].q.copy(panel.quaternion);
        panelTargets[twoHand.panelId].s = ns;
      }
    } else {
      // Desktop Host smooth camera per act (matches 13" hero framing!)
      const meta = SCENE_META[currentSceneIdx];
      desiredPos.set(meta.camPos[0], meta.camPos[1], meta.camPos[2]);
      desiredLook.set(meta.camLook[0], meta.camLook[1], meta.camLook[2]);
      if (currentSceneIdx === 0 && focusedPanel >= 0) {
        desiredPos.set(0, 1.56, 1.88);
        desiredLook.copy(panels[focusedPanel].position).lerp(new THREE.Vector3(0, 1.48, -1.28), 0.35);
      }
      camera.position.lerp(desiredPos, 1 - Math.exp(-3.6 * dt));
      camera.lookAt(desiredLook);
    }

    // Smooth non-grabbed Act 01 panels
    if (currentSceneIdx === 0) {
      const k = 1 - Math.exp(-10 * dt);
      for (let i = 0; i < panels.length; i++) {
        const t = panelTargets[i];
        if (t.studentOwner && now > t.studentUntil) t.studentOwner = null;
        const hostHolding = desktopGrabId === i || xrHands.some((h) => h.isGrabbing && h.grabPanelId === i);
        if (!hostHolding) {
          panels[i].position.lerp(t.p, k);
          panels[i].quaternion.slerp(t.q, k);
          panels[i].scale.setScalar(THREE.MathUtils.lerp(panels[i].scale.x, t.s, k));
        }
        const isHover = desktopHoverId === i || xrHands.some((h) => h.hoverPanelId === i);
        const bMat = panels[i].userData.borderMat;
        if (hostHolding) { bMat.color.setHex(0xe2d4b7); bMat.opacity = 1.0; }
        else if (t.studentOwner) { bMat.color.set(t.studentColor); bMat.opacity = 1.0; }
        else if (isHover || focusedPanel === i) { bMat.color.setHex(0xe2d4b7); bMat.opacity = 0.85; }
        else { bMat.color.copy(panels[i].userData.baseColor); bMat.opacity = 0.38; }
      }
    }

    broadcastHost(false);
  } else {
    // ---------------- VIEWER / STUDENT SIMULATION ----------------
    const kPanels = 1 - Math.exp(-13 * dt);
    const kAvatar = 1 - Math.exp(-15 * dt);

    let activePanelPos = null;
    if (currentSceneIdx === 0) {
      for (let i = 0; i < panels.length; i++) {
        const t = panelTargets[i];
        if (t.studentOwner && now > t.studentUntil) t.studentOwner = null;
        const grabbedLocally = (studentGrabId === i);
        if (!grabbedLocally) {
          panels[i].position.lerp(t.p, kPanels);
          panels[i].quaternion.slerp(t.q, kPanels);
          panels[i].scale.setScalar(THREE.MathUtils.lerp(panels[i].scale.x, t.s, kPanels));
        }
        const isHostGrab = t.grab >= 0;
        const isStudentGrab = grabbedLocally || Boolean(t.studentOwner);
        const isHover = (studentHoverId === i) || remoteTarget.hands.some((h) => h.active && h.hit === i);
        const bMat = panels[i].userData.borderMat;
        if (isHostGrab) { bMat.color.setHex(0xe2d4b7); bMat.opacity = 1.0; activePanelPos = panels[i].position; }
        else if (isStudentGrab) { bMat.color.set(grabbedLocally ? sync.color : t.studentColor); bMat.opacity = 1.0; }
        else if (isHover || focusedPanel === i) { bMat.color.setHex(0xe2d4b7); bMat.opacity = 0.88; }
        else { bMat.color.copy(panels[i].userData.baseColor); bMat.opacity = 0.36; }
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
        for (let j = 0; j < buf.length; j++) buf[j] = THREE.MathUtils.lerp(buf[j], rt.joints[j], kAvatar);
        hv.userData.jointGeo.attributes.position.needsUpdate = true;
        hv.userData.jointPts.visible = true;
      } else hv.userData.jointPts.visible = false;
    }

    // 13-inch Optimized Director Camera Choreography (per Act!)
    if (viewerCamMode === 'director') {
      const meta = SCENE_META[currentSceneIdx];
      const breatheX = Math.sin(nowSec * 0.28) * 0.14;
      desiredPos.set(meta.camPos[0] + breatheX, meta.camPos[1], meta.camPos[2]);
      desiredLook.set(meta.camLook[0], meta.camLook[1], meta.camLook[2]);

      if (currentSceneIdx === 0) {
        if (activePanelPos) {
          desiredPos.set(activePanelPos.x * 0.32 + breatheX * 0.5, 1.56, 1.92);
          desiredLook.copy(activePanelPos).lerp(new THREE.Vector3(0, 1.48, -1.3), 0.35);
        } else if (focusedPanel >= 0) {
          // Close Hero Framing so focused poster fills ~62% of a 13" laptop screen with generous bottom room!
          desiredPos.set(breatheX * 0.5, 1.56, 1.98);
          desiredLook.set(panels[focusedPanel].position.x, panels[focusedPanel].position.y - 0.14, panels[focusedPanel].position.z);
        }
      }

      directorPos.lerp(desiredPos, 1 - Math.exp(-3.0 * dt));
      directorLook.lerp(desiredLook, 1 - Math.exp(-4.2 * dt));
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

// Boot safely in Viewer mode with Hero Focus on Panel 01, then check Host auth if requested
focusPanel(0, true);
applyScene(0, true);
applyInteractiveMode('signal', true);
setRole('viewer', true);
sync.start().then((localInfo) => populateShareUrls(localInfo));

(async function bootHostAuth() {
  if (hashAuthPasscode) {
    try {
      const privKey = await unlockHostWithPasscode(hashAuthPasscode, true);
      hashAuthPasscode = '';
      hostPrivateKey = privKey;
      sync.setHostAuth(privKey);
      setRole('host');
      showToast('Host authorized on this device');
      return;
    } catch {
      hashAuthPasscode = '';
      openHostAuthModal('Invalid host passcode in link.');
      return;
    }
  }
  if (wantsHostOnLoad) {
    const cached = await restoreCachedHostKey();
    if (cached) {
      hostPrivateKey = cached;
      sync.setHostAuth(cached);
      setRole('host');
      showToast('Host authorized (saved device)');
    } else {
      openHostAuthModal();
    }
  }
})();
