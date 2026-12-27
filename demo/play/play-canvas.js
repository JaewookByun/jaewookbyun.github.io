/* MathCoco Play — 60fps HTML5 Canvas Toy-Studio Background & Per-Quiz Visual Teaser
 * Automatically pauses both animation loops while a WASM quiz iframe is active so 0% GPU/CPU
 * is shared with gameplay.
 */
(function (global) {
  'use strict';

  function hexToRgb(hex) {
    const clean = String(hex || '#E11D48').replace('#', '');
    const n = parseInt(clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgba(rgb, a) {
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${a})`;
  }

  class HubCanvasEngine {
    constructor(bgCanvas, previewCanvas) {
      this.bgCanvas = bgCanvas;
      this.previewCanvas = previewCanvas;
      this.bgCtx = bgCanvas ? bgCanvas.getContext('2d') : null;
      this.pvCtx = previewCanvas ? previewCanvas.getContext('2d') : null;
      this.activeSlug = 'mul-flashcard';
      this.accentRgb = hexToRgb('#E11D48');
      this.targetRgb = hexToRgb('#E11D48');
      this.paused = false;
      this.rafId = 0;
      this.t0 = performance.now();

      this.shapes = [
        { x: 0.12, y: 0.18, s: 52, kind: 'cube', spd: 0.35, ph: 0.2 },
        { x: 0.86, y: 0.14, s: 44, kind: 'clock', spd: 0.28, ph: 1.5 },
        { x: 0.90, y: 0.62, s: 56, kind: 'tri', spd: 0.31, ph: 2.8 },
        { x: 0.09, y: 0.72, s: 48, kind: 'ring', spd: 0.26, ph: 4.1 },
        { x: 0.52, y: 0.08, s: 34, kind: 'plus', spd: 0.40, ph: 5.0 },
        { x: 0.24, y: 0.88, s: 38, kind: 'cube', spd: 0.30, ph: 3.4 },
        { x: 0.76, y: 0.86, s: 42, kind: 'tri', spd: 0.34, ph: 0.9 }
      ];

      this._onResize = this._resize.bind(this);
      window.addEventListener('resize', this._onResize, { passive: true });
      this._resize();
      this._tick();
    }

    setMode(mode) {
      if (!mode) return;
      this.activeSlug = mode.slug;
      this.targetRgb = hexToRgb(mode.accent || '#E11D48');
    }

    setPaused(paused) {
      this.paused = Boolean(paused);
      if (!this.paused && !this.rafId) {
        this._tick();
      } else if (this.paused && this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
    }

    _resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (this.bgCanvas && this.bgCtx) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        this.bgCanvas.width = Math.max(1, Math.floor(w * dpr));
        this.bgCanvas.height = Math.max(1, Math.floor(h * dpr));
        this.bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.bgW = w;
        this.bgH = h;
      }
      if (this.previewCanvas && this.pvCtx) {
        const rect = this.previewCanvas.getBoundingClientRect();
        const pw = Math.max(160, Math.round(rect.width || 220));
        const ph = Math.max(96, Math.round(rect.height || 112));
        this.previewCanvas.width = Math.floor(pw * dpr);
        this.previewCanvas.height = Math.floor(ph * dpr);
        this.pvCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.pvW = pw;
        this.pvH = ph;
      }
    }

    _tick() {
      if (this.paused) {
        this.rafId = 0;
        return;
      }
      const now = performance.now();
      const t = (now - this.t0) * 0.001;

      // Smooth accent color lerp
      this.accentRgb.r += (this.targetRgb.r - this.accentRgb.r) * 0.08;
      this.accentRgb.g += (this.targetRgb.g - this.accentRgb.g) * 0.08;
      this.accentRgb.b += (this.targetRgb.b - this.accentRgb.b) * 0.08;

      this._drawBg(t);
      this._drawPreview(t);
      this.rafId = requestAnimationFrame(() => this._tick());
    }

    _drawBg(t) {
      const ctx = this.bgCtx;
      if (!ctx || !this.bgW) return;
      const w = this.bgW;
      const h = this.bgH;
      const rgb = {
        r: Math.round(this.accentRgb.r),
        g: Math.round(this.accentRgb.g),
        b: Math.round(this.accentRgb.b)
      };

      ctx.clearRect(0, 0, w, h);

      // Soft pastel studio wash
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#FFF8F4');
      grad.addColorStop(0.55, '#FFF2F0');
      grad.addColorStop(1, '#F8F7FF');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Accent radial ambient glow
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.22, 10, w * 0.5, h * 0.22, Math.max(w, h) * 0.55);
      glow.addColorStop(0, rgba(rgb, 0.09));
      glow.addColorStop(1, rgba(rgb, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Subtle floating geometric toys
      for (const sh of this.shapes) {
        const cx = sh.x * w + Math.sin(t * sh.spd + sh.ph) * 14;
        const cy = sh.y * h + Math.cos(t * sh.spd * 0.85 + sh.ph) * 12;
        const rot = Math.sin(t * 0.4 + sh.ph) * 0.22;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.strokeStyle = rgba(rgb, 0.14);
        ctx.fillStyle = rgba(rgb, 0.05);
        ctx.lineWidth = 2;

        if (sh.kind === 'cube') {
          const r = sh.s * 0.42;
          ctx.beginPath();
          ctx.roundRect(-r, -r, r * 2, r * 2, 10);
          ctx.fill();
          ctx.stroke();
        } else if (sh.kind === 'tri') {
          const r = sh.s * 0.48;
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.lineTo(r * 0.9, r * 0.72);
          ctx.lineTo(-r * 0.9, r * 0.72);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (sh.kind === 'clock') {
          const r = sh.s * 0.42;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -r * 0.55);
          ctx.moveTo(0, 0);
          ctx.lineTo(r * 0.42, 0);
          ctx.stroke();
        } else if (sh.kind === 'plus') {
          const r = sh.s * 0.36;
          ctx.beginPath();
          ctx.moveTo(-r, 0);
          ctx.lineTo(r, 0);
          ctx.moveTo(0, -r);
          ctx.lineTo(0, r);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, sh.s * 0.4, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _drawPreview(t) {
      const ctx = this.pvCtx;
      if (!ctx || !this.pvW) return;
      const w = this.pvW;
      const h = this.pvH;
      const rgb = {
        r: Math.round(this.accentRgb.r),
        g: Math.round(this.accentRgb.g),
        b: Math.round(this.accentRgb.b)
      };

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = rgba(rgb, 0.055);
      ctx.beginPath();
      ctx.roundRect(0, 0, w, h, 18);
      ctx.fill();

      const slug = this.activeSlug;
      if (slug === 'shape-count' || slug === 'free-shape-count') {
        this._drawShapeCountPreview(ctx, w, h, t, rgb);
      } else if (slug === 'stacking-cubes' || slug === 'triview') {
        this._drawCubesPreview(ctx, w, h, t, rgb, slug === 'triview');
      } else if (slug === 'clock' || slug === 'time-operation' || slug === 'time-duration') {
        this._drawClockPreview(ctx, w, h, t, rgb, slug);
      } else if (slug.startsWith('calendar-')) {
        this._drawCalendarPreview(ctx, w, h, t, rgb);
      } else if (slug === 'pair-pop' || slug === 'order-counting') {
        this._drawArcadeTilesPreview(ctx, w, h, t, rgb, slug === 'pair-pop');
      } else if (slug === 'number-counting' || slug === 'number-bonds') {
        this._drawNumberSensePreview(ctx, w, h, t, rgb, slug === 'number-bonds');
      } else if (slug === 'flash-anzan') {
        this._drawFlashAnzanPreview(ctx, w, h, t, rgb);
      } else {
        this._drawArithmeticPreview(ctx, w, h, t, rgb, slug);
      }
    }

    _drawArcadeTilesPreview(ctx, w, h, t, rgb, isPairPop) {
      const vals = isPairPop ? [3, 7, 4, 6, 2, 8] : [1, 2, 3, 4, 5, 6];
      const cols = 3;
      const rows = 2;
      const cw = 36;
      const ch = 30;
      const gap = 8;
      const totalW = cols * cw + (cols - 1) * gap;
      const totalH = rows * ch + (rows - 1) * gap;
      const x0 = (w - totalW) * 0.5;
      const y0 = (h - totalH) * 0.5;
      const step = Math.floor(t * 1.4) % (isPairPop ? 3 : 6);

      ctx.save();
      for (let i = 0; i < 6; i++) {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const x = x0 + c * (cw + gap);
        const y = y0 + r * (ch + gap);
        const active = isPairPop ? Math.floor(i / 2) === step : i === step;
        ctx.fillStyle = active ? rgba(rgb, 0.92) : '#FFFFFF';
        ctx.strokeStyle = active ? rgba(rgb, 1) : rgba(rgb, 0.35);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x, y, cw, ch, 9);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = active ? '#FFFFFF' : '#0F172A';
        ctx.font = '900 15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(vals[i]), x + cw * 0.5, y + ch * 0.5 + 1);
      }
      ctx.restore();
    }

    _drawNumberSensePreview(ctx, w, h, t, rgb, isBonds) {
      ctx.save();
      if (isBonds) {
        const a = 4;
        const b = 3;
        const pulse = Math.sin(t * 2.5) * 3;
        const drawBubble = (cx, cy, r, txt, filled) => {
          ctx.fillStyle = filled ? rgba(rgb, 0.9) : '#FFFFFF';
          ctx.strokeStyle = rgba(rgb, 0.7);
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = filled ? '#FFFFFF' : '#0F172A';
          ctx.font = '900 16px -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(txt, cx, cy + 1);
        };
        ctx.strokeStyle = rgba(rgb, 0.45);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(w * 0.5, h * 0.28);
        ctx.lineTo(w * 0.30, h * 0.72);
        ctx.moveTo(w * 0.5, h * 0.28);
        ctx.lineTo(w * 0.70, h * 0.72);
        ctx.stroke();
        drawBubble(w * 0.5, h * 0.28 + pulse * 0.3, 20, '7', true);
        drawBubble(w * 0.30, h * 0.72, 17, String(a), false);
        drawBubble(w * 0.70, h * 0.72, 17, String(b), false);
      } else {
        const activeCount = 3 + (Math.floor(t * 0.9) % 4);
        const startX = w * 0.5 - ((activeCount - 1) * 24) * 0.5;
        for (let i = 0; i < activeCount; i++) {
          const cx = startX + i * 24;
          const cy = h * 0.48 + Math.sin(t * 3 + i * 0.6) * 3;
          ctx.fillStyle = rgba(rgb, 0.85);
          ctx.beginPath();
          ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.beginPath();
          ctx.arc(cx - 2.5, cy - 2.5, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawFlashAnzanPreview(ctx, w, h, t, rgb) {
      const nums = ['3', '5', '2', '= ?'];
      const idx = Math.floor(t * 1.4) % nums.length;
      ctx.save();
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = rgba(rgb, 0.65);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(w * 0.5 - 66, h * 0.5 - 32, 132, 64, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = idx === 3 ? '#FDE047' : '#38BDF8';
      ctx.font = '900 32px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(nums[idx], w * 0.5, h * 0.5 + 2);
      ctx.restore();
    }

    _drawArithmeticPreview(ctx, w, h, t, rgb, slug) {
      const samples = {
        'mul-flashcard': ['7 × 8 = ?', '6 × 9 = ?', '8 × 4 = ?', '9 × 7 = ?'],
        'addition': ['6 + 7 = ?', '8 + 5 = ?', '4 + 9 = ?', '7 + 6 = ?'],
        'subtraction': ['13 − 6 = ?', '15 − 8 = ?', '12 − 5 = ?', '14 − 9 = ?'],
        'multiplication': ['4 × 7 = ?', '6 × 8 = ?', '9 × 3 = ?', '7 × 5 = ?'],
        'division': ['24 ÷ 6 = ?', '36 ÷ 4 = ?', '42 ÷ 7 = ?', '54 ÷ 9 = ?']
      };
      const list = samples[slug] || samples['addition'];
      const idx = Math.floor(t * 0.7) % list.length;
      const phase = (t * 0.7) % 1;
      const bob = Math.sin(t * 2.4) * 3;
      const scale = phase < 0.14 ? 0.94 + (phase / 0.14) * 0.06 : 1;

      ctx.save();
      ctx.translate(w * 0.5, h * 0.5 + bob);
      ctx.scale(scale, scale);

      // Clay card shadow
      ctx.fillStyle = rgba(rgb, 0.18);
      ctx.beginPath();
      ctx.roundRect(-78, -28, 156, 62, 16);
      ctx.fill();

      // Clay card body
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = rgba(rgb, 0.35);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-78, -32, 156, 62, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.font = '800 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(list[idx], 0, -1);
      ctx.restore();
    }

    _drawClockPreview(ctx, w, h, t, rgb, slug) {
      const dual = slug === 'time-duration';
      const drawOne = (cx, cy, r, hourAngle, minAngle) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = rgba(rgb, 0.45);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.strokeStyle = i % 3 === 0 ? '#334155' : '#CBD5E1';
          ctx.lineWidth = i % 3 === 0 ? 2 : 1.2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6));
          ctx.lineTo(Math.cos(a) * (r - 2), Math.sin(a) * (r - 2));
          ctx.stroke();
        }
        // Hour hand
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(hourAngle) * r * 0.48, Math.sin(hourAngle) * r * 0.48);
        ctx.stroke();
        // Minute hand
        ctx.strokeStyle = rgba(rgb, 0.95);
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(minAngle) * r * 0.72, Math.sin(minAngle) * r * 0.72);
        ctx.stroke();
        ctx.fillStyle = rgba(rgb, 1);
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      if (dual) {
        drawOne(w * 0.34, h * 0.5, 34, -Math.PI / 2 + t * 0.25, -Math.PI / 2);
        drawOne(w * 0.66, h * 0.5, 34, -Math.PI / 2 + t * 0.25 + 1.57, -Math.PI / 2);
        ctx.fillStyle = rgba(rgb, 0.75);
        ctx.font = '800 16px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('→', w * 0.5, h * 0.5);
      } else {
        const hr = -Math.PI / 2 + Math.floor(t * 0.8) * (Math.PI / 6);
        drawOne(w * 0.5, h * 0.5, 38, hr, -Math.PI / 2);
      }
    }

    _drawCalendarPreview(ctx, w, h, t, rgb) {
      const cw = 134;
      const ch = 82;
      const x0 = (w - cw) * 0.5;
      const y0 = (h - ch) * 0.5;

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = rgba(rgb, 0.32);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(x0, y0, cw, ch, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = rgba(rgb, 0.9);
      ctx.beginPath();
      ctx.roundRect(x0, y0, cw, 18, [12, 12, 0, 0]);
      ctx.fill();

      const cols = 7;
      const rows = 4;
      const cellW = (cw - 14) / cols;
      const cellH = (ch - 26) / rows;
      const activeIdx = Math.floor(t * 1.4) % (cols * rows);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const cx = x0 + 7 + c * cellW + cellW * 0.5;
          const cy = y0 + 22 + r * cellH + cellH * 0.5;
          if (i === activeIdx) {
            ctx.fillStyle = rgba(rgb, 0.9);
            ctx.beginPath();
            ctx.arc(cx, cy, 6.2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = '#CBD5E1';
            ctx.beginPath();
            ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    _drawShapeCountPreview(ctx, w, h, t, rgb) {
      const cx = w * 0.5;
      const topY = h * 0.16;
      const botY = h * 0.84;
      const halfW = 54;
      const active = Math.floor(t * 1.1) % 3;

      ctx.save();
      const polys = [
        [[cx, topY], [cx - halfW, botY], [cx, botY]],
        [[cx, topY], [cx, botY], [cx + halfW, botY]],
        [[cx, topY], [cx - halfW, botY], [cx + halfW, botY]]
      ];

      // Highlight one sub-triangle cyclically
      const p = polys[active];
      ctx.fillStyle = rgba(rgb, 0.22);
      ctx.beginPath();
      ctx.moveTo(p[0][0], p[0][1]);
      ctx.lineTo(p[1][0], p[1][1]);
      ctx.lineTo(p[2][0], p[2][1]);
      ctx.closePath();
      ctx.fill();

      // Outer & inner geometric lines
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx - halfW, botY);
      ctx.lineTo(cx + halfW, botY);
      ctx.closePath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx, botY);
      ctx.moveTo(cx - halfW * 0.5, (topY + botY) * 0.5);
      ctx.lineTo(cx + halfW * 0.5, (topY + botY) * 0.5);
      ctx.stroke();
      ctx.restore();
    }

    _drawCubesPreview(ctx, w, h, t, rgb, showViews) {
      const cx = showViews ? w * 0.36 : w * 0.5;
      const cy = h * 0.62;
      const s = 15;
      const bob = Math.sin(t * 2.1) * 2.5;
      const cubes = [
        [0, 0, 0], [1, 0, 0], [0, 1, 0],
        [0, 0, 1], [1, 0, 1], [0, 0, 2]
      ];

      const drawIsoCube = (gx, gy, gz) => {
        const ix = cx + (gx - gy) * s * 0.88;
        const iy = cy + (gx + gy) * s * 0.48 - gz * s * 0.96 + bob;
        // Top face
        ctx.fillStyle = rgba(rgb, 0.28);
        ctx.beginPath();
        ctx.moveTo(ix, iy - s * 0.96);
        ctx.lineTo(ix + s * 0.88, iy - s * 0.48);
        ctx.lineTo(ix, iy);
        ctx.lineTo(ix - s * 0.88, iy - s * 0.48);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Left face
        ctx.fillStyle = rgba(rgb, 0.52);
        ctx.beginPath();
        ctx.moveTo(ix - s * 0.88, iy - s * 0.48);
        ctx.lineTo(ix, iy);
        ctx.lineTo(ix, iy + s * 0.96);
        ctx.lineTo(ix - s * 0.88, iy + s * 0.48);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Right face
        ctx.fillStyle = rgba(rgb, 0.78);
        ctx.beginPath();
        ctx.moveTo(ix + s * 0.88, iy - s * 0.48);
        ctx.lineTo(ix, iy);
        ctx.lineTo(ix, iy + s * 0.96);
        ctx.lineTo(ix + s * 0.88, iy + s * 0.48);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };

      ctx.save();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.lineJoin = 'round';
      cubes.forEach(([x, y, z]) => drawIsoCube(x, y, z));

      if (showViews) {
        // Mini Top / Front projection grid on the right
        const gx0 = w * 0.62;
        const gy0 = h * 0.26;
        const cs = 14;
        const cells = [[0, 0], [1, 0], [0, 1], [0, 2]];
        ctx.strokeStyle = rgba(rgb, 0.45);
        ctx.lineWidth = 1.5;
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const filled = cells.some(([fc, fr]) => fc === c && fr === 2 - r);
            ctx.fillStyle = filled ? rgba(rgb, 0.72) : '#FFFFFF';
            ctx.beginPath();
            ctx.roundRect(gx0 + c * (cs + 3), gy0 + r * (cs + 3), cs, cs, 3);
            ctx.fill();
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }
  }

  global.MC_HubCanvasEngine = HubCanvasEngine;
})(window);
