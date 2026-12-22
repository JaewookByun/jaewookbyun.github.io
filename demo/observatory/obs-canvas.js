/* MathCoco 3D Observatory — Lightweight 60fps Deep-Space Starfield & Orbital Backdrop Canvas
 * Renders immediately at 0ms while Skiko + Observatory WASM + 4K Earth textures pre-cache in background.
 * Automatically pauses RAF whenever the fullscreen WASM runner is active.
 */
(function (global) {
  'use strict';

  const prefersReducedMotion =
    typeof global.matchMedia === 'function' &&
    global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let canvas = null;
  let ctx = null;
  let rafId = 0;
  let paused = false;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let stars = [];
  let tStart = 0;

  function buildStars(count) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const seed = (i * 16807) % 2147483647;
      const r1 = (seed % 10000) / 10000;
      const r2 = ((seed * 31) % 10000) / 10000;
      const r3 = ((seed * 97) % 10000) / 10000;
      const tint = r3 > 0.82 ? '#BAE6FD' : r3 > 0.65 ? '#FEF08A' : '#E2E8F0';
      out.push({
        x: r1,
        y: r2,
        r: 0.55 + r3 * 1.35,
        baseAlpha: 0.25 + r3 * 0.58,
        speed: 0.5 + r1 * 1.4,
        phase: r2 * Math.PI * 2,
        color: tint
      });
    }
    return out;
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(global.devicePixelRatio || 1, 2);
    width = global.innerWidth || 1280;
    height = global.innerHeight || 800;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const targetCount = Math.min(180, Math.max(70, Math.round((width * height) / 9000)));
    if (stars.length !== targetCount) stars = buildStars(targetCount);
  }

  function drawFrame(now) {
    if (!ctx) return;
    const elapsed = (now - tStart) * 0.001;

    // Deep cosmic vertical gradient
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#02040A');
    bg.addColorStop(0.45, '#070D1F');
    bg.addColorStop(0.82, '#0D152C');
    bg.addColorStop(1, '#141130');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle galactic nebula wash
    const neb = ctx.createRadialGradient(
      width * 0.78, height * 0.22, 12,
      width * 0.78, height * 0.22, Math.max(width, height) * 0.55
    );
    neb.addColorStop(0, 'rgba(56, 189, 248, 0.13)');
    neb.addColorStop(0.45, 'rgba(99, 102, 241, 0.06)');
    neb.addColorStop(1, 'rgba(2, 4, 10, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, width, height);

    // Twinkling stars
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle = prefersReducedMotion ? 1 : (0.68 + 0.32 * Math.sin(elapsed * s.speed + s.phase));
      ctx.globalAlpha = s.baseAlpha * twinkle;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Subtle animated Earth atmospheric limb + Moon + inclined Pluto orbit silhouette
    const cx = width * 0.80;
    const cy = height * 0.30;
    const earthR = Math.min(width, height) * 0.145;

    // Inclined Pluto orbit arc (17.14 deg inclination hint)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.299);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.ellipse(0, 0, earthR * 2.55, earthR * 0.92, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const plutoAng = prefersReducedMotion ? 0.85 : (elapsed * 0.14 + 0.85);
    const px = Math.cos(plutoAng) * earthR * 2.55;
    const py = Math.sin(plutoAng) * earthR * 0.92;
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Moon orbit ring
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(0.14);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, earthR * 1.75, earthR * 0.56, 0, 0, Math.PI * 2);
    ctx.stroke();

    const moonAng = prefersReducedMotion ? 2.4 : (elapsed * 0.36 + 2.4);
    const mx = Math.cos(moonAng) * earthR * 1.75;
    const my = Math.sin(moonAng) * earthR * 0.56;
    const moonGrad = ctx.createRadialGradient(mx - 2.5, my - 2.5, 1, mx, my, 8.5);
    moonGrad.addColorStop(0, '#F8FAFC');
    moonGrad.addColorStop(0.7, '#94A3B8');
    moonGrad.addColorStop(1, '#334155');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(mx, my, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Earth Rayleigh atmospheric halo (subtle physical 100% rim look)
    const atmoGlow = ctx.createRadialGradient(cx, cy, earthR * 0.90, cx, cy, earthR * 1.32);
    atmoGlow.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
    atmoGlow.addColorStop(0.45, 'rgba(56, 189, 248, 0.14)');
    atmoGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = atmoGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, earthR * 1.32, 0, Math.PI * 2);
    ctx.fill();

    // Earth dark-lit sphere
    const sphereGrad = ctx.createRadialGradient(
      cx - earthR * 0.38, cy - earthR * 0.34, earthR * 0.08,
      cx, cy, earthR
    );
    sphereGrad.addColorStop(0, '#38BDF8');
    sphereGrad.addColorStop(0.35, '#1D4ED8');
    sphereGrad.addColorStop(0.72, '#0F172A');
    sphereGrad.addColorStop(1, '#020617');
    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, earthR, 0, Math.PI * 2);
    ctx.fill();

    // Crisp Rayleigh thin atmosphere rim highlight on sunlit crescent
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, earthR + 0.8, Math.PI * 0.92, Math.PI * 1.72);
    ctx.stroke();

    if (!paused && !prefersReducedMotion) {
      rafId = global.requestAnimationFrame(drawFrame);
    }
  }

  function start(canvasEl) {
    canvas = canvasEl;
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    if (!ctx) return;
    tStart = performance.now();
    resize();
    global.addEventListener('resize', resize, { passive: true });
    paused = false;
    drawFrame(tStart);
  }

  function setPaused(nextPaused) {
    const p = Boolean(nextPaused);
    if (paused === p) return;
    paused = p;
    if (paused) {
      if (rafId) {
        global.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else if (ctx) {
      drawFrame(performance.now());
    }
  }

  global.__MC_OBS_CANVAS = { start, setPaused };
})(window);
