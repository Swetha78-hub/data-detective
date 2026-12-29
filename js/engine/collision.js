/* Data Detective — Tilemap Collision, Sliding & Line-of-Sight Math */
(function (DD) {
  'use strict';

  var TILE_SIZE = DD.CONSTANTS.TILE_SIZE;

  function circleIntersectsTile(cx, cy, radius, col, row) {
    var rx = col * TILE_SIZE;
    var ry = row * TILE_SIZE;
    var closestX = DD.utils.clamp(cx, rx, rx + TILE_SIZE);
    var closestY = DD.utils.clamp(cy, ry, ry + TILE_SIZE);
    var dx = cx - closestX;
    var dy = cy - closestY;
    return (dx * dx + dy * dy) < (radius * radius);
  }

  function collidesWithWorld(cx, cy, radius, mapWidth, mapHeight, isSolidTileFn) {
    var minCol = Math.floor((cx - radius) / TILE_SIZE);
    var maxCol = Math.floor((cx + radius) / TILE_SIZE);
    var minRow = Math.floor((cy - radius) / TILE_SIZE);
    var maxRow = Math.floor((cy + radius) / TILE_SIZE);

    for (var r = minRow; r <= maxRow; r++) {
      for (var c = minCol; c <= maxCol; c++) {
        if (c < 0 || r < 0 || c >= mapWidth || r >= mapHeight) {
          return true;
        }
        if (isSolidTileFn(c, r) && circleIntersectsTile(cx, cy, radius, c, r)) {
          return true;
        }
      }
    }
    return false;
  }

  DD.collision = {
    moveWithSlide: function (x, y, dx, dy, radius, mapWidth, mapHeight, isSolidTileFn) {
      var minX = radius;
      var maxX = mapWidth * TILE_SIZE - radius;
      var minY = radius;
      var maxY = mapHeight * TILE_SIZE - radius;

      var nextX = DD.utils.clamp(x + dx, minX, maxX);
      if (!collidesWithWorld(nextX, y, radius, mapWidth, mapHeight, isSolidTileFn)) {
        x = nextX;
      }

      var nextY = DD.utils.clamp(y + dy, minY, maxY);
      if (!collidesWithWorld(x, nextY, radius, mapWidth, mapHeight, isSolidTileFn)) {
        y = nextY;
      }

      return {
        x: DD.utils.clamp(x, minX, maxX),
        y: DD.utils.clamp(y, minY, maxY)
      };
    },

    circleIntersectsTile: circleIntersectsTile,

    circleIntersectsCircle: function (x1, y1, r1, x2, y2, r2) {
      var dx = x2 - x1;
      var dy = y2 - y1;
      var sumR = r1 + r2;
      return (dx * dx + dy * dy) < (sumR * sumR);
    },

    resolveCirclePush: function (px, py, pr, ox, oy, or, pushStrength) {
      var dx = px - ox;
      var dy = py - oy;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < 0.001) {
        dx = 0;
        dy = -1;
        d = 1;
      }
      var nx = dx / d;
      var ny = dy / d;
      var overlap = Math.max(0, (pr + or) - d);
      return {
        nx: nx,
        ny: ny,
        dx: nx * (overlap + (pushStrength || 0)),
        dy: ny * (overlap + (pushStrength || 0))
      };
    },

    hasLineOfSight: function (x1, y1, x2, y2, isOpaqueTileFn) {
      var d = DD.utils.dist(x1, y1, x2, y2);
      if (d < 4) return true;
      var steps = Math.ceil(d / 12);
      for (var i = 1; i < steps; i++) {
        var t = i / steps;
        var px = x1 + (x2 - x1) * t;
        var py = y1 + (y2 - y1) * t;
        var col = Math.floor(px / TILE_SIZE);
        var row = Math.floor(py / TILE_SIZE);
        if (isOpaqueTileFn(col, row)) {
          return false;
        }
      }
      return true;
    },

    isPointInVisionCone: function (ox, oy, dirAngle, range, halfFov, px, py, isOpaqueTileFn) {
      var d = DD.utils.dist(ox, oy, px, py);
      if (d > range) return false;
      var angleToTarget = Math.atan2(py - oy, px - ox);
      var diff = Math.abs(DD.utils.normalizeAngle(angleToTarget - dirAngle));
      if (diff > halfFov) return false;
      return DD.collision.hasLineOfSight(ox, oy, px, py, isOpaqueTileFn);
    }
  };
})(window.DataDetective);
