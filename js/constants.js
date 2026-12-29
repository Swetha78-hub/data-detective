/* Data Detective — Game Constants & Configuration */
(function (DD) {
  'use strict';

  DD.CONSTANTS = {
    CANVAS_WIDTH: 960,
    CANVAS_HEIGHT: 600,
    TILE_SIZE: 48,

    // Map tile character tokens
    TILE_CHAR: {
      FLOOR: '.',
      WALL: '#',
      DESK: 'D',
      GATE: 'G',
      SWITCH: 'S',
      GLITCH: 'Z',
      CONSOLE: 'C'
    },

    // Player tuning
    PLAYER_RADIUS: 14,
    PLAYER_SPEED: 185,
    PLAYER_DASH_SPEED: 375,
    PLAYER_DASH_COST: 45,
    PLAYER_STAMINA_MAX: 100,
    PLAYER_STAMINA_REGEN: 24,
    PLAYER_MAX_INTEGRITY: 3,
    PLAYER_INVULN_DURATION: 1.5,

    // Scanner Pulse tuning
    SCAN_COOLDOWN: 3.6,
    SCAN_RADIUS: 185,
    SCAN_STUN_DURATION: 2.6,

    // Glitch tile cycle (seconds)
    GLITCH_CYCLE: 3.6,
    GLITCH_SAFE_END: 1.8,
    GLITCH_WARN_END: 2.6,

    // Interaction reach
    INTERACT_DISTANCE: 62,

    // Storage keys
    STORAGE_SAVE_KEY: 'data_detective_progress_v1',
    STORAGE_SOUND_KEY: 'data_detective_sound_v1',

    // Game states
    STATES: {
      TITLE: 'TITLE',
      LEVEL_SELECT: 'LEVEL_SELECT',
      PLAYING: 'PLAYING',
      DIALOGUE: 'DIALOGUE',
      FORENSIC: 'FORENSIC',
      VERDICT: 'VERDICT',
      NOTEBOOK: 'NOTEBOOK',
      PAUSED: 'PAUSED',
      LEVEL_COMPLETE: 'LEVEL_COMPLETE',
      GAME_OVER: 'GAME_OVER',
      VICTORY: 'VICTORY'
    }
  };
})(window.DataDetective);
