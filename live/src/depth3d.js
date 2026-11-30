// ============================================================================
// DEPTH LAYER — a three.js scene behind the ASCII grid.
//
// The game is, and stays, a 2D canvas roguelike. This layer does one job the
// 2D canvas cannot do cheaply: give the NINE PLANES actual DEPTH. A parallax
// starfield in real perspective, a plane-tinted volumetric haze, and a portal
// ring that opens as you approach the descent — all reacting to MOMENTUM, so
// riding fast literally warps the space behind the glyphs.
//
// CONTRACT: this module must never be load-bearing. If WebGL is unavailable,
// if three fails to import, if the context is lost — the function returns
// quietly and the game plays exactly as it did before. Everything here is
// wrapped accordingly.
// ============================================================================

let THREE = null;

// v10.84 — one depth layer, and a town asks only for art that exists.
// One canvas, one context. A second renderer on the same canvas loses the
// first, and both loops then upload matrices to a program that is no longer
// current.
const _depthClaims = new WeakMap();

/**
 * @param {HTMLCanvasElement} canvas  the #depth-layer canvas
 * @param {() => object} sample       returns { plane, momentum, momMax, depth, state }
 */
export function startDepthLayer(canvas, sample) {
  if (!canvas) return null;
  const prior = _depthClaims.get(canvas);
  if (prior) return prior;
  if (typeof sample !== 'function') return null;
  const job = openDepthLayer(canvas, sample);
  _depthClaims.set(canvas, job);
  return job;
}

async function openDepthLayer(canvas, sample) {
  if (!canvas || typeof sample !== 'function') return null;

  try {
    THREE = await import('three');
  } catch (err) {
    console.info('[depth3d] three.js unavailable; 2D backdrop carries the scene.');
    return null;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas, alpha: true, antialias: false, powerPreference: 'low-power',
    });
  } catch (err) {
    console.info('[depth3d] no WebGL context; 2D backdrop carries the scene.');
    return null;
  }

  const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 1.5);
  renderer.setPixelRatio(dpr);
  const initW = Math.max(1, (typeof window !== 'undefined' && window.innerWidth) || 800);
  const initH = Math.max(1, (typeof window !== 'undefined' && window.innerHeight) || 600);
  renderer.setSize(initW, initH, false);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, initW / initH, 0.1, 400);
  camera.position.z = 0;

  // ---------------------------------------------------------------------
  // 1. THE STARFIELD — three parallax shells so motion reads as depth.
  // ---------------------------------------------------------------------
  const SHELLS = [
    { count: 900, z: [-260, -150], size: 1.5, speed: 0.14 },
    { count: 560, z: [-150, -70],  size: 2.4, speed: 0.34 },
    { count: 260, z: [-70,  -26],  size: 3.6, speed: 0.72 },
  ];
  const shells = SHELLS.map((cfg) => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(cfg.count * 3);
    for (let i = 0; i < cfg.count; i++) {
      pos[i * 3 + 0] = (Math.random() - 0.5) * 340;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 240;
      pos[i * 3 + 2] = cfg.z[0] + Math.random() * (cfg.z[1] - cfg.z[0]);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      size: cfg.size, sizeAttenuation: true, transparent: true,
      opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, mat);
    pts.userData = cfg;
    scene.add(pts);
    return pts;
  });

  // ---------------------------------------------------------------------
  // 2. THE HAZE — a big soft plane that carries the current plane's tint.
  // ---------------------------------------------------------------------
  const hazeMat = new THREE.MeshBasicMaterial({
    color: 0x0a1410, transparent: true, opacity: 0.30,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(520, 360), hazeMat);
  haze.position.z = -120;
  scene.add(haze);

  // ---------------------------------------------------------------------
  // 3. THE PORTAL RING — nine rings, one per plane, lit as you descend. A
  //    literal picture of how deep you are.
  // ---------------------------------------------------------------------
  const rings = [];
  for (let i = 0; i < 9; i++) {
    const geo = new THREE.RingGeometry(9 + i * 2.4, 9.7 + i * 2.4, 64);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x66e0ff, transparent: true, opacity: 0.0,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.position.z = -40 - i * 7;
    scene.add(ring);
    rings.push(ring);
  }

  // ---------------------------------------------------------------------
  // 4. THE DEATH FORENSIC LAYER — 3D true-angle projectile streaks
  // ---------------------------------------------------------------------
  const deathGroup = new THREE.Group();
  scene.add(deathGroup);

  const MAX_TRACERS = 16;
  const tracers = [];
  for (let i = 0; i < MAX_TRACERS; i++) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(6); // 2 vertices (start, end)
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xffaa44,
      transparent: true,
      opacity: 0,
      linewidth: 2,
      blending: THREE.AdditiveBlending,
    });
    const line = new THREE.Line(geo, mat);
    line.visible = false;
    deathGroup.add(line);
    tracers.push({ line, geo, mat });
  }

  const impactGeo = new THREE.RingGeometry(0.5, 1.2, 32);
  const impactMat = new THREE.MeshBasicMaterial({
    color: 0xff4444,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const impactRing = new THREE.Mesh(impactGeo, impactMat);
  impactRing.position.set(0, 0, -40);
  impactRing.visible = false;
  deathGroup.add(impactRing);

  // ---------------------------------------------------------------------
  // Resize + context-loss safety.
  // ---------------------------------------------------------------------
  const onResize = () => {
    const rw = Math.max(1, (typeof window !== 'undefined' && window.innerWidth) || 800);
    const rh = Math.max(1, (typeof window !== 'undefined' && window.innerHeight) || 600);
    camera.aspect = rw / rh;
    camera.updateProjectionMatrix();
    renderer.setSize(rw, rh, false);
  };
  window.addEventListener('resize', onResize);

  let dead = false;
  // Do not preventDefault. That keeps the dead context for a restore this
  // layer never performs, and the next draw talks to the old program.
  canvas.addEventListener('webglcontextlost', () => {
    dead = true;
    console.info('[depth3d] context lost; layer disabled, game unaffected.');
  });

  // ---------------------------------------------------------------------
  // The loop.
  // ---------------------------------------------------------------------
  const tmpColor = new THREE.Color();
  let t = 0, driftZ = 0, smoothMom = 0;

  function frame() {
    if (dead) return;
    requestAnimationFrame(frame);

    let s;
    try { s = sample() || {}; } catch (_) { s = {}; }

    const rawMomMax = (s && s.momMax != null) ? Number(s.momMax) : 5;
    const momMax = Math.max(1, Number.isFinite(rawMomMax) ? rawMomMax : 5);
    const rawMom = (s && s.momentum != null) ? Number(s.momentum) : 0;
    const mom = Number.isFinite(rawMom) ? rawMom : 0;
    const momNorm = Math.max(0, Math.min(1, mom / momMax));
    // ease toward the target so the camera never snaps
    smoothMom += (momNorm - smoothMom) * 0.08;
    if (!Number.isFinite(smoothMom)) smoothMom = 0;

    t += 0.016;
    if (!Number.isFinite(t)) t = 0;
    // Riding fast pulls the starfield past you — momentum you can SEE.
    driftZ += 0.15 + smoothMom * 2.6;
    if (!Number.isFinite(driftZ)) driftZ = 0;

    for (const pts of shells) {
      const cfg = pts.userData;
      pts.position.z = (driftZ * cfg.speed) % 60;
      pts.material.opacity = 0.42 + 0.42 * smoothMom;
      pts.rotation.z = t * 0.006 * cfg.speed;
    }

    // Plane tint + haze breathing.
    const plane = s.plane;
    if (plane && plane.tint) {
      try { tmpColor.set(plane.tint); } catch (_) { tmpColor.set(0x0a1410); }
      hazeMat.color.lerp(tmpColor, 0.04);
    }
    hazeMat.opacity = 0.22 + 0.10 * Math.sin(t * 0.6) + 0.16 * smoothMom;

    // Rings: one lit per plane already descended, the current one pulsing.
    const rawDepth = (s && s.depth != null) ? Number(s.depth) : 1;
    const depth = Math.max(1, Math.min(9, Number.isFinite(rawDepth) ? rawDepth : 1));
    const accent = plane && plane.accent ? plane.accent : '#66e0ff';
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      const passed = i < depth - 1;
      const current = i === depth - 1;
      const target = passed ? 0.10 : current ? 0.18 + 0.14 * Math.sin(t * 1.7) + 0.2 * smoothMom : 0.0;
      r.material.opacity += (target - r.material.opacity) * 0.06;
      if (current) { try { r.material.color.set(accent); } catch (_) {} }
      r.rotation.z += 0.0016 * (i % 2 ? 1 : -1) * (1 + smoothMom * 2);
      r.position.z = -40 - i * 7 + Math.sin(t * 0.5 + i) * 1.6;
    }

    const dc = s.deathCinematic;
    if (dc && dc.active) {
      // 3D Bullet-Time Camera: dramatic tight FOV, orbit and low-angle Dutch tilt
      const prog = Math.min(1, (dc.t || 0) / (dc.maxT || 2.8));
      camera.fov += (40 - camera.fov) * 0.08;
      camera.position.x += (Math.sin(t * 1.5) * 12 - camera.position.x) * 0.05;
      camera.position.y += (-6 + Math.cos(t * 1.1) * 4 - camera.position.y) * 0.05;
      camera.position.z += (15 - prog * 6 - camera.position.z) * 0.05;
      camera.lookAt(0, 0, -40);

      const salvo = dc.salvo || [];
      for (let i = 0; i < tracers.length; i++) {
        const tr = tracers[i];
        if (i < salvo.length) {
          const hit = salvo[i];
          tr.line.visible = true;
          const dx = Number.isFinite(hit.dx) ? hit.dx : 0;
          const dy = Number.isFinite(hit.dy) ? hit.dy : 1;
          const ang = Math.atan2(dy, dx);
          const dist = Math.min(120, Math.max(30, (hit.dist || 4) * 8));

          const ox = Math.cos(ang) * dist;
          const oy = -Math.sin(ang) * dist;
          const oz = -40 + (hit.ranged ? 10 : 0);

          const impactT = 0.35 + i * 0.28;
          const hitProg = Math.max(0, Math.min(1, (dc.t || 0) / impactT));

          const curX = ox + (0 - ox) * hitProg;
          const curY = oy + (0 - oy) * hitProg;
          const curZ = oz + (-40 - oz) * hitProg;

          const tailLen = hit.ranged ? 8 : 4;
          const tailProg = Math.max(0, hitProg - tailLen / dist);
          const tailX = ox + (0 - ox) * tailProg;
          const tailY = oy + (0 - oy) * tailProg;
          const tailZ = oz + (-40 - oz) * tailProg;

          const posArr = tr.geo.attributes.position.array;
          posArr[0] = tailX; posArr[1] = tailY; posArr[2] = tailZ;
          posArr[3] = curX;  posArr[4] = curY;  posArr[5] = curZ;
          tr.geo.attributes.position.needsUpdate = true;

          tr.mat.opacity = (hitProg > 0 && hitProg < 1) ? 0.95 : (hitProg >= 1 ? Math.max(0, 1 - (dc.t - impactT) * 2) : 0);
          tr.mat.color.set(hit.ranged ? 0xffdd66 : 0xff4455);
        } else {
          tr.line.visible = false;
        }
      }

      if (dc.impactsTriggered > 0) {
        impactRing.visible = true;
        const lastImpactAge = (dc.t || 0) - (0.35 + (dc.impactsTriggered - 1) * 0.28);
        const ringScale = 1 + Math.max(0, lastImpactAge) * 12;
        impactRing.scale.set(ringScale, ringScale, 1);
        impactRing.material.opacity = Math.max(0, 0.8 - lastImpactAge * 2.5);
      } else {
        impactRing.visible = false;
      }
    } else {
      for (const tr of tracers) tr.line.visible = false;
      impactRing.visible = false;
      // On the menus, pull back and calm down; in play, lean in.
      const inPlay = s.state === 'play';
      const targetFov = inPlay ? 62 - smoothMom * 9 : 74;
      if (Number.isFinite(targetFov)) {
        camera.fov += (targetFov - camera.fov) * 0.03;
        if (!Number.isFinite(camera.fov) || camera.fov <= 0) camera.fov = 62;
      }
    }
    if (!Number.isFinite(camera.aspect) || camera.aspect <= 0) {
      const w = Math.max(1, (typeof window !== 'undefined' && window.innerWidth) || 800);
      const h = Math.max(1, (typeof window !== 'undefined' && window.innerHeight) || 600);
      camera.aspect = w / h;
    }
    camera.updateProjectionMatrix();

    try {
      const ctx = renderer.getContext();
      if (ctx && typeof ctx.isContextLost === 'function' && ctx.isContextLost()) {
        dead = true;
        return;
      }
      renderer.render(scene, camera);
    } catch (_) { dead = true; }
  }
  frame();

  return {
    stop() { dead = true; window.removeEventListener('resize', onResize); },
  };
}

export function selfCheck() {
  const problems = [];
  const canvas = { tag: 'depth-probe' };
  const sample = () => ({});
  const a = startDepthLayer(canvas, sample);
  const b = startDepthLayer(canvas, sample);
  if (!a || a !== b) problems.push('a second depth layer opened on one canvas');
  if (startDepthLayer(null, sample) !== null) problems.push('a depth layer opened with no canvas');
  if (startDepthLayer(canvas, null) !== a) problems.push('a bad sample replaced the live layer');
  const other = { tag: 'depth-other' };
  const c = startDepthLayer(other, sample);
  if (!c || c === a) problems.push('two canvases were forced to share one layer');
  return problems;
}
