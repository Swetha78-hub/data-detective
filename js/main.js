/* Data Detective — Legacy Fallback Bootstrapper (Delegates to script.js when present) */
(function (DD) {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    if (DD.instance) return;
    var game = new DD.Game();
    DD.instance = game;
    game.start();
  });
})(window.DataDetective);
