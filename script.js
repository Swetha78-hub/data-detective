/* Data Detective — Connected Entry Script, Responsive Stage & Rendering System */
(function (DD) {
  'use strict';

  var C = DD.CONSTANTS;

  /**
   * Fits the 16:10 HTML5 Canvas container inside the available single-screen viewport
   * without scrollbars and synchronizes CanvasRenderer backing-store resolution & DPR.
   */
  function ResponsiveStage(options) {
    this.stageEl = options.stageEl;
    this.containerEl = options.containerEl;
    this.renderer = options.renderer;
    this.aspectRatio = C.CANVAS_WIDTH / C.CANVAS_HEIGHT; // 16:10 (1.6)
    this.resizeObserver = null;
    this._onResize = this.fit.bind(this);
  }

  ResponsiveStage.prototype.mount = function () {
    this.fit();
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onResize);

    if (typeof window.ResizeObserver === 'function' && this.stageEl) {
      this.resizeObserver = new window.ResizeObserver(this._onResize);
      this.resizeObserver.observe(this.stageEl);
    }
  };

  ResponsiveStage.prototype.fit = function () {
    if (!this.stageEl || !this.containerEl) return;

    var availW = this.stageEl.clientWidth || C.CANVAS_WIDTH;
    var availH = this.stageEl.clientHeight || C.CANVAS_HEIGHT;
    if (availW <= 0 || availH <= 0) return;

    var fitW = availW;
    var fitH = fitW / this.aspectRatio;

    if (fitH > availH) {
      fitH = availH;
      fitW = fitH * this.aspectRatio;
    }

    fitW = Math.max(240, Math.floor(fitW));
    fitH = Math.max(150, Math.floor(fitH));

    this.containerEl.style.setProperty('--stage-w', fitW + 'px');
    this.containerEl.style.setProperty('--stage-h', fitH + 'px');

    if (this.renderer && typeof this.renderer.resize === 'function') {
      this.renderer.resize(fitW, fitH);
    }
  };

  ResponsiveStage.prototype.destroy = function () {
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('orientationchange', this._onResize);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  };

  /**
   * Coordinates the single-screen requestAnimationFrame render loop, delta-time clamping,
   * tab-visibility clock safety, and stage refits when UI layout changes (e.g. HUD shows/hides).
   */
  function RenderingSystem(game, stage) {
    this.game = game;
    this.stage = stage;
    this.rafId = 0;
    this.running = false;
    this.lastTime = 0;
    this.lastHudHidden = null;
    this._boundLoop = this._loop.bind(this);
    this._boundVisibility = this._onVisibilityChange.bind(this);
  }

  RenderingSystem.prototype.start = function () {
    if (this.running) return;
    this.running = true;
    this.game._externalLoop = true;
    this.lastTime = 0;
    document.addEventListener('visibilitychange', this._boundVisibility);
    this.stage.mount();
    this.rafId = window.requestAnimationFrame(this._boundLoop);
  };

  RenderingSystem.prototype.stop = function () {
    this.running = false;
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    document.removeEventListener('visibilitychange', this._boundVisibility);
    this.stage.destroy();
  };

  RenderingSystem.prototype._onVisibilityChange = function () {
    if (document.hidden) {
      if (this.game && this.game.input) {
        this.game.input.clearAll();
      }
      this.lastTime = 0;
    } else {
      this.lastTime = 0;
      this.stage.fit();
    }
  };

  RenderingSystem.prototype._loop = function (timestamp) {
    if (!this.running) return;

    if (!this.lastTime) this.lastTime = timestamp;
    var dt = Math.min(0.05, Math.max(0.001, (timestamp - this.lastTime) / 1000));
    this.lastTime = timestamp;

    // Refit stage immediately whenever HUD visibility switches (Title <-> Playing)
    var hudEl = document.getElementById('hud');
    if (hudEl) {
      var hudHidden = hudEl.classList.contains('hidden');
      if (hudHidden !== this.lastHudHidden) {
        this.lastHudHidden = hudHidden;
        this.stage.fit();
      }
    }

    this.game.step(dt);
    this.rafId = window.requestAnimationFrame(this._boundLoop);
  };

  DD.ResponsiveStage = ResponsiveStage;
  DD.RenderingSystem = RenderingSystem;

  document.addEventListener('DOMContentLoaded', function () {
    if (DD.instance) return;

    var game = new DD.Game();
    var stage = new ResponsiveStage({
      stageEl: document.querySelector('.stage-wrapper'),
      containerEl: document.getElementById('canvasContainer'),
      renderer: game.renderer
    });
    var renderSystem = new RenderingSystem(game, stage);

    DD.instance = game;
    DD.stage = stage;
    DD.renderSystem = renderSystem;

    renderSystem.start();
  });
})(window.DataDetective);
