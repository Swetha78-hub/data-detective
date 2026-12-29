/* Data Detective — Inspector Nova Player Entity */
(function (DD) {
  'use strict';

  var C = DD.CONSTANTS;

  function Player(col, row) {
    this.x = (col + 0.5) * C.TILE_SIZE;
    this.y = (row + 0.5) * C.TILE_SIZE;
    this.radius = C.PLAYER_RADIUS;
    this.angle = -Math.PI / 2;
    this.walkPhase = 0;
    this.isMoving = false;
    this.footstepTimer = 0;

    this.integrity = C.PLAYER_MAX_INTEGRITY;
    this.maxIntegrity = C.PLAYER_MAX_INTEGRITY;
    this.stamina = C.PLAYER_STAMINA_MAX;
    this.scanCooldown = 0;
    this.invulnTimer = 0;
    this.dashTrailTimer = 0;
    this.compassTimer = 0;
    this.exhaustedLock = false;
  }

  Player.prototype.update = function (dt, input, levelWidth, levelHeight, isSolidFn, particles) {
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }
    if (this.scanCooldown > 0) {
      this.scanCooldown = Math.max(0, this.scanCooldown - dt);
    }
    if (this.compassTimer > 0) {
      this.compassTimer = Math.max(0, this.compassTimer - dt);
    }

    var move = input.getMoveVector();
    this.isMoving = (move.x !== 0 || move.y !== 0);

    var wantsDash = input.isDashing() && this.isMoving && !this.exhaustedLock && this.stamina > 4;
    var speed = C.PLAYER_SPEED;

    if (wantsDash) {
      speed = C.PLAYER_DASH_SPEED;
      this.stamina = Math.max(0, this.stamina - C.PLAYER_DASH_COST * dt);
      if (this.stamina <= 0) {
        this.exhaustedLock = true;
      }
      this.dashTrailTimer += dt;
      if (this.dashTrailTimer >= 0.05 && particles) {
        this.dashTrailTimer = 0;
        particles.emitFootstep(this.x, this.y, 'rgba(56, 189, 248, 0.75)');
      }
    } else {
      this.stamina = Math.min(C.PLAYER_STAMINA_MAX, this.stamina + C.PLAYER_STAMINA_REGEN * dt);
      if (this.exhaustedLock && this.stamina >= 25) {
        this.exhaustedLock = false;
      }
    }

    if (this.isMoving) {
      var targetAngle = Math.atan2(move.y, move.x);
      var diff = DD.utils.normalizeAngle(targetAngle - this.angle);
      this.angle += diff * Math.min(1, dt * 16);

      var dx = move.x * speed * dt;
      var dy = move.y * speed * dt;
      var nextPos = DD.collision.moveWithSlide(
        this.x,
        this.y,
        dx,
        dy,
        this.radius,
        levelWidth,
        levelHeight,
        isSolidFn
      );
      this.x = nextPos.x;
      this.y = nextPos.y;
      this.walkPhase += dt * (wantsDash ? 16 : 10);

      this.footstepTimer += dt;
      if (this.footstepTimer >= (wantsDash ? 0.14 : 0.28) && particles) {
        this.footstepTimer = 0;
        particles.emitFootstep(this.x, this.y, 'rgba(148, 163, 184, 0.45)');
      }
    } else {
      this.footstepTimer = 0.2;
    }
  };

  Player.prototype.canScan = function () {
    return this.scanCooldown <= 0;
  };

  Player.prototype.triggerScan = function () {
    this.scanCooldown = C.SCAN_COOLDOWN;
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

  DD.Player = Player;
})(window.DataDetective);
