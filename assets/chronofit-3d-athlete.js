import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * ChronoFit 3D Low-Poly Wireframe + Plexus Athlete Renderer
 * - Loads compact skinned low-poly GLB (squat / idle / run / walk)
 * - Renders 3 synchronized layers:
 *   1) Two-tone flat-shaded Obsidian/Sapphire low-poly core
 *   2) Luminous cyan/emerald triangulated wireframe shell
 *   3) Vertex-locked glowing Plexus node points at mesh intersections
 * - Mounts a 3D glowing smartwatch directly on mixamorig:LeftForeArm
 * - Supports live sync with workout exercise, work/rest phase, play/pause, speed, and HR pulse
 */
export function mountChronoAthlete3D(container, options = {}) {
  const modelUrl = options.modelUrl || 'assets/chronofit-athlete.glb';
  let disposed = false;

  // Renderer
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: Boolean(options.preserveDrawingBuffer),
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.cursor = 'grab';
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  // Scene & Camera
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
  camera.position.set(0, 1.04, 3.35);
  camera.lookAt(0, 0.90, 0);

  // Studio Three-Point Rim Lighting (Obsidian + Electric Cyan + Soft Indigo)
  const hemi = new THREE.HemisphereLight(0x93c5fd, 0x050914, 1.15);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xe0f2fe, 2.1);
  keyLight.position.set(2.4, 3.6, 2.8);
  scene.add(keyLight);

  const rimCyan = new THREE.DirectionalLight(0x22d3ee, 2.4);
  rimCyan.position.set(-2.6, 2.2, -1.8);
  scene.add(rimCyan);

  const rimIndigo = new THREE.DirectionalLight(0x818cf8, 1.2);
  rimIndigo.position.set(1.8, 0.8, -2.5);
  scene.add(rimIndigo);

  // Root Pivot (for camera framing & subtle user drag-orbit)
  const athletePivot = new THREE.Group();
  scene.add(athletePivot);

  // Holographic Ground Platform Rings
  const groundGroup = new THREE.Group();
  scene.add(groundGroup);

  const outerRingMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
  });
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.715, 64), outerRingMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.005;
  groundGroup.add(outerRing);

  const innerRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
  });
  const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.44, 48), innerRingMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.006;
  groundGroup.add(innerRing);

  const discMat = new THREE.MeshBasicMaterial({
    color: 0x071427,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });
  const floorDisc = new THREE.Mesh(new THREE.CircleGeometry(0.68, 48), discMat);
  floorDisc.rotation.x = -Math.PI / 2;
  floorDisc.position.y = 0.002;
  groundGroup.add(floorDisc);

  // Kinetic Running Speed Streaks (visible only during Running, inspired by Plexus runner)
  const streakGroup = new THREE.Group();
  scene.add(streakGroup);
  const streaks = [];
  const streakMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
  });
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
  streakGroup.visible = false;

  // Crisp glowing circular sprite texture for Plexus Vertex Nodes
  function makeNodeSpriteTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    g.addColorStop(0.32, 'rgba(186, 230, 253, 0.96)');
    g.addColorStop(0.62, 'rgba(34, 211, 238, 0.42)');
    g.addColorStop(1.0, 'rgba(34, 211, 238, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Materials referenced dynamically on WORK/REST theme changes
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const wireMatJoints = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    wireframe: true,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const nodeMat = new THREE.PointsMaterial({
    color: 0xe0f2fe,
    size: 0.044,
    map: makeNodeSpriteTexture(),
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  let watchFaceMat = null;
  let watchGlowMat = null;

  // Build 3D Smartwatch (in Xbot local cm coordinates, Armature scale = 0.01)
  // High-contrast obsidian strap + bright luminous cyan-white face + signature orange crown matching top hero watch!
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

    // Signature orange Ultra crown matching the top smartwatch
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

  // Runtime state
  let mixer = null;
  const actions = {};
  let activeAction = null;
  let activeClipName = '';
  let skinnedRefs = [];
  let plexusPoints = null;
  let plexusSamplePlan = []; // [{ mesh, vertIdx }]
  let plexusPosAttr = null;
  const tmpVec = new THREE.Vector3();

  const ctrl = {
    exercise: options.initialExercise || 'squat', // 'squat' | 'run'
    isRest: Boolean(options.initialRest),
    playing: options.initialPlaying !== false,
    speed: 1,
    bpm: 158,
    targetYaw: 0.64,
    currentYaw: 0.64,
    userYawOffset: 0,
    ready: false,
  };

  // Drag-to-orbit horizontal rotation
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
    ctrl.userYawOffset = Math.max(-1.6, Math.min(1.6, ctrl.userYawOffset + dx * 0.012));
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
    // Squat: dynamic side-3/4 angle so parallel thigh depth, flat back, and extended arms with smartwatch read unmistakably
    // Run: bold side-3/4 stride profile running rightward toward the Phone/Flip
    return ctrl.exercise === 'run' ? 1.24 : 0.96;
  }

  function applyClip(immediate = false) {
    if (!ctrl.ready) return;
    const nextName = desiredClip();
    ctrl.targetYaw = desiredBaseYaw();
    streakGroup.visible = ctrl.exercise === 'run' && !ctrl.isRest;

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

  function applyThemeColors() {
    const workColor = 0x38bdf8;
    const restColor = 0x34d399;
    const col = ctrl.isRest ? restColor : workColor;
    wireMat.color.setHex(col);
    wireMat.opacity = ctrl.isRest ? 0.54 : 0.72;
    wireMatJoints.color.setHex(ctrl.isRest ? 0x10b981 : 0x0ea5e9);
    nodeMat.color.setHex(ctrl.isRest ? 0xa7f3d0 : 0xe0f2fe);
    outerRingMat.color.setHex(col);
    rimCyan.color.setHex(col);
    if (watchFaceMat) watchFaceMat.color.setHex(ctrl.isRest ? 0x6ee7b7 : 0x67e8f9);
    if (watchGlowMat) watchGlowMat.color.setHex(ctrl.isRest ? 0x34d399 : 0xfb7185);
  }

  function resize() {
    if (disposed) return;
    const w = Math.max(160, container.clientWidth || 260);
    const h = Math.max(200, container.clientHeight || 340);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container);

  // Load GLB
  const loader = new GLTFLoader();
  loader.load(
    modelUrl,
    (gltf) => {
      if (disposed) return;
      const model = gltf.scene;
      athletePivot.add(model);

      // Style the 2 original skinned meshes & create matching wireframe clones
      const origSkinned = [];
      model.traverse((obj) => {
        if (obj.isSkinnedMesh) origSkinned.push(obj);
      });

      const limbBodyMat = new THREE.MeshStandardMaterial({
        color: 0x1e3a5f,
        emissive: 0x072642,
        emissiveIntensity: 0.75,
        roughness: 0.44,
        metalness: 0.34,
        flatShading: true,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      });

      const suitJointMat = new THREE.MeshStandardMaterial({
        color: 0x0c172c,
        emissive: 0x041226,
        emissiveIntensity: 0.55,
        roughness: 0.58,
        metalness: 0.42,
        flatShading: true,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      });

      skinnedRefs = [];
      plexusSamplePlan = [];

      origSkinned.forEach((mesh) => {
        const isJoints = (mesh.material?.name || '').includes('Joints') || mesh.name === 'Mesh';
        mesh.material = isJoints ? suitJointMat : limbBodyMat;
        mesh.frustumCulled = false;

        // Wireframe twin sharing exact skeleton & bindMatrix!
        const wireTwin = new THREE.SkinnedMesh(mesh.geometry, isJoints ? wireMatJoints : wireMat);
        wireTwin.skeleton = mesh.skeleton;
        wireTwin.bindMatrix.copy(mesh.bindMatrix);
        wireTwin.bindMatrixInverse.copy(mesh.bindMatrixInverse);
        wireTwin.frustumCulled = false;
        mesh.parent.add(wireTwin);

        skinnedRefs.push(mesh);

        // Select evenly distributed vertices for glowing Plexus Nodes
        const count = mesh.geometry.attributes.position.count;
        const stride = isJoints ? 3 : 2; // denser nodes on sculpted outer limbs & torso!
        for (let i = 0; i < count; i += stride) {
          plexusSamplePlan.push({ mesh, idx: i });
        }
      });

      // Create Plexus Points object in world space (updated from skinned vertex transforms each frame)
      const ptsGeo = new THREE.BufferGeometry();
      const posArr = new Float32Array(plexusSamplePlan.length * 3);
      plexusPosAttr = new THREE.BufferAttribute(posArr, 3);
      plexusPosAttr.setUsage(THREE.DynamicDrawUsage);
      ptsGeo.setAttribute('position', plexusPosAttr);
      plexusPoints = new THREE.Points(ptsGeo, nodeMat);
      plexusPoints.frustumCulled = false;
      scene.add(plexusPoints);

      // Attach 3D Smartwatch directly to LeftForeArm wrist bone
      const leftForeArm = model.getObjectByName('mixamorig:LeftForeArm');
      if (leftForeArm) {
        const watch3d = buildWristWatch3D();
        watch3d.position.set(24.5, 0, 0); // right at the wrist before LeftHand (27.84cm)
        leftForeArm.add(watch3d);
      }

      // Setup AnimationMixer with all 4 animations
      mixer = new THREE.AnimationMixer(model);
      for (const clip of gltf.animations) {
        actions[clip.name] = mixer.clipAction(clip);
      }

      ctrl.ready = true;
      ctrl.currentYaw = desiredBaseYaw();
      athletePivot.rotation.y = ctrl.currentYaw;
      applyThemeColors();
      applyClip(true);

      // Optional deterministic frame seek for QA screenshots
      if (typeof options.seekTime === 'number' && mixer) {
        mixer.update(options.seekTime);
        model.updateMatrixWorld(true);
        updatePlexusNodes();
        renderer.render(scene, camera);
      }

      if (typeof options.onReady === 'function') options.onReady();
    },
    undefined,
    (err) => {
      console.error('[ChronoFit3D] Failed to load athlete GLB:', err);
    }
  );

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

  function animate(now) {
    if (disposed) return;
    // Also allow pausing rAF loop in static screenshot QA mode so headless Chrome finishes in 2 seconds
  if (options.staticQa) {
    return {
      setState() {},
      seek(clipName, sec) {
        if (!ctrl.ready || !actions[clipName] || !mixer) return;
        if (activeAction) activeAction.stop();
        activeAction = actions[clipName];
        activeClipName = clipName;
        activeAction.reset();
        activeAction.setEffectiveWeight(1);
        activeAction.play();
        mixer.timeScale = 1;
        mixer.setTime(sec);
        athletePivot.updateMatrixWorld(true);
        updatePlexusNodes();
        renderer.render(scene, camera);
      },
      dispose() { disposed = true; if (ro) ro.disconnect(); renderer.dispose(); }
    };
  }
  rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    if (ctrl.ready && mixer) {
      // Smooth playback speed synced to play/pause & 1x/5x (capped at 2.2x visually for smooth biomechanics)
      const visualScale = ctrl.playing ? (ctrl.speed > 1 ? 2.15 : (ctrl.exercise === 'run' && !ctrl.isRest ? 1.15 : 1.0)) : 0;
      mixer.timeScale = visualScale;
      if (visualScale > 0) {
        mixer.update(dt);
      }

      // Smooth yaw transition between Squat (3/4) & Run (side-3/4) + gentle return if user isn't dragging
      if (!dragging) {
        ctrl.userYawOffset *= Math.pow(0.25, dt);
      }
      const goalYaw = ctrl.targetYaw + ctrl.userYawOffset;
      ctrl.currentYaw += (goalYaw - ctrl.currentYaw) * Math.min(1, dt * 6.5);
      athletePivot.rotation.y = ctrl.currentYaw;

      // Subtle smartwatch BPM glow pulse
      if (watchGlowMat) {
        const beatFreq = (ctrl.bpm / 60) * Math.PI * 2;
        const p = 0.5 + 0.5 * Math.sin((now / 1000) * beatFreq);
        watchGlowMat.opacity = 0.32 + p * 0.52;
      }

      // Kinetic speed streaks when running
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
  // Also allow pausing rAF loop in static screenshot QA mode so headless Chrome finishes in 2 seconds
  if (options.staticQa) {
    return {
      setState() {},
      seek(clipName, sec) {
        if (!ctrl.ready || !actions[clipName] || !mixer) return;
        if (activeAction) activeAction.stop();
        activeAction = actions[clipName];
        activeClipName = clipName;
        activeAction.reset();
        activeAction.setEffectiveWeight(1);
        activeAction.play();
        mixer.timeScale = 1;
        mixer.setTime(sec);
        athletePivot.updateMatrixWorld(true);
        updatePlexusNodes();
        renderer.render(scene, camera);
      },
      dispose() { disposed = true; if (ro) ro.disconnect(); renderer.dispose(); }
    };
  }
  rafId = requestAnimationFrame(animate);

  return {
    setState({ exercise, isRest, playing, speed, bpm }) {
      let themeChanged = false;
      if (exercise && exercise !== ctrl.exercise) {
        ctrl.exercise = exercise;
      }
      if (typeof isRest === 'boolean' && isRest !== ctrl.isRest) {
        ctrl.isRest = isRest;
        themeChanged = true;
      }
      if (typeof playing === 'boolean') ctrl.playing = playing;
      if (typeof speed === 'number') ctrl.speed = speed;
      if (typeof bpm === 'number') ctrl.bpm = bpm;

      if (themeChanged) applyThemeColors();
      applyClip(false);
    },
    seek(clipName, sec) {
      if (!ctrl.ready || !actions[clipName] || !mixer) return;
      if (activeAction) activeAction.stop();
      activeAction = actions[clipName];
      activeClipName = clipName;
      activeAction.reset();
      activeAction.setEffectiveWeight(1);
      activeAction.play();
      mixer.timeScale = 1;
      mixer.setTime(sec);
      athletePivot.updateMatrixWorld(true);
      updatePlexusNodes();
      renderer.render(scene, camera);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      renderer.dispose();
    },
  };
}
