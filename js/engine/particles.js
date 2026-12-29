/* Data Detective — Canvas Particle & Floating Text System */
(function (DD) {
  'use strict';

  function ParticleSystem() {
    this.particles = [];
    this.rings = [];
    this.popups = [];
  }

  ParticleSystem.prototype.clear = function () {
    this.particles.length = 0;
    this.rings.length = 0;
    this.popups.length = 0;
  };

  ParticleSystem.prototype.burst = function (x, y, color, count, speed) {
    var total = count || 12;
    var baseSpeed = speed || 90;
    for (var i = 0; i < total; i++) {
      var angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.4;
      var spd = baseSpeed * (0.45 + Math.random() * 0.75);
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 2 + Math.random() * 3,
        color: color || '#38bdf8'
      });
    }
    if (this.particles.length > 260) {
      this.particles.splice(0, this.particles.length - 260);
    }
  };

  ParticleSystem.prototype.emitFootstep = function (x, y, color) {
    this.particles.push({
      x: x + (Math.random() - 0.5) * 8,
      y: y + 8 + (Math.random() - 0.5) * 4,
      vx: (Math.random() - 0.5) * 14,
      vy: -8 - Math.random() * 12,
      life: 0.35,
      maxLife: 0.35,
      size: 2.2,
      color: color || 'rgba(148, 163, 184, 0.55)'
    });
  };

  ParticleSystem.prototype.addRing = function (x, y, maxRadius, color) {
    this.rings.push({
      x: x,
      y: y,
      radius: 12,
      maxRadius: maxRadius || 185,
      life: 0.65,
      maxLife: 0.65,
      color: color || '#38bdf8'
    });
  };

  ParticleSystem.prototype.addPopup = function (x, y, text, color) {
    this.popups.push({
      x: x,
      y: y,
      text: text,
      color: color || '#fbbf24',
      life: 1.25,
      maxLife: 1.25
    });
  };

  ParticleSystem.prototype.update = function (dt) {
    var i;
    for (i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }

    for (i = this.rings.length - 1; i >= 0; i--) {
      var r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      var progress = 1 - (r.life / r.maxLife);
      r.radius = 14 + (r.maxRadius - 14) * progress;
    }

    for (i = this.popups.length - 1; i >= 0; i--) {
      var pop = this.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      pop.y -= 24 * dt;
    }
  };

  ParticleSystem.prototype.render = function (ctx) {
    var i;
    for (i = 0; i < this.rings.length; i++) {
      var r = this.rings[i];
      var alpha = DD.utils.clamp(r.life / r.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.16;
      ctx.fillStyle = r.color;
      ctx.fill();
      ctx.restore();
    }

    for (i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      var pAlpha = DD.utils.clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = pAlpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (i = 0; i < this.popups.length; i++) {
      var pop = this.popups[i];
      var popAlpha = DD.utils.clamp(pop.life / (pop.maxLife * 0.6), 0, 1);
      ctx.save();
      ctx.globalAlpha = popAlpha;
      ctx.font = 'bold 13px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  };

  DD.ParticleSystem = ParticleSystem;
})(window.DataDetective);
