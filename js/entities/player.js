/* Data Detective — Inspector Nova Player Entity & Canvas Sprite Renderer */
(function (DD) {
  'use strict';

  var C = DD.CONSTANTS;

  function Player(col, row) {
    this.x = (col + 0.5) * C.TILE_SIZE;
    this.y = (row + 0.5) * C.TILE_SIZE;
    this.radius = C.PLAYER_RADIUS;
    this.angle = -Math.PI / 2;
    this.vx = 0;
    this.vy = 0;
    this.walkPhase = 0;
    this.idleTime = 0;
    this.isMoving = false;
    this.isDashing = false;
    this.animState = 'idle';
    this.footstepTimer = 0;

    this.integrity = C.PLAYER_MAX_INTEGRITY;
    this.maxIntegrity = C.PLAYER_MAX_INTEGRITY;
    this.stamina = C.PLAYER_STAMINA_MAX;
    this.scanCooldown = 0;
    this.scanAnimTimer = 0;
    this.invulnTimer = 0;
    this.dashTrailTimer = 0;
    this.dashTrail = [];
    this.compassTimer = 0;
    this.exhaustedLock = false;
  }

  Player.prototype.update = function (dt, input, levelWidth, levelHeight, isSolidFn, particles) {
    this.idleTime += dt;

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }
    if (this.scanCooldown > 0) {
      this.scanCooldown = Math.max(0, this.scanCooldown - dt);
    }
    if (this.scanAnimTimer > 0) {
      this.scanAnimTimer = Math.max(0, this.scanAnimTimer - dt);
    }
    if (this.compassTimer > 0) {
      this.compassTimer = Math.max(0, this.compassTimer - dt);
    }

    // Age dash afterimages
    for (var t = this.dashTrail.length - 1; t >= 0; t--) {
      this.dashTrail[t].life -= dt;
      if (this.dashTrail[t].life <= 0) {
        this.dashTrail.splice(t, 1);
      }
    }

    var move = input.getMoveVector();
    var hasInput = (move.x !== 0 || move.y !== 0);

    var wantsDash = input.isDashing() && hasInput && !this.exhaustedLock && this.stamina > 4;
    this.isDashing = wantsDash;
    var speed = C.PLAYER_SPEED;

    if (wantsDash) {
      speed = C.PLAYER_DASH_SPEED;
      this.stamina = Math.max(0, this.stamina - C.PLAYER_DASH_COST * dt);
      if (this.stamina <= 0) {
        this.exhaustedLock = true;
      }
      this.dashTrailTimer += dt;
      if (this.dashTrailTimer >= 0.045) {
        this.dashTrailTimer = 0;
        this.dashTrail.push({ x: this.x, y: this.y, angle: this.angle, life: 0.22, maxLife: 0.22 });
        if (this.dashTrail.length > 5) this.dashTrail.shift();
        if (particles) {
          particles.emitFootstep(this.x, this.y, 'rgba(56, 189, 248, 0.78)');
        }
      }
    } else {
      this.stamina = Math.min(C.PLAYER_STAMINA_MAX, this.stamina + C.PLAYER_STAMINA_REGEN * dt);
      if (this.exhaustedLock && this.stamina >= 25) {
        this.exhaustedLock = false;
      }
    }

    // Smooth acceleration & deceleration for responsive keyboard movement
    var targetVx = move.x * speed;
    var targetVy = move.y * speed;
    var smoothing = hasInput ? 18 : 16;
    var blend = 1 - Math.exp(-smoothing * dt);
    this.vx = DD.utils.lerp(this.vx, targetVx, blend);
    this.vy = DD.utils.lerp(this.vy, targetVy, blend);

    // Snap tiny residual velocity to zero when stopped
    if (!hasInput && Math.abs(this.vx) < 2) this.vx = 0;
    if (!hasInput && Math.abs(this.vy) < 2) this.vy = 0;

    var actualSpeed = Math.hypot(this.vx, this.vy);
    this.isMoving = actualSpeed > 8;

    if (hasInput) {
      var targetAngle = Math.atan2(move.y, move.x);
      var diff = DD.utils.normalizeAngle(targetAngle - this.angle);
      this.angle += diff * Math.min(1, dt * 16);
    }

    if (this.vx !== 0 || this.vy !== 0) {
      var prevX = this.x;
      var prevY = this.y;
      var nextPos = DD.collision.moveWithSlide(
        this.x,
        this.y,
        this.vx * dt,
        this.vy * dt,
        this.radius,
        levelWidth,
        levelHeight,
        isSolidFn
      );
      this.x = DD.utils.clamp(nextPos.x, this.radius, levelWidth * C.TILE_SIZE - this.radius);
      this.y = DD.utils.clamp(nextPos.y, this.radius, levelHeight * C.TILE_SIZE - this.radius);

      // Clear blocked velocity axis so movement feels crisp against walls & boundaries
      if (Math.abs(this.x - prevX) < 0.001) this.vx = 0;
      if (Math.abs(this.y - prevY) < 0.001) this.vy = 0;

      if (this.isMoving) {
        this.walkPhase += dt * (wantsDash ? 17 : 11) * DD.utils.clamp(actualSpeed / C.PLAYER_SPEED, 0.4, 1.8);
        this.footstepTimer += dt;
        if (this.footstepTimer >= (wantsDash ? 0.13 : 0.27) && particles) {
          this.footstepTimer = 0;
          particles.emitFootstep(this.x, this.y, 'rgba(148, 163, 184, 0.48)');
        }
      }
    } else {
      this.footstepTimer = 0.2;
    }

    if (this.invulnTimer > 1.1) this.animState = 'hurt';
    else if (this.scanAnimTimer > 0) this.animState = 'scan';
    else if (this.isDashing) this.animState = 'dash';
    else if (this.isMoving) this.animState = 'walk';
    else this.animState = 'idle';
  };

  Player.prototype.canScan = function () {
    return this.scanCooldown <= 0;
  };

  Player.prototype.triggerScan = function () {
    this.scanCooldown = C.SCAN_COOLDOWN;
    this.scanAnimTimer = 0.55;
    this.compassTimer = 4.0;
  };

  Player.prototype.takeDamage = function (amount) {
    if (this.invulnTimer > 0) return false;
    this.integrity = Math.max(0, this.integrity - (amount || 1));
    this.invulnTimer = C.PLAYER_INVULN_DURATION;
    return true;
  };

  Player.prototype.heal = function (amount) {
    if (this.integrity >= this.maxIntegrity) return false;
    this.integrity = Math.min(this.maxIntegrity, this.integrity + (amount || 1));
    return true;
  };

  /**
   * Pure Canvas 2D shape & animation renderer for Inspector Nova.
   * Shared between the live gameplay canvas and the Title Screen detective showcase.
   */
  DD.DetectiveSprite = {
    draw: function (ctx, opts) {
      var x = opts.x || 0;
      var y = opts.y || 0;
      var angle = opts.angle || 0;
      var scale = opts.scale || 1;
      var walkPhase = opts.walkPhase || 0;
      var idleTime = opts.idleTime || 0;
      var isMoving = Boolean(opts.isMoving);
      var isDashing = Boolean(opts.isDashing);
      var scanProgress = opts.scanProgress || 0; // 0..1 when scanning
      var accent = opts.accent || '#38bdf8';
      var showCone = opts.showCone !== false;
      var dashTrail = opts.dashTrail || [];

      // Dash coat-tail afterimages
      for (var i = 0; i < dashTrail.length; i++) {
        var tr = dashTrail[i];
        var alpha = DD.utils.clamp(tr.life / tr.maxLife, 0, 1) * 0.35;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(tr.x, tr.y);
        ctx.rotate(tr.angle);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.ellipse(-2, 0, 11 * scale, 13 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      // Idle breathing & walk bounce
      var breathe = isMoving ? Math.abs(Math.sin(walkPhase)) * 1.1 : Math.sin(idleTime * 2.8) * 0.5;
      var scanSweep = scanProgress > 0 ? Math.sin(scanProgress * Math.PI) * 0.55 : 0;

      // Subtle Bureau identification ring beneath feet
      ctx.strokeStyle = scanProgress > 0 ? 'rgba(56, 189, 248, 0.72)' : 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = scanProgress > 0 ? 2 : 1.2;
      ctx.beginPath();
      ctx.arc(0, 1, 16 + (scanProgress > 0 ? Math.sin(scanProgress * Math.PI) * 5 : 0), 0, Math.PI * 2);
      ctx.stroke();

      // Directional detective flashlight / inspection cone
      if (showCone) {
        var coneLen = scanProgress > 0 ? 168 : 138;
        var grad = ctx.createRadialGradient(0, 0, 8, 0, 0, coneLen);
        grad.addColorStop(0, scanProgress > 0 ? 'rgba(56, 189, 248, 0.34)' : 'rgba(224, 242, 254, 0.22)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, coneLen, angle - 0.42 + scanSweep * 0.35, angle + 0.42 + scanSweep * 0.35);
        ctx.closePath();
        ctx.fill();
      }

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
      ctx.beginPath();
      ctx.ellipse(0, 10, 12.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(angle);
      if (isDashing) {
        ctx.scale(1.12, 0.92);
      }

      // 1. Animated boots (alternating stride)
      var stride = isMoving ? Math.sin(walkPhase) * 5.2 : 0;
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(stride + 1, -7.2, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(-stride + 1, 7.2, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 2. Classic camel trench coat tail & shoulders with subtle coat sway
      var coatSway = isMoving ? Math.sin(walkPhase) * 0.08 : 0;
      ctx.save();
      ctx.rotate(coatSway);

      // Coat body (tapered detective trench coat shape)
      ctx.fillStyle = '#c89248';
      ctx.strokeStyle = '#78501c';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-11, -9);
      ctx.quadraticCurveTo(-14, 0, -11, 9);
      ctx.quadraticCurveTo(2, 13.5, 9, 8.5);
      ctx.quadraticCurveTo(11, 0, 9, -8.5);
      ctx.quadraticCurveTo(2, -13.5, -11, -9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Coat lapels & belt trim
      ctx.fillStyle = '#9a6b2f';
      ctx.beginPath();
      ctx.moveTo(4, -7);
      ctx.lineTo(10, -3.5);
      ctx.lineTo(7.5, 0);
      ctx.lineTo(10, 3.5);
      ctx.lineTo(4, 7);
      ctx.closePath();
      ctx.fill();

      // Cyan Data Bureau badge pin on left chest lapel
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(6.5, -5.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();

      // 3. Left arm swing (counter to right magnifying hand)
      var leftArmSwing = isMoving ? -Math.sin(walkPhase) * 2.5 : 0;
      ctx.fillStyle = '#b47e37';
      ctx.beginPath();
      ctx.ellipse(2 + leftArmSwing, -11, 4.2, 2.8, 0.25, 0, Math.PI * 2);
      ctx.fill();

      // 4. Right hand holding Detective Magnifying Glass (swings when walking / sweeps when scanning)
      var glassSwing = (isMoving ? Math.sin(walkPhase) * 2.4 : Math.sin(idleTime * 2.2) * 0.7) + (scanProgress > 0 ? 3.5 : 0);
      ctx.save();
      ctx.translate(6 + glassSwing * 0.4, 9.5);
      ctx.rotate(-0.35 + scanSweep);

      // Sleeve cuff & hand
      ctx.fillStyle = '#b47e37';
      ctx.beginPath();
      ctx.ellipse(-2, 0, 4.5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Magnifying glass wooden/dark handle
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.lineTo(7.5, -2.5);
      ctx.stroke();

      // Magnifying glass golden rim & glowing cyan scanner lens
      var lensX = 11.5;
      var lensY = -4;
      ctx.fillStyle = scanProgress > 0 ? 'rgba(56, 189, 248, 0.68)' : 'rgba(56, 189, 248, 0.34)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lensX, lensY, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Lens specular highlight glint
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(lensX - 2.3, lensY - 1.8);
      ctx.lineTo(lensX - 0.5, lensY - 3.2);
      ctx.stroke();
      ctx.restore();

      // 5. Head & eyes peeking forward beneath fedora
      ctx.fillStyle = '#f1c29b';
      ctx.beginPath();
      ctx.arc(2.5, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();

      // Glowing cyber-detective visor / eyes
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(5.2, -3.8, 2.6, 7.6);
      ctx.fillStyle = scanProgress > 0 ? '#7dd3fc' : '#38bdf8';
      ctx.fillRect(5.8, -2.9, 1.6, 2.1);
      ctx.fillRect(5.8, 0.9, 1.6, 2.1);

      // 6. Iconic Detective Fedora Hat (brim + crown + gold band)
      var hatBob = breathe * 0.45;
      ctx.save();
      ctx.translate(-0.8 + hatBob * 0.25, 0);

      // Outer brim
      ctx.fillStyle = '#3b2f2f';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9.8, 10.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Gold hatband
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.ellipse(-0.5, 0, 6.5, 7.1, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Fedora pinched crown
      ctx.fillStyle = '#4e3f3f';
      ctx.beginPath();
      ctx.ellipse(-0.8, 0, 5.4, 5.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Center crease line
      ctx.strokeStyle = '#292020';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(3, 0);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }
  };

  DD.Player = Player;
})(window.DataDetective);
