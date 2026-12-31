// Living 3D Artefact Scenes for "Making Before Knowing" WebXR Live Stage
// Each act adopts a spatial form that embodies its conceptual content while
// staying large, sculptural, and legible on 13-inch desktop browsers (1280x680).

import * as THREE from 'three';

export const SCENE_META = [
  {
    id: 'monolith',
    shortLabel: '01 · STAGE',
    kicker: 'ACT I · SPATIAL CURATION · MAKING BEFORE KNOWING',
    headline: 'Thinking through live spatial prototypes before knowing every layer.',
    body: 'Grab, focus, or compare works directly in space — the active piece frames automatically for 13" screens while editorial context stays sharp.',
    camPos: [0.0, 1.72, 2.38],
    camLook: [0.0, 1.48, -1.65],
    controlLabel: 'FOCUS NEXT',
  },
  {
    id: 'opacity',
    shortLabel: '02 · OPACITY',
    kicker: 'ACT II · FORA DE EIXO LIVE · CAUSAL OPACITY & AGENCY',
    headline: 'When the room answers back — elastic membranes and delayed agency.',
    body: 'Two translucent skins around a crimson core. Switch regimes to feel Fixed Obedience vs. Structured Opacity vs. Non-Contingent drift.',
    camPos: [0.0, 1.62, 2.28],
    camLook: [0.0, 1.44, -1.25],
    controlLabel: 'REGIME',
    regimes: [
      {
        name: 'FIXED REACTIVE',
        tag: 'FIXED',
        color: '#42BEFF',
        headline: 'Direct 1:1 response — "I am controlling a mechanism."',
        body: 'The outer membrane obeys hand and pointer movement immediately with zero memory or resistance.',
      },
      {
        name: 'STRUCTURED OPACITY',
        tag: 'OPACITY',
        color: '#E2D4B7',
        headline: 'Coherent yet unreadable rule — "It seems to have a will of its own."',
        body: 'Waves travel with physical inertia from the outer to the inner skin; during pauses, the space initiates a counter-rhythm recalled from your recent gestures.',
      },
      {
        name: 'NON-CONTINGENT',
        tag: 'DRIFT',
        color: '#D95B74',
        headline: 'Decoupled sequence — "It is disconnected or broken."',
        body: 'Autonomous motion ignores present gestures — isolating how perceived agency depends on coherence without transparency.',
      },
    ],
  },
  {
    id: 'swarm',
    shortLabel: '03 · SWARM',
    kicker: 'ACT III · SWARM LIVE · METAPHORS OF MOVEMENT',
    headline: 'Direct systems through weight, tension, and delay — never raw numbers.',
    body: 'Quest 3 hands bend the kinetic field in real time; every Student 3D beacon becomes a physical attractor or turbulence node inside the swarm.',
    camPos: [0.0, 1.66, 2.18],
    camLook: [0.0, 1.46, -1.35],
    controlLabel: 'METAPHOR',
    metaphors: [
      {
        name: 'DRIFT · WEIGHTLESS',
        tag: 'DRIFT',
        color: '#5EC4F0',
        headline: 'Metaphor: "Like silver dust suspended in slow air."',
        body: 'Low cohesion, broad orbital drift, soft inertia. Hands and student beacons leave gentle luminous wakes.',
      },
      {
        name: 'TENSION · ORBITAL',
        tag: 'TENSION',
        color: '#E2D4B7',
        headline: 'Metaphor: "Held in magnetic tension around an unseen center."',
        body: 'Tight alignment and rapid orbital convergence around hands and student signals.',
      },
      {
        name: 'HESITATION · COUNTER-WAVE',
        tag: 'HESITATE',
        color: '#D95B74',
        headline: 'Metaphor: "Approaches, hesitates, then answers on the off-beat."',
        body: 'Elastic repulsion and delayed recovery — showing how temporal rhythm turns math into presence.',
      },
    ],
  },
  {
    id: 'subtract',
    shortLabel: '04 · SUBTRACT',
    kicker: 'ACT IV · SCULPTING BY SUBTRACTION · REFUSING CLICHÉ',
    headline: 'Statistical gravity pulls AI toward spectacle. Authorship lives in refusal.',
    body: 'Students can flag excess layers ("Too literal" / "Remove?"). Strip away each cliché layer live to reveal the quiet architectural core underneath.',
    camPos: [0.0, 1.64, 2.42],
    camLook: [0.0, 1.44, -1.30],
    controlLabel: 'STRIP LAYER',
    layerDefs: [
      {
        name: 'Neon Hologram Cage',
        critique: 'Cliché #4 · Generic sci-fi wireframe grid — loud tech demo, zero stillness.',
      },
      {
        name: 'Rainbow Spectacle Orbs',
        critique: 'Cliché #3 · Literal rainbow glow spheres — statistical average of "AI art".',
      },
      {
        name: 'Decorative Chrome Spikes',
        critique: 'Cliché #2 · Ornamental symmetry spikes — visual noise hiding weak form.',
      },
      {
        name: 'Over-Explaining Halo',
        critique: 'Cliché #1 · Spinning buzzword rings — telling instead of letting the space speak.',
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// ACT 02: FORA DE EIXO — Dual Translucent Cellular Membranes + Crimson Core
// ---------------------------------------------------------------------------
export function createElasticMembraneScene() {
  const group = new THREE.Group();
  group.position.set(0, 1.62, -1.35);

  const W = 2.75;
  const H = 1.62;
  const SEGS_X = 44;
  const SEGS_Y = 28;

  // Outer translucent silver-cellular membrane
  const outerGeo = new THREE.PlaneGeometry(W, H, SEGS_X, SEGS_Y);
  const outerBase = new Float32Array(outerGeo.attributes.position.array);
  const outerFillMat = new THREE.MeshPhysicalMaterial({
    color: 0x162436,
    emissive: 0x0b1a2a,
    emissiveIntensity: 0.65,
    roughness: 0.28,
    metalness: 0.25,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
  });
  const outerFill = new THREE.Mesh(outerGeo, outerFillMat);
  outerFill.position.z = 0.24;
  outerFill.userData = { isArtefactHitbox: true, artefact: 'membrane' };
  group.add(outerFill);

  const outerWireMat = new THREE.MeshBasicMaterial({
    color: 0x8ad8ff,
    wireframe: true,
    transparent: true,
    opacity: 0.26,
  });
  const outerWire = new THREE.Mesh(outerGeo, outerWireMat);
  outerWire.position.z = 0.245;
  group.add(outerWire);

  // Inner delayed champagne-silver membrane
  const innerGeo = new THREE.PlaneGeometry(W * 0.94, H * 0.92, SEGS_X, SEGS_Y);
  const innerBase = new Float32Array(innerGeo.attributes.position.array);
  const innerFillMat = new THREE.MeshPhysicalMaterial({
    color: 0x261722,
    emissive: 0x2a101d,
    emissiveIntensity: 0.55,
    roughness: 0.35,
    metalness: 0.18,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
  });
  const innerFill = new THREE.Mesh(innerGeo, innerFillMat);
  innerFill.position.z = -0.10;
  group.add(innerFill);

  const innerWireMat = new THREE.MeshBasicMaterial({
    color: 0xe2d4b7,
    wireframe: true,
    transparent: true,
    opacity: 0.20,
  });
  const innerWire = new THREE.Mesh(innerGeo, innerWireMat);
  innerWire.position.z = -0.095;
  group.add(innerWire);

  // Crimson-Bordeaux breathing nucleus visible between the folds (Fora de Eixo 7:52)
  const coreGroup = new THREE.Group();
  coreGroup.position.set(0, 0, -0.34);
  const coreGeo = new THREE.IcosahedronGeometry(0.32, 3);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x9b2442,
    emissive: 0xc9385b,
    emissiveIntensity: 1.05,
    roughness: 0.42,
    metalness: 0.25,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreGroup.add(coreMesh);

  const coreHaloMat = new THREE.MeshBasicMaterial({
    color: 0xe86c88,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
  });
  const coreHalo = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.43, 64), coreHaloMat);
  coreGroup.add(coreHalo);

  // Eclipse silver outer arc framing the installation
  const eclipseMat = new THREE.MeshBasicMaterial({
    color: 0xc8d9ee,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
  });
  const eclipseRing = new THREE.Mesh(new THREE.RingGeometry(1.12, 1.155, 96), eclipseMat);
  eclipseRing.position.z = -0.58;
  group.add(eclipseRing);
  group.add(coreGroup);

  // Subtle vertical framing ribs on left and right
  const ribMat = new THREE.MeshBasicMaterial({ color: 0x5ec4f0, transparent: true, opacity: 0.28 });
  const ribL = new THREE.Mesh(new THREE.BoxGeometry(0.012, H * 1.08, 0.012), ribMat);
  ribL.position.set(-W * 0.52, 0, 0.05);
  const ribR = ribL.clone();
  ribR.position.x = W * 0.52;
  group.add(ribL, ribR);

  // Ripples (triggered by Quest 3 hands OR Student clicks/drags!)
  const ripples = []; // { x, y, bornAt, strength, color }
  const gestureHistory = []; // stores recent hand positions for Structured Opacity delayed recall
  let lastHandX = 0;
  let lastHandY = 0;
  let idleSeconds = 0;
  let phantomTime = 0;

  function addImpulse(worldPoint, strength = 1.0) {
    const local = group.worldToLocal(worldPoint.clone());
    ripples.push({
      x: THREE.MathUtils.clamp(local.x, -W * 0.5, W * 0.5),
      y: THREE.MathUtils.clamp(local.y, -H * 0.5, H * 0.5),
      bornAt: performance.now(),
      strength,
    });
    if (ripples.length > 14) ripples.shift();
  }

  function update(dt, nowSec, { regime = 1, attractors = [] }) {
    const nowMs = performance.now();

    // Color-code subtle visual shift per regime so 13" viewers feel the transition
    if (regime === 0) {
      outerWireMat.color.setHex(0x42beff);
      coreMat.emissive.setHex(0x2d7ab8);
    } else if (regime === 1) {
      outerWireMat.color.setHex(0xe2d4b7);
      coreMat.emissive.setHex(0xc9385b);
    } else {
      outerWireMat.color.setHex(0xd95b74);
      coreMat.emissive.setHex(0x8a2c44);
    }

    // Track primary local attractor (Host hand or Student co-edit pointer)
    let hx = 0;
    let hy = 0;
    let hasInput = false;
    const localAttractors = [];
    for (const a of attractors) {
      const lp = group.worldToLocal(a.pos.clone());
      localAttractors.push({ x: lp.x, y: lp.y, strength: a.strength || 1.0 });
      if (!hasInput) {
        hx = lp.x;
        hy = lp.y;
        hasInput = true;
      }
    }

    if (hasInput) {
      const moved = Math.hypot(hx - lastHandX, hy - lastHandY);
      if (moved > 0.012) {
        idleSeconds = 0;
        gestureHistory.push({ x: hx, y: hy });
        if (gestureHistory.length > 120) gestureHistory.shift();
      } else {
        idleSeconds += dt;
      }
      lastHandX = hx;
      lastHandY = hy;
    } else {
      idleSeconds += dt;
    }

    // In Structured Opacity (regime 1), during pauses the space recalls a recent cadence on its own!
    phantomTime += dt;
    let ghostX = Math.sin(phantomTime * 0.85) * 0.72;
    let ghostY = Math.cos(phantomTime * 0.55) * 0.34;
    if (regime === 1 && gestureHistory.length > 12) {
      const idx = Math.floor((phantomTime * 22) % gestureHistory.length);
      ghostX = -gestureHistory[idx].x * 0.9; // mirrored counter-wave!
      ghostY = gestureHistory[idx].y * 0.85;
    }

    // Prune expired ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      if (nowMs - ripples[i].bornAt > 3600) ripples.splice(i, 1);
    }

    // Deform outer and inner skins
    const oPos = outerGeo.attributes.position.array;
    const iPos = innerGeo.attributes.position.array;

    for (let v = 0; v < oPos.length; v += 3) {
      const bx = outerBase[v];
      const by = outerBase[v + 1];

      let dzOuter = 0;
      let dzInner = 0;

      if (regime === 0) {
        // FIXED REACTIVE: strict, crisp 1:1 geometric indentation under attractors
        dzOuter = Math.sin(bx * 2.2 + nowSec * 0.9) * 0.025;
        for (const a of localAttractors) {
          const d = Math.hypot(bx - a.x, by - a.y);
          dzOuter -= Math.exp(-d * d * 4.2) * 0.34 * a.strength;
        }
        dzInner = dzOuter * 0.72;
      } else if (regime === 1) {
        // STRUCTURED OPACITY: elastic propagation + delayed inner skin + counter-wave on pause
        dzOuter = Math.sin(bx * 2.4 - nowSec * 1.4) * Math.cos(by * 2.1 + nowSec * 0.8) * 0.08;
        dzInner = Math.sin(bx * 2.4 - (nowSec - 0.55) * 1.4) * Math.cos(by * 2.1 + (nowSec - 0.55) * 0.8) * 0.11;

        for (const a of localAttractors) {
          const d = Math.hypot(bx - a.x, by - a.y);
          const wave = Math.sin(d * 6.5 - nowSec * 4.8) * Math.exp(-d * 1.65);
          dzOuter += (-Math.exp(-d * d * 2.6) * 0.28 + wave * 0.11) * a.strength;
          const delayedWave = Math.sin(d * 6.5 - (nowSec - 0.45) * 4.8) * Math.exp(-d * 1.5);
          dzInner += delayedWave * 0.18 * a.strength;
        }

        // Autonomous counter-wave emerging from memory when hands pause
        const autonomy = THREE.MathUtils.clamp((idleSeconds - 0.5) * 0.45, 0.28, 1.0);
        const dg = Math.hypot(bx - ghostX, by - ghostY);
        dzOuter += Math.sin(dg * 5.2 - nowSec * 3.1) * Math.exp(-dg * 1.45) * 0.17 * autonomy;
        dzInner -= Math.exp(-dg * dg * 2.2) * 0.24 * autonomy;
      } else {
        // NON-CONTINGENT: ignores hands completely; rigid mechanical independent oscillation
        dzOuter = Math.sin(bx * 3.4 + nowSec * 2.9) * 0.13 + Math.cos(by * 3.8 - nowSec * 2.1) * 0.07;
        dzInner = Math.cos(bx * 2.8 - nowSec * 3.6) * 0.14;
      }

      // Add live click/ping ripples (in regimes 0 and 1)
      if (regime !== 2) {
        for (const r of ripples) {
          const age = (nowMs - r.bornAt) / 1000;
          const d = Math.hypot(bx - r.x, by - r.y);
          const ringFront = age * 1.65;
          const env = Math.exp(-Math.pow((d - ringFront) * 3.8, 2)) * Math.exp(-age * 0.95);
          dzOuter += Math.sin((d - ringFront) * 14) * env * 0.20 * r.strength;
          const innerFront = Math.max(0, (age - 0.28) * 1.45);
          const envIn = Math.exp(-Math.pow((d - innerFront) * 3.2, 2)) * Math.exp(-age * 0.8);
          dzInner += Math.sin((d - innerFront) * 12) * envIn * 0.22 * r.strength;
        }
      }

      oPos[v + 2] = outerBase[v + 2] + dzOuter;
      iPos[v + 2] = innerBase[v + 2] + dzInner;
    }

    outerGeo.attributes.position.needsUpdate = true;
    innerGeo.attributes.position.needsUpdate = true;
    outerGeo.computeVertexNormals();
    innerGeo.computeVertexNormals();

    // Breathing crimson core
    const pulse = 1.0 + Math.sin(nowSec * (regime === 1 ? 1.85 : 3.2)) * 0.085;
    coreMesh.scale.setScalar(pulse);
    coreMesh.rotation.y += dt * (regime === 1 ? 0.35 : 0.95);
    coreMesh.rotation.x += dt * 0.22;
    coreHalo.scale.setScalar(1.0 + Math.sin(nowSec * 1.85 + 0.8) * 0.06);
    eclipseRing.rotation.z += dt * 0.06;
  }

  return { group, hitboxes: [outerFill], addImpulse, update };
}

// ---------------------------------------------------------------------------
// ACT 03: SWARM LIVE — 260 Kinetic Boids Driven by Movement Metaphors
// ---------------------------------------------------------------------------
export function createSwarmScene() {
  const group = new THREE.Group();
  const CENTER = new THREE.Vector3(0, 1.64, -1.35);

  const COUNT = 260;
  // Sleek tapered kinetic dart geometry
  const shardGeo = new THREE.ConeGeometry(0.015, 0.125, 4);
  shardGeo.rotateX(Math.PI / 2);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x3878a8,
    emissiveIntensity: 0.72,
    roughness: 0.24,
    metalness: 0.65,
  });

  const inst = new THREE.InstancedMesh(shardGeo, shardMat, COUNT);
  inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const pos = [];
  const vel = [];
  const col = new THREE.Color();
  const palette = [0xe8f1fc, 0x5ec4f0, 0xe2d4b7, 0x8ad8ff, 0xd95b74];

  for (let i = 0; i < COUNT; i++) {
    const r = 0.45 + Math.random() * 1.35;
    const th = Math.random() * Math.PI * 2;
    const ph = (Math.random() - 0.5) * 1.35;
    pos.push(new THREE.Vector3(
      CENTER.x + Math.cos(th) * r,
      CENTER.y + ph * 0.72,
      CENTER.z + Math.sin(th) * r * 0.72
    ));
    vel.push(new THREE.Vector3(
      (Math.random() - 0.5) * 0.8,
      (Math.random() - 0.5) * 0.5,
      (Math.random() - 0.5) * 0.8
    ));
    col.setHex(palette[i % palette.length]);
    inst.setColorAt(i, col);
  }
  inst.instanceColor.needsUpdate = true;
  group.add(inst);

  // Invisible interaction sphere/plane so students can click/drag anywhere in the swarm volume
  const hitMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 2.2),
    new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })
  );
  hitMesh.position.copy(CENTER);
  hitMesh.userData = { isArtefactHitbox: true, artefact: 'swarm' };
  group.add(hitMesh);

  // Subtle architectural containment ring
  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.005, 10, 96),
    new THREE.MeshBasicMaterial({ color: 0x5ec4f0, transparent: true, opacity: 0.28 })
  );
  orbitRing.position.copy(CENTER);
  orbitRing.rotation.x = Math.PI * 0.42;
  group.add(orbitRing);

  const dummy = new THREE.Object3D();
  const toCenter = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const toAttr = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);
  const lookTarget = new THREE.Vector3();

  function update(dt, nowSec, { metaphor = 0, attractors = [], beacons = [] }) {
    // Metaphor parameters:
    // 0 = DRIFT (slow silver suspension), 1 = TENSION (tight orbital swirl), 2 = HESITATION (pulsing repulsion/recovery)
    const maxSpeed = metaphor === 0 ? 1.15 : metaphor === 1 ? 2.25 : 1.75;
    const swirlStr = metaphor === 0 ? 0.65 : metaphor === 1 ? 2.10 : Math.sin(nowSec * 1.9) * 1.95;
    const pullStr  = metaphor === 0 ? 0.55 : metaphor === 1 ? 1.85 : (Math.sin(nowSec * 1.35) > -0.15 ? 1.45 : -0.85);
    const damp     = metaphor === 0 ? 0.985 : metaphor === 1 ? 0.972 : 0.962;

    orbitRing.rotation.z += dt * (metaphor === 1 ? 0.42 : 0.14);
    orbitRing.material.color.setHex(metaphor === 0 ? 0x5ec4f0 : metaphor === 1 ? 0xe2d4b7 : 0xd95b74);

    // Combine Host hands + active Student beacons/drag pointers as real kinetic field forces!
    const forces = [];
    for (const a of attractors) {
      forces.push({ pos: a.pos, strength: a.pinch ? 3.8 : 1.9, repel: false });
    }
    for (const b of beacons) {
      forces.push({ pos: b, strength: 2.6, repel: metaphor === 2 });
    }

    for (let i = 0; i < COUNT; i++) {
      const p = pos[i];
      const v = vel[i];

      // Gentle return toward center + tangential swirl
      toCenter.subVectors(CENTER, p);
      const distC = toCenter.length() + 0.001;
      v.addScaledVector(toCenter, (distC > 1.35 ? 1.4 : 0.35) * pullStr * dt);

      tangent.crossVectors(toCenter, upVec).normalize();
      v.addScaledVector(tangent, swirlStr * dt * (0.65 + (i % 5) * 0.12));

      // Subtle vertical undulation
      v.y += Math.sin(nowSec * 1.3 + i * 0.27) * 0.32 * dt;

      // Live Quest 3 hands & Student beacons interact physically with every shard!
      for (const f of forces) {
        toAttr.subVectors(f.pos, p);
        const d = toAttr.length() + 0.08;
        if (d < 1.9) {
          const factor = (f.strength / (d * d + 0.18)) * dt;
          if (f.repel || d < 0.22) {
            v.addScaledVector(toAttr, -factor * 0.9);
          } else {
            v.addScaledVector(toAttr, factor);
            // Add swirl around the beacon/hand
            tangent.crossVectors(toAttr, upVec).normalize();
            v.addScaledVector(tangent, factor * 1.15);
          }
        }
      }

      v.multiplyScalar(damp);
      const sp = v.length();
      if (sp > maxSpeed) v.multiplyScalar(maxSpeed / sp);
      p.addScaledVector(v, dt);

      // Soft floor clamp
      if (p.y < 0.42) { p.y = 0.42; v.y = Math.abs(v.y) * 0.6; }
      if (p.y > 2.75) { p.y = 2.75; v.y = -Math.abs(v.y) * 0.6; }

      dummy.position.copy(p);
      lookTarget.copy(p).add(v);
      dummy.lookAt(lookTarget);
      const sc = 0.85 + Math.min(0.65, sp * 0.32);
      dummy.scale.set(sc, sc, sc * 1.25);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }

    inst.instanceMatrix.needsUpdate = true;
  }

  return { group, hitboxes: [hitMesh], update };
}

// ---------------------------------------------------------------------------
// ACT 04: SCULPTING BY SUBTRACTION — Strip 4 "Statistical Gravity" Clichés
// ---------------------------------------------------------------------------
function makeBuzzwordCanvas() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 1024, 128);
  ctx.fillStyle = 'rgba(255, 68, 170, 0.22)';
  ctx.fillRect(0, 20, 1024, 88);
  ctx.fillStyle = '#FF7AD9';
  ctx.font = '700 42px Consolas, "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText('AI MAGIC  ·  HYPERREAL  ·  8K OCTANE  ·  CYBERPUNK  ·  ', 16, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSubtractionScene() {
  const group = new THREE.Group();
  group.position.set(0, 1.62, -1.32);

  // ---- LAYER 0 (THE ESSENCE — Pure Architectural Monolith & Eclipse Slit) ----
  const essenceGroup = new THREE.Group();
  const monoMat = new THREE.MeshStandardMaterial({
    color: 0x101620,
    roughness: 0.32,
    metalness: 0.45,
  });
  const monoLeft = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.42, 0.24), monoMat);
  monoLeft.position.x = -0.26;
  const monoRight = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.42, 0.24), monoMat);
  monoRight.position.x = 0.26;
  essenceGroup.add(monoLeft, monoRight);

  // Warm champagne architectural light slit inside the monolith
  const slitMat = new THREE.MeshBasicMaterial({ color: 0xf4e8d1 });
  const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 1.34), slitMat);
  slit.position.z = 0.02;
  essenceGroup.add(slit);

  // Serene silver horizon ring behind the monolith
  const sereneRing = new THREE.Mesh(
    new THREE.RingGeometry(0.84, 0.865, 96),
    new THREE.MeshBasicMaterial({ color: 0xe2d4b7, transparent: true, opacity: 0.52, side: THREE.DoubleSide })
  );
  sereneRing.position.z = -0.26;
  essenceGroup.add(sereneRing);
  group.add(essenceGroup);

  const hitboxes = [];
  const layers = [];

  // ---- CLICHÉ LAYER 0 (Index 0, stripped first): Garish Neon Hologram Cage ----
  const l0 = new THREE.Group();
  const cageMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.18, 1),
    new THREE.MeshBasicMaterial({ color: 0x00ffea, wireframe: true, transparent: true, opacity: 0.78 })
  );
  cageMesh.userData = { isArtefactHitbox: true, artefact: 'cliche', layerIdx: 0 };
  l0.add(cageMesh);
  hitboxes.push(cageMesh);
  layers.push(l0);
  group.add(l0);

  // ---- CLICHÉ LAYER 1 (Index 1): Rainbow Spectacle Orbs ----
  const l1 = new THREE.Group();
  const orbColors = [0xff2e93, 0x00f5d4, 0xffe600, 0x8b5cf6, 0xff6b00, 0x00bbff];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 18, 18),
      new THREE.MeshStandardMaterial({
        color: orbColors[i % orbColors.length],
        emissive: orbColors[i % orbColors.length],
        emissiveIntensity: 0.9,
        roughness: 0.15,
      })
    );
    orb.position.set(Math.cos(a) * 0.92, Math.sin(a * 2) * 0.42, Math.sin(a) * 0.76);
    orb.userData = { isArtefactHitbox: true, artefact: 'cliche', layerIdx: 1 };
    l1.add(orb);
    hitboxes.push(orb);
  }
  layers.push(l1);
  group.add(l1);

  // ---- CLICHÉ LAYER 2 (Index 2): Decorative Chrome Spikes ----
  const l2 = new THREE.Group();
  const spikeMat = new THREE.MeshStandardMaterial({
    color: 0xd946ef,
    emissive: 0x6b188a,
    emissiveIntensity: 0.6,
    metalness: 0.85,
    roughness: 0.12,
  });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.56, 5), spikeMat);
    sp.position.set(Math.cos(a) * 0.76, Math.sin(a) * 0.62, 0.18);
    sp.rotation.z = a - Math.PI / 2;
    sp.userData = { isArtefactHitbox: true, artefact: 'cliche', layerIdx: 2 };
    l2.add(sp);
    hitboxes.push(sp);
  }
  layers.push(l2);
  group.add(l2);

  // ---- CLICHÉ LAYER 3 (Index 3): Spinning Buzzword Halo ----
  const l3 = new THREE.Group();
  const buzzTex = makeBuzzwordCanvas();
  const haloCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.78, 0.22, 48, 1, true),
    new THREE.MeshBasicMaterial({ map: buzzTex, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
  );
  haloCyl.userData = { isArtefactHitbox: true, artefact: 'cliche', layerIdx: 3 };
  l3.add(haloCyl);
  hitboxes.push(haloCyl);
  layers.push(l3);
  group.add(l3);

  // Track smooth visual dissolve per layer
  const animScale = [1, 1, 1, 1];

  function update(dt, nowSec, { layerState = [true, true, true, true] }) {
    // Animate remaining cliché layers (intentionally noisy & over-animated!)
    l0.rotation.y += dt * 0.65;
    l0.rotation.x += dt * 0.35;
    l1.rotation.y -= dt * 0.95;
    l2.rotation.z += dt * 0.72;
    l3.rotation.y += dt * 0.55;

    let remaining = 0;
    for (let i = 0; i < 4; i++) {
      const target = layerState[i] ? 1.0 : 0.0;
      if (layerState[i]) remaining++;
      animScale[i] = THREE.MathUtils.lerp(animScale[i], target, 1 - Math.exp(-7 * dt));
      const vis = animScale[i] > 0.02;
      layers[i].visible = vis;
      if (vis) {
        layers[i].scale.setScalar(animScale[i]);
      }
    }

    // The essence becomes calmer, brighter, and monumentally present as clichés disappear!
    const calm = 1 - remaining / 4;
    essenceGroup.rotation.y = Math.sin(nowSec * 0.35) * (0.14 - calm * 0.06);
    sereneRing.material.opacity = 0.22 + calm * 0.65;
    sereneRing.scale.setScalar(0.95 + calm * 0.14);
    slitMat.color.setHex(remaining === 0 ? 0xfff5df : 0xd0c2a8);
  }

  return { group, hitboxes, layers, update };
}
