/* Data Detective — 2D HTML5 Canvas World & Sprite Renderer */
(function (DD) {
  'use strict';

  var C = DD.CONSTANTS;
  var TILE = C.TILE_SIZE;

  function CanvasRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.displayWidth = C.CANVAS_WIDTH;
    this.displayHeight = C.CANVAS_HEIGHT;
    this.scaleX = 1;
    this.scaleY = 1;
    this.camX = 0;
    this.camY = 0;
    this.shakeTimer = 0;
    this.time = 0;
    this.resize(C.CANVAS_WIDTH, C.CANVAS_HEIGHT);
  }

  CanvasRenderer.prototype.resize = function (displayWidth, displayHeight) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (displayWidth && displayHeight) {
      this.displayWidth = Math.max(160, Math.round(displayWidth));
      this.displayHeight = Math.max(100, Math.round(displayHeight));
    }
    var pixelW = Math.max(1, Math.round(this.displayWidth * this.dpr));
    var pixelH = Math.max(1, Math.round(this.displayHeight * this.dpr));

    if (this.canvas.width !== pixelW || this.canvas.height !== pixelH) {
      this.canvas.width = pixelW;
      this.canvas.height = pixelH;
    }

    this.scaleX = pixelW / C.CANVAS_WIDTH;
    this.scaleY = pixelH / C.CANVAS_HEIGHT;
    this.beginFrame();
  };

  CanvasRenderer.prototype.beginFrame = function () {
    this.ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
  };

  CanvasRenderer.prototype.getMetrics = function () {
    return {
      logicalWidth: C.CANVAS_WIDTH,
      logicalHeight: C.CANVAS_HEIGHT,
      displayWidth: this.displayWidth,
      displayHeight: this.displayHeight,
      backingWidth: this.canvas.width,
      backingHeight: this.canvas.height,
      dpr: this.dpr,
      scaleX: this.scaleX,
      scaleY: this.scaleY
    };
  };

  CanvasRenderer.prototype.triggerShake = function (duration) {
    this.shakeTimer = Math.max(this.shakeTimer, duration || 0.25);
  };

  CanvasRenderer.prototype.renderTitleBackdrop = function (dt) {
    this.beginFrame();
    this.time += dt;
    var ctx = this.ctx;
    var w = C.CANVAS_WIDTH;
    var h = C.CANVAS_HEIGHT;

    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, w, h);

    // Subtle animated perspective grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    var offset = (this.time * 18) % 48;
    for (var x = -48 + offset; x < w + 48; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (var y = -48 + offset; y < h + 48; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Roving detective searchlights
    var lx = w * 0.5 + Math.cos(this.time * 0.55) * 240;
    var ly = h * 0.5 + Math.sin(this.time * 0.8) * 140;
    var grad = ctx.createRadialGradient(lx, ly, 10, lx, ly, 260);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
    grad.addColorStop(0.5, 'rgba(14, 165, 233, 0.06)');
    grad.addColorStop(1, 'rgba(7, 11, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Floating data motes
    for (var i = 0; i < 24; i++) {
      var px = ((i * 97 + this.time * (18 + (i % 4) * 6)) % (w + 40)) - 20;
      var py = ((i * 61 + Math.sin(this.time + i) * 30) % h + h) % h;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(251, 191, 36, 0.35)' : 'rgba(56, 189, 248, 0.32)';
      ctx.beginPath();
      ctx.arc(px, py, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  };

  CanvasRenderer.prototype.renderWorld = function (dt, world, player, particles, nearestPrompt, guidanceTarget) {
    this.beginFrame();
    this.time += dt;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    var ctx = this.ctx;
    var mapPixelW = world.width * TILE;
    var mapPixelH = world.height * TILE;

    // Smooth camera follow clamped to level bounds
    var targetCamX = DD.utils.clamp(player.x - C.CANVAS_WIDTH / 2, 0, Math.max(0, mapPixelW - C.CANVAS_WIDTH));
    var targetCamY = DD.utils.clamp(player.y - C.CANVAS_HEIGHT / 2, 0, Math.max(0, mapPixelH - C.CANVAS_HEIGHT));
    this.camX = DD.utils.lerp(this.camX, targetCamX, Math.min(1, dt * 10));
    this.camY = DD.utils.lerp(this.camY, targetCamY, Math.min(1, dt * 10));

    var shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 9 : 0;
    var shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 9 : 0;

    ctx.fillStyle = '#060911';
    ctx.fillRect(0, 0, C.CANVAS_WIDTH, C.CANVAS_HEIGHT);

    ctx.save();
    ctx.translate(-Math.round(this.camX + shakeX), -Math.round(this.camY + shakeY));

    this._drawTiles(ctx, world);
    this._drawSwitches(ctx, world);
    this._drawGates(ctx, world);
    this._drawConsole(ctx, world);
    this._drawCollectibles(ctx, world);
    this._drawTerminals(ctx, world);
    this._drawNPCs(ctx, world);
    this._drawEnemies(ctx, world);
    this._drawPlayer(ctx, player, world.level.theme);

    if (particles) {
      particles.render(ctx);
    }

    if (player.compassTimer > 0 && guidanceTarget) {
      this._drawCompassArrow(ctx, player, guidanceTarget);
    }

    if (nearestPrompt) {
      this._drawInteractPrompt(ctx, nearestPrompt.x, nearestPrompt.y - 26, nearestPrompt.label);
    }

    ctx.restore();

    // Subtle noir vignette & minimap in screen space
    this._drawVignette(ctx);
    this._drawMinimap(ctx, world, player);
  };

  CanvasRenderer.prototype._drawTiles = function (ctx, world) {
    var theme = world.level.theme;
    var startCol = Math.max(0, Math.floor(this.camX / TILE) - 1);
    var endCol = Math.min(world.width - 1, Math.ceil((this.camX + C.CANVAS_WIDTH) / TILE) + 1);
    var startRow = Math.max(0, Math.floor(this.camY / TILE) - 1);
    var endRow = Math.min(world.height - 1, Math.ceil((this.camY + C.CANVAS_HEIGHT) / TILE) + 1);

    for (var r = startRow; r <= endRow; r++) {
      for (var c = startCol; c <= endCol; c++) {
        var ch = world.grid[r][c];
        var x = c * TILE;
        var y = r * TILE;

        // Base floor tile
        ctx.fillStyle = ((r + c) % 2 === 0) ? theme.floorA : theme.floorB;
        ctx.fillRect(x, y, TILE, TILE);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);

        // Wall drop shadow onto floor below
        if (r > 0 && world.grid[r - 1][c] === C.TILE_CHAR.WALL && ch !== C.TILE_CHAR.WALL) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
          ctx.fillRect(x, y, TILE, 10);
        }

        if (ch === C.TILE_CHAR.WALL) {
          ctx.fillStyle = theme.wallFace;
          ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = theme.wallTop;
          ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 10);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
          ctx.fillRect(x + 1, y + 1, TILE - 2, 3);
        } else if (ch === C.TILE_CHAR.DESK) {
          // Desk / server console prop
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(x + 5, y + 8, TILE - 10, TILE - 10);
          ctx.fillStyle = theme.deskColor;
          ctx.fillRect(x + 4, y + 5, TILE - 8, TILE - 12);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.strokeRect(x + 4.5, y + 5.5, TILE - 9, TILE - 13);

          // Tiny glowing monitor or document stack
          if ((r + c) % 2 === 0) {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(x + 14, y + 11, 20, 14);
            ctx.fillStyle = theme.accent;
            ctx.globalAlpha = 0.65 + 0.25 * Math.sin(this.time * 3 + c);
            ctx.fillRect(x + 16, y + 13, 16, 10);
            ctx.globalAlpha = 1;
          } else {
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(x + 12, y + 12, 11, 14);
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(x + 26, y + 14, 10, 11);
          }
        } else if (ch === C.TILE_CHAR.GLITCH) {
          var phase = DD.entities.getGlitchPhase(world, c, r);
          if (phase === 'safe') {
            ctx.fillStyle = 'rgba(168, 85, 247, 0.12)';
            ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 6);
            ctx.strokeStyle = 'rgba(168, 85, 247, 0.35)';
            ctx.strokeRect(x + 4, y + 4, TILE - 8, TILE - 8);
          } else if (phase === 'warn') {
            var pulse = 0.4 + 0.4 * Math.sin(this.time * 18);
            ctx.fillStyle = 'rgba(245, 158, 11, ' + (0.28 * pulse) + ')';
            ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 4, y + 4, TILE - 8, TILE - 8);
            ctx.lineWidth = 1;
          } else {
            ctx.fillStyle = 'rgba(236, 72, 153, 0.42)';
            ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
            ctx.strokeStyle = '#f472b6';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
            ctx.beginPath();
            ctx.moveTo(x + 8, y + 12 + Math.sin(this.time * 30) * 4);
            ctx.lineTo(x + 24, y + 24 + Math.cos(this.time * 28) * 5);
            ctx.lineTo(x + 40, y + 14);
            ctx.stroke();
            ctx.lineWidth = 1;
          }
        }
      }
    }
  };

  CanvasRenderer.prototype._drawSwitches = function (ctx, world) {
    for (var i = 0; i < world.switches.length; i++) {
      var sw = world.switches[i];
      ctx.save();
      ctx.translate(sw.x, sw.y);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = sw.activated ? '#10b981' : '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = sw.activated ? 'rgba(16, 185, 129, 0.55)' : 'rgba(245, 158, 11, 0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, 8 + Math.sin(this.time * 4) * 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 10px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SW', 0, 3.5);
      ctx.restore();
    }
  };

  CanvasRenderer.prototype._drawGates = function (ctx, world) {
    for (var i = 0; i < world.gates.length; i++) {
      var g = world.gates[i];
      var x = g.col * TILE;
      var y = g.row * TILE;

      if (g.open) {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
        ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(x + 2, y + 4, 5, 8);
        ctx.fillRect(x + TILE - 7, y + TILE - 12, 5, 8);
      } else {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.2)';
        ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2.5;
        var flicker = 0.65 + 0.35 * Math.sin(this.time * 12 + i);
        ctx.globalAlpha = flicker;
        for (var b = 10; b <= TILE - 10; b += 12) {
          ctx.beginPath();
          ctx.moveTo(x + 4, y + b);
          ctx.lineTo(x + TILE - 4, y + b);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.lineWidth = 1;
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(x + 2, y + 2, 6, TILE - 4);
        ctx.fillRect(x + TILE - 8, y + 2, 6, TILE - 4);
      }
    }
  };

  CanvasRenderer.prototype._drawConsole = function (ctx, world) {
    var con = world.consoleObj;
    ctx.save();
    ctx.translate(con.x, con.y);

    // Aura ring
    var color = con.unlocked ? '#fbbf24' : '#64748b';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = con.unlocked ? (0.55 + 0.35 * Math.sin(this.time * 5)) : 0.4;
    ctx.beginPath();
    ctx.arc(0, 0, 21 + Math.sin(this.time * 3) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Pedestal base
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = con.unlocked ? '#fde68a' : '#475569';
    ctx.stroke();

    ctx.fillStyle = con.unlocked ? '#fbbf24' : '#94a3b8';
    ctx.font = 'bold 10px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(con.unlocked ? 'CASE' : 'LOCK', 0, 3.5);
    ctx.restore();
  };

  CanvasRenderer.prototype._drawCollectibles = function (ctx, world) {
    var i;
    // Evidence Clues
    for (i = 0; i < world.clues.length; i++) {
      var cl = world.clues[i];
      if (cl.collected) continue;
      var bob = Math.sin(this.time * 4 + i) * 3;
      ctx.save();
      ctx.translate(cl.x, cl.y + bob);

      ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-9, -11, 18, 22);
      ctx.strokeRect(-9, -11, 18, 22);

      ctx.fillStyle = '#082f49';
      ctx.fillRect(-5, -5, 10, 2.5);
      ctx.fillRect(-5, 0, 10, 2.5);
      ctx.fillRect(-5, 5, 7, 2.5);
      ctx.restore();
    }

    // Bonus Data Shards
    for (i = 0; i < world.shards.length; i++) {
      var sh = world.shards[i];
      if (sh.collected) continue;
      var sBob = Math.sin(this.time * 5 + i * 1.4) * 2.5;
      ctx.save();
      ctx.translate(sh.x, sh.y + sBob);
      ctx.rotate(this.time * 1.4);
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ecfeff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Integrity Medkits
    for (i = 0; i < world.medkits.length; i++) {
      var mk = world.medkits[i];
      if (mk.collected) continue;
      var mBob = Math.sin(this.time * 3.5 + i) * 2;
      ctx.save();
      ctx.translate(mk.x, mk.y + mBob);
      ctx.fillStyle = '#064e3b';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.8;
      ctx.fillRect(-10, -10, 20, 20);
      ctx.strokeRect(-10, -10, 20, 20);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(-2, -6, 4, 12);
      ctx.fillRect(-6, -2, 12, 4);
      ctx.restore();
    }
  };

  CanvasRenderer.prototype._drawTerminals = function (ctx, world) {
    for (var i = 0; i < world.terminals.length; i++) {
      var t = world.terminals[i];
      ctx.save();
      ctx.translate(t.x, t.y);

      // Glow aura
      ctx.fillStyle = t.solved ? 'rgba(16, 185, 129, 0.22)' : 'rgba(251, 191, 36, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, 20 + Math.sin(this.time * 4 + i) * 2, 0, Math.PI * 2);
      ctx.fill();

      // Kiosk body
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = t.solved ? '#34d399' : '#fbbf24';
      ctx.lineWidth = 2;
      ctx.fillRect(-14, -14, 28, 28);
      ctx.strokeRect(-14, -14, 28, 28);

      // Mini screen graphic
      ctx.fillStyle = t.solved ? '#10b981' : '#f59e0b';
      ctx.fillRect(-9, -9, 18, 12);

      // Mini chart bars on terminal screen
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-6, -3, 3, 5);
      ctx.fillRect(-1, -6, 3, 8);
      ctx.fillRect(4, -5, 3, 7);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 8px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(t.solved ? 'OK' : 'DATA', 0, 11);
      ctx.restore();
    }
  };

  CanvasRenderer.prototype._drawNPCs = function (ctx, world) {
    for (var i = 0; i < world.npcs.length; i++) {
      var npc = world.npcs[i];
      ctx.save();
      ctx.translate(npc.x, npc.y);

      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 9, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = npc.color;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = '#08101c';
      ctx.font = 'bold 12px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(npc.initial, 0, 4);

      if (!npc.talked) {
        var bob = Math.sin(this.time * 5) * 2;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(11, -12 + bob, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 9px Consolas, monospace';
        ctx.fillText('!', 11, -9 + bob);
      }
      ctx.restore();
    }
  };

  CanvasRenderer.prototype._drawEnemies = function (ctx, world) {
    for (var i = 0; i < world.enemies.length; i++) {
      var e = world.enemies[i];
      ctx.save();
      ctx.translate(e.x, e.y);

      // Vision cone when active
      if (e.stunTimer <= 0) {
        var coneColor = e.alertTimer > 0 ? 'rgba(244, 63, 94, 0.24)' : 'rgba(245, 158, 11, 0.16)';
        ctx.fillStyle = coneColor;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, e.visionRange, e.angle - e.visionFov, e.angle + e.visionFov);
        ctx.closePath();
        ctx.fill();
      }

      // Enemy sprite by type
      ctx.rotate(e.angle);
      if (e.type === 'mite') {
        ctx.fillStyle = e.stunTimer > 0 ? '#64748b' : '#f43f5e';
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fecdd3';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // Little glitch legs
        ctx.beginPath();
        for (var leg = -1; leg <= 1; leg += 2) {
          var twitch = Math.sin(e.animPhase + leg) * 2;
          ctx.moveTo(-4, leg * 9);
          ctx.lineTo(-8, leg * (14 + twitch));
          ctx.moveTo(4, leg * 9);
          ctx.lineTo(8, leg * (14 - twitch));
        }
        ctx.stroke();
      } else if (e.type === 'drone') {
        ctx.fillStyle = e.stunTimer > 0 ? '#475569' : '#0f172a';
        ctx.strokeStyle = e.alertTimer > 0 ? '#fb7185' : '#f59e0b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Rotor blades
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(16, 0);
        ctx.moveTo(0, -16);
        ctx.lineTo(0, 16);
        ctx.stroke();
        // Eye
        ctx.fillStyle = e.alertTimer > 0 ? '#f43f5e' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(7, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sentinel
        ctx.fillStyle = e.stunTimer > 0 ? '#475569' : '#31102f';
        ctx.strokeStyle = e.alertTimer > 0 ? '#f43f5e' : '#ec4899';
        ctx.lineWidth = 2.5;
        ctx.fillRect(-12, -12, 24, 24);
        ctx.strokeRect(-12, -12, 24, 24);
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Status marker above enemy
      if (e.stunTimer > 0) {
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 10px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('STUNNED', e.x, e.y - 18);
      } else if (e.alertTimer > 0) {
        ctx.fillStyle = '#f43f5e';
        ctx.font = 'bold 14px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('!', e.x, e.y - 18);
      }
    }
  };

  CanvasRenderer.prototype._drawPlayer = function (ctx, player, theme) {
    // Blink briefly when invulnerable after taking hit
    if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 14) % 2 === 0) {
      return;
    }

    var scanProgress = player.scanAnimTimer > 0 ? (1 - player.scanAnimTimer / 0.55) : 0;
    DD.DetectiveSprite.draw(ctx, {
      x: player.x,
      y: player.y,
      angle: player.angle,
      scale: 1,
      walkPhase: player.walkPhase,
      idleTime: player.idleTime,
      isMoving: player.isMoving,
      isDashing: player.isDashing,
      scanProgress: scanProgress,
      accent: theme.accent,
      showCone: true,
      dashTrail: player.dashTrail
    });
  };

  /**
   * Renders an animated live showcase of Inspector Nova on the Title Screen canvas.
   */
  CanvasRenderer.prototype.renderDetectiveShowcase = function (previewCanvas, timeSec) {
    if (!previewCanvas) return;
    var ctx = previewCanvas.getContext('2d');
    if (!ctx) return;

    var w = 240;
    var h = 112;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var targetW = Math.round(w * dpr);
    var targetH = Math.round(h * dpr);
    if (previewCanvas.width !== targetW || previewCanvas.height !== targetH) {
      previewCanvas.width = targetW;
      previewCanvas.height = targetH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Sleek blueprint backdrop
    ctx.fillStyle = '#070e1c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1;
    for (var gx = 16; gx < w; gx += 16) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (var gy = 16; gy < h; gy += 16) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    // Cycle showcase animation phases every 2.2s: Walk -> Scan -> Dash -> Idle
    var cycle = timeSec % 8.8;
    var stateLabel = 'SCANNING CLUES';
    var isMoving = false;
    var isDashing = false;
    var scanProg = 0;
    var angle = Math.sin(timeSec * 0.9) * 0.25;
    var cx = 66;

    if (cycle < 2.2) {
      stateLabel = 'PATROLLING';
      isMoving = true;
      cx = 58 + Math.sin(cycle * 1.4) * 14;
    } else if (cycle < 4.4) {
      stateLabel = 'RADAR SCAN';
      scanProg = (cycle - 2.2) / 2.2;
      angle = Math.sin(scanProg * Math.PI * 2) * 0.38;
      // Draw pulsing radar ring inside showcase
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, ' + (1 - scanProg) * 0.75 + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, 56, 16 + scanProg * 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (cycle < 6.6) {
      stateLabel = 'EVASIVE DASH';
      isMoving = true;
      isDashing = true;
      cx = 54 + ((cycle - 4.4) / 2.2) * 24;
    } else {
      stateLabel = 'INSPECTING';
      angle = Math.sin(timeSec * 1.6) * 0.2;
    }

    DD.DetectiveSprite.draw(ctx, {
      x: cx,
      y: 56,
      angle: angle,
      scale: 1.55,
      walkPhase: timeSec * (isDashing ? 16 : 9),
      idleTime: timeSec,
      isMoving: isMoving,
      isDashing: isDashing,
      scanProgress: scanProg,
      accent: '#38bdf8',
      showCone: true,
      dashTrail: isDashing ? [{ x: cx - 12, y: 56, angle: angle, life: 0.14, maxLife: 0.22 }] : []
    });

    // Character callout tags
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 10px Consolas, monospace';
    ctx.fillText('INSPECTOR NOVA', 124, 30);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 10px Consolas, monospace';
    ctx.fillText('STATE: ' + stateLabel, 124, 48);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px Segoe UI, sans-serif';
    ctx.fillText('• Fedora & Trench Coat', 124, 68);
    ctx.fillText('• Cyber Magnifier Lens', 124, 83);
    ctx.fillText('• Bureau Radar Pulse', 124, 98);
  };

  CanvasRenderer.prototype._drawCompassArrow = function (ctx, player, target) {
    var d = DD.utils.dist(player.x, player.y, target.x, target.y);
    if (d < 50) return;
    var ang = Math.atan2(target.y - player.y, target.x - player.x);
    var distFromPlayer = 34;
    var ax = player.x + Math.cos(ang) * distFromPlayer;
    var ay = player.y + Math.sin(ang) * distFromPlayer;

    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-4, -5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  CanvasRenderer.prototype._drawInteractPrompt = function (ctx, x, y, text) {
    ctx.save();
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    var pad = 10;
    var w = ctx.measureText(text).width + pad * 2;
    var h = 22;
    var rx = x - w / 2;
    var ry = y - h / 2;

    ctx.fillStyle = 'rgba(7, 11, 20, 0.9)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(rx, ry, w, h, 6);
    } else {
      ctx.rect(rx, ry, w, h);
    }
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  };

  CanvasRenderer.prototype._drawVignette = function (ctx) {
    var grad = ctx.createRadialGradient(
      C.CANVAS_WIDTH / 2,
      C.CANVAS_HEIGHT / 2,
      C.CANVAS_HEIGHT * 0.35,
      C.CANVAS_WIDTH / 2,
      C.CANVAS_HEIGHT / 2,
      C.CANVAS_WIDTH * 0.7
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(3, 6, 14, 0.42)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, C.CANVAS_WIDTH, C.CANVAS_HEIGHT);
  };

  CanvasRenderer.prototype._drawMinimap = function (ctx, world, player) {
    var scale = 5;
    var mw = world.width * scale;
    var mh = world.height * scale;
    var ox = C.CANVAS_WIDTH - mw - 12;
    var oy = 12;

    ctx.save();
    ctx.fillStyle = 'rgba(7, 11, 20, 0.78)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 1;
    ctx.fillRect(ox - 3, oy - 3, mw + 6, mh + 6);
    ctx.strokeRect(ox - 3, oy - 3, mw + 6, mh + 6);

    for (var r = 0; r < world.height; r++) {
      for (var c = 0; c < world.width; c++) {
        var ch = world.grid[r][c];
        if (ch === C.TILE_CHAR.WALL) {
          ctx.fillStyle = '#334155';
          ctx.fillRect(ox + c * scale, oy + r * scale, scale, scale);
        } else if (ch === C.TILE_CHAR.DESK) {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(ox + c * scale, oy + r * scale, scale, scale);
        }
      }
    }

    // Gates
    for (var g = 0; g < world.gates.length; g++) {
      var gate = world.gates[g];
      ctx.fillStyle = gate.open ? '#10b981' : '#f43f5e';
      ctx.fillRect(ox + gate.col * scale, oy + gate.row * scale, scale, scale);
    }

    // Clues
    for (var cl = 0; cl < world.clues.length; cl++) {
      if (!world.clues[cl].collected) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(ox + world.clues[cl].col * scale + 1, oy + world.clues[cl].row * scale + 1, 3, 3);
      }
    }

    // Terminals
    for (var t = 0; t < world.terminals.length; t++) {
      var term = world.terminals[t];
      ctx.fillStyle = term.solved ? '#10b981' : '#fbbf24';
      ctx.fillRect(ox + term.col * scale, oy + term.row * scale, scale, scale);
    }

    // Central Console
    ctx.fillStyle = world.consoleObj.unlocked ? '#fde047' : '#94a3b8';
    ctx.fillRect(ox + world.consoleObj.col * scale, oy + world.consoleObj.row * scale, scale, scale);

    // Player dot
    var px = ox + (player.x / TILE) * scale;
    var py = oy + (player.y / TILE) * scale;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  DD.CanvasRenderer = CanvasRenderer;
})(window.DataDetective);
