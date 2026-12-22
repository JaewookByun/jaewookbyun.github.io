/* MathCoco Play — Background WASM/Font/CNN Pre-Cacher & Pre-Compiler
 * Runs silently on the HTML/Canvas landing screen so starting a quiz has
 * ~0ms network wait and ~0ms WebAssembly compilation wait.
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

  class PlayPreloader {
    constructor() {
      this.manifest = null;
      this.manifestPromise = null;
      // Map<absUrl, Promise<ArrayBuffer>>
      this.bufferPromises = new Map();
      // Map<absUrl, Promise<WebAssembly.Module | null>>
      this.compiledPromises = new Map();
      // Map<slug, 'idle' | 'loading' | 'ready' | 'error'>
      this.moduleStatus = new Map();
      this.skikoReady = false;
      this.listeners = new Set();
    }

    onStatusChange(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }

    _emit(slug) {
      this.listeners.forEach((fn) => {
        try { fn(slug, this.getModuleState(slug)); } catch (_) {}
      });
    }

    getModuleState(slug) {
      const modSt = this.moduleStatus.get(slug) || 'idle';
      if (modSt === 'ready' && this.skikoReady) return 'ready';
      if (modSt === 'loading' || (!this.skikoReady && this.manifest)) return 'loading';
      return modSt;
    }

    registerServiceWorker() {
      try {
        if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
          navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
        }
      } catch (_) {}
    }

    loadManifest() {
      if (this.manifestPromise) return this.manifestPromise;
      const ver = global.__MC_PLAY_MANIFEST_V ? `?v=${encodeURIComponent(global.__MC_PLAY_MANIFEST_V)}` : '';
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

    _compileWasm(absUrl, withKotlinBuiltins) {
      if (this.compiledPromises.has(absUrl)) return this.compiledPromises.get(absUrl);
      const p = this._fetchBuffer(absUrl, false)
        .then((buf) => {
          if (typeof WebAssembly === 'undefined' || typeof WebAssembly.compile !== 'function') return null;
          const compileCall = withKotlinBuiltins
            ? WebAssembly.compile(buf, KOTLIN_WASM_COMPILE_OPTS)
            : WebAssembly.compile(buf);
          return compileCall.catch(() => null);
        })
        .catch(() => null);
      this.compiledPromises.set(absUrl, p);
      return p;
    }

    warmCoreAssets(langKey) {
      if (isSaveDataEnabled()) return;
      this.loadManifest().then((m) => {
        if (!m) return;
        // 1. Shared skiko.wasm (prefetch bytes into RAM + SW cache; instantiated in iframe realm to preserve Emscripten instanceof check)
        if (m.skiko && m.skiko.url) {
          const skikoAbs = resolveAbsUrl(m.skiko.url);
          this._fetchBuffer(skikoAbs, false).then(() => {
            this.skikoReady = true;
            this._emit('*');
          }).catch(() => {});
        }
        // 2. Shared handwriting CNN weights (130 KB)
        if (m.cnnUrl) {
          this._fetchBuffer(resolveAbsUrl(m.cnnUrl), false).catch(() => {});
        }
        // 3. Primary UI fonts (Pretendard Medium + Bold + optional CJK)
        this._fetchBuffer(PRETENDARD_MEDIUM, true).catch(() => {});
        this._fetchBuffer(PRETENDARD_BOLD, true).catch(() => {});
        if (CJK_FONT_BY_LANG[langKey]) {
          this._fetchBuffer(CJK_FONT_BY_LANG[langKey], true).catch(() => {});
        }
      });
    }

    warmModule(slug, force) {
      if (!slug) return Promise.resolve();
      if (!force && isSaveDataEnabled()) return Promise.resolve();
      const cur = this.moduleStatus.get(slug);
      if (cur === 'ready' || cur === 'loading') return Promise.resolve();

      this.moduleStatus.set(slug, 'loading');
      this._emit(slug);

      return this.loadManifest().then((m) => {
        const entry = m && m.modules && m.modules[slug];
        if (!entry) {
          this.moduleStatus.set(slug, 'error');
          this._emit(slug);
          return;
        }
        const tasks = [];
        // Ensure shared skiko.wasm bytes are warming
        if (m.skiko && m.skiko.url) {
          const skikoAbs = resolveAbsUrl(m.skiko.url);
          tasks.push(
            this._fetchBuffer(skikoAbs, false).then(() => {
              this.skikoReady = true;
            })
          );
        }
        if (entry.wasm) {
          const wasmAbs = resolveAbsUrl(entry.wasm);
          tasks.push(this._compileWasm(wasmAbs, true));
        }
        if (entry.js) {
          const jsAbs = resolveAbsUrl(entry.js);
          tasks.push(this._fetchBuffer(jsAbs, false).catch(() => null));
        }
        return Promise.all(tasks).then(() => {
          this.moduleStatus.set(slug, 'ready');
          this._emit(slug);
        }).catch(() => {
          this.moduleStatus.set(slug, 'idle');
          this._emit(slug);
        });
      });
    }

    // --- Fast-path hooks read directly by same-origin runner.html iframe ---
    getCompiledModulePromise(url) {
      const abs = resolveAbsUrl(url);
      if (this.compiledPromises.has(abs)) return this.compiledPromises.get(abs);
      // Match by filename suffix in case query strings differ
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

  global.__MC_PRELOAD = new PlayPreloader();
})(window);
