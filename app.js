import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { PALETTES, createConsoleButton, createSpatialBeacon } from './panelFactory.js';
import {
  ACT_META,
  createThresholdScene,
  createWhoIAmScene,
  createObjectivesScene,
  createWorkShowcaseScene,
} from './scenes.js';
import { LiveSyncClient } from './syncTransport.js';
import {
  unlockHostWithPasscode,
  restoreCachedHostKey,
  clearCachedHostKey,
} from './hostAuth.js';

// ---------------------------------------------------------------------------
// 1. Role, Room, State & DOM Elements (Safe Viewer-by-Default)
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
let currentActIdx = 0;          // 0: Open | 1: Who I Am | 2: Objectives | 3: Fora de Eixo
let actState = {
  whoFocus: 0,                  // Act 01: 0, 1, 2
  objFocus: -1,                 // Act 02: -1 (all 3) | 0 | 1 | 2
  objVotes: [0, 0, 0],          // Act 02: live student thermometer signals per pillar
  videoClip: 0,                 // Act 03: 0 Montage | 1 Climax
  videoPlaying: true,           // Act 03: synced play/pause
  videoTime: 0,                 // Act 03: synced playback clock
};

let interactiveMode = 'signal'; // 'locked' | 'signal' | 'interactive'
let xrMode = 'desktop';
let hostOnline = false;
let hostModeRemote = 'desktop';
let transportConnected = false;
let transportLabel = 'Connecting…';
let selectedPingTag = 'Ready';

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
const btnVideoPlay = document.getElementById('btnVideoPlay');
const btnAudioHost = document.getElementById('btnAudioHost');
const btnAudioViewer = document.getElementById('btnAudioViewer');
const btnInteractive = document.getElementById('btnInteractive');
const btnClearPings = document.getElementById('btnClearPings');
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
// 2. Three.js Renderer, Gallery Atmosphere & Fora de Eixo Glass Platform
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');

const scene = new THREE.Scene();
scene.background = new THREE.Color(PALETTES[0].bg);
scene.fog = new THREE.FogExp2(PALETTES[0].fog, 0.075);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.05, 80);
camera.position.set(0, 1.62, 2.55);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.set(0, 1.48, -1.35);
controls.maxPolarAngle = Math.PI * 0.54;
controls.minDistance = 0.85;
controls.maxDistance = 10.5;
controls.enabled = false;

const ambientLight = new THREE.AmbientLight(0x7c8ea4, 1.2);
scene.add(ambientLight);
const keyLight = new THREE.DirectionalLight(0xf2f6fc, 1.35);
keyLight.position.set(2.4, 5.2, 2.6);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0xe2d4b7, 0.85);
rimLight.position.set(-3.0, 2.8, -1.5);
scene.add(rimLight);

const envGroup = new THREE.Group();
scene.add(envGroup);

const floorGrid = new THREE.GridHelper(22, 44, 0x1c2635, 0x101620);
floorGrid.position.y = 0.001;
floorGrid.material.transparent = true;
floorGrid.material.opacity = 0.34;
envGroup.add(floorGrid);

const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

// Fora de Eixo architectural glass disc
const platformGroup = new THREE.Group();
scene.add(platformGroup);
const glassDisc = new THREE.Mesh(
  new THREE.CylinderGeometry(0.76, 0.76, 0.022, 64),
  new THREE.MeshPhysicalMaterial({
    color: 0x0b1119, roughness: 0.2, metalness: 0.2, transparent: true, opacity: 0.68,
  })
);
glassDisc.position.y = 0.011;
platformGroup.add(glassDisc);
const glassRim = new THREE.Mesh(
  new THREE.TorusGeometry(0.765, 0.006, 12, 96),
  new THREE.MeshBasicMaterial({ color: 0xe2d4b7, transparent: true, opacity: 0.45 })
);
glassRim.rotation.x = Math.PI / 2;
glassRim.position.y = 0.022;
platformGroup.add(glassRim);

// Restrained floating dust motes
const moteCount = 120;
const motePos = new Float32Array(moteCount * 3);
for (let i = 0; i < moteCount; i++) {
  motePos[i * 3] = (Math.random() - 0.5) * 14;
  motePos[i * 3 + 1] = 0.4 + Math.random() * 4.2;
  motePos[i * 3 + 2] = (Math.random() - 0.5) * 14 - 1.5;
}
const moteGeo = new THREE.BufferGeometry();
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: 0xc2d8ee, size: 0.016, transparent: true, opacity: 0.30 }));
envGroup.add(motes);

// ---------------------------------------------------------------------------
// 3. The 4 Opening Acts (00 Threshold -> 01 Who I Am -> 02 Objectives -> 03 Fora de Eixo)
// ---------------------------------------------------------------------------
const act00 = createThresholdScene();
scene.add(act00.group);

const act01 = createWhoIAmScene();
act01.group.visible = false;
scene.add(act01.group);

const act02 = createObjectivesScene();
act02.group.visible = false;
scene.add(act02.group);

const act03 = createWorkShowcaseScene();
act03.group.visible = false;
scene.add(act03.group);

const actGroups = [act00.group, act01.group, act02.group, act03.group];

// ---------------------------------------------------------------------------
// 4. Bidirectional 3D Student Beacons
// ---------------------------------------------------------------------------
const activeBeacons = [];

function spawnBeacon({ p = [0, 1.5, -1.2], tag = 'STUDENT', note = '', color = '#3DE09A', pillarIdx = -1 }) {
  const beacon = createSpatialBeacon({ tag, note, color });
  beacon.position.set(p[0], p[1], p[2] + 0.03);
  scene.add(beacon);
  beacon.userData.parentObj = scene;
  activeBeacons.push(beacon);
  while (activeBeacons.length > 18) {
    const old = activeBeacons.shift();
    old.userData.parentObj?.remove(old);
  }
  if (currentActIdx === 2 && pillarIdx >= 0 && pillarIdx < 3) {
    actState.objVotes[pillarIdx] = (actState.objVotes[pillarIdx] || 0) + 1;
    act02.setVotesArray(actState.objVotes);
    updateEditorialCard();
  }
}

function clearAllBeacons() {
  while (activeBeacons.length) {
    const b = activeBeacons.pop();
    b.userData.parentObj?.remove(b);
  }
}

// ---------------------------------------------------------------------------
// 5. Floating In-VR / MR Waist Console (Quest 3 Opening Conductor Console)
// ---------------------------------------------------------------------------
const vrConsole = new THREE.Group();
vrConsole.position.set(0, 0.86, -0.76);
vrConsole.rotation.x = -0.45;
vrConsole.visible = false;
scene.add(vrConsole);

const consoleButtons = [];
const vrSceneBtns = [];
ACT_META.forEach((meta, i) => {
  const b = createConsoleButton(meta.shortLabel, `act_${i}`, 0.275, '#E2D4B7');
  b.position.set((i - 1.5) * 0.292, 0.056, 0);
  vrConsole.add(b);
  consoleButtons.push(b);
  vrSceneBtns.push(b);
});

const vrActionBtn = createConsoleButton('NEXT ->', 'act_action', 0.34, '#E2D4B7');
vrActionBtn.position.set(-0.36, -0.056, 0);
vrConsole.add(vrActionBtn);
consoleButtons.push(vrActionBtn);

const vrPlayBtn = createConsoleButton('PLAY / PAUSE', 'video_toggle', 0.26, '#5EC4F0');
vrPlayBtn.position.set(-0.04, -0.056, 0);
vrConsole.add(vrPlayBtn);
consoleButtons.push(vrPlayBtn);

const vrPermBtn = createConsoleButton('SIGNAL', 'toggle_interactive', 0.27, '#5EC4F0');
vrPermBtn.position.set(0.24, -0.056, 0);
vrConsole.add(vrPermBtn);
consoleButtons.push(vrPermBtn);

const vrClearBtn = createConsoleButton('CLEAR', 'clear_pings', 0.17, '#D95B74');
vrClearBtn.position.set(0.47, -0.056, 0);
vrConsole.add(vrClearBtn);
consoleButtons.push(vrClearBtn);

// ---------------------------------------------------------------------------
// 6. Editorial Card + Context-Aware Ping Chips (Razor-Sharp on 13" Laptops!)
// ---------------------------------------------------------------------------
function updatePingChipsForAct() {
  const list = ACT_META[currentActIdx].pingChips || ['Look here', 'Curious', 'Question', 'Note'];
  const existing = [...signalBar.querySelectorAll('.chip')];
  existing.forEach((btn, i) => {
    const label = list[i] || list[0];
    btn.dataset.note = label;
    btn.textContent = label;
    btn.classList.toggle('selected', i === 0);
  });
  selectedPingTag = list[0];
  customNoteInput.value = '';
}

function updateSoundButtons() {
  const on = act03.isSoundOn();
  const label = on ? 'Sound: On' : 'Sound: Off';
  btnAudioHost.textContent = label;
  btnAudioViewer.textContent = label;
  btnAudioHost.classList.toggle('sound-on', on);
  btnAudioViewer.classList.toggle('sound-on', on);
}

function updateEditorialCard() {
  const meta = ACT_META[currentActIdx];
  edBadges.innerHTML = '';

  const showMediaBtns = currentActIdx === 3;
  btnVideoPlay.style.display = showMediaBtns ? 'inline-block' : 'none';
  btnAudioHost.style.display = showMediaBtns ? 'inline-block' : 'none';
  btnAudioViewer.style.display = showMediaBtns ? 'inline-block' : 'none';

  if (currentActIdx === 0) {
    edKicker.textContent = meta.kicker;
    edHeadline.textContent = meta.headline;
    edBody.textContent = meta.body;
    btnSceneAction.textContent = 'Start: Who I Am →';
    vrActionBtn.userData.setAppearance('START ->', '#E2D4B7', true);
  } else if (currentActIdx === 1) {
    const beat = meta.beats[actState.whoFocus] || meta.beats[0];
    edKicker.textContent = `01 · WHO I AM  ·  ${beat.num} / 03  ·  ${beat.tag}`;
    edHeadline.textContent = beat.headline;
    edBody.textContent = beat.body;
    const beatLabels = ['01 PRACTICE', '02 RESEARCH', '03 PARADOX'];
    meta.beats.forEach((b, i) => {
      const chip = document.createElement('span');
      chip.className = 'state-chip' + (actState.whoFocus === i ? ' on' : '');
      chip.textContent = beatLabels[i] || b.num;
      edBadges.appendChild(chip);
    });
    const nextLbl = actState.whoFocus < 2 ? `Next Card (${actState.whoFocus + 2}/3)` : 'To Objectives →';
    btnSceneAction.textContent = nextLbl;
    vrActionBtn.userData.setAppearance(actState.whoFocus < 2 ? `CARD ${actState.whoFocus + 2}/3` : 'OBJECTIVES ->', '#E2D4B7', false);
  } else if (currentActIdx === 2) {
    if (actState.objFocus >= 0 && meta.pillars[actState.objFocus]) {
      const p = meta.pillars[actState.objFocus];
      edKicker.textContent = `02 · OBJECTIVE ${p.num} / 03 · ${p.tag}`;
      edHeadline.textContent = p.headline;
      edBody.textContent = p.body;
    } else {
      edKicker.textContent = meta.kicker;
      edHeadline.textContent = meta.headline;
      edBody.textContent = meta.body;
    }
    meta.pillars.forEach((p, i) => {
      const v = actState.objVotes[i] || 0;
      const chip = document.createElement('span');
      chip.className = 'state-chip' + (actState.objFocus === i || v > 0 ? ' on' : '');
      chip.textContent = v > 0 ? `${p.tag} · ${v}` : p.tag;
      edBadges.appendChild(chip);
    });
    const labels = ['Focus 01', 'Focus 02', 'Focus 03', 'Show All 3'];
    const nextIdx = (actState.objFocus + 1) % 4;
    btnSceneAction.textContent = labels[nextIdx];
    vrActionBtn.userData.setAppearance(labels[nextIdx].toUpperCase(), '#E2D4B7', false);
  } else {
    const clip = meta.clips[actState.videoClip] || meta.clips[0];
    edKicker.textContent = `03 · THE WORK · FORA DE EIXO · ${clip.name}`;
    edHeadline.textContent = clip.headline;
    edBody.textContent = clip.body;
    meta.clips.forEach((c, i) => {
      const chip = document.createElement('span');
      chip.className = 'state-chip' + (actState.videoClip === i ? ' on' : '');
      chip.textContent = c.tag;
      edBadges.appendChild(chip);
    });
    const playChip = document.createElement('span');
    playChip.className = 'state-chip' + (actState.videoPlaying ? ' on' : '');
    playChip.textContent = actState.videoPlaying ? 'PLAYING' : 'PAUSED';
    edBadges.appendChild(playChip);

    const otherTag = meta.clips[(actState.videoClip + 1) % meta.clips.length].tag;
    btnSceneAction.textContent = `Switch: ${otherTag}`;
    btnVideoPlay.textContent = actState.videoPlaying ? 'Pause (P)' : 'Play (P)';
    vrActionBtn.userData.setAppearance(`CLIP: ${otherTag}`, '#E2D4B7', false);
    vrPlayBtn.userData.setAppearance(actState.videoPlaying ? 'PAUSE' : 'PLAY', '#5EC4F0', actState.videoPlaying);
  }
}

function applyAct(idx, silent = false) {
  const next = Math.max(0, Math.min(ACT_META.length - 1, idx));
  const changed = next !== currentActIdx;
  currentActIdx = next;

  actGroups.forEach((g, i) => { g.visible = (i === currentActIdx); });

  // Manage real video playback cleanly per Act
  act01.setPlayback(currentActIdx === 1);
  act03.applyMediaState({
    active: currentActIdx === 3,
    clipIdx: actState.videoClip,
    playing: actState.videoPlaying,
    seekTime: changed ? 0 : null,
  });

  if (changed) {
    clearAllBeacons();
    updatePingChipsForAct();
  }

  sceneBtns.forEach((b) => b.classList.toggle('scene-active', Number(b.dataset.scene) === currentActIdx));
  vrSceneBtns.forEach((b, i) => b.userData.setAppearance(ACT_META[i].shortLabel, i === currentActIdx ? '#E2D4B7' : '#5EC4F0', i === currentActIdx));

  updateEditorialCard();
  updateHudState();
  if (!silent) showToast(ACT_META[currentActIdx].shortLabel);
}

function applyInteractiveMode(mode, silent = false) {
  interactiveMode = mode;
  if (mode === 'interactive') {
    btnInteractive.textContent = 'Co-Edit (I)';
    btnInteractive.className = 'mode-coedit';
    vrPermBtn.userData.setAppearance('CO-EDIT', '#3DE09A', true);
    studentPermPill.className = 'pill interactive-on';
    studentPermText.textContent = 'CO-EDIT ON · Interact or ping';
  } else if (mode === 'signal') {
    btnInteractive.textContent = 'Signal (I)';
    btnInteractive.className = 'mode-signal';
    vrPermBtn.userData.setAppearance('SIGNAL', '#5EC4F0', false);
    studentPermPill.className = 'pill signal-on';
    studentPermText.textContent = 'SIGNAL ON · Click to ping';
  } else {
    btnInteractive.textContent = 'Locked (I)';
    btnInteractive.className = '';
    vrPermBtn.userData.setAppearance('LOCKED', '#8A99AE', false);
    studentPermPill.className = 'pill';
    studentPermText.textContent = 'OBSERVING · Stage locked by Host';
  }
  updateHudState();
  if (!silent) {
    const label = mode === 'interactive' ? 'CO-EDIT' : mode === 'signal' ? 'SIGNAL (3D beacons)' : 'LOCKED (observe only)';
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
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 16), orbMat);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x5ec4f0, transparent: true, opacity: 0.6, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.030, 0.042, 24), ringMat);
  ring.rotation.x = Math.PI / 2;
  g.add(orb, ring);

  const rayGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -4)]);
  const rayMat = new THREE.LineBasicMaterial({ color: 0x5ec4f0, transparent: true, opacity: 0.62 });
  const ray = new THREE.Line(rayGeo, rayMat);
  g.add(ray);

  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 12), new THREE.MeshBasicMaterial({ color: 0xe2d4b7 }));
  dot.visible = false;
  g.add(dot);

  const jointBuf = new Float32Array(JOINT_NAMES.length * 3);
  const jointGeo = new THREE.BufferGeometry();
  jointGeo.setAttribute('position', new THREE.BufferAttribute(jointBuf, 3));
  const jointPts = new THREE.Points(jointGeo, new THREE.PointsMaterial({ color: 0x9de4ff, size: 0.016 }));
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
// 8. Quest 3 Host Controllers + Hand Tracking
// ---------------------------------------------------------------------------
const xrHands = [];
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
    new THREE.SphereGeometry(0.020, 14, 14),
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
    idx, controller, hand, inputSource: null, connected: false, isPinching: false,
    hitDist: 4.5, rayLine, rayMat, reticle, gripOrb,
    localJointGeo, localJointBuf, localJointPts, hasHandJoints: false,
  };

  controller.addEventListener('connected', (e) => { state.inputSource = e.data; state.connected = true; });
  controller.addEventListener('disconnected', () => {
    state.inputSource = null; state.connected = false; state.localJointPts.visible = false; state.isPinching = false;
  });

  const onStart = () => { state.isPinching = true; handleXRSelect(state); };
  const onEnd = () => { state.isPinching = false; };
  controller.addEventListener('selectstart', onStart);
  controller.addEventListener('selectend', onEnd);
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

function handleXRSelect(handState) {
  if (role !== 'host') return;
  const { origin, dir } = getControllerRay(handState.controller);
  raycaster.set(origin, dir);

  if (vrConsole.visible) {
    const cHits = raycaster.intersectObjects(consoleButtons, false);
    if (cHits.length > 0) {
      triggerConsoleAction(cHits[0].object.userData.action);
      return;
    }
  }

  if (currentActIdx === 1) {
    const hits = raycaster.intersectObjects(act01.hitboxes, false);
    if (hits.length > 0) {
      actState.whoFocus = hits[0].object.userData.cardIdx;
      updateEditorialCard();
      broadcastHost(true);
    }
  } else if (currentActIdx === 2) {
    const hits = raycaster.intersectObjects(act02.hitboxes, false);
    if (hits.length > 0) {
      const pi = hits[0].object.userData.pillarIdx;
      actState.objFocus = actState.objFocus === pi ? -1 : pi;
      updateEditorialCard();
      broadcastHost(true);
    }
  } else if (currentActIdx === 3) {
    const hits = raycaster.intersectObjects(act03.hitboxes, false);
    if (hits.length > 0) {
      triggerConsoleAction('video_toggle');
    }
  }
}

function triggerConsoleAction(act) {
  if (act.startsWith('act_')) {
    if (act === 'act_action') {
      if (currentActIdx === 0) {
        applyAct(1, false);
      } else if (currentActIdx === 1) {
        if (actState.whoFocus < 2) {
          actState.whoFocus++;
          updateEditorialCard();
        } else {
          applyAct(2, false);
        }
      } else if (currentActIdx === 2) {
        actState.objFocus = actState.objFocus >= 2 ? -1 : actState.objFocus + 1;
        updateEditorialCard();
      } else if (currentActIdx === 3) {
        actState.videoClip = (actState.videoClip + 1) % ACT_META[3].clips.length;
        actState.videoPlaying = true;
        actState.videoTime = 0;
        act03.applyMediaState({ active: true, clipIdx: actState.videoClip, playing: true, seekTime: 0 });
        updateEditorialCard();
        showToast(ACT_META[3].clips[actState.videoClip].name);
      }
    } else {
      const idx = Number(act.replace('act_', ''));
      applyAct(idx, false);
    }
  } else if (act === 'video_toggle' && currentActIdx === 3) {
    actState.videoPlaying = !actState.videoPlaying;
    actState.videoTime = act03.getCurrentTime();
    act03.applyMediaState({ active: true, clipIdx: actState.videoClip, playing: actState.videoPlaying, seekTime: null });
    updateEditorialCard();
    showToast(actState.videoPlaying ? 'Video playing' : 'Video paused');
  } else if (act === 'toggle_interactive') {
    const next = interactiveMode === 'signal' ? 'interactive' : interactiveMode === 'interactive' ? 'locked' : 'signal';
    applyInteractiveMode(next, false);
  } else if (act === 'clear_pings') {
    clearAllBeacons();
    if (currentActIdx === 2) {
      actState.objVotes = [0, 0, 0];
      act02.resetVotes();
      updateEditorialCard();
    }
    sync.sendClearPings();
    showToast('Cleared beacons');
  }
  broadcastHost(true);
}

// ---------------------------------------------------------------------------
// 9. Desktop Mouse/Keyboard Interaction (Host + Bidirectional Student)
// ---------------------------------------------------------------------------
const mouseNdc = new THREE.Vector2();
const desktopRayHit = new THREE.Vector3(0, 1.5, -1.3);
const dragHitPoint = new THREE.Vector3();
let pointerDownXY = null;

function updateMouseNdc(e) {
  const rect = canvas.getBoundingClientRect();
  mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}
const r3 = (v) => Math.round(v * 1000) / 1000;
const r4 = (v) => Math.round(v * 10000) / 10000;

function getActiveHitboxes() {
  if (currentActIdx === 1) return act01.hitboxes;
  if (currentActIdx === 2) return act02.hitboxes;
  if (currentActIdx === 3) return act03.hitboxes;
  return [];
}

function getStudentNoteText() {
  const custom = customNoteInput.value.trim();
  return custom || selectedPingTag || 'Look here';
}

canvas.addEventListener('pointerdown', (e) => {
  if (renderer.xr.isPresenting || e.button !== 0) return;
  pointerDownXY = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener('pointermove', (e) => {
  if (renderer.xr.isPresenting) return;
  updateMouseNdc(e);
  raycaster.setFromCamera(mouseNdc, camera);
  const hits = raycaster.intersectObjects(getActiveHitboxes(), false);
  if (role === 'host') {
    if (hits.length > 0) {
      desktopRayHit.copy(hits[0].point);
      canvas.style.cursor = 'pointer';
    } else {
      raycaster.ray.at(3.0, desktopRayHit);
      canvas.style.cursor = 'default';
    }
  } else if (interactiveMode !== 'locked') {
    canvas.style.cursor = hits.length > 0 ? 'crosshair' : 'default';
  } else {
    canvas.style.cursor = 'default';
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (renderer.xr.isPresenting || !pointerDownXY) return;
  const moved = Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y);
  pointerDownXY = null;
  if (moved > 7) return;

  updateMouseNdc(e);
  raycaster.setFromCamera(mouseNdc, camera);
  const hits = raycaster.intersectObjects(getActiveHitboxes(), false);

  if (role === 'host') {
    if (hits.length === 0) return;
    if (currentActIdx === 1) {
      actState.whoFocus = hits[0].object.userData.cardIdx;
      updateEditorialCard();
      broadcastHost(true);
    } else if (currentActIdx === 2) {
      const pi = hits[0].object.userData.pillarIdx;
      actState.objFocus = actState.objFocus === pi ? -1 : pi;
      updateEditorialCard();
      broadcastHost(true);
    } else if (currentActIdx === 3) {
      triggerConsoleAction('video_toggle');
    }
    return;
  }

  // ---- STUDENT (VIEWER) BIDIRECTIONAL PING / THERMOMETER ----
  if (interactiveMode === 'locked') return;
  const note = getStudentNoteText();

  if (hits.length > 0) {
    const pt = hits[0].point;
    const pillarIdx = (currentActIdx === 2 && hits[0].object.userData.isObjectivePillar)
      ? hits[0].object.userData.pillarIdx
      : -1;
    const ping = {
      p: [r3(pt.x), r3(pt.y), r3(pt.z)],
      note,
      pillarIdx,
      actIdx: currentActIdx,
    };
    spawnBeacon({ ...ping, tag: sync.shortTag, color: sync.color });
    sync.sendStudentPing(ping);
    showToast(pillarIdx >= 0
      ? `Signaled Objective 0${pillarIdx + 1}: "${note}"`
      : `Ping sent to Host: "${note}"`);
  } else if (raycaster.ray.intersectPlane(floorPlane, dragHitPoint) && dragHitPoint.length() < 8) {
    const ping = { p: [r3(dragHitPoint.x), 0.05, r3(dragHitPoint.z)], note, pillarIdx: -1, actIdx: currentActIdx };
    spawnBeacon({ ...ping, tag: sync.shortTag, color: sync.color });
    sync.sendStudentPing(ping);
    showToast(`Stage ping sent: "${note}"`);
  }
});

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();

  if ((e.ctrlKey || e.metaKey) && e.shiftKey && k === 'h') {
    e.preventDefault();
    if (role === 'host') return;
    if (hostPrivateKey) { setRole('host'); showToast('Host control restored'); }
    else {
      restoreCachedHostKey().then((cached) => {
        if (cached) { hostPrivateKey = cached; sync.setHostAuth(cached); setRole('host'); showToast('Host authorized (saved device)'); }
        else openHostAuthModal();
      });
    }
    return;
  }

  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (!hostAuthModal.classList.contains('hidden')) {
    if (k === 'escape') closeHostAuthModal(true);
    return;
  }
  if (k === 'h') { document.body.classList.toggle('hud-hidden'); return; }

  if (role === 'viewer') {
    if (k === '1') setViewerCamera('director');
    if (k === '2') setViewerCamera('orbit');
    if (k === '3') setViewerCamera('pov');
    return;
  }

  // Host keyboard controls
  if (k === 'i') triggerConsoleAction('toggle_interactive');
  else if (k === 'm' || k === ' ' || k === 'arrowright') { e.preventDefault(); triggerConsoleAction('act_action'); }
  else if (k === 'p') triggerConsoleAction('video_toggle');
  else if (k === 'c') triggerConsoleAction('clear_pings');
  else if (['0', '1', '2', '3'].includes(k)) triggerConsoleAction(`act_${k}`);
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
  if (st.interactiveMode && st.interactiveMode !== interactiveMode) applyInteractiveMode(st.interactiveMode, false);

  let uiDirty = false;
  if (st.sceneIdx !== undefined && st.sceneIdx !== currentActIdx) {
    applyAct(st.sceneIdx, false);
    uiDirty = true;
  }
  if (st.sceneState) {
    const ss = st.sceneState;
    if (ss.whoFocus !== undefined && ss.whoFocus !== actState.whoFocus) { actState.whoFocus = ss.whoFocus; uiDirty = true; }
    if (ss.objFocus !== undefined && ss.objFocus !== actState.objFocus) { actState.objFocus = ss.objFocus; uiDirty = true; }
    if (Array.isArray(ss.objVotes)) {
      actState.objVotes = ss.objVotes.map((n) => Number(n || 0));
      act02.setVotesArray(actState.objVotes);
      uiDirty = true;
    }
    const clipChanged = ss.videoClip !== undefined && ss.videoClip !== actState.videoClip;
    const playChanged = ss.videoPlaying !== undefined && ss.videoPlaying !== actState.videoPlaying;
    if (clipChanged) { actState.videoClip = ss.videoClip; uiDirty = true; }
    if (playChanged) { actState.videoPlaying = ss.videoPlaying; uiDirty = true; }
    if (currentActIdx === 3 && (clipChanged || playChanged || snap || typeof ss.videoTime === 'number')) {
      act03.applyMediaState({
        active: true,
        clipIdx: actState.videoClip,
        playing: actState.videoPlaying,
        seekTime: typeof ss.videoTime === 'number' ? ss.videoTime : null,
      });
    }
  }
  if (uiDirty) updateEditorialCard();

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
  onSnapshot: (st) => { if (role === 'viewer') applyRemoteState(st, true); },
  onSync: (msg) => {
    if (role === 'viewer') { recvCount++; applyRemoteState(msg, false); }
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
    if (role === 'host') {
      const targetStr = msg.pillarIdx >= 0 ? ` on Objective 0${msg.pillarIdx + 1}` : '';
      showToast(`${msg.tag || 'Student'}${targetStr}: "${msg.note || 'Look here'}"`);
      if (msg.pillarIdx >= 0) broadcastHost(true); // Sync authoritative thermometer count to everyone
    }
  },
  onClearPings: () => {
    clearAllBeacons();
    actState.objVotes = [0, 0, 0];
    act02.resetVotes();
    updateEditorialCard();
  },
});

function broadcastHost(force = false) {
  if (role !== 'host' || !transportConnected) return;
  const now = performance.now();
  const minInterval = sync.transport === 'local' ? 36 : 46;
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
        active: true, pinch: hs.isPinching,
        p: [r4(p.x), r4(p.y), r4(p.z)],
        q: [r4(q.x), r4(q.y), r4(q.z), r4(q.w)],
        hit: -1, hitDist: r3(hs.hitDist), joints,
      };
    } else if (i === 1) {
      const origin = new THREE.Vector3(0.28, 1.28, 0.18);
      const dummy = new THREE.Object3D();
      dummy.position.copy(origin);
      dummy.lookAt(desktopRayHit);
      dummy.rotateY(Math.PI);
      return {
        active: true, pinch: false,
        p: [r4(origin.x), r4(origin.y), r4(origin.z)],
        q: [r4(dummy.quaternion.x), r4(dummy.quaternion.y), r4(dummy.quaternion.z), r4(dummy.quaternion.w)],
        hit: -1, hitDist: r3(origin.distanceTo(desktopRayHit)), joints: null,
      };
    }
    return { active: false };
  });

  if (currentActIdx === 3) actState.videoTime = Math.round(act03.getCurrentTime() * 10) / 10;

  sync.sendHostState({
    mode: xrMode,
    sceneIdx: currentActIdx,
    sceneState: {
      whoFocus: actState.whoFocus,
      objFocus: actState.objFocus,
      objVotes: [...actState.objVotes],
      videoClip: actState.videoClip,
      videoPlaying: actState.videoPlaying,
      videoTime: actState.videoTime,
    },
    head: {
      p: [r4(tmpVec3A.x), r4(tmpVec3A.y), r4(tmpVec3A.z)],
      q: [r4(tmpQuatA.x), r4(tmpQuatA.y), r4(tmpQuatA.z), r4(tmpQuatA.w)],
    },
    hands: handsPayload,
    panels: [],
    layout: 'arc',
    palette: 0,
    focusedPanel: -1,
    interactiveMode,
  }, force);
}

// ---------------------------------------------------------------------------
// 11. WebXR Session Launch (Passthrough MR + Immersive VR)
// ---------------------------------------------------------------------------
async function checkXRSupport() {
  if (!navigator.xr) { btnMR.textContent = 'MR (Quest)'; btnVR.textContent = 'VR'; return; }
  try {
    const arOk = await navigator.xr.isSessionSupported('immersive-ar');
    const vrOk = await navigator.xr.isSessionSupported('immersive-vr');
    btnMR.disabled = !arOk;
    btnVR.disabled = !vrOk;
    btnMR.textContent = arOk ? 'Enter MR' : 'MR (Quest)';
    btnVR.textContent = vrOk ? 'Enter VR' : 'VR';
  } catch { btnMR.disabled = true; btnVR.disabled = true; }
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
      scene.background = null; scene.fog = null; envGroup.visible = false; renderer.setClearAlpha(0);
    } else {
      envGroup.visible = true; renderer.setClearAlpha(1);
      scene.background = new THREE.Color(PALETTES[0].bg);
      scene.fog = new THREE.FogExp2(PALETTES[0].fog, 0.075);
    }
    session.addEventListener('end', () => {
      xrMode = 'desktop'; vrConsole.visible = false; envGroup.visible = true; renderer.setClearAlpha(1);
      scene.background = new THREE.Color(PALETTES[0].bg);
      scene.fog = new THREE.FogExp2(PALETTES[0].fog, 0.075);
      for (const hs of xrHands) hs.localJointPts.visible = false;
      broadcastHost(true); updateHudState();
    });
    await renderer.xr.setSession(session);
    updateHudState(); broadcastHost(true);
  } catch (err) { showToast(`XR failed: ${err.message}`); }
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
  controls.enabled = (role === 'viewer' && mode === 'orbit');
  if (mode === 'orbit') controls.target.set(0, 1.50, -1.30);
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
  if (nextRole === 'host' && !hostPrivateKey) { openHostAuthModal(); return; }
  role = nextRole === 'host' ? 'host' : 'viewer';
  const u = new URL(window.location.href);
  if (role === 'host') u.searchParams.set('role', 'host');
  else u.searchParams.delete('role');
  window.history.replaceState({}, '', u);

  sync.setRole(role);
  if (role === 'host') {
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

  const meta = ACT_META[currentActIdx];
  roleBadge.textContent = isHost ? `HOST · ${xrMode.toUpperCase()}` : meta.shortLabel;
  roleBadge.className = `role-badge ${isHost ? '' : 'viewer'}`;

  statusDot.className = 'dot ' + (transportConnected ? (isHost ? 'host' : 'live') : 'warn');
  if (isHost) {
    statusText.textContent = transportConnected ? `${transportLabel} · Live` : transportLabel;
  } else {
    statusText.textContent = transportConnected ? sync.shortTag : 'Connecting…';
    document.getElementById('statusPill').title = transportConnected ? `${transportLabel} · ${measuredHz} Hz` : transportLabel;
  }

  if (isHost) {
    bottomActionHint.textContent = 'Space/M advance · 0-3 acts · P play/pause · I mode';
  } else if (interactiveMode !== 'locked') {
    bottomActionHint.textContent = currentActIdx === 2
      ? 'Click an objective pillar to signal interest · 1/2/3 cam'
      : 'Click to place a 3D beacon · 1/2/3 cam';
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

sceneBtns.forEach((b) => b.addEventListener('click', () => triggerConsoleAction(`act_${b.dataset.scene}`)));
btnSceneAction.addEventListener('click', () => triggerConsoleAction('act_action'));
btnVideoPlay.addEventListener('click', () => triggerConsoleAction('video_toggle'));
btnInteractive.addEventListener('click', () => triggerConsoleAction('toggle_interactive'));
btnClearPings.addEventListener('click', () => triggerConsoleAction('clear_pings'));

const toggleAudio = () => {
  const on = act03.setSound(!act03.isSoundOn());
  updateSoundButtons();
  showToast(on ? 'Audio enabled on this device' : 'Audio muted');
};
btnAudioHost.addEventListener('click', toggleAudio);
btnAudioViewer.addEventListener('click', toggleAudio);

document.getElementById('btnSwitchViewer').addEventListener('click', () => {
  setRole('viewer', true);
  showToast('Student Preview · Press Ctrl+Shift+H to return to Host');
});
document.getElementById('btnCamDirector').addEventListener('click', () => setViewerCamera('director'));
document.getElementById('btnCamOrbit').addEventListener('click', () => setViewerCamera('orbit'));
document.getElementById('btnCamPov').addEventListener('click', () => setViewerCamera('pov'));
document.getElementById('btnHideHud').addEventListener('click', () => document.body.classList.toggle('hud-hidden'));

const toggleDrawer = () => { populateShareUrls(cachedLocalInfo); urlDrawer.classList.toggle('hidden'); };
document.getElementById('btnShare').addEventListener('click', toggleDrawer);
document.getElementById('btnShareV').addEventListener('click', toggleDrawer);
document.getElementById('btnCloseDrawer').addEventListener('click', () => { hostUrlRevealed = false; urlDrawer.classList.add('hidden'); });

async function copyText(str, label) {
  try { await navigator.clipboard.writeText(str); showToast(`${label} copied`); }
  catch { showToast('Copy failed. Select and copy the link.'); }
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
  clearCachedHostKey(); hostPrivateKey = null; sync.setHostAuth(null); hostUrlRevealed = false;
  urlDrawer.classList.add('hidden'); setRole('viewer', true); showToast('Host locked & forgotten on this device');
});

btnCancelHostAuth.addEventListener('click', () => closeHostAuthModal(true));
hostAuthForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const code = hostPasscodeInput.value.trim();
  if (!code) { hostAuthError.textContent = 'Please enter the Host passcode.'; return; }
  btnSubmitHostAuth.disabled = true; btnSubmitHostAuth.textContent = 'Verifying…'; hostAuthError.textContent = '';
  try {
    const privKey = await unlockHostWithPasscode(code, hostRememberCheck.checked);
    hostPrivateKey = privKey; sync.setHostAuth(privKey); closeHostAuthModal(false); setRole('host');
    showToast('Host authorized · ECDSA P-256 verified');
  } catch {
    hostAuthError.textContent = 'Invalid host passcode. Access denied.'; hostPasscodeInput.select();
  } finally { btnSubmitHostAuth.disabled = false; btnSubmitHostAuth.textContent = 'Unlock Host'; }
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
    currentHostUrl = ''; hostPrivateSection.style.display = 'none'; hostUrlText.textContent = '';
  }
}

// ---------------------------------------------------------------------------
// 13. Main Render & Opening Dramaturgy Loop
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();
const directorPos = new THREE.Vector3(0.0, 1.62, 2.55);
const directorLook = new THREE.Vector3(0, 1.46, -1.40);
const desiredPos = new THREE.Vector3();
const desiredLook = new THREE.Vector3();

function updateHandVisual(vis, active, pinch, hitDist) {
  vis.visible = active;
  if (!active) return;
  const col = pinch ? 0xe2d4b7 : 0x5ec4f0;
  vis.userData.orbMat.color.setHex(col);
  vis.userData.ringMat.color.setHex(col);
  vis.userData.rayMat.color.setHex(col);
  vis.userData.rayMat.opacity = pinch ? 0.92 : 0.32;
  const posAttr = vis.userData.ray.geometry.attributes.position;
  posAttr.setXYZ(1, 0, 0, -hitDist);
  posAttr.needsUpdate = true;
  vis.userData.dot.position.set(0, 0, -hitDist);
  vis.userData.dot.visible = pinch;
}

renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, clock.getDelta());
  const now = performance.now();
  const nowSec = now * 0.001;

  if (now - lastHzTime >= 1000) {
    measuredHz = recvCount; recvCount = 0; lastHzTime = now;
  }

  motes.rotation.y += dt * 0.012;

  // Animate & auto-expire 3D student beacons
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
  }

  const headX = role === 'host'
    ? (renderer.xr.isPresenting ? renderer.xr.getCamera().position.x : Math.sin(nowSec * 0.3) * 0.15)
    : remoteTarget.headP.x;

  // Update active Act 3D decorations
  if (currentActIdx === 0) act00.update(dt, nowSec, { headX });
  else if (currentActIdx === 1) act01.update(dt, nowSec, { focusIdx: actState.whoFocus });
  else if (currentActIdx === 2) act02.update(dt, nowSec, { focusIdx: actState.objFocus, headX });
  else if (currentActIdx === 3) act03.update(dt, nowSec, { headX });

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
          if (filled >= 5) { hs.hasHandJoints = true; hs.localJointGeo.attributes.position.needsUpdate = true; hs.localJointPts.visible = true; }
          else hs.localJointPts.visible = false;
        } else hs.localJointPts.visible = false;

        const { origin, dir } = getControllerRay(hs.controller);
        raycaster.set(origin, dir);
        let hitD = 4.2;
        if (vrConsole.visible) {
          const ch = raycaster.intersectObjects(consoleButtons, false);
          if (ch.length > 0) { ch[0].object.userData.setHover(true); hitD = ch[0].distance; }
        }
        hs.hitDist = hitD;
        const posAttr = hs.rayLine.geometry.attributes.position;
        posAttr.setXYZ(1, 0, 0, -hitD);
        posAttr.needsUpdate = true;
        hs.reticle.position.set(0, 0, -hitD);
        hs.reticle.visible = hitD < 3.8;
      }
    } else {
      const meta = ACT_META[currentActIdx];
      desiredPos.set(meta.camPos[0], meta.camPos[1], meta.camPos[2]);
      desiredLook.set(meta.camLook[0], meta.camLook[1], meta.camLook[2]);
      camera.position.lerp(desiredPos, 1 - Math.exp(-3.4 * dt));
      camera.lookAt(desiredLook);
    }
    broadcastHost(false);
  } else {
    const kAvatar = 1 - Math.exp(-15 * dt);
    headGroup.position.lerp(remoteTarget.headP, kAvatar);
    headGroup.quaternion.slerp(remoteTarget.headQ, kAvatar);
    headGroup.visible = (viewerCamMode !== 'pov') && (hostModeRemote !== 'desktop');

    for (let i = 0; i < 2; i++) {
      const rt = remoteTarget.hands[i];
      const hv = remoteHands[i];
      hv.position.lerp(rt.p, kAvatar);
      hv.quaternion.slerp(rt.q, kAvatar);
      updateHandVisual(hv, rt.active, rt.pinch, rt.hitDist);
      if (rt.active && Array.isArray(rt.joints) && rt.joints.length === JOINT_NAMES.length * 3) {
        const buf = hv.userData.jointBuf;
        for (let j = 0; j < buf.length; j++) buf[j] = THREE.MathUtils.lerp(buf[j], rt.joints[j], kAvatar);
        hv.userData.jointGeo.attributes.position.needsUpdate = true;
        hv.userData.jointPts.visible = true;
      } else hv.userData.jointPts.visible = false;
    }

    if (viewerCamMode === 'director') {
      const meta = ACT_META[currentActIdx];
      const breatheX = Math.sin(nowSec * 0.25) * 0.10;
      desiredPos.set(meta.camPos[0] + breatheX, meta.camPos[1], meta.camPos[2]);
      desiredLook.set(meta.camLook[0], meta.camLook[1], meta.camLook[2]);
      directorPos.lerp(desiredPos, 1 - Math.exp(-3.0 * dt));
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

// Boot safely in Viewer mode on Act 00 (Threshold), then check Host auth if requested
updatePingChipsForAct();
applyAct(0, true);
applyInteractiveMode('signal', true);
setRole('viewer', true);
sync.start().then((localInfo) => populateShareUrls(localInfo));

(async function bootHostAuth() {
  if (hashAuthPasscode) {
    try {
      const privKey = await unlockHostWithPasscode(hashAuthPasscode, true);
      hashAuthPasscode = '';
      hostPrivateKey = privKey; sync.setHostAuth(privKey); setRole('host');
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
      hostPrivateKey = cached; sync.setHostAuth(cached); setRole('host');
      showToast('Host authorized (saved device)');
    } else openHostAuthModal();
  }
})();
