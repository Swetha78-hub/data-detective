/* Data Detective — World Entities & Patrol AI */
(function (DD) {
  'use strict';

  var C = DD.CONSTANTS;
  var TILE = C.TILE_SIZE;

  function PatrolEnemy(cfg) {
    this.id = cfg.id;
    this.type = cfg.type || 'drone';
    this.name = cfg.name || 'Security Drone';
    this.baseSpeed = cfg.speed || 90;
    this.visionRange = cfg.visionRange || 135;
    this.visionFov = cfg.visionFov || 0.6;
    this.waypoints = cfg.waypoints.map(function (wp) {
      return { x: (wp.col + 0.5) * TILE, y: (wp.row + 0.5) * TILE };
    });

    this.x = this.waypoints[0].x;
    this.y = this.waypoints[0].y;
    this.wpIndex = 1 % this.waypoints.length;
    this.angle = 0;
    this.radius = 14;
    this.stunTimer = 0;
    this.alertTimer = 0;
    this.animPhase = Math.random() * Math.PI * 2;
  }

  PatrolEnemy.prototype.update = function (dt, player, mapWidth, mapHeight, isSolidFn, isOpaqueFn) {
    this.animPhase += dt * 7;

    if (this.stunTimer > 0) {
      this.stunTimer = Math.max(0, this.stunTimer - dt);
      return;
    }

    var seesPlayer = DD.collision.isPointInVisionCone(
      this.x,
      this.y,
      this.angle,
      this.visionRange,
      this.visionFov,
      player.x,
      player.y,
      isOpaqueFn
    );

    if (seesPlayer) {
      this.alertTimer = 1.4;
    } else if (this.alertTimer > 0) {
      this.alertTimer = Math.max(0, this.alertTimer - dt);
    }

    var targetX;
    var targetY;
    var speed = this.baseSpeed;

    if (this.alertTimer > 0) {
      targetX = player.x;
      targetY = player.y;
      speed = this.baseSpeed * 1.24;
    } else {
      var wp = this.waypoints[this.wpIndex];
      targetX = wp.x;
      targetY = wp.y;
      if (DD.utils.dist(this.x, this.y, targetX, targetY) < 6) {
        this.wpIndex = (this.wpIndex + 1) % this.waypoints.length;
        wp = this.waypoints[this.wpIndex];
        targetX = wp.x;
        targetY = wp.y;
      }
    }

    var dx = targetX - this.x;
    var dy = targetY - this.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d > 1) {
      var targetAngle = Math.atan2(dy, dx);
      var diff = DD.utils.normalizeAngle(targetAngle - this.angle);
      this.angle += diff * Math.min(1, dt * 10);

      var step = Math.min(d, speed * dt);
      var vx = (dx / d) * step;
      var vy = (dy / d) * step;
      var next = DD.collision.moveWithSlide(
        this.x,
        this.y,
        vx,
        vy,
        this.radius,
        mapWidth,
        mapHeight,
        isSolidFn
      );
      this.x = next.x;
      this.y = next.y;
    }
  };

  PatrolEnemy.prototype.stun = function (duration) {
    this.stunTimer = Math.max(this.stunTimer, duration || C.SCAN_STUN_DURATION);
    this.alertTimer = 0;
  };

  function createWorldState(levelData) {
    var grid = levelData.map.map(function (rowStr) {
      return rowStr.split('');
    });
    var height = grid.length;
    var width = grid[0].length;

    var glitchTiles = [];
    for (var r = 0; r < height; r++) {
      for (var c = 0; c < width; c++) {
        if (grid[r][c] === C.TILE_CHAR.GLITCH) {
          glitchTiles.push({ col: c, row: r, offset: ((c + r) % 2) * 0.45 });
        }
      }
    }

    return {
      level: levelData,
      grid: grid,
      width: width,
      height: height,
      glitchTiles: glitchTiles,
      glitchClock: 0,
      gates: levelData.gates.map(function (g) {
        return {
          id: g.id,
          col: g.col,
          row: g.row,
          label: g.label,
          unlockedByTerminal: g.unlockedByTerminal || null,
          unlockedBySwitch: g.unlockedBySwitch || null,
          requiresAllSwitches: g.requiresAllSwitches || null,
          open: false
        };
      }),
      switches: levelData.switches.map(function (s) {
        return {
          id: s.id,
          col: s.col,
          row: s.row,
          x: (s.col + 0.5) * TILE,
          y: (s.row + 0.5) * TILE,
          label: s.label,
          unlocksGates: s.unlocksGates || [],
          activated: false
        };
      }),
      terminals: levelData.terminals.map(function (t) {
        return {
          id: t.id,
          col: t.col,
          row: t.row,
          x: (t.col + 0.5) * TILE,
          y: (t.row + 0.5) * TILE,
          label: t.label,
          puzzleId: t.puzzleId,
          solved: false
        };
      }),
      clues: levelData.clues.map(function (cl) {
        return {
          id: cl.id,
          col: cl.col,
          row: cl.row,
          x: (cl.col + 0.5) * TILE,
          y: (cl.row + 0.5) * TILE,
          title: cl.title,
          summary: cl.summary,
          collected: false
        };
      }),
      shards: (levelData.shards || []).map(function (sh) {
        return {
          id: sh.id,
          col: sh.col,
          row: sh.row,
          x: (sh.col + 0.5) * TILE,
          y: (sh.row + 0.5) * TILE,
          collected: false
        };
      }),
      medkits: (levelData.medkits || []).map(function (mk) {
        return {
          id: mk.id,
          col: mk.col,
          row: mk.row,
          x: (mk.col + 0.5) * TILE,
          y: (mk.row + 0.5) * TILE,
          collected: false
        };
      }),
      npcs: (levelData.npcs || []).map(function (npc) {
        return {
          id: npc.id,
          name: npc.name,
          role: npc.role,
          initial: npc.initial,
          color: npc.color,
          col: npc.col,
          row: npc.row,
          x: (npc.col + 0.5) * TILE,
          y: (npc.row + 0.5) * TILE,
          lines: npc.lines,
          talked: false
        };
      }),
      consoleObj: {
        col: levelData.consolePos.col,
        row: levelData.consolePos.row,
        x: (levelData.consolePos.col + 0.5) * TILE,
        y: (levelData.consolePos.row + 0.5) * TILE,
        unlocked: false
      },
      enemies: levelData.enemies.map(function (e) {
        return new PatrolEnemy(e);
      }),
      findings: [],
      mistakes: 0,
      score: 0,
      elapsedTime: 0
    };
  }

  function isGlitchTileHazardous(world, col, row) {
    for (var i = 0; i < world.glitchTiles.length; i++) {
      var gt = world.glitchTiles[i];
      if (gt.col === col && gt.row === row) {
        var phase = (world.glitchClock + gt.offset) % C.GLITCH_CYCLE;
        return phase >= C.GLITCH_WARN_END;
      }
    }
    return false;
  }

  function getGlitchPhase(world, col, row) {
    for (var i = 0; i < world.glitchTiles.length; i++) {
      var gt = world.glitchTiles[i];
      if (gt.col === col && gt.row === row) {
        var phase = (world.glitchClock + gt.offset) % C.GLITCH_CYCLE;
        if (phase < C.GLITCH_SAFE_END) return 'safe';
        if (phase < C.GLITCH_WARN_END) return 'warn';
        return 'active';
      }
    }
    return 'safe';
  }

  DD.entities = {
    PatrolEnemy: PatrolEnemy,
    createWorldState: createWorldState,
    isGlitchTileHazardous: isGlitchTileHazardous,
    getGlitchPhase: getGlitchPhase
  };
})(window.DataDetective);
