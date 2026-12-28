import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * Shared single-fetch GLB buffer cache so multiple 3D canvases
 * (Hero Athlete + TV Muscle Activation Turntable) never download the GLB twice.
 */
const glbBufferCache = new Map();
function loadSharedGlb(url) {
  if (!glbBufferCache.has(url)) {
    glbBufferCache.set(
      url,
      fetch(url).then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} loading ${url}`);
        return res.arrayBuffer();
      })
    );
  }
  return glbBufferCache.get(url).then(
    (buf) =>
      new Promise((resolve, reject) => {
        const loader = new GLTFLoader();
        loader.parse(buf.slice(0), '', resolve, reject);
      })
  );
}

/**
 * Anatomical muscle region classifier using exact rest-pose coordinates (meters)
 * and dominant Mixamo skeleton joint of chronofit-athlete.glb.
 * Returns one of: 'quads' | 'glutes' | 'hamstrings' | 'adductors' | 'calves' | 'abs' | 'lowerBack' | 'shoulders' | 'inactive'
 */
function classifyMuscle(rawBoneName, x, y, z) {
  // Three.js GLTFLoader strips ':' from node names ('mixamorig:LeftUpLeg' -> 'mixamorigLeftUpLeg')
  const boneName = (rawBoneName || '').replace(/^mixamorig:?/i, '');
  const ax = Math.abs(x);

  // Thighs & upper hip/glute zone
  if (boneName === 'LeftUpLeg' || boneName === 'RightUpLeg') {
    if (y > 0.85 && z < -0.005) return 'glutes';
    if (ax < 0.072 && y > 0.62 && y < 0.94) return 'adductors';
    if (z > 0.000 && y >= 0.52) return 'quads';
    if (y >= 0.52) return 'hamstrings';
    return 'calves';
  }

  // Pelvis & Glutes / Core / Lower Back
  if (boneName === 'Hips') {
    if (y < 1.06 && z < -0.008) return 'glutes';
    if (y >= 1.06 && z < -0.012) return 'lowerBack';
    if (y >= 0.98 && z > 0.012) return 'abs';
    if (y < 0.98 && z > 0.010 && ax > 0.045) return 'quads';
    return 'inactive';
  }

  // Lower & Mid Torso (Abs front, Erectors / Lower Back rear — stop cleanly at y < 1.24 below ribcage/chest!)
  if (boneName === 'Spine' || boneName === 'Spine1') {
    if (z > 0.012 && y < 1.24) return 'abs';
    if (z < -0.012 && y < 1.24) return 'lowerBack';
    return 'inactive';
  }

  // Lower Legs (Calves / Shins)
  if (boneName === 'LeftLeg' || boneName === 'RightLeg') {
    if (y >= 0.11 && y <= 0.56) return 'calves';
    return 'inactive';
  }

  // Shoulders / Deltoids (active stabilizer in Running arm swing)
  if (
    boneName === 'LeftShoulder' ||
    boneName === 'RightShoulder' ||
    ((boneName === 'LeftArm' || boneName === 'RightArm') && ax < 0.25)
  ) {
    return 'shoulders';
  }

  return 'inactive';
}

// Biomechanical muscle activation maps matching ChronoFit HumanBodyView
// Roles: 3 = Primary (주동근), 2 = Synergist (협응근), 1 = Stabilizer (안정근), 0 = Inactive
const EXERCISE_MUSCLES = {
  squat: {
    quads: 3,
    glutes: 3,
    hamstrings: 2,
    adductors: 2,
    lowerBack: 2,
    abs: 1,
    calves: 1,
    shoulders: 0,
    inactive: 0,
  },
  run: {
    quads: 3,
    hamstrings: 3,
    calves: 3,
    glutes: 2,
    adductors: 2,
    abs: 1,
    lowerBack: 1,
    shoulders: 1,
    inactive: 0,
  },
};

// Thermal palettes: Solid Core, Wireframe Edge, Plexus Node
function makePalettes(isWidget) {
  return {
    work: {
      // 0: Inactive dark slate-sapphire, 1: Cerulean Cyan, 2: Solar Amber, 3: Ruby Crimson
      core: [
        new THREE.Color(isWidget ? 0x0b1426 : 0x11203a),
        new THREE.Color(0x0ea5e9),
        new THREE.Color(0xff8c1a),
        new THREE.Color(0xff2452),
      ],
      wire: [
        new THREE.Color(isWidget ? 0x263c5e : 0x3b82b6),
        new THREE.Color(0x5ee0ff),
        new THREE.Color(0xffb44c),
        new THREE.Color(0xff5c7e),
      ],
      node: [
        new THREE.Color(isWidget ? 0x3b5678 : 0x93c5fd),
        new THREE.Color(0xa5f3fc),
        new THREE.Color(0xfed7aa),
        new THREE.Color(0xffa3b8),
      ],
    },
    rest: {
      // Thermal recovery cooling: Indigo / Sky / Emerald (matching app HumanBodyView REST state)
      core: [
        new THREE.Color(isWidget ? 0x0a1322 : 0x0f1e36),
        new THREE.Color(0x10b981),
        new THREE.Color(0x3b82f6),
        new THREE.Color(0x6366f1),
      ],
      wire: [
        new THREE.Color(isWidget ? 0x243b55 : 0x34d399),
        new THREE.Color(0x6ee7b7),
        new THREE.Color(0x93c5fd),
        new THREE.Color(0xa5b4fc),
      ],
      node: [
        new THREE.Color(isWidget ? 0x3e5c7a : 0xa7f3d0),
        new THREE.Color(0x6ee7b7),
        new THREE.Color(0x93c5fd),
        new THREE.Color(0xc7d2fe),
      ],
    },
  };
}

/**
 * ChronoFit 3D Low-Poly Wireframe + Plexus + Muscle Activation Heatmap Renderer
 * Options:
 *   mode: 'hero' | 'muscle-widget'
 *   modelUrl: './assets/chronofit-athlete.glb'
 *   autoOrbit: boolean (default true for muscle-widget, false for hero)
 */
export function mountChronoAthlete3D(container, options = {}) {
  const modelUrl = options.modelUrl || 'assets/chronofit-athlete.glb';
  const mode = options.mode || 'hero';
  const isWidget = mode === 'muscle-widget';
  const autoOrbit = typeof options.autoOrbit === 'boolean' ? options.autoOrbit : isWidget;
  const palettes = makePalettes(isWidget);
  let disposed = false;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: Boolean(options.preserveDrawingBuffer),
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = isWidget ? 1.24 : 1.16;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.cursor = 'grab';
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(isWidget ? 34 : 34, 1, 0.1, 30);
  if (isWidget) {
    camera.position.set(0, 0.92, 2.52);
    camera.lookAt(0, 0.74, 0);
  } else {
    camera.position.set(0, 1.04, 3.35);
    camera.lookAt(0, 0.90, 0);
  }

  // Strong balanced 360° lighting so active thermal muscle facets stay vivid from front, side, and back!
  const hemi = new THREE.HemisphereLight(0xffffff, 0x94a3b8, isWidget ? 2.1 : 1.75);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffffff, isWidget ? 1.55 : 1.45);
  keyLight.position.set(2.4, 3.5, 2.8);
  scene.add(keyLight);

  const rimCyan = new THREE.DirectionalLight(0xe0f2fe, isWidget ? 1.25 : 1.35);
  rimCyan.position.set(-2.6, 2.2, -2.0);
  scene.add(rimCyan);

  const fillFront = new THREE.DirectionalLight(0xf1f5f9, isWidget ? 0.95 : 0.75);
  fillFront.position.set(-1.5, 1.2, 2.6);
  scene.add(fillFront);

  const athletePivot = new THREE.Group();
  scene.add(athletePivot);

  // Holographic Ground Rings
  const groundGroup = new THREE.Group();
  scene.add(groundGroup);

  const outerRingMat = new THREE.MeshBasicMaterial({
    color: isWidget ? 0xff3358 : 0x22d3ee,
    transparent: true,
    opacity: isWidget ? 0.30 : 0.34,
    side: THREE.DoubleSide,
  });
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(isWidget ? 0.56 : 0.68, isWidget ? 0.59 : 0.715, 64),
    outerRingMat
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.005;
  groundGroup.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(isWidget ? 0.34 : 0.42, isWidget ? 0.36 : 0.44, 48),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.006;
  groundGroup.add(innerRing);

  const floorDisc = new THREE.Mesh(
    new THREE.CircleGeometry(isWidget ? 0.56 : 0.68, 48),
    new THREE.MeshBasicMaterial({ color: 0x071427, transparent: true, opacity: 0.62, side: THREE.DoubleSide })
  );
  floorDisc.rotation.x = -Math.PI / 2;
  floorDisc.position.y = 0.002;
  groundGroup.add(floorDisc);

  // Kinetic Running Speed Streaks (hero mode only)
  const streakGroup = new THREE.Group();
  scene.add(streakGroup);
  const streaks = [];
  if (!isWidget) {
    const streakMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.40 });
    const streakSpecs = [
      { y: 1.52, z: -0.35, len: 0.42, spd: 2.8, x0: -0.95 },
      { y: 1.24, z: 0.22, len: 0.56, spd: 3.3, x0: -0.40 },
      { y: 0.88, z: -0.25, len: 0.48, spd: 3.1, x0: -1.10 },
      { y: 0.52, z: 0.18, len: 0.36, spd: 2.6, x0: -0.65 },
      { y: 0.24, z: -0.10, len: 0.52, spd: 3.5, x0: -0.90 },
    ];
    for (const sp of streakSpecs) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(sp.len, 0.011), streakMat);
      line.position.set(sp.x0, sp.y, sp.z);
      streakGroup.add(line);
      streaks.push({ mesh: line, ...sp });
    }
  }
  streakGroup.visible = false;

  function makeNodeSpriteTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    g.addColorStop(0.38, 'rgba(255, 255, 255, 0.92)');
    g.addColorStop(0.68, 'rgba(255, 255, 255, 0.35)');
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Vertex-colored flat Lambert material so inactive dark obsidian stays deep while active Crimson/Amber/Cyan muscles pop!
  const bodyCoreMat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  const wireMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    wireframe: true,
    transparent: true,
    opacity: isWidget ? 0.65 : 0.76,
    depthWrite: false,
  });

  const nodeMat = new THREE.PointsMaterial({
    vertexColors: true,
    size: isWidget ? 0.036 : 0.044,
    map: makeNodeSpriteTexture(),
    transparent: true,
    opacity: isWidget ? 0.88 : 0.94,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  let watchFaceMat = null;
  let watchGlowMat = null;

  function buildWristWatch3D() {
    const g = new THREE.Group();
    const strap = new THREE.Mesh(
      new THREE.CylinderGeometry(4.7, 4.7, 4.4, 16),
      new THREE.MeshStandardMaterial({ color: 0x050914, roughness: 0.55, metalness: 0.35 })
    );
    strap.rotation.z = Math.PI / 2;
    g.add(strap);

    const bezel = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.5, 2.2, 20),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.85 })
    );
    bezel.position.set(0, 4.8, 0.4);
    g.add(bezel);

    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.3, 1.1),
      new THREE.MeshBasicMaterial({ color: 0xfb923c })
    );
    crown.position.set(0, 4.9, 4.6);
    g.add(crown);

    watchFaceMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
    const face = new THREE.Mesh(new THREE.CircleGeometry(3.3, 20), watchFaceMat);
    face.rotation.x = -Math.PI / 2;
    face.position.set(0, 5.95, 0.4);
    g.add(face);

    watchGlowMat = new THREE.MeshBasicMaterial({
      color: 0xfb7185,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const glowRing = new THREE.Mesh(new THREE.RingGeometry(3.3, 5.2, 24), watchGlowMat);
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.set(0, 5.98, 0.4);
    g.add(glowRing);

    return g;
  }

  let mixer = null;
  const actions = {};
  let activeAction = null;
  let activeClipName = '';
  let meshRecords = []; // { mesh, wireMesh, regions[], coreColorAttr, wireColorAttr }
  let plexusPoints = null;
  let plexusSamplePlan = []; // { mesh, idx, region }
  let plexusPosAttr = null;
  let plexusColAttr = null;
  const tmpVec = new THREE.Vector3();
  const tmpCol = new THREE.Color();

  const ctrl = {
    exercise: options.initialExercise || 'squat',
    isRest: Boolean(options.initialRest),
    playing: options.initialPlaying !== false,
    speed: 1,
    bpm: 158,
    targetYaw: typeof options.initialYaw === 'number' ? options.initialYaw : (isWidget ? 2.38 : 0.96),
    currentYaw: typeof options.initialYaw === 'number' ? options.initialYaw : (isWidget ? 2.38 : 0.96),
    userYawOffset: 0,
    orbitAngle: typeof options.initialYaw === 'number' ? options.initialYaw : 2.38,
    coolFactor: options.initialRest ? 1 : 0, // smooth 0 (WORK hot) -> 1 (REST cool)
    ready: false,
  };

  let dragging = false;
  let lastX = 0;
  renderer.domElement.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    renderer.domElement.style.cursor = 'grabbing';
    renderer.domElement.setPointerCapture?.(e.pointerId);
  });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    if (autoOrbit) {
      ctrl.orbitAngle += dx * 0.014;
    } else {
      ctrl.userYawOffset = Math.max(-2.6, Math.min(2.6, ctrl.userYawOffset + dx * 0.012));
    }
  });
  window.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    renderer.domElement.style.cursor = 'grab';
  });

  function desiredClip() {
    if (ctrl.exercise === 'run') return ctrl.isRest ? 'walk' : 'run';
    return ctrl.isRest ? 'idle' : 'squat';
  }

  function desiredBaseYaw() {
    if (typeof options.initialYaw === 'number' && options.staticQa) return options.initialYaw;
    return ctrl.exercise === 'run' ? 1.24 : 0.96;
  }

  function repaintMuscleColors(coolT, pulseBoost = 0) {
    const map = EXERCISE_MUSCLES[ctrl.exercise] || EXERCISE_MUSCLES.squat;
    const hot = palettes.work;
    const cold = palettes.rest;

    for (const rec of meshRecords) {
      const coreArr = rec.coreColorAttr.array;
      const wireArr = rec.wireColorAttr.array;
      const regs = rec.regions;
      for (let i = 0; i < regs.length; i++) {
        const role = map[regs[i]] || 0;
        const o = i * 3;
        // Core facet color
        tmpCol.copy(hot.core[role]).lerp(cold.core[role], coolT);
        if (role >= 2 && pulseBoost > 0 && coolT < 0.5) {
          tmpCol.offsetHSL(0, 0, pulseBoost * (role === 3 ? 0.07 : 0.04));
        }
        coreArr[o] = tmpCol.r;
        coreArr[o + 1] = tmpCol.g;
        coreArr[o + 2] = tmpCol.b;

        // Wireframe color
        tmpCol.copy(hot.wire[role]).lerp(cold.wire[role], coolT);
        wireArr[o] = tmpCol.r;
        wireArr[o + 1] = tmpCol.g;
        wireArr[o + 2] = tmpCol.b;
      }
      rec.coreColorAttr.needsUpdate = true;
      rec.wireColorAttr.needsUpdate = true;
    }

    if (plexusColAttr && plexusSamplePlan.length) {
      const pArr = plexusColAttr.array;
      for (let k = 0; k < plexusSamplePlan.length; k++) {
        const role = map[plexusSamplePlan[k].region] || 0;
        tmpCol.copy(hot.node[role]).lerp(cold.node[role], coolT);
        const o = k * 3;
        pArr[o] = tmpCol.r;
        pArr[o + 1] = tmpCol.g;
        pArr[o + 2] = tmpCol.b;
      }
      plexusColAttr.needsUpdate = true;
    }

    // Keep rim light cool-neutral so inactive head/upper-back/arms NEVER pick up false pink tint!
    const ringHex = ctrl.isRest ? 0x34d399 : (isWidget ? 0xff3358 : 0x22d3ee);
    outerRingMat.color.setHex(ringHex);
    rimCyan.color.setHex(ctrl.isRest ? 0x60a5fa : (isWidget ? 0x93c5fd : 0x7dd3fc));
    if (watchFaceMat) watchFaceMat.color.setHex(ctrl.isRest ? 0x6ee7b7 : 0x67e8f9);
    if (watchGlowMat) watchGlowMat.color.setHex(ctrl.isRest ? 0x34d399 : 0xfb7185);
  }

  function applyClip(immediate = false) {
    if (!ctrl.ready) return;
    const nextName = desiredClip();
    ctrl.targetYaw = desiredBaseYaw();
    streakGroup.visible = !isWidget && ctrl.exercise === 'run' && !ctrl.isRest;

    if (nextName === activeClipName) return;
    const nextAction = actions[nextName];
    if (!nextAction) return;

    nextAction.reset();
    nextAction.setEffectiveWeight(1);
    nextAction.play();
    if (activeAction && !immediate) {
      activeAction.crossFadeTo(nextAction, 0.35, true);
    } else if (activeAction) {
      activeAction.stop();
    }
    activeAction = nextAction;
    activeClipName = nextName;
  }

  function resize() {
    if (disposed) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w < 40 || h < 40) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container);

  loadSharedGlb(modelUrl)
    .then((gltf) => {
      if (disposed) return;
      const model = gltf.scene;
      athletePivot.add(model);

      const origSkinned = [];
      model.traverse((obj) => {
        if (obj.isSkinnedMesh) origSkinned.push(obj);
      });

      meshRecords = [];
      plexusSamplePlan = [];

      origSkinned.forEach((mesh) => {
        // Clone geometries independently so core & wire hold dedicated vertex color attributes
        const coreGeo = mesh.geometry.clone();
        const wireGeo = mesh.geometry.clone();
        mesh.geometry = coreGeo;
        mesh.material = bodyCoreMat;
        mesh.frustumCulled = false;

        const posAttr = coreGeo.attributes.position;
        const jntAttr = coreGeo.attributes.skinIndex;
        const wgtAttr = coreGeo.attributes.skinWeight;
        const bones = mesh.skeleton.bones;
        const vCount = posAttr.count;
        const regions = new Array(vCount);

        for (let i = 0; i < vCount; i++) {
          // Use getX/Y/Z/W so InterleavedBufferAttribute (byteStride > 0) reads exact per-vertex data!
          const w0 = wgtAttr.getX(i), w1 = wgtAttr.getY(i), w2 = wgtAttr.getZ(i), w3 = wgtAttr.getW(i);
          let bestIdx = jntAttr.getX(i), bestW = w0;
          if (w1 > bestW) { bestW = w1; bestIdx = jntAttr.getY(i); }
          if (w2 > bestW) { bestW = w2; bestIdx = jntAttr.getZ(i); }
          if (w3 > bestW) { bestW = w3; bestIdx = jntAttr.getW(i); }
          const bName = bones[bestIdx]?.name || '';
          regions[i] = classifyMuscle(bName, posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
        }

        const coreColorAttr = new THREE.BufferAttribute(new Float32Array(vCount * 3), 3);
        const wireColorAttr = new THREE.BufferAttribute(new Float32Array(vCount * 3), 3);
        coreGeo.setAttribute('color', coreColorAttr);
        wireGeo.setAttribute('color', wireColorAttr);

        const wireTwin = new THREE.SkinnedMesh(wireGeo, wireMat);
        wireTwin.skeleton = mesh.skeleton;
        wireTwin.bindMatrix.copy(mesh.bindMatrix);
        wireTwin.bindMatrixInverse.copy(mesh.bindMatrixInverse);
        wireTwin.frustumCulled = false;
        mesh.parent.add(wireTwin);

        meshRecords.push({ mesh, wireMesh: wireTwin, regions, coreColorAttr, wireColorAttr });

        const isJoints = mesh.name === 'Mesh';
        const stride = isJoints ? 3 : 2;
        for (let i = 0; i < vCount; i += stride) {
          plexusSamplePlan.push({ mesh, idx: i, region: regions[i] });
        }
      });

      const ptsGeo = new THREE.BufferGeometry();
      plexusPosAttr = new THREE.BufferAttribute(new Float32Array(plexusSamplePlan.length * 3), 3);
      plexusPosAttr.setUsage(THREE.DynamicDrawUsage);
      plexusColAttr = new THREE.BufferAttribute(new Float32Array(plexusSamplePlan.length * 3), 3);
      ptsGeo.setAttribute('position', plexusPosAttr);
      ptsGeo.setAttribute('color', plexusColAttr);
      plexusPoints = new THREE.Points(ptsGeo, nodeMat);
      plexusPoints.frustumCulled = false;
      scene.add(plexusPoints);

      // Attach 3D Smartwatch in Hero mode (match both sanitized & unsanitized Mixamo bone names!)
      if (!isWidget) {
        const leftForeArm =
          model.getObjectByName('mixamorigLeftForeArm') ||
          model.getObjectByName('mixamorig:LeftForeArm');
        if (leftForeArm) {
          const watch3d = buildWristWatch3D();
          watch3d.position.set(24.5, 0, 0);
          leftForeArm.add(watch3d);
        }
      }

      mixer = new THREE.AnimationMixer(model);
      for (const clip of gltf.animations) {
        actions[clip.name] = mixer.clipAction(clip);
      }

      ctrl.ready = true;
      ctrl.currentYaw = autoOrbit ? ctrl.orbitAngle : desiredBaseYaw();
      athletePivot.rotation.y = ctrl.currentYaw;
      ctrl.coolFactor = ctrl.isRest ? 1 : 0;
      repaintMuscleColors(ctrl.coolFactor, 0);
      applyClip(true);
      resize();

      if (typeof options.onReady === 'function') options.onReady();
    })
    .catch((err) => {
      console.error('[ChronoFit3D] Failed to load athlete GLB:', err);
    });

  function updatePlexusNodes() {
    if (!plexusPosAttr || !plexusSamplePlan.length) return;
    const arr = plexusPosAttr.array;
    for (let k = 0; k < plexusSamplePlan.length; k++) {
      const item = plexusSamplePlan[k];
      item.mesh.getVertexPosition(item.idx, tmpVec);
      tmpVec.applyMatrix4(item.mesh.matrixWorld);
      const o = k * 3;
      arr[o] = tmpVec.x;
      arr[o + 1] = tmpVec.y;
      arr[o + 2] = tmpVec.z;
    }
    plexusPosAttr.needsUpdate = true;
  }

  let lastTs = performance.now();
  let rafId = 0;
  let lastPaintCool = -1;
  let lastPaintEx = '';

  function animate(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);

    // Zero GPU cost when container is hidden (e.g., muscle widget on Phone/Flip)
    if (container.offsetParent === null || container.clientWidth < 40) {
      lastTs = now;
      return;
    }

    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    if (ctrl.ready && mixer) {
      const visualScale = ctrl.playing ? (ctrl.speed > 1 ? 2.15 : (ctrl.exercise === 'run' && !ctrl.isRest ? 1.15 : 1.0)) : 0;
      mixer.timeScale = visualScale;
      if (visualScale > 0) mixer.update(dt);

      if (autoOrbit) {
        if (!dragging && ctrl.playing) {
          // Smooth 360° slow turntable so front (quads/abs), side, and back (glutes/hamstrings/erectors) all show naturally!
          ctrl.orbitAngle += dt * 0.58;
        }
        athletePivot.rotation.y = ctrl.orbitAngle;
      } else {
        if (!dragging) ctrl.userYawOffset *= Math.pow(0.25, dt);
        const goalYaw = ctrl.targetYaw + ctrl.userYawOffset;
        ctrl.currentYaw += (goalYaw - ctrl.currentYaw) * Math.min(1, dt * 6.5);
        athletePivot.rotation.y = ctrl.currentYaw;
      }

      // Smooth thermal cooling transition + subtle active contraction glow pulse
      const goalCool = ctrl.isRest ? 1 : 0;
      ctrl.coolFactor += (goalCool - ctrl.coolFactor) * Math.min(1, dt * 4.5);
      const pulse = !ctrl.isRest && ctrl.playing ? 0.5 + 0.5 * Math.sin((now / 1000) * 3.0) : 0;
      if (
        Math.abs(ctrl.coolFactor - lastPaintCool) > 0.008 ||
        ctrl.exercise !== lastPaintEx ||
        (!ctrl.isRest && ctrl.playing)
      ) {
        lastPaintCool = ctrl.coolFactor;
        lastPaintEx = ctrl.exercise;
        repaintMuscleColors(ctrl.coolFactor, pulse);
      }

      if (watchGlowMat) {
        const beatFreq = (ctrl.bpm / 60) * Math.PI * 2;
        const p = 0.5 + 0.5 * Math.sin((now / 1000) * beatFreq);
        watchGlowMat.opacity = 0.34 + p * 0.52;
      }

      if (streakGroup.visible && visualScale > 0) {
        for (const st of streaks) {
          st.mesh.position.x -= st.spd * dt * visualScale;
          if (st.mesh.position.x < -1.45) st.mesh.position.x = 1.15;
        }
      }

      athletePivot.updateMatrixWorld(true);
      updatePlexusNodes();
    }

    renderer.render(scene, camera);
  }

  const api = {
    setState({ exercise, isRest, playing, speed, bpm }) {
      let exChanged = false;
      if (exercise && exercise !== ctrl.exercise) {
        ctrl.exercise = exercise;
        exChanged = true;
      }
      if (typeof isRest === 'boolean') ctrl.isRest = isRest;
      if (typeof playing === 'boolean') ctrl.playing = playing;
      if (typeof speed === 'number') ctrl.speed = speed;
      if (typeof bpm === 'number') ctrl.bpm = bpm;
      if (exChanged && ctrl.ready) repaintMuscleColors(ctrl.isRest ? 1 : 0, 0);
      applyClip(false);
    },
    seek(clipName, sec, yawOverride) {
      if (!ctrl.ready || !actions[clipName] || !mixer) return;
      if (activeAction) activeAction.stop();
      activeAction = actions[clipName];
      activeClipName = clipName;
      activeAction.reset();
      activeAction.setEffectiveWeight(1);
      activeAction.play();
      mixer.timeScale = 1;
      mixer.setTime(sec);
      if (typeof yawOverride === 'number') {
        ctrl.orbitAngle = yawOverride;
        ctrl.currentYaw = yawOverride;
        athletePivot.rotation.y = yawOverride;
      }
      ctrl.coolFactor = ctrl.isRest ? 1 : 0;
      repaintMuscleColors(ctrl.coolFactor, 0.8);
      athletePivot.updateMatrixWorld(true);
      updatePlexusNodes();
      resize();
      renderer.render(scene, camera);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      renderer.dispose();
    },
  };

  if (!options.staticQa) {
    rafId = requestAnimationFrame(animate);
  }
  return api;
}
