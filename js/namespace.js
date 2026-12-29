/* Data Detective — Global Namespace & Pure Utility Helpers */
(function (root) {
  'use strict';

  var DD = root.DataDetective = root.DataDetective || {};

  DD.utils = {
    clamp: function (val, min, max) {
      return Math.max(min, Math.min(max, val));
    },

    lerp: function (a, b, t) {
      return a + (b - a) * t;
    },

    dist: function (x1, y1, x2, y2) {
      var dx = x2 - x1;
      var dy = y2 - y1;
      return Math.sqrt(dx * dx + dy * dy);
    },

    normalizeAngle: function (angle) {
      while (angle > Math.PI) angle -= Math.PI * 2;
      while (angle < -Math.PI) angle += Math.PI * 2;
      return angle;
    },

    escapeHtml: function (str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    safeStorageGet: function (key, fallback) {
      try {
        var raw = root.localStorage ? root.localStorage.getItem(key) : null;
        return raw ? JSON.parse(raw) : fallback;
      } catch (err) {
        return fallback;
      }
    },

    safeStorageSet: function (key, value) {
      try {
        if (root.localStorage) {
          root.localStorage.setItem(key, JSON.stringify(value));
        }
      } catch (err) {
        // Ignore storage quota or sandbox restrictions gracefully.
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
