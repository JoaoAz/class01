import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import {
  PALETTES,
  createConsoleButton,
  createConsoleStatusBar,
  createSpatialBeacon,
  disposeObject3D,
} from './panelFactory.js';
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
  objVotes: [0, 0, 0],          // Act 02: authoritative room signal counts per pillar
  videoClip: 0,                 // Act 03: 0 Montage | 1 Climax
  videoPlaying: true,           // Act 03: synced play/pause
  videoTime: 0,                 // Act 03: synced playback clock
};

// One active vote per student sender ID (enables toggle-off & move-vote cleanly)
const objVoteBySender = new Map();
let myLocalVote = -1;

let interactiveMode = 'signal'; // 'signal' | 'locked'
let xrMode = 'desktop';
let hostOnline = false;
let hostModeRemote = 'desktop';
let studentCount = 0;
let transportConnected = false;
let transportOffline = false;
let transportLabel = 'Connecting…';
let transportRelayDetail = 'Detecting…';
let selectedPingTag = 'Ready';
let act03AudioPromptShown = false;

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = reducedMotionQuery.matches;
reducedMotionQuery.addEventListener?.('change', (e) => { reducedMotion = e.matches; });

const canvas = document.getElementById('stage');
const topRow = document.getElementById('topRow');
const statusPill = document.getElementById('statusPill');
const statusDot = document.getElementById('statusDot');
const roleBadge = document.getElementById('roleBadge');
const statusText = document.getElementById('statusText');
const btnRetrySync = document.getElementById('btnRetrySync');
const presenceText = document.getElementById('presenceText');
const studentPermPill = document.getElementById('studentPermPill');
const studentPermText = document.getElementById('studentPermText');
const hostControls = document.getElementById('hostControls');
const viewerControls = document.getElementById('viewerControls');
const signalBar = document.getElementById('signalBar');
const signalLabel = document.getElementById('signalLabel');
const customNoteInput = document.getElementById('customNoteInput');
const btnSendPing = document.getElementById('btnSendPing');
const bottomActionHint = document.getElementById('bottomActionHint');

const editorialCard = document.getElementById('editorialCard');
const edKicker = document.getElementById('edKicker');
const edBadges = document.getElementById('edBadges');
const edHeadline = document.getElementById('edHeadline');
const edBody = document.getElementById('edBody');
const btnToggleCaption = document.getElementById('btnToggleCaption');
const mediaProgressRow = document.getElementById('mediaProgressRow');
const mediaProgressFill = document.getElementById('mediaProgressFill');
const mediaTimecode = document.getElementById('mediaTimecode');
const btnInlineAudio = document.getElementById('btnInlineAudio');

const btnMR = document.getElementById('btnMR');
const btnVR = document.getElementById('btnVR');
const btnScenePrev = document.getElementById('btnScenePrev');
const btnSceneAction = document.getElementById('btnSceneAction');
const hostMediaSep = document.getElementById('hostMediaSep');
const btnVideoPlay = document.getElementById('btnVideoPlay');
const btnAudioHost = document.getElementById('btnAudioHost');
const btnAudioViewer = document.getElementById('btnAudioViewer');
const btnStageMenu = document.getElementById('btnStageMenu');
const stageMenu = document.getElementById('stageMenu');
const menuInteractiveText = document.getElementById('menuInteractiveText');
const btnMenuInteractive = document.getElementById('btnMenuInteractive');
const btnMenuClear = document.getElementById('btnMenuClear');
const btnMenuReset = document.getElementById('btnMenuReset');
const btnMenuShare = document.getElementById('btnMenuShare');
const btnMenuPreview = document.getElementById('btnMenuPreview');
const sceneBtns = [...document.querySelectorAll('.scene-btn')];

const btnCamDirector = document.getElementById('btnCamDirector');
const btnCamOrbit = document.getElementById('btnCamOrbit');
const btnCamPov = document.getElementById('btnCamPov');
const btnShareV = document.getElementById('btnShareV');
const btnHideHud = document.getElementById('btnHideHud');
const btnShowHud = document.getElementById('btnShowHud');
const btnReturnHost = document.getElementById('btnReturnHost');

const btnHelp = document.getElementById('btnHelp');
const helpPopover = document.getElementById('helpPopover');
const helpTitle = document.getElementById('helpTitle');
const helpList = document.getElementById('helpList');
const btnCloseHelp = document.getElementById('btnCloseHelp');

const urlDrawer = document.getElementById('urlDrawer');
const btnCloseDrawer = document.getElementById('btnCloseDrawer');
const relayInfoText = document.getElementById('relayInfoText');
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
const btnTogglePassVis = document.getElementById('btnTogglePassVis');
const hostRememberCheck = document.getElementById('hostRememberCheck');
const hostAuthError = document.getElementById('hostAuthError');
const btnCancelHostAuth = document.getElementById('btnCancelHostAuth');
const btnSubmitHostAuth = document.getElementById('btnSubmitHostAuth');
const toastEl = document.getElementById('toast');

let toastTimer = null;
function showToast(msg, durationMs = 2400) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), durationMs);
}

// Dynamically anchor drawers, stage menu, return-host button & toasts below real .top-row height
function syncTopOffset() {
  const rect = topRow.getBoundingClientRect();
  const offset = Math.max(54, Math.ceil(rect.bottom + 10));
  document.documentElement.style.setProperty('--hud-top-offset', `${offset}px`);
}
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(syncTopOffset).observe(topRow);
}
window.addEventListener('resize', syncTopOffset);

// ---------------------------------------------------------------------------
// 2. Three.js Renderer, Gallery Atmosphere & Responsive Portrait/Landscape Camera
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

function updateCameraProjection() {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  const aspect = w / h;
  camera.aspect = aspect;
  // Expand vertical FOV on portrait/mobile screens so Act 00 title and all 3 Act 02 pillars stay framed
  camera.fov = aspect < 1 ? Math.min(78, 50 / Math.max(0.55, aspect)) : 50;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  syncTopOffset();
}
updateCameraProjection();

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.set(0, 1.48, -1.35);
controls.maxPolarAngle = Math.PI * 0.54;
controls.minDistance = 0.85;
controls.maxDistance = 10.5;
controls.enabled = false;

let lastOrbitChangeAt = 0;
controls.addEventListener('change', () => {
  if (controls.enabled) lastOrbitChangeAt = performance.now();
});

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

// Architectural glass disc (visible in XR and Free Orbit only; hidden in 13" Director crop)
const platformGroup = new THREE.Group();
platformGroup.visible = false;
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

const act03 = createWorkShowcaseScene({
  onSoundChange: (on, blockedByPolicy) => {
    updateSoundButtons();
    if (blockedByPolicy) {
      showToast('Audio muted by browser. Click Sound to unmute.', 3000);
    }
  },
});
act03.group.visible = false;
scene.add(act03.group);

const actGroups = [act00.group, act01.group, act02.group, act03.group];

// ---------------------------------------------------------------------------
// 4. Bidirectional 3D Student Beacons & Deduplicated Act 02 Voting
// ---------------------------------------------------------------------------
const activeBeacons = [];
const pillarSlotCounter = [0, 0, 0];

function recomputeVotesFromMap() {
  const counts = [0, 0, 0];
  for (const pi of objVoteBySender.values()) {
    if (pi >= 0 && pi < 3) counts[pi]++;
  }
  actState.objVotes = counts;
  act02.setVotesArray(counts);
  updateEditorialCard();
}

function removeBeaconAt(idx) {
  const b = activeBeacons[idx];
  if (!b) return;
  b.userData.parentObj?.remove(b);
  disposeObject3D(b);
  activeBeacons.splice(idx, 1);
}

function spawnBeacon({
  p = [0, 1.5, -1.2],
  tag = 'STUDENT',
  note = '',
  color = '#7be8b8',
  pillarIdx = -1,
  sender = '',
  voteAction = 'set',
}) {
  // Act 02 deduplicated room poll: 1 active vote per student (click same to remove, another to move)
  if (currentActIdx === 2 && pillarIdx >= 0 && pillarIdx < 3) {
    const voterKey = sender || tag || 'anon';
    if (voteAction === 'clear') {
      objVoteBySender.delete(voterKey);
      recomputeVotesFromMap();
      return;
    }
    objVoteBySender.set(voterKey, pillarIdx);
    recomputeVotesFromMap();

    // Anchor pillar beacons cleanly ABOVE pillar top edge so pillar typography is NEVER occluded
    const slot = pillarSlotCounter[pillarIdx]++;
    const topAnchor = act02.getPillarTopAnchor(pillarIdx, slot);
    p = topAnchor;
  }

  // In Act 00, keep beacons gracefully outside the center title typography band
  if (currentActIdx === 0 && Math.abs(p[0]) < 1.48 && p[1] > 1.38 && p[1] < 2.12) {
    p = [p[0], p[1] >= 1.74 ? 2.18 : 1.18, p[2]];
  }

  const compact = currentActIdx === 2 && pillarIdx >= 0;
  const beacon = createSpatialBeacon({
    tag,
    note,
    color,
    compact,
    badgeOffsetY: compact ? 0.16 : 0.24,
  });
  beacon.position.set(p[0], p[1], p[2] + 0.03);
  scene.add(beacon);
  beacon.userData.parentObj = scene;
  activeBeacons.push(beacon);
  while (activeBeacons.length > 18) {
    removeBeaconAt(0);
  }
}

function clearAllBeacons() {
  while (activeBeacons.length) {
    removeBeaconAt(activeBeacons.length - 1);
  }
  pillarSlotCounter[0] = 0;
  pillarSlotCounter[1] = 0;
  pillarSlotCounter[2] = 0;
}

// ---------------------------------------------------------------------------
// 5. Floating In-VR / MR Waist Console (Quest 3 Conductor Console + Live Cue Strip)
// ---------------------------------------------------------------------------
const vrConsole = new THREE.Group();
vrConsole.position.set(0, 0.86, -0.76);
vrConsole.rotation.x = -0.45;
vrConsole.visible = false;
scene.add(vrConsole);

const vrStatusBar = createConsoleStatusBar(1.18);
vrStatusBar.position.set(0, 0.168, 0);
vrConsole.add(vrStatusBar);

const consoleButtons = [];
const vrSceneBtns = [];
ACT_META.forEach((meta, i) => {
  const b = createConsoleButton(meta.shortLabel, `act_${i}`, 0.275, '#e2d4b7');
  b.position.set((i - 1.5) * 0.292, 0.056, 0);
  vrConsole.add(b);
  consoleButtons.push(b);
  vrSceneBtns.push(b);
});

const vrPrevBtn = createConsoleButton('<- PREV', 'act_prev', 0.18, '#e2d4b7');
vrPrevBtn.position.set(-0.49, -0.056, 0);
vrConsole.add(vrPrevBtn);
consoleButtons.push(vrPrevBtn);

const vrActionBtn = createConsoleButton('NEXT ->', 'act_action', 0.25, '#e2d4b7');
vrActionBtn.position.set(-0.26, -0.056, 0);
vrConsole.add(vrActionBtn);
consoleButtons.push(vrActionBtn);

const vrPlayBtn = createConsoleButton('PAUSE', 'video_toggle', 0.17, '#8ad4f5');
vrPlayBtn.position.set(-0.03, -0.056, 0);
vrPlayBtn.visible = false;
vrConsole.add(vrPlayBtn);
consoleButtons.push(vrPlayBtn);

const vrSoundBtn = createConsoleButton('SOUND OFF', 'toggle_sound', 0.19, '#e2d4b7');
vrSoundBtn.position.set(0.16, -0.056, 0);
vrSoundBtn.visible = false;
vrConsole.add(vrSoundBtn);
consoleButtons.push(vrSoundBtn);

const vrPermBtn = createConsoleButton('SIGNAL ON', 'toggle_interactive', 0.21, '#8ad4f5');
vrPermBtn.position.set(0.37, -0.056, 0);
vrConsole.add(vrPermBtn);
consoleButtons.push(vrPermBtn);

const vrClearBtn = createConsoleButton('CLEAR', 'clear_pings', 0.15, '#f090a2');
vrClearBtn.position.set(0.56, -0.056, 0);
vrConsole.add(vrClearBtn);
consoleButtons.push(vrClearBtn);

function updateVRStatusBar() {
  const cue = ACT_META[currentActIdx].shortLabel;
  const headline = edHeadline.textContent || ACT_META[currentActIdx].headline;
  const status = transportConnected ? 'Live' : (transportOffline ? 'Offline' : 'Syncing');
  const soundLabel = currentActIdx === 3 ? (act03.isSoundOn() ? 'Sound: On' : 'Sound: Off') : '';
  vrStatusBar.userData.update({
    cue,
    headline,
    status,
    connected: transportConnected,
    students: studentCount,
    soundLabel,
  });
}

// Re-render all 3D canvas textures once self-hosted Schibsted Grotesk & IBM Plex Mono finish loading
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    act00.refreshFonts();
    act01.refreshFonts();
    act02.refreshFonts();
    vrStatusBar.userData.redraw();
    for (const b of consoleButtons) b.userData.redraw?.();
  });
}

// ---------------------------------------------------------------------------
// 6. Editorial Card + Context-Aware Ping Chips + Interactive Metadata Badges
// ---------------------------------------------------------------------------
function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

function updatePingChipsForAct() {
  const list = ACT_META[currentActIdx].pingChips || ['Look here', 'Curious', 'Question', 'Note'];
  const existing = [...signalBar.querySelectorAll('.chip')];
  existing.forEach((btn, i) => {
    const label = list[i] || list[0];
    btn.dataset.note = label;
    btn.textContent = label;
    const sel = i === 0;
    btn.classList.toggle('selected', sel);
    btn.setAttribute('aria-pressed', String(sel));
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
  btnAudioHost.setAttribute('aria-pressed', String(on));
  btnAudioViewer.setAttribute('aria-pressed', String(on));
  btnInlineAudio.textContent = on ? 'Mute' : 'Unmute';
  btnInlineAudio.classList.toggle('sound-on', on);
  vrSoundBtn.userData.setAppearance(on ? 'SOUND ON' : 'SOUND OFF', '#e2d4b7', on);
  updateVRStatusBar();
}

function makeBadgeElement({ text, active, interactive, onClick, ariaLabel }) {
  if (interactive) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'state-chip-btn' + (active ? ' on' : '');
    btn.textContent = text;
    btn.setAttribute('aria-pressed', String(Boolean(active)));
    if (ariaLabel) btn.setAttribute('aria-label', ariaLabel);
    btn.addEventListener('click', onClick);
    return btn;
  }
  const span = document.createElement('span');
  span.className = 'state-text' + (active ? ' on' : '');
  span.textContent = text;
  return span;
}

function updateEditorialCard() {
  const meta = ACT_META[currentActIdx];
  const isHost = role === 'host';
  edBadges.innerHTML = '';

  const showMediaBtns = currentActIdx === 3;
  btnVideoPlay.style.display = showMediaBtns ? 'inline-block' : 'none';
  btnAudioHost.style.display = showMediaBtns ? 'inline-block' : 'none';
  btnAudioViewer.style.display = showMediaBtns ? 'inline-block' : 'none';
  hostMediaSep.style.display = showMediaBtns ? 'inline-block' : 'none';
  mediaProgressRow.classList.toggle('hidden', !showMediaBtns);
  vrPlayBtn.visible = showMediaBtns;
  vrSoundBtn.visible = showMediaBtns;
  btnScenePrev.disabled = (currentActIdx === 0);

  if (currentActIdx === 0) {
    edKicker.textContent = meta.kicker;
    edHeadline.textContent = meta.headline;
    edBody.textContent = meta.body;
    btnSceneAction.textContent = 'Start: Who I Am →';
    vrActionBtn.userData.setAppearance('START ->', '#e2d4b7', true);
    canvas.setAttribute('aria-label', 'Act 00 Open: Silver eclipse framed by Fora de Eixo robotic arms.');
  } else if (currentActIdx === 1) {
    const beat = meta.beats[actState.whoFocus] || meta.beats[0];
    edKicker.textContent = `01 · WHO I AM · ${beat.num} / 03 · ${beat.tag}`;
    edHeadline.textContent = beat.headline;
    edBody.textContent = beat.body;
    const beatLabels = ['01 Practice', '02 Research', '03 Paradox'];
    meta.beats.forEach((b, i) => {
      edBadges.appendChild(makeBadgeElement({
        text: beatLabels[i] || b.num,
        active: actState.whoFocus === i,
        interactive: isHost,
        ariaLabel: `Focus ${beatLabels[i]}`,
        onClick: () => {
          actState.whoFocus = i;
          act01.setPlayback(true, i);
          updateEditorialCard();
          broadcastHost(true);
        },
      }));
    });
    const nextLbl = actState.whoFocus < 2 ? `Next Card (${actState.whoFocus + 2}/3)` : 'To Objectives →';
    btnSceneAction.textContent = nextLbl;
    vrActionBtn.userData.setAppearance(actState.whoFocus < 2 ? `CARD ${actState.whoFocus + 2}/3` : 'OBJECTIVES ->', '#e2d4b7', false);
    canvas.setAttribute('aria-label', `Act 01 Who I Am: ${beat.title}, ${beat.subtitle}.`);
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
      const canVote = !isHost && interactiveMode !== 'locked';
      const isMine = !isHost && myLocalVote === i;
      edBadges.appendChild(makeBadgeElement({
        text: v > 0 ? `${p.tag} · ${v}` : p.tag,
        active: isHost ? (actState.objFocus === i || v > 0) : (isMine || actState.objFocus === i),
        interactive: isHost || canVote,
        ariaLabel: isHost
          ? `Focus objective ${i + 1}: ${p.title}`
          : (isMine ? `Remove signal from objective ${i + 1}: ${p.title}` : `Signal objective ${i + 1}: ${p.title}`),
        onClick: () => {
          if (isHost) {
            actState.objFocus = actState.objFocus === i ? -1 : i;
            updateEditorialCard();
            broadcastHost(true);
          } else {
            submitStudentPillarVote(i);
          }
        },
      }));
    });
    const labels = ['Focus 01', 'Focus 02', 'Focus 03', 'Show All 3'];
    const nextIdx = (actState.objFocus + 1) % 4;
    btnSceneAction.textContent = labels[nextIdx];
    vrActionBtn.userData.setAppearance(labels[nextIdx].toUpperCase(), '#e2d4b7', false);
    canvas.setAttribute('aria-label', 'Act 02 Session Objectives: Three interactive goal pillars.');
  } else {
    const clip = meta.clips[actState.videoClip] || meta.clips[0];
    edKicker.textContent = `03 · THE WORK · FORA DE EIXO · ${clip.name}`;
    edHeadline.textContent = clip.headline;
    edBody.textContent = clip.body;
    meta.clips.forEach((c, i) => {
      edBadges.appendChild(makeBadgeElement({
        text: c.tag,
        active: actState.videoClip === i,
        interactive: isHost,
        ariaLabel: `Switch to ${c.name}`,
        onClick: () => {
          actState.videoClip = i;
          actState.videoPlaying = true;
          actState.videoTime = 0;
          act03.applyMediaState({ active: true, clipIdx: i, playing: true, seekTime: 0 });
          updateEditorialCard();
          broadcastHost(true);
        },
      }));
    });
    edBadges.appendChild(makeBadgeElement({
      text: actState.videoPlaying ? 'Playing' : 'Paused',
      active: actState.videoPlaying,
      interactive: isHost,
      ariaLabel: actState.videoPlaying ? 'Pause video' : 'Play video',
      onClick: () => triggerConsoleAction('video_toggle'),
    }));

    const otherTag = meta.clips[(actState.videoClip + 1) % meta.clips.length].tag;
    btnSceneAction.textContent = `Switch: ${otherTag}`;
    btnVideoPlay.textContent = actState.videoPlaying ? 'Pause (P)' : 'Play (P)';
    vrActionBtn.userData.setAppearance(`CLIP: ${otherTag}`, '#e2d4b7', false);
    vrPlayBtn.userData.setAppearance(actState.videoPlaying ? 'PAUSE' : 'PLAY', '#8ad4f5', actState.videoPlaying);
    canvas.setAttribute('aria-label', `Act 03 Fora de Eixo: ${clip.name} framed by robotic arms and translucent membranes.`);
  }

  updateVRStatusBar();
  syncTopOffset();
}

function applyAct(idx, silent = false) {
  const next = Math.max(0, Math.min(ACT_META.length - 1, idx));
  const changed = next !== currentActIdx;
  currentActIdx = next;

  actGroups.forEach((g, i) => { g.visible = (i === currentActIdx); });

  act01.setPlayback(currentActIdx === 1, actState.whoFocus);
  act03.applyMediaState({
    active: currentActIdx === 3,
    clipIdx: actState.videoClip,
    playing: actState.videoPlaying,
    seekTime: changed ? 0 : null,
  });

  if (changed) {
    clearAllBeacons();
    updatePingChipsForAct();
    if (currentActIdx === 3 && !act03.isSoundOn() && !act03AudioPromptShown) {
      act03AudioPromptShown = true;
      showToast('Fora de Eixo includes sound. Click Sound to unmute.', 3000);
    }
  }

  sceneBtns.forEach((b) => {
    const active = Number(b.dataset.scene) === currentActIdx;
    b.classList.toggle('scene-active', active);
    if (active) b.setAttribute('aria-current', 'step');
    else b.removeAttribute('aria-current');
  });
  vrSceneBtns.forEach((b, i) => b.userData.setAppearance(
    ACT_META[i].shortLabel,
    i === currentActIdx ? '#e2d4b7' : '#8ad4f5',
    i === currentActIdx
  ));

  updateEditorialCard();
  updateHudState();
  if (!silent) showToast(ACT_META[currentActIdx].shortLabel);
}

function applyInteractiveMode(mode, silent = false) {
  // Collapse any legacy 'interactive' snapshot into honest 'signal' mode
  interactiveMode = mode === 'locked' ? 'locked' : 'signal';
  if (interactiveMode === 'signal') {
    menuInteractiveText.textContent = 'Signals: On';
    vrPermBtn.userData.setAppearance('SIGNAL ON', '#8ad4f5', true);
    studentPermPill.className = 'pill signal-on';
    studentPermText.textContent = 'Signal on · Click to ping';
  } else {
    menuInteractiveText.textContent = 'Signals: Locked';
    vrPermBtn.userData.setAppearance('LOCKED', '#9aa9bc', false);
    studentPermPill.className = 'pill';
    studentPermText.textContent = 'Observing · Stage locked';
  }
  updateEditorialCard();
  updateHudState();
  if (!silent) {
    showToast(interactiveMode === 'signal' ? 'Student signals enabled' : 'Stage locked (observe only)');
  }
}

// ---------------------------------------------------------------------------
// 7. Remote Host Avatar (Visible to Desktop Viewers Only During Active Pointing/XR)
// ---------------------------------------------------------------------------
const remoteAvatar = new THREE.Group();
remoteAvatar.visible = false;
scene.add(remoteAvatar);

const headGroup = new THREE.Group();
const headRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.11, 0.005, 12, 48),
  new THREE.MeshBasicMaterial({ color: 0x8ad4f5, transparent: true, opacity: 0.72 })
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
  const orbMat = new THREE.MeshBasicMaterial({ color: 0x8ad4f5 });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.020, 16, 16), orbMat);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x8ad4f5, transparent: true, opacity: 0.6, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.028, 0.040, 24), ringMat);
  ring.rotation.x = Math.PI / 2;
  g.add(orb, ring);

  const rayGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -4)]);
  const rayMat = new THREE.LineBasicMaterial({ color: 0x8ad4f5, transparent: true, opacity: 0.62 });
  const ray = new THREE.Line(rayGeo, rayMat);
  g.add(ray);

  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 12), new THREE.MeshBasicMaterial({ color: 0xe2d4b7 }));
  dot.visible = false;
  g.add(dot);

  const jointBuf = new Float32Array(JOINT_NAMES.length * 3);
  const jointGeo = new THREE.BufferGeometry();
  jointGeo.setAttribute('position', new THREE.BufferAttribute(jointBuf, 3));
  const jointPts = new THREE.Points(jointGeo, new THREE.PointsMaterial({ color: 0x8ad4f5, size: 0.016 }));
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
// 8. Quest 3 Host Controllers + Hand Tracking (Debounced + Scene Hover + Dead-Zone Console)
// ---------------------------------------------------------------------------
const xrHands = [];
const raycaster = new THREE.Raycaster();
const tmpMat4 = new THREE.Matrix4();
const tmpVec3A = new THREE.Vector3();
const tmpVec3B = new THREE.Vector3();
const tmpQuatA = new THREE.Quaternion();
let vrConsoleAnchorPos = new THREE.Vector3(0, 0.86, -0.76);
let vrConsoleAnchorYaw = 0;
let vrConsoleInitialized = false;

function setupXRHand(idx) {
  const controller = renderer.xr.getController(idx);
  const hand = renderer.xr.getHand(idx);

  const rayGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -4.5)]);
  const rayMat = new THREE.LineBasicMaterial({ color: 0x8ad4f5, transparent: true, opacity: 0.72 });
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
    new THREE.MeshBasicMaterial({ color: 0x8ad4f5, transparent: true, opacity: 0.75 })
  );
  controller.add(gripOrb);

  const localJointBuf = new Float32Array(JOINT_NAMES.length * 3);
  const localJointGeo = new THREE.BufferGeometry();
  localJointGeo.setAttribute('position', new THREE.BufferAttribute(localJointBuf, 3));
  const localJointPts = new THREE.Points(localJointGeo, new THREE.PointsMaterial({ color: 0x8ad4f5, size: 0.015 }));
  localJointPts.visible = false;
  scene.add(localJointPts);

  scene.add(controller);
  scene.add(hand);

  const state = {
    idx, controller, hand, inputSource: null, connected: false, isPinching: false,
    lastTriggerAt: 0, hitDist: 4.5, rayLine, rayMat, reticle, gripOrb,
    localJointGeo, localJointBuf, localJointPts, hasHandJoints: false,
  };

  controller.addEventListener('connected', (e) => { state.inputSource = e.data; state.connected = true; });
  controller.addEventListener('disconnected', () => {
    state.inputSource = null; state.connected = false; state.localJointPts.visible = false; state.isPinching = false;
  });

  // Debounce selectstart + pinchstart per hand (180ms) to prevent Quest 3 double-firing
  const onStart = () => {
    const now = performance.now();
    if (now - state.lastTriggerAt < 180) return;
    state.lastTriggerAt = now;
    state.isPinching = true;
    handleXRSelect(state);
  };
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

function getVisibleConsoleButtons() {
  return consoleButtons.filter((b) => b.visible);
}

function handleXRSelect(handState) {
  if (role !== 'host') return;
  const { origin, dir } = getControllerRay(handState.controller);
  raycaster.set(origin, dir);

  if (vrConsole.visible) {
    const cHits = raycaster.intersectObjects(getVisibleConsoleButtons(), false);
    if (cHits.length > 0) {
      triggerConsoleAction(cHits[0].object.userData.action);
      return;
    }
  }

  if (currentActIdx === 1) {
    const hits = raycaster.intersectObjects(act01.hitboxes, false);
    if (hits.length > 0) {
      actState.whoFocus = hits[0].object.userData.cardIdx;
      act01.setPlayback(true, actState.whoFocus);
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
  if (act === 'act_prev') {
    if (currentActIdx === 3) {
      if (actState.videoClip > 0) {
        actState.videoClip--;
        actState.videoPlaying = true;
        actState.videoTime = 0;
        act03.applyMediaState({ active: true, clipIdx: actState.videoClip, playing: true, seekTime: 0 });
        updateEditorialCard();
        showToast(ACT_META[3].clips[actState.videoClip].name);
      } else {
        applyAct(2, false);
      }
    } else if (currentActIdx === 2) {
      if (actState.objFocus > 0) {
        actState.objFocus--;
        updateEditorialCard();
      } else if (actState.objFocus === 0) {
        actState.objFocus = -1;
        updateEditorialCard();
      } else {
        actState.whoFocus = 2;
        applyAct(1, false);
      }
    } else if (currentActIdx === 1) {
      if (actState.whoFocus > 0) {
        actState.whoFocus--;
        act01.setPlayback(true, actState.whoFocus);
        updateEditorialCard();
      } else {
        applyAct(0, false);
      }
    }
  } else if (act.startsWith('act_')) {
    if (act === 'act_action') {
      if (currentActIdx === 0) {
        applyAct(1, false);
      } else if (currentActIdx === 1) {
        if (actState.whoFocus < 2) {
          actState.whoFocus++;
          act01.setPlayback(true, actState.whoFocus);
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
  } else if (act === 'toggle_sound' && currentActIdx === 3) {
    toggleAudio();
    return;
  } else if (act === 'toggle_interactive') {
    const next = interactiveMode === 'signal' ? 'locked' : 'signal';
    applyInteractiveMode(next, false);
  } else if (act === 'clear_pings') {
    clearAllBeacons();
    const resetVotes = currentActIdx === 2;
    if (resetVotes) {
      objVoteBySender.clear();
      actState.objVotes = [0, 0, 0];
      act02.resetVotes();
      updateEditorialCard();
    }
    sync.sendClearPings(resetVotes);
    showToast(resetVotes ? 'Cleared beacons and votes' : 'Cleared beacons');
  } else if (act === 'reset_session') {
    clearAllBeacons();
    objVoteBySender.clear();
    myLocalVote = -1;
    actState = {
      whoFocus: 0,
      objFocus: -1,
      objVotes: [0, 0, 0],
      videoClip: 0,
      videoPlaying: true,
      videoTime: 0,
    };
    act02.resetVotes();
    applyInteractiveMode('signal', true);
    applyAct(0, true);
    sync.sendClearPings(true);
    broadcastHost(true);
    showToast('Session reset to Act 00 (Signals on)');
    return;
  }
  broadcastHost(true);
}

// ---------------------------------------------------------------------------
// 9. Desktop Mouse / Keyboard Interaction (Host + Bidirectional Student)
// ---------------------------------------------------------------------------
const mouseNdc = new THREE.Vector2();
const desktopRayHit = new THREE.Vector3(0, 1.5, -1.3);
const dragHitPoint = new THREE.Vector3();
let pointerDownXY = null;
let hostPointerActiveUntil = 0;
let windowFocusedAt = 0;

window.addEventListener('focus', () => { windowFocusedAt = performance.now(); });

function updateMouseNdc(e) {
  const rect = canvas.getBoundingClientRect();
  mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}
const r3 = (v) => Math.round(v * 1000) / 1000;
const r4 = (v) => Math.round(v * 10000) / 10000;

function getActiveHitboxes() {
  if (currentActIdx === 0) return act00.hitboxes;
  if (currentActIdx === 1) return act01.hitboxes;
  if (currentActIdx === 2) return act02.hitboxes;
  if (currentActIdx === 3) return act03.hitboxes;
  return [];
}

function getStudentNoteText() {
  const custom = customNoteInput.value.trim().slice(0, 22);
  return custom || selectedPingTag || 'Look here';
}

function resetCustomNoteAfterSend() {
  if (customNoteInput.value.trim()) {
    customNoteInput.value = '';
    const chips = [...signalBar.querySelectorAll('.chip')];
    chips.forEach((c) => {
      const sel = c.dataset.note === selectedPingTag;
      c.classList.toggle('selected', sel);
      c.setAttribute('aria-pressed', String(sel));
    });
  }
}

function transmitStudentPing(ping, successMsg) {
  const sent = sync.sendStudentPing(ping);
  if (!sent) {
    showToast('Offline: signal not sent. Reconnecting…', 2800);
    return false;
  }
  spawnBeacon({ ...ping, tag: sync.shortTag, color: sync.color, sender: sync.clientId });
  resetCustomNoteAfterSend();
  showToast(successMsg);
  return true;
}

function submitStudentPillarVote(pillarIdx) {
  if (role !== 'viewer' || interactiveMode === 'locked' || currentActIdx !== 2) return;
  const note = getStudentNoteText();
  const isToggleOff = myLocalVote === pillarIdx;
  const ping = {
    p: act02.getPillarTopAnchor(pillarIdx, 0).map(r3),
    note,
    pillarIdx,
    actIdx: 2,
    voteAction: isToggleOff ? 'clear' : 'set',
  };
  const msg = isToggleOff
    ? `Removed signal from Objective 0${pillarIdx + 1}`
    : `Signaled Objective 0${pillarIdx + 1}: "${note}"`;
  if (transmitStudentPing(ping, msg)) {
    myLocalVote = isToggleOff ? -1 : pillarIdx;
    updateEditorialCard();
  }
}

function submitKeyboardPing() {
  if (role !== 'viewer' || interactiveMode === 'locked') return;
  if (currentActIdx === 2) {
    const targetPillar = actState.objFocus >= 0 ? actState.objFocus : (myLocalVote >= 0 ? myLocalVote : 0);
    submitStudentPillarVote(targetPillar);
    return;
  }
  const note = getStudentNoteText();
  const defaultPts = [
    [0, 2.22, -1.32],
    [0, 1.56, -1.24],
    [0, 2.38, -1.36],
    [0, 1.72, -1.26],
  ];
  const ping = {
    p: defaultPts[currentActIdx] || [0, 1.6, -1.3],
    note,
    pillarIdx: -1,
    actIdx: currentActIdx,
  };
  transmitStudentPing(ping, `Ping sent: "${note}"`);
}

canvas.addEventListener('pointerdown', (e) => {
  if (renderer.xr.isPresenting || e.button !== 0) return;
  // Close open popovers cleanly when clicking back into the 3D stage
  closePopovers();
  pointerDownXY = { x: e.clientX, y: e.clientY, t: performance.now() };
});

canvas.addEventListener('pointermove', (e) => {
  if (renderer.xr.isPresenting) return;
  updateMouseNdc(e);
  raycaster.setFromCamera(mouseNdc, camera);
  const hits = raycaster.intersectObjects(getActiveHitboxes(), false);
  if (role === 'host') {
    const overInteractive = hits.length > 0 && currentActIdx > 0;
    if (overInteractive) {
      desktopRayHit.copy(hits[0].point);
      hostPointerActiveUntil = performance.now() + 1500;
      canvas.style.cursor = 'pointer';
    } else if (e.shiftKey) {
      raycaster.ray.at(3.0, desktopRayHit);
      hostPointerActiveUntil = performance.now() + 1500;
      canvas.style.cursor = 'crosshair';
    } else {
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
  const now = performance.now();
  const moved = Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y);
  pointerDownXY = null;
  if (moved > 7) return;
  // Ignore window-refocus clicks or clicks that stopped active Orbit damping
  if (now - windowFocusedAt < 250) return;
  if (role === 'viewer' && viewerCamMode === 'orbit' && now - lastOrbitChangeAt < 180) return;

  updateMouseNdc(e);
  raycaster.setFromCamera(mouseNdc, camera);
  const hits = raycaster.intersectObjects(getActiveHitboxes(), false);

  if (role === 'host') {
    if (hits.length === 0) return;
    if (currentActIdx === 1) {
      actState.whoFocus = hits[0].object.userData.cardIdx;
      act01.setPlayback(true, actState.whoFocus);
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
    const isPillar = currentActIdx === 2 && hits[0].object.userData.isObjectivePillar;
    if (isPillar) {
      submitStudentPillarVote(hits[0].object.userData.pillarIdx);
      return;
    }
    const ping = {
      p: [r3(pt.x), r3(pt.y), r3(pt.z)],
      note,
      pillarIdx: -1,
      actIdx: currentActIdx,
    };
    transmitStudentPing(ping, `Ping sent to Host: "${note}"`);
  } else if (raycaster.ray.intersectPlane(floorPlane, dragHitPoint) && dragHitPoint.length() < 8) {
    const ping = { p: [r3(dragHitPoint.x), 0.05, r3(dragHitPoint.z)], note, pillarIdx: -1, actIdx: currentActIdx };
    transmitStudentPing(ping, `Stage ping sent: "${note}"`);
  }
});

// ---------------------------------------------------------------------------
// 10. Popovers, Focus Trap, Escape Handling & Keyboard Shortcuts
// ---------------------------------------------------------------------------
let lastFocusedBeforeModal = null;

function setHudHidden(hidden) {
  document.body.classList.toggle('hud-hidden', hidden);
  btnShowHud.classList.toggle('hidden', !hidden);
  if (hidden) {
    closePopovers();
    showToast('HUD hidden. Press H or click Show HUD.', 2600);
  }
}

function closePopovers() {
  if (!stageMenu.classList.contains('hidden')) {
    stageMenu.classList.add('hidden');
    btnStageMenu.setAttribute('aria-expanded', 'false');
  }
  if (!urlDrawer.classList.contains('hidden')) {
    hostUrlRevealed = false;
    urlDrawer.classList.add('hidden');
    document.body.classList.remove('drawer-open');
    btnShareV.setAttribute('aria-expanded', 'false');
    resetSignOutConfirm();
  }
  if (!helpPopover.classList.contains('hidden')) {
    helpPopover.classList.add('hidden');
    btnHelp.setAttribute('aria-expanded', 'false');
  }
}

function openShareDrawer() {
  const wasHidden = urlDrawer.classList.contains('hidden');
  closePopovers();
  if (wasHidden) {
    populateShareUrls(cachedLocalInfo);
    urlDrawer.classList.remove('hidden');
    document.body.classList.add('drawer-open');
    btnShareV.setAttribute('aria-expanded', 'true');
  }
}

function openHelpPopover() {
  const wasHidden = helpPopover.classList.contains('hidden');
  closePopovers();
  if (!wasHidden) return;
  const isHost = role === 'host';
  helpTitle.textContent = isHost ? 'Host Controls & Shortcuts' : 'Student Controls';
  const rows = isHost ? [
    ['Advance beat / clip', 'Space · M · →'],
    ['Previous beat / clip', '←'],
    ['Jump to Act 00–03', '0 · 1 · 2 · 3'],
    ['Play / pause video (Act 03)', 'P'],
    ['Toggle student signals', 'I'],
    ['Clear beacons (and Act 02 votes)', 'C'],
    ['Hide / show interface', 'H'],
    ['Return to Host from Preview', 'Ctrl+Shift+H'],
    ['Quest 3 MR / VR', 'Pinch waist console or 3D cards'],
  ] : [
    ['Guided / Orbit / Host camera', '1 · 2 · 3'],
    ['Place 3D beacon or vote', 'Click stage or press Send'],
    ['Reset Orbit camera', 'Click 2 · Orbit again'],
    ['Hide / show interface', 'H'],
    ['Open or close this guide', '?'],
  ];
  helpList.innerHTML = '';
  for (const [desc, key] of rows) {
    const li = document.createElement('li');
    const s1 = document.createElement('span');
    s1.textContent = desc;
    const s2 = document.createElement('span');
    s2.className = 'help-key';
    s2.textContent = key;
    li.append(s1, s2);
    helpList.appendChild(li);
  }
  helpPopover.classList.remove('hidden');
  btnHelp.setAttribute('aria-expanded', 'true');
}

// Modal focus trap + Escape BEFORE input early-return guard
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();

  // Escape always closes active modal or popovers even when typing inside an <input>
  if (k === 'escape') {
    if (!hostAuthModal.classList.contains('hidden')) {
      e.preventDefault();
      closeHostAuthModal(true);
      return;
    }
    if (!urlDrawer.classList.contains('hidden') || !stageMenu.classList.contains('hidden') || !helpPopover.classList.contains('hidden')) {
      e.preventDefault();
      closePopovers();
      return;
    }
  }

  // Tab focus trap inside Host Authorization modal
  if (k === 'tab' && !hostAuthModal.classList.contains('hidden')) {
    const focusables = [...hostAuthModal.querySelectorAll('button:not(:disabled), input:not(:disabled)')];
    if (focusables.length > 0) {
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    return;
  }

  if ((e.ctrlKey || e.metaKey) && e.shiftKey && k === 'h') {
    e.preventDefault();
    if (role === 'host') return;
    if (hostPrivateKey) { setRole('host'); showToast('Host control restored'); }
    else {
      restoreCachedHostKey().then((cached) => {
        if (cached) { hostPrivateKey = cached; sync.setHostAuth(cached); setRole('host'); showToast('Host authorized on this device'); }
        else openHostAuthModal();
      });
    }
    return;
  }

  if (!hostAuthModal.classList.contains('hidden')) return;
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

  if (k === 'h') { setHudHidden(!document.body.classList.contains('hud-hidden')); return; }
  if (e.key === '?') { openHelpPopover(); return; }

  if (role === 'viewer') {
    if (k === '1') setViewerCamera('director');
    if (k === '2') setViewerCamera('orbit');
    if (k === '3' && hostOnline) setViewerCamera('pov');
    return;
  }

  // Host keyboard controls
  if (k === 'i') triggerConsoleAction('toggle_interactive');
  else if (k === 'm' || k === ' ' || k === 'arrowright') { e.preventDefault(); triggerConsoleAction('act_action'); }
  else if (k === 'arrowleft') { e.preventDefault(); triggerConsoleAction('act_prev'); }
  else if (k === 'p') triggerConsoleAction('video_toggle');
  else if (k === 'c') triggerConsoleAction('clear_pings');
  else if (['0', '1', '2', '3'].includes(k)) triggerConsoleAction(`act_${k}`);
});

// Close popovers when clicking outside them
document.addEventListener('pointerdown', (e) => {
  const t = e.target;
  if (!stageMenu.classList.contains('hidden') && !stageMenu.contains(t) && !btnStageMenu.contains(t)) {
    stageMenu.classList.add('hidden');
    btnStageMenu.setAttribute('aria-expanded', 'false');
  }
  if (!urlDrawer.classList.contains('hidden') && !urlDrawer.contains(t) && !btnShareV.contains(t) && !btnMenuShare.contains(t)) {
    hostUrlRevealed = false;
    urlDrawer.classList.add('hidden');
    document.body.classList.remove('drawer-open');
    btnShareV.setAttribute('aria-expanded', 'false');
    resetSignOutConfirm();
  }
  if (!helpPopover.classList.contains('hidden') && !helpPopover.contains(t) && !btnHelp.contains(t)) {
    helpPopover.classList.add('hidden');
    btnHelp.setAttribute('aria-expanded', 'false');
  }
});

// ---------------------------------------------------------------------------
// 11. Bidirectional Sync Client Wiring (ECDSA P-256 Verified)
// ---------------------------------------------------------------------------
let lastSendTime = 0;
let recvCount = 0;
let lastHzTime = performance.now();
let measuredHz = 0;

function applyRemoteState(st, snap) {
  if (st.mode) hostModeRemote = st.mode;
  if (st.host?.mode) hostModeRemote = st.host.mode;
  if (st.interactiveMode) {
    const normalized = st.interactiveMode === 'locked' ? 'locked' : 'signal';
    if (normalized !== interactiveMode) applyInteractiveMode(normalized, snap);
  }

  let uiDirty = false;
  if (st.sceneIdx !== undefined && st.sceneIdx !== currentActIdx) {
    applyAct(st.sceneIdx, snap);
    uiDirty = true;
  }
  if (st.sceneState) {
    const ss = st.sceneState;
    if (ss.whoFocus !== undefined && ss.whoFocus !== actState.whoFocus) {
      actState.whoFocus = ss.whoFocus;
      if (currentActIdx === 1) act01.setPlayback(true, actState.whoFocus);
      uiDirty = true;
    }
    if (ss.objFocus !== undefined && ss.objFocus !== actState.objFocus) { actState.objFocus = ss.objFocus; uiDirty = true; }
    if (Array.isArray(ss.objVotes)) {
      const nextVotes = ss.objVotes.map((n) => Number(n || 0));
      const votesChanged = nextVotes.some((v, idx) => v !== actState.objVotes[idx]);
      if (votesChanged) {
        actState.objVotes = nextVotes;
        act02.setVotesArray(actState.objVotes);
        uiDirty = true;
      }
    }
    const clipChanged = ss.videoClip !== undefined && ss.videoClip !== actState.videoClip;
    const playChanged = ss.videoPlaying !== undefined && ss.videoPlaying !== actState.videoPlaying;
    if (clipChanged) { actState.videoClip = ss.videoClip; uiDirty = true; }
    if (playChanged) { actState.videoPlaying = ss.videoPlaying; uiDirty = true; }
    if (currentActIdx === 3) {
      const drift = typeof ss.videoTime === 'number'
        ? Math.abs(act03.getCurrentTime() - ss.videoTime)
        : 0;
      if (clipChanged || playChanged || snap || drift > 1.2) {
        act03.applyMediaState({
          active: true,
          clipIdx: actState.videoClip,
          playing: actState.videoPlaying,
          seekTime: typeof ss.videoTime === 'number' ? ss.videoTime : null,
        });
      }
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
  if (role === 'viewer') remoteAvatar.visible = hostOnline;
}

const sync = new LiveSyncClient({
  room: roomCode,
  onStatus: ({ connected, label, relayDetail, offline }) => {
    transportConnected = connected;
    transportOffline = Boolean(offline);
    transportLabel = label;
    if (relayDetail) transportRelayDetail = relayDetail;
    updateHudState();
    updateVRStatusBar();
    if (connected && role === 'host') broadcastHost(true);
  },
  onSnapshot: (st) => { if (role === 'viewer') applyRemoteState(st, true); },
  onSync: (msg) => {
    if (role === 'viewer') { recvCount++; applyRemoteState(msg, false); }
  },
  onPresence: ({ viewers, hostActive, hostMode }) => {
    studentCount = viewers;
    hostOnline = hostActive;
    hostModeRemote = hostMode || hostModeRemote;
    presenceText.textContent = `${viewers} student${viewers === 1 ? '' : 's'} · ${hostActive ? 'host live' : 'waiting for host'}`;
    if (role === 'viewer') {
      remoteAvatar.visible = hostActive;
      btnCamPov.disabled = !hostActive;
      btnCamPov.title = hostActive ? 'Follow Host head view (3)' : 'Available when Host is live';
      if (!hostActive && viewerCamMode === 'pov') {
        setViewerCamera('director', true);
        showToast('Host went offline. Switched to Guided view.');
      }
    }
    updateVRStatusBar();
  },
  onHostOffline: () => {
    hostOnline = false;
    if (role === 'viewer') {
      remoteAvatar.visible = false;
      btnCamPov.disabled = true;
      btnCamPov.title = 'Available when Host is live';
      if (viewerCamMode === 'pov') {
        setViewerCamera('director', true);
        showToast('Host went offline. Switched to Guided view.');
      }
    }
  },
  onStudentPing: (msg) => {
    if (interactiveMode === 'locked') return;
    spawnBeacon(msg);
    if (role === 'host') {
      const targetStr = msg.pillarIdx >= 0 ? ` on Objective 0${msg.pillarIdx + 1}` : '';
      const actionStr = msg.voteAction === 'clear' ? 'removed vote' : `"${msg.note || 'Look here'}"`;
      showToast(`${msg.tag || 'Student'}${targetStr}: ${actionStr}`);
      if (msg.pillarIdx >= 0) broadcastHost(true);
    }
  },
  onClearPings: (resetVotes) => {
    clearAllBeacons();
    if (resetVotes) {
      objVoteBySender.clear();
      myLocalVote = -1;
      actState.objVotes = [0, 0, 0];
      act02.resetVotes();
      updateEditorialCard();
    }
  },
  onClockSkew: (mins) => {
    showToast(`Device clock differs from Host by ~${mins} min (sync adjusted).`, 3600);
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

  const desktopLaserActive = !renderer.xr.isPresenting && now < hostPointerActiveUntil;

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
    } else if (i === 1 && desktopLaserActive) {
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
    interactiveMode,
  }, force);
}

// ---------------------------------------------------------------------------
// 12. WebXR Session Launch (Shown Only on Capable Headsets)
// ---------------------------------------------------------------------------
async function checkXRSupport() {
  if (!navigator.xr) {
    btnMR.style.display = 'none';
    btnVR.style.display = 'none';
    return;
  }
  try {
    const arOk = await navigator.xr.isSessionSupported('immersive-ar');
    const vrOk = await navigator.xr.isSessionSupported('immersive-vr');
    btnMR.style.display = arOk ? 'inline-block' : 'none';
    btnVR.style.display = vrOk ? 'inline-block' : 'none';
    syncTopOffset();
  } catch {
    btnMR.style.display = 'none';
    btnVR.style.display = 'none';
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
    vrConsoleInitialized = false;
    platformGroup.visible = true;
    if (xrMode === 'mr') {
      scene.background = null; scene.fog = null; envGroup.visible = false; renderer.setClearAlpha(0);
    } else {
      envGroup.visible = true; renderer.setClearAlpha(1);
      scene.background = new THREE.Color(PALETTES[0].bg);
      scene.fog = new THREE.FogExp2(PALETTES[0].fog, 0.075);
    }
    session.addEventListener('end', () => {
      xrMode = 'desktop'; vrConsole.visible = false; envGroup.visible = true; renderer.setClearAlpha(1);
      platformGroup.visible = (role === 'viewer' && viewerCamMode === 'orbit');
      scene.background = new THREE.Color(PALETTES[0].bg);
      scene.fog = new THREE.FogExp2(PALETTES[0].fog, 0.075);
      for (const hs of xrHands) hs.localJointPts.visible = false;
      broadcastHost(true); updateHudState();
    });
    await renderer.xr.setSession(session);
    updateHudState(); updateVRStatusBar(); broadcastHost(true);
  } catch (err) {
    const name = err?.name || '';
    if (name === 'NotAllowedError') showToast('Headset permission denied. Allow XR access and retry.', 3200);
    else if (name === 'NotSupportedError') showToast('This browser does not support that XR mode.', 3200);
    else showToast('Could not start headset session. Check HTTPS and headset connection.', 3200);
  }
}

btnMR.addEventListener('click', () => startXR('immersive-ar'));
btnVR.addEventListener('click', () => startXR('immersive-vr'));

// ---------------------------------------------------------------------------
// 13. UI Wiring, Two-Step Lock Confirmation & Cryptographic Host Auth
// ---------------------------------------------------------------------------
function setViewerCamera(mode, silent = false) {
  if (mode === 'pov' && !hostOnline) {
    if (!silent) showToast('Host View unlocks once the Host is live.');
    return;
  }
  const sameOrbit = mode === 'orbit' && viewerCamMode === 'orbit';
  viewerCamMode = mode;

  btnCamDirector.classList.toggle('active', mode === 'director');
  btnCamOrbit.classList.toggle('active', mode === 'orbit');
  btnCamPov.classList.toggle('active', mode === 'pov');
  btnCamDirector.setAttribute('aria-pressed', String(mode === 'director'));
  btnCamOrbit.setAttribute('aria-pressed', String(mode === 'orbit'));
  btnCamPov.setAttribute('aria-pressed', String(mode === 'pov'));

  controls.enabled = (role === 'viewer' && mode === 'orbit');
  platformGroup.visible = renderer.xr.isPresenting || (role === 'viewer' && mode === 'orbit');

  if (mode === 'orbit') {
    const meta = ACT_META[currentActIdx];
    if (sameOrbit) {
      camera.position.set(meta.camPos[0], meta.camPos[1], meta.camPos[2]);
      controls.target.set(meta.camLook[0], meta.camLook[1], meta.camLook[2]);
      controls.update();
      if (!silent) showToast('Orbit view reset');
      return;
    }
    controls.target.set(meta.camLook[0], meta.camLook[1], meta.camLook[2]);
  }
  if (!silent) {
    const labels = { director: 'Guided', orbit: 'Orbit', pov: 'Host View' };
    showToast(`View: ${labels[mode] || mode}`);
  }
}

function stripHostQueryParam() {
  const u = new URL(window.location.href);
  if (u.searchParams.has('role')) {
    u.searchParams.delete('role');
    window.history.replaceState({}, '', u);
  }
}

function openHostAuthModal(errorMsg = '') {
  lastFocusedBeforeModal = document.activeElement;
  hostAuthError.textContent = errorMsg;
  hostPasscodeInput.value = '';
  hostPasscodeInput.type = 'password';
  btnTogglePassVis.textContent = 'Show';
  hostAuthModal.classList.remove('hidden');
  setTimeout(() => hostPasscodeInput.focus(), 40);
}

function closeHostAuthModal(stripUrl = true) {
  hostAuthModal.classList.add('hidden');
  hostAuthError.textContent = '';
  hostPasscodeInput.value = '';
  if (stripUrl && role !== 'host') stripHostQueryParam();
  if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
    lastFocusedBeforeModal.focus();
  }
}

function setRole(nextRole, silent = false) {
  if (nextRole === 'host' && !hostPrivateKey) { openHostAuthModal(); return; }
  role = nextRole === 'host' ? 'host' : 'viewer';
  closePopovers();

  const u = new URL(window.location.href);
  if (role === 'host') u.searchParams.set('role', 'host');
  else u.searchParams.delete('role');
  window.history.replaceState({}, '', u);

  sync.setRole(role);
  if (role === 'host') {
    controls.enabled = false;
    remoteAvatar.visible = false;
    platformGroup.visible = renderer.xr.isPresenting;
    checkXRSupport();
    broadcastHost(true);
  } else {
    hostUrlRevealed = false;
    setViewerCamera(viewerCamMode, silent);
    remoteAvatar.visible = hostOnline;
  }
  populateShareUrls(cachedLocalInfo);
  updateEditorialCard();
  updateHudState();
}

function updateHudState() {
  const isHost = role === 'host';
  hostControls.style.display = isHost ? 'flex' : 'none';
  viewerControls.style.display = isHost ? 'none' : 'flex';
  studentPermPill.style.display = isHost ? 'none' : 'inline-flex';
  signalBar.classList.toggle('hidden', isHost || interactiveMode === 'locked');
  btnReturnHost.classList.toggle('hidden', isHost || !hostPrivateKey);

  const meta = ACT_META[currentActIdx];
  roleBadge.textContent = isHost ? `HOST · ${xrMode.toUpperCase()}` : meta.shortLabel;
  signalLabel.textContent = `Ping · ${sync.shortTag}`;

  statusDot.className = 'dot ' + (transportConnected ? (isHost ? 'host' : 'live') : 'warn');
  statusText.textContent = transportConnected ? 'Live' : transportLabel;
  btnRetrySync.classList.toggle('hidden', transportConnected || !transportOffline);
  statusPill.title = transportConnected ? `${transportRelayDetail} · ${measuredHz} Hz` : transportRelayDetail;
  relayInfoText.textContent = `Connection: ${transportRelayDetail}`;

  if (isHost) {
    bottomActionHint.textContent = '←/→ step · 0-3 acts · P play · I signals · C clear · ? help';
  } else if (interactiveMode !== 'locked') {
    bottomActionHint.textContent = currentActIdx === 2
      ? 'Click a pillar to vote (click again to undo) · 1/2/3 view'
      : 'Click stage to place a 3D beacon · 1/2/3 view';
  } else {
    bottomActionHint.textContent = 'Observing · 1/2/3 view';
  }
  syncTopOffset();
}

// Ping chips & custom Note... synchronization
const chips = [...document.querySelectorAll('.chip')];
chips.forEach((chip) => {
  chip.addEventListener('click', () => {
    chips.forEach((c) => {
      c.classList.remove('selected');
      c.setAttribute('aria-pressed', 'false');
    });
    chip.classList.add('selected');
    chip.setAttribute('aria-pressed', 'true');
    selectedPingTag = chip.dataset.note;
    customNoteInput.value = '';
  });
});

customNoteInput.addEventListener('input', () => {
  const hasCustom = customNoteInput.value.trim().length > 0;
  chips.forEach((c) => {
    const sel = !hasCustom && c.dataset.note === selectedPingTag;
    c.classList.toggle('selected', sel);
    c.setAttribute('aria-pressed', String(sel));
  });
});

customNoteInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    submitKeyboardPing();
  }
});

btnSendPing.addEventListener('click', submitKeyboardPing);
btnRetrySync.addEventListener('click', () => {
  sync.retryNow();
  showToast('Retrying connection…');
});

sceneBtns.forEach((b) => b.addEventListener('click', () => triggerConsoleAction(`act_${b.dataset.scene}`)));
btnScenePrev.addEventListener('click', () => triggerConsoleAction('act_prev'));
btnSceneAction.addEventListener('click', () => triggerConsoleAction('act_action'));
btnVideoPlay.addEventListener('click', () => triggerConsoleAction('video_toggle'));

btnStageMenu.addEventListener('click', () => {
  const opening = stageMenu.classList.contains('hidden');
  closePopovers();
  if (opening) {
    stageMenu.classList.remove('hidden');
    btnStageMenu.setAttribute('aria-expanded', 'true');
  }
});
btnMenuInteractive.addEventListener('click', () => { closePopovers(); triggerConsoleAction('toggle_interactive'); });
btnMenuClear.addEventListener('click', () => { closePopovers(); triggerConsoleAction('clear_pings'); });
btnMenuReset.addEventListener('click', () => { closePopovers(); triggerConsoleAction('reset_session'); });
btnMenuShare.addEventListener('click', openShareDrawer);
btnMenuPreview.addEventListener('click', () => {
  closePopovers();
  setRole('viewer', true);
  showToast('Student Preview active. Click Return to Host anytime.', 2800);
});

btnReturnHost.addEventListener('click', () => {
  if (hostPrivateKey) {
    setRole('host');
    showToast('Returned to Host controls');
  }
});

const toggleAudio = () => {
  const on = act03.setSound(!act03.isSoundOn());
  updateSoundButtons();
  showToast(on ? 'Audio enabled on this device' : 'Audio muted');
};
btnAudioHost.addEventListener('click', toggleAudio);
btnAudioViewer.addEventListener('click', toggleAudio);
btnInlineAudio.addEventListener('click', toggleAudio);

btnCamDirector.addEventListener('click', () => setViewerCamera('director'));
btnCamOrbit.addEventListener('click', () => setViewerCamera('orbit'));
btnCamPov.addEventListener('click', () => setViewerCamera('pov'));
btnHideHud.addEventListener('click', () => setHudHidden(true));
btnShowHud.addEventListener('click', () => setHudHidden(false));

btnToggleCaption.addEventListener('click', () => {
  const collapsed = editorialCard.classList.toggle('collapsed');
  btnToggleCaption.textContent = collapsed ? 'Caption' : 'Hide';
  btnToggleCaption.setAttribute('aria-expanded', String(!collapsed));
});

btnShareV.addEventListener('click', openShareDrawer);
btnCloseDrawer.addEventListener('click', closePopovers);
btnHelp.addEventListener('click', openHelpPopover);
btnCloseHelp.addEventListener('click', closePopovers);

async function copyText(str, label, isMaskedHost = false) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(str);
      showToast(`${label} copied`);
      return;
    }
  } catch {}

  // Legacy textarea fallback (useful on non-standard / Quest browser contexts)
  try {
    const ta = document.createElement('textarea');
    ta.value = str;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    if (ok) {
      showToast(`${label} copied`);
      return;
    }
  } catch {}

  showToast(isMaskedHost && !hostUrlRevealed
    ? 'Copy blocked. Click Reveal first, then copy.'
    : 'Copy failed. Select and copy the link.');
}

btnCopyViewerUrl.addEventListener('click', () => {
  if (currentViewerUrl) copyText(currentViewerUrl, 'Student link', false);
});
btnCopyHostUrl.addEventListener('click', () => {
  if (role === 'host' && hostPrivateKey && currentHostUrl) copyText(currentHostUrl, 'Private Host link', true);
});
btnRevealHostUrl.addEventListener('click', () => {
  if (role !== 'host' || !hostPrivateKey) return;
  hostUrlRevealed = !hostUrlRevealed;
  hostUrlText.textContent = hostUrlRevealed ? currentHostUrl : '••••••••••••••••••••••••••••••••';
  btnRevealHostUrl.textContent = hostUrlRevealed ? 'Hide' : 'Reveal';
});

// Two-step confirmation for Lock & Forget (prevents accidental live sign-out)
let signOutArmed = false;
let signOutTimer = null;
function resetSignOutConfirm() {
  signOutArmed = false;
  clearTimeout(signOutTimer);
  btnSignOutHost.textContent = 'Lock & Forget';
}

btnSignOutHost.addEventListener('click', () => {
  if (!signOutArmed) {
    signOutArmed = true;
    btnSignOutHost.textContent = 'Confirm Lock?';
    clearTimeout(signOutTimer);
    signOutTimer = setTimeout(resetSignOutConfirm, 4000);
    return;
  }
  resetSignOutConfirm();
  clearCachedHostKey();
  hostPrivateKey = null;
  sync.setHostAuth(null);
  hostUrlRevealed = false;
  closePopovers();
  setRole('viewer', true);
  showToast('Host locked and forgotten on this device');
});

btnTogglePassVis.addEventListener('click', () => {
  const show = hostPasscodeInput.type === 'password';
  hostPasscodeInput.type = show ? 'text' : 'password';
  btnTogglePassVis.textContent = show ? 'Hide' : 'Show';
  btnTogglePassVis.setAttribute('aria-label', show ? 'Hide passcode' : 'Show passcode');
  hostPasscodeInput.focus();
});

hostAuthModal.addEventListener('pointerdown', (e) => {
  if (e.target === hostAuthModal) closeHostAuthModal(true);
});
btnCancelHostAuth.addEventListener('click', () => closeHostAuthModal(true));

hostAuthForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const code = hostPasscodeInput.value.trim();
  if (!code) { hostAuthError.textContent = 'Enter the Host passcode.'; return; }
  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    hostAuthError.textContent = 'Host authorization requires HTTPS or localhost.';
    return;
  }
  btnSubmitHostAuth.disabled = true; btnSubmitHostAuth.textContent = 'Verifying…'; hostAuthError.textContent = '';
  try {
    const privKey = await unlockHostWithPasscode(code, hostRememberCheck.checked);
    hostPrivateKey = privKey; sync.setHostAuth(privKey); closeHostAuthModal(false); setRole('host');
    showToast('Host authorized on this device');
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
// 14. Main Render & Opening Dramaturgy Loop (Zero THREE.Clock Deprecation)
// ---------------------------------------------------------------------------
let lastFrameMs = performance.now();
let lastProgressUpdateMs = 0;
const directorPos = new THREE.Vector3(0.0, 1.62, 2.55);
const directorLook = new THREE.Vector3(0, 1.46, -1.40);
const desiredPos = new THREE.Vector3();
const desiredLook = new THREE.Vector3();

function updateHandVisual(vis, active, pinch, hitDist) {
  vis.visible = active;
  if (!active) return;
  const col = pinch ? 0xe2d4b7 : 0x8ad4f5;
  vis.userData.orbMat.color.setHex(col);
  vis.userData.ringMat.color.setHex(col);
  vis.userData.rayMat.color.setHex(col);
  vis.userData.rayMat.opacity = pinch ? 0.92 : 0.36;
  const posAttr = vis.userData.ray.geometry.attributes.position;
  posAttr.setXYZ(1, 0, 0, -hitDist);
  posAttr.needsUpdate = true;
  vis.userData.dot.position.set(0, 0, -hitDist);
  vis.userData.dot.visible = pinch;
}

renderer.setAnimationLoop(() => {
  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameMs) * 0.001));
  lastFrameMs = now;
  const nowSec = now * 0.001;

  if (now - lastHzTime >= 1000) {
    measuredHz = recvCount; recvCount = 0; lastHzTime = now;
  }

  if (!reducedMotion) motes.rotation.y += dt * 0.012;

  // Update Act 03 hairline media progress & timecode ~4Hz
  if (currentActIdx === 3 && now - lastProgressUpdateMs > 250) {
    lastProgressUpdateMs = now;
    const prog = act03.getProgress();
    const pct = prog.duration > 0 ? Math.min(100, (prog.current / prog.duration) * 100) : 0;
    mediaProgressFill.style.width = `${pct.toFixed(1)}%`;
    mediaTimecode.textContent = `${formatTime(prog.current)} / ${formatTime(prog.duration)}`;
  }

  // Animate & auto-expire 3D student beacons (with proper GPU disposal)
  for (let i = activeBeacons.length - 1; i >= 0; i--) {
    const b = activeBeacons[i];
    const age = now - b.userData.createdAt;
    const dur = b.userData.durationMs;
    if (age >= dur) {
      removeBeaconAt(i);
      continue;
    }
    const pulse = reducedMotion ? 0.35 : ((age % 1400) / 1400);
    b.userData.ring.scale.setScalar(0.8 + pulse * 1.8);
    const fadeOut = age > dur - 2500 ? Math.max(0, (dur - age) / 2500) : 1.0;
    b.userData.ringMat.opacity = (1 - pulse) * 0.9 * fadeOut;
    b.userData.badgeMat.opacity = fadeOut;
  }

  const headX = role === 'host'
    ? (renderer.xr.isPresenting ? renderer.xr.getCamera().position.x : (reducedMotion ? 0 : Math.sin(nowSec * 0.3) * 0.15))
    : remoteTarget.headP.x;

  if (currentActIdx === 0) act00.update(dt, nowSec, { headX, reducedMotion });
  else if (currentActIdx === 1) act01.update(dt, nowSec, { focusIdx: actState.whoFocus, reducedMotion });
  else if (currentActIdx === 2) act02.update(dt, nowSec, { focusIdx: actState.objFocus, headX, reducedMotion });
  else if (currentActIdx === 3) act03.update(dt, nowSec, { headX, reducedMotion });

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

        // Dead-zone console anchor: only re-center when presenter turns >45 deg or moves >0.6m
        const curYaw = Math.atan2(tmpVec3B.x, tmpVec3B.z);
        const yawDiff = Math.abs(Math.atan2(Math.sin(curYaw - vrConsoleAnchorYaw), Math.cos(curYaw - vrConsoleAnchorYaw)));
        const movedDist = tmpVec3A.distanceTo(vrConsoleAnchorPos);
        if (!vrConsoleInitialized || yawDiff > 0.78 || movedDist > 1.35) {
          vrConsoleInitialized = true;
          vrConsoleAnchorYaw = curYaw;
          vrConsoleAnchorPos.copy(tmpVec3A).addScaledVector(tmpVec3B, 0.74);
          vrConsoleAnchorPos.y = Math.max(0.76, tmpVec3A.y - 0.54);
        }
        vrConsole.position.lerp(vrConsoleAnchorPos, 1 - Math.exp(-4.0 * dt));
        vrConsole.lookAt(tmpVec3A.x, vrConsole.position.y + 0.34, tmpVec3A.z);
      }

      const visButtons = getVisibleConsoleButtons();
      for (const b of consoleButtons) b.userData.setHover(false);
      const sceneHitsPool = currentActIdx > 0 ? getActiveHitboxes() : [];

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
        let hitSomething = false;
        if (vrConsole.visible) {
          const ch = raycaster.intersectObjects(visButtons, false);
          if (ch.length > 0) {
            ch[0].object.userData.setHover(true);
            hitD = ch[0].distance;
            hitSomething = true;
          }
        }
        if (!hitSomething && sceneHitsPool.length > 0) {
          const sh = raycaster.intersectObjects(sceneHitsPool, false);
          if (sh.length > 0) {
            hitD = sh[0].distance;
            hitSomething = true;
          }
        }
        hs.hitDist = hitD;
        const posAttr = hs.rayLine.geometry.attributes.position;
        posAttr.setXYZ(1, 0, 0, -hitD);
        posAttr.needsUpdate = true;
        hs.reticle.position.set(0, 0, -hitD);
        hs.reticle.visible = hitSomething;
      }
    } else {
      const meta = ACT_META[currentActIdx];
      desiredPos.set(meta.camPos[0], meta.camPos[1], meta.camPos[2]);
      desiredLook.set(meta.camLook[0], meta.camLook[1], meta.camLook[2]);
      const kCam = reducedMotion ? 1 : (1 - Math.exp(-3.4 * dt));
      camera.position.lerp(desiredPos, kCam);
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
      const breatheX = reducedMotion ? 0 : Math.sin(nowSec * 0.25) * 0.10;
      desiredPos.set(meta.camPos[0] + breatheX, meta.camPos[1], meta.camPos[2]);
      desiredLook.set(meta.camLook[0], meta.camLook[1], meta.camLook[2]);
      const kPos = reducedMotion ? 1 : (1 - Math.exp(-3.0 * dt));
      const kLook = reducedMotion ? 1 : (1 - Math.exp(-4.0 * dt));
      directorPos.lerp(desiredPos, kPos);
      directorLook.lerp(desiredLook, kLook);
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

window.addEventListener('resize', updateCameraProjection);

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
      showToast('Host authorized on this device');
    } else openHostAuthModal();
  }
})();
