/* MathCoco 3D Mini Observatory (v2.3) — Background WASM/Skiko/Font/Texture Pre-Cacher
 * Silently warms:
 *   1. Shared Skiko WASM (../play/shared/<skiko>.wasm) as RAM ArrayBuffer (instantiated inside iframe realm)
 *   2. Standalone Observatory WASM (mc_observatory) as pre-compiled WebAssembly.Module
 *   3. Primary UI fonts (Pretendard Medium/Bold + active CJK font)
 *   4. Tier-1 Earth 2K + SDF + DEM textures so Earth renders smoothly on frame 1 across all devices
 */
(function (global) {
  'use strict';

  const PRETENDARD_MEDIUM = 'https://cdn.jsdelivr.net/gh/fonts-archive/Pretendard/Pretendard-Medium.otf';
  const PRETENDARD_BOLD = 'https://cdn.jsdelivr.net/gh/fonts-archive/Pretendard/Pretendard-Bold.otf';
  const CJK_FONT_BY_LANG = {
    ja: 'https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@main/Sans/OTF/Japanese/NotoSansCJKjp-Bold.otf',
    'zh-tw': 'https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@main/Sans/OTF/TraditionalChinese/NotoSansCJKtc-Bold.otf',
    'zh-cn': 'https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@main/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Bold.otf'
  };
  const KOTLIN_WASM_COMPILE_OPTS = {
    builtins: ['js-string'],
    importedStringConstants: "'"
  };

  function isSaveDataEnabled() {
    try {
      return Boolean(navigator.connection && navigator.connection.saveData);
    } catch (_) {
      return false;
    }
  }

  function resolveAbsUrl(rel) {
    try {
      return new URL(rel, global.location.href).href;
    } catch (_) {
      return rel;
    }
  }

  class ObservatoryPreloader {
    constructor() {
      this.manifest = null;
      this.manifestPromise = null;
      this.bufferPromises = new Map();
      this.compiledPromises = new Map();
      this.listeners = new Set();
      this.totalSteps = 0;
      this.completedSteps = 0;
      this.coreReady = false;
      this.saveData = isSaveDataEnabled();
      this._started = false;
    }

    onStatusChange(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }

    _emit() {
      const pct = this.totalSteps > 0
        ? Math.min(100, Math.round((this.completedSteps / this.totalSteps) * 100))
        : 0;
      const snap = {
        ready: this.coreReady,
        saveData: this.saveData,
        percent: this.coreReady ? 100 : pct
      };
      this.listeners.forEach((fn) => {
        try { fn(snap); } catch (_) {}
      });
    }

    registerServiceWorker() {
      try {
        if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
          navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
        }
      } catch (_) {}
    }

    loadManifest() {
      if (this.manifestPromise) return this.manifestPromise;
      const ver = global.__MC_OBS_MANIFEST_V ? `?v=${encodeURIComponent(global.__MC_OBS_MANIFEST_V)}` : '';
      this.manifestPromise = fetch(`./manifest.json${ver}`, { cache: 'no-cache' })
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        })
        .then((data) => {
          this.manifest = data;
          return data;
        })
        .catch(() => null);
      return this.manifestPromise;
    }

    _fetchBuffer(absUrl, cors) {
      if (this.bufferPromises.has(absUrl)) return this.bufferPromises.get(absUrl);
      const opts = cors ? { mode: 'cors', cache: 'force-cache' } : { credentials: 'same-origin' };
      const p = fetch(absUrl, opts)
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.arrayBuffer();
        })
        .catch((err) => {
          this.bufferPromises.delete(absUrl);
          throw err;
        });
      this.bufferPromises.set(absUrl, p);
      return p;
    }

    _compileKotlinWasm(absUrl) {
      if (this.compiledPromises.has(absUrl)) return this.compiledPromises.get(absUrl);
      const p = this._fetchBuffer(absUrl, false)
        .then((buf) => {
          if (typeof WebAssembly === 'undefined' || typeof WebAssembly.compile !== 'function') return null;
          return WebAssembly.compile(buf, KOTLIN_WASM_COMPILE_OPTS).catch(() => null);
        })
        .catch(() => null);
      this.compiledPromises.set(absUrl, p);
      return p;
    }

    warmAll(langKey, force) {
      if (this._started && !force) return;
      if (!force && this.saveData) {
        this._emit();
        return;
      }
      this._started = true;

      this.loadManifest().then((m) => {
        if (!m) return;

        const coreTasks = [];
        const addTask = (promise) => {
          this.totalSteps += 1;
          const wrapped = Promise.resolve(promise)
            .catch(() => null)
            .finally(() => {
              this.completedSteps += 1;
              this._emit();
            });
          coreTasks.push(wrapped);
        };

        // 1. Shared Skiko WASM bytes (reused from /demo/play/shared/)
        if (m.skiko && m.skiko.url) {
          addTask(this._fetchBuffer(resolveAbsUrl(m.skiko.url), false));
        }
        // 2. Standalone Observatory WASM (fetch + pre-compile)
        if (m.app && m.app.wasm) {
          addTask(this._compileKotlinWasm(resolveAbsUrl(m.app.wasm)));
        }
        // 3. Observatory JS bundle
        if (m.app && m.app.js) {
          addTask(this._fetchBuffer(resolveAbsUrl(m.app.js), false));
        }
        // 4. Primary UI fonts
        addTask(this._fetchBuffer(PRETENDARD_MEDIUM, true));
        addTask(this._fetchBuffer(PRETENDARD_BOLD, true));
        if (CJK_FONT_BY_LANG[langKey]) {
          addTask(this._fetchBuffer(CJK_FONT_BY_LANG[langKey], true));
        }

        this._emit();

        Promise.all(coreTasks).then(() => {
          this.coreReady = true;
          this._emit();

          // 5. After core engine is ready, gently stagger Tier-1 Earth 2K textures so network/UI never spikes
          const texList = Array.isArray(m.preloadTextures) ? m.preloadTextures : [];
          texList.forEach((relPath, idx) => {
            global.setTimeout(() => {
              this._fetchBuffer(resolveAbsUrl(relPath), false).catch(() => {});
            }, idx * 70);
          });
        });
      });
    }

    // --- Fast-path hooks read directly by runner.html & ObsDemoShaderEngine.kt ---
    getCompiledModulePromise(url) {
      const abs = resolveAbsUrl(url);
      if (this.compiledPromises.has(abs)) return this.compiledPromises.get(abs);
      const base = abs.split('?')[0];
      for (const [k, v] of this.compiledPromises.entries()) {
        if (k.split('?')[0] === base) return v;
      }
      return null;
    }

    getBufferPromise(url) {
      const abs = resolveAbsUrl(url);
      if (this.bufferPromises.has(abs)) return this.bufferPromises.get(abs);
      const base = abs.split('?')[0];
      for (const [k, v] of this.bufferPromises.entries()) {
        if (k.split('?')[0] === base) return v;
      }
      return null;
    }

    getFontPromise(url) {
      if (this.bufferPromises.has(url)) return this.bufferPromises.get(url);
      return null;
    }
  }

  global.__MC_OBS_PRELOAD = new ObservatoryPreloader();
})(window);
