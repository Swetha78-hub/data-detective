/* Data Detective — Keyboard & Touch Input Handler */
(function (DD) {
  'use strict';

  function InputManager() {
    this.keys = Object.create(null);
    this.justPressed = Object.create(null);
    this.virtualDirs = { up: false, down: false, left: false, right: false };
    this.virtualDash = false;
    this.bound = false;
  }

  InputManager.prototype.attach = function (touchContainer) {
    if (this.bound) return;
    this.bound = true;

    var self = this;

    window.addEventListener('keydown', function (e) {
      var code = e.code;
      // Prevent page scrolling with Arrow keys or Spacebar during gameplay
      if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' ||
          code === 'ArrowRight' || code === 'Space' || code === 'Tab') {
        var tag = e.target && e.target.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          e.preventDefault();
        }
      }
      if (!self.keys[code]) {
        self.justPressed[code] = true;
      }
      self.keys[code] = true;
    });

    window.addEventListener('keyup', function (e) {
      self.keys[e.code] = false;
    });

    window.addEventListener('blur', function () {
      self.clearAll();
    });

    if (touchContainer) {
      var dirButtons = touchContainer.querySelectorAll('[data-dir]');
      dirButtons.forEach(function (btn) {
        var dir = btn.getAttribute('data-dir');
        var setActive = function (val, ev) {
          if (ev) ev.preventDefault();
          self.virtualDirs[dir] = val;
          btn.classList.toggle('active', val);
        };
        btn.addEventListener('pointerdown', function (ev) { setActive(true, ev); });
        btn.addEventListener('pointerup', function (ev) { setActive(false, ev); });
        btn.addEventListener('pointerleave', function () { setActive(false); });
        btn.addEventListener('pointercancel', function () { setActive(false); });
      });

      var btnInteract = document.getElementById('btnTouchInteract');
      var btnScan = document.getElementById('btnTouchScan');
      var btnDash = document.getElementById('btnTouchDash');

      if (btnInteract) {
        btnInteract.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          self.justPressed['KeyE'] = true;
        });
      }
      if (btnScan) {
        btnScan.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          self.justPressed['Space'] = true;
        });
      }
      if (btnDash) {
        btnDash.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          self.virtualDash = true;
        });
        btnDash.addEventListener('pointerup', function () { self.virtualDash = false; });
        btnDash.addEventListener('pointerleave', function () { self.virtualDash = false; });
      }
    }
  };

  InputManager.prototype.clearAll = function () {
    this.keys = Object.create(null);
    this.justPressed = Object.create(null);
    this.virtualDirs = { up: false, down: false, left: false, right: false };
    this.virtualDash = false;
  };

  InputManager.prototype.consumeJustPressed = function (codes) {
    for (var i = 0; i < codes.length; i++) {
      if (this.justPressed[codes[i]]) {
        delete this.justPressed[codes[i]];
        return true;
      }
    }
    return false;
  };

  InputManager.prototype.flushJustPressed = function () {
    this.justPressed = Object.create(null);
  };

  InputManager.prototype.getMoveVector = function () {
    var x = 0;
    var y = 0;
    if (this.keys['KeyA'] || this.keys['ArrowLeft'] || this.virtualDirs.left) x -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight'] || this.virtualDirs.right) x += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp'] || this.virtualDirs.up) y -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown'] || this.virtualDirs.down) y += 1;

    if (x !== 0 && y !== 0) {
      var inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }
    return { x: x, y: y };
  };

  InputManager.prototype.isDashing = function () {
    return Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.virtualDash);
  };

  DD.InputManager = InputManager;
})(window.DataDetective);
