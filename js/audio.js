/* Data Detective — Procedural Web Audio Synthesizer (Zero External Files) */
(function (DD) {
  'use strict';

  function AudioManager() {
    this.ctx = null;
    this.muted = !DD.utils.safeStorageGet(DD.CONSTANTS.STORAGE_SOUND_KEY, true);
  }

  AudioManager.prototype._ensureContext = function () {
    if (this.muted) return null;
    if (!this.ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch (err) {
        return null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(function () {});
    }
    return this.ctx;
  };

  AudioManager.prototype.unlock = function () {
    this._ensureContext();
  };

  AudioManager.prototype.toggleMute = function () {
    this.muted = !this.muted;
    DD.utils.safeStorageSet(DD.CONSTANTS.STORAGE_SOUND_KEY, !this.muted);
    if (!this.muted) {
      this.playTone(580, 0.07, 'sine', 0.08);
    }
    return this.muted;
  };

  AudioManager.prototype.playTone = function (freq, duration, type, gainVal, delaySec) {
    var ctx = this._ensureContext();
    if (!ctx) return;

    var start = ctx.currentTime + (delaySec || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainVal || 0.1, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  };

  AudioManager.prototype.playPickup = function () {
    this.playTone(523.25, 0.09, 'triangle', 0.11, 0);
    this.playTone(783.99, 0.14, 'triangle', 0.11, 0.07);
  };

  AudioManager.prototype.playScan = function () {
    var ctx = this._ensureContext();
    if (!ctx) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  };

  AudioManager.prototype.playSwitch = function () {
    this.playTone(440, 0.07, 'square', 0.06, 0);
    this.playTone(660, 0.12, 'triangle', 0.09, 0.06);
  };

  AudioManager.prototype.playHit = function () {
    this.playTone(170, 0.16, 'sawtooth', 0.11, 0);
    this.playTone(115, 0.22, 'sawtooth', 0.09, 0.08);
  };

  AudioManager.prototype.playSuccess = function () {
    this.playTone(523.25, 0.11, 'triangle', 0.1, 0);
    this.playTone(659.25, 0.11, 'triangle', 0.1, 0.08);
    this.playTone(783.99, 0.18, 'triangle', 0.12, 0.16);
  };

  AudioManager.prototype.playError = function () {
    this.playTone(230, 0.12, 'sawtooth', 0.08, 0);
    this.playTone(190, 0.15, 'sawtooth', 0.08, 0.1);
  };

  AudioManager.prototype.playVictory = function () {
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      this.playTone(notes[i], 0.18, 'triangle', 0.12, i * 0.1);
    }
  };

  DD.AudioManager = AudioManager;
})(window.DataDetective);
