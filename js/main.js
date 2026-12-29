/* Data Detective — Application Bootstrapper */
(function (DD) {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var game = new DD.Game();
    DD.instance = game;
    game.start();
  });
})(window.DataDetective);
