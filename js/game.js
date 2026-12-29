/* Data Detective — Main Game Loop, State Machine & Gameplay Logic */
(function (DD) {
  'use strict';

  var C = DD.CONSTANTS;
  var STATES = C.STATES;
  var TILE = C.TILE_SIZE;

  function Game() {
    this.canvas = document.getElementById('gameCanvas');
    this.detectivePreviewCanvas = document.getElementById('detectivePreviewCanvas');
    this.audio = new DD.AudioManager();
    this.input = new DD.InputManager();
    this.particles = new DD.ParticleSystem();
    this.renderer = new DD.CanvasRenderer(this.canvas);
    this.forensicModal = new DD.ForensicModal(this.audio);
    this.ui = new DD.UIManager(this.audio);

    this.saveData = this._loadSaveData();
    this.state = STATES.TITLE;
    this.prevHelpReturnState = STATES.TITLE;
    this.currentLevelIndex = 0;
    this.world = null;
    this.player = null;
    this.activeDialogue = null;
    this.nearestPrompt = null;

    this.lastFrameTime = 0;
    this._bindUIEvents();
    this.ui.syncSoundButton(this.audio.muted);
    this.ui.updateTitleProgress(this.saveData, this.startLevel.bind(this));
    this.ui.showScreenForState(STATES.TITLE);
  }

  Game.prototype._loadSaveData = function () {
    return DD.utils.safeStorageGet(C.STORAGE_SAVE_KEY, { cases: {} });
  };

  Game.prototype._persistSaveData = function () {
    DD.utils.safeStorageSet(C.STORAGE_SAVE_KEY, this.saveData);
  };

  Game.prototype._bindUIEvents = function () {
    var self = this;

    this.input.attach(document.getElementById('touchControls'));

    // Unlock Web Audio cleanly on first pointer/key interaction
    var unlockAudio = function () { self.audio.unlock(); };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });

    // Title buttons
    document.getElementById('btnPlayCase1').addEventListener('click', function () {
      self.startLevel(0);
    });
    document.getElementById('btnOpenCaseBoard').addEventListener('click', function () {
      self.openCaseBoard();
    });
    document.getElementById('btnHowToPlay').addEventListener('click', function () {
      self.openHelp(STATES.TITLE);
    });

    // Case Board
    document.getElementById('btnBackFromCases').addEventListener('click', function () {
      self.setState(STATES.TITLE);
    });
    document.getElementById('btnResetProgress').addEventListener('click', function () {
      self.saveData = { cases: {} };
      self._persistSaveData();
      self.ui.updateTitleProgress(self.saveData, self.startLevel.bind(self));
      self.ui.renderCaseBoard(self.saveData, function (idx) { self.startLevel(idx); });
    });

    // Help / Instructions
    document.getElementById('btnHelpStart').addEventListener('click', function () {
      document.getElementById('howToPlayScreen').classList.add('hidden');
      self.startLevel(0);
    });
    document.getElementById('btnCloseHelp').addEventListener('click', function () {
      document.getElementById('howToPlayScreen').classList.add('hidden');
      self.setState(self.prevHelpReturnState);
    });

    // HUD buttons (blur on click so Enter/Space stays routed to canvas gameplay)
    document.getElementById('btnNotebook').addEventListener('click', function () {
      this.blur();
      self.toggleNotebook();
    });
    document.getElementById('btnCloseNotebook').addEventListener('click', function () {
      if (self.state === STATES.NOTEBOOK) self.setState(STATES.PLAYING);
    });
    document.getElementById('btnSound').addEventListener('click', function () {
      this.blur();
      var muted = self.audio.toggleMute();
      self.ui.syncSoundButton(muted);
    });
    document.getElementById('btnTouchToggle').addEventListener('click', function () {
      this.blur();
      self.ui.toggleTouchControls();
    });
    document.getElementById('btnHelp').addEventListener('click', function () {
      this.blur();
      self.openHelp(self.state === STATES.PAUSED ? STATES.PAUSED : STATES.PLAYING);
    });
    document.getElementById('btnPause').addEventListener('click', function () {
      this.blur();
      if (self.state === STATES.PLAYING) self.setState(STATES.PAUSED);
      else if (self.state === STATES.PAUSED) self.setState(STATES.PLAYING);
    });

    // Dialogue Next
    document.getElementById('btnDialogueNext').addEventListener('click', function () {
      self._advanceDialogue();
    });

    // Pause Menu
    document.getElementById('btnResumeGame').addEventListener('click', function () {
      self.setState(STATES.PLAYING);
    });
    document.getElementById('btnRestartLevel').addEventListener('click', function () {
      self.startLevel(self.currentLevelIndex);
    });
    document.getElementById('btnPauseHelp').addEventListener('click', function () {
      self.openHelp(STATES.PAUSED);
    });
    document.getElementById('btnPauseCaseBoard').addEventListener('click', function () {
      self.openCaseBoard();
    });

    // Verdict Modal
    document.getElementById('btnVerdictClose').addEventListener('click', function () {
      self.setState(STATES.PLAYING);
    });
    document.getElementById('btnVerdictSubmit').addEventListener('click', function () {
      if (self.ui.validateVerdict(self.world)) {
        self.audio.playVictory();
        self.completeCurrentLevel();
      } else {
        self.world.mistakes += 1;
        self.audio.playError();
      }
    });

    // Level Complete
    document.getElementById('btnNextLevel').addEventListener('click', function () {
      if (self.currentLevelIndex < DD.LEVELS.length - 1) {
        self.startLevel(self.currentLevelIndex + 1);
      } else {
        self.ui.showGrandVictory(self.saveData);
        self.setState(STATES.VICTORY);
      }
    });
    document.getElementById('btnReplayLevel').addEventListener('click', function () {
      self.startLevel(self.currentLevelIndex);
    });
    document.getElementById('btnCompleteCaseBoard').addEventListener('click', function () {
      self.openCaseBoard();
    });

    // Game Over
    document.getElementById('btnRetryCase').addEventListener('click', function () {
      self.startLevel(self.currentLevelIndex);
    });
    document.getElementById('btnGameOverCaseBoard').addEventListener('click', function () {
      self.openCaseBoard();
    });

    // Grand Victory
    document.getElementById('btnVictoryCaseBoard').addEventListener('click', function () {
      self.openCaseBoard();
    });
    document.getElementById('btnVictoryReplay').addEventListener('click', function () {
      self.startLevel(0);
    });
  };

  Game.prototype.setState = function (newState) {
    this.state = newState;
    this.input.clearAll();
    this.ui.showScreenForState(newState);
  };

  Game.prototype.openCaseBoard = function () {
    this.ui.renderCaseBoard(this.saveData, this.startLevel.bind(this));
    this.setState(STATES.LEVEL_SELECT);
  };

  Game.prototype.openHelp = function (returnState) {
    this.prevHelpReturnState = returnState || STATES.TITLE;
    this.ui.hideAllOverlays();
    if (this.prevHelpReturnState === STATES.PLAYING || this.prevHelpReturnState === STATES.PAUSED) {
      this.state = STATES.PAUSED;
    }
    document.getElementById('howToPlayScreen').classList.remove('hidden');
  };

  Game.prototype.toggleNotebook = function () {
    if (!this.world) return;
    if (this.state === STATES.PLAYING) {
      this.ui.renderNotebook(this.world);
      this.setState(STATES.NOTEBOOK);
    } else if (this.state === STATES.NOTEBOOK) {
      this.setState(STATES.PLAYING);
    }
  };

  Game.prototype.startLevel = function (index) {
    this.currentLevelIndex = DD.utils.clamp(index, 0, DD.LEVELS.length - 1);
    var levelData = DD.LEVELS[this.currentLevelIndex];

    this.world = DD.entities.createWorldState(levelData);
    this.player = new DD.Player(levelData.playerSpawn.col, levelData.playerSpawn.row);
    this.particles.clear();
    this.nearestPrompt = null;
    this.activeDialogue = null;

    // Snap camera immediately to player spawn
    this.renderer.camX = DD.utils.clamp(
      this.player.x - C.CANVAS_WIDTH / 2,
      0,
      Math.max(0, this.world.width * TILE - C.CANVAS_WIDTH)
    );
    this.renderer.camY = DD.utils.clamp(
      this.player.y - C.CANVAS_HEIGHT / 2,
      0,
      Math.max(0, this.world.height * TILE - C.CANVAS_HEIGHT)
    );

    this.setState(STATES.PLAYING);
    this.ui.updateHUD(this.world, this.player);
    this.particles.addPopup(this.player.x, this.player.y - 24, levelData.code + ' STARTED', '#38bdf8');
  };

  Game.prototype._isSolidTile = function (col, row) {
    if (!this.world) return true;
    if (col < 0 || row < 0 || col >= this.world.width || row >= this.world.height) return true;
    var ch = this.world.grid[row][col];
    if (ch === C.TILE_CHAR.WALL || ch === C.TILE_CHAR.DESK || ch === C.TILE_CHAR.CONSOLE) {
      return true;
    }
    if (ch === C.TILE_CHAR.GATE) {
      for (var i = 0; i < this.world.gates.length; i++) {
        var g = this.world.gates[i];
        if (g.col === col && g.row === row) {
          return !g.open;
        }
      }
    }
    return false;
  };

  Game.prototype._isOpaqueTile = function (col, row) {
    if (!this.world) return true;
    if (col < 0 || row < 0 || col >= this.world.width || row >= this.world.height) return true;
    var ch = this.world.grid[row][col];
    if (ch === C.TILE_CHAR.WALL) return true;
    if (ch === C.TILE_CHAR.GATE) {
      for (var i = 0; i < this.world.gates.length; i++) {
        var g = this.world.gates[i];
        if (g.col === col && g.row === row) return !g.open;
      }
    }
    return false;
  };

  Game.prototype._syncGatesAndConsole = function () {
    var world = this.world;
    var solvedMap = Object.create(null);
    world.terminals.forEach(function (t) { solvedMap[t.id] = t.solved; });

    var switchMap = Object.create(null);
    world.switches.forEach(function (s) { switchMap[s.id] = s.activated; });

    for (var i = 0; i < world.gates.length; i++) {
      var g = world.gates[i];
      if (g.open) continue;

      var shouldOpen = false;
      if (g.unlockedByTerminal && solvedMap[g.unlockedByTerminal]) {
        shouldOpen = true;
      } else if (g.unlockedBySwitch && switchMap[g.unlockedBySwitch]) {
        shouldOpen = true;
      } else if (g.requiresAllSwitches && g.requiresAllSwitches.every(function (id) { return switchMap[id]; })) {
        shouldOpen = true;
      }

      if (shouldOpen) {
        g.open = true;
        var gx = (g.col + 0.5) * TILE;
        var gy = (g.row + 0.5) * TILE;
        this.particles.burst(gx, gy, '#10b981', 14, 80);
        this.particles.addPopup(gx, gy - 16, 'GATE OPEN!', '#34d399');
        this.audio.playSwitch();
      }
    }

    var allTerminalsSolved = world.terminals.every(function (t) { return t.solved; });
    if (allTerminalsSolved && !world.consoleObj.unlocked) {
      world.consoleObj.unlocked = true;
      this.particles.addPopup(world.consoleObj.x, world.consoleObj.y - 24, 'CONSOLE READY!', '#fbbf24');
    }
  };

  Game.prototype._findNearestInteractable = function () {
    var p = this.player;
    var w = this.world;
    var best = null;
    var bestDist = C.INTERACT_DISTANCE;

    var consider = function (kind, obj, label) {
      var d = DD.utils.dist(p.x, p.y, obj.x, obj.y);
      if (d <= bestDist) {
        bestDist = d;
        best = { kind: kind, obj: obj, x: obj.x, y: obj.y, label: label };
      }
    };

    for (var i = 0; i < w.npcs.length; i++) {
      consider('npc', w.npcs[i], '[E] Talk: ' + w.npcs[i].name);
    }
    for (var t = 0; t < w.terminals.length; t++) {
      var term = w.terminals[t];
      consider('terminal', term, term.solved ? '[E] Review ' + term.label : '[E] Analyze ' + term.label);
    }
    for (var c = 0; c < w.clues.length; c++) {
      if (!w.clues[c].collected) {
        consider('clue', w.clues[c], '[E] Collect Clue');
      }
    }
    for (var s = 0; s < w.switches.length; s++) {
      if (!w.switches[s].activated) {
        consider('switch', w.switches[s], '[E] Flip ' + w.switches[s].label);
      }
    }

    var conLabel = w.consoleObj.unlocked ? '[E] Submit Case Verdict' : '[E] Console (Solve 3 Terminals)';
    consider('console', w.consoleObj, conLabel);

    return best;
  };

  Game.prototype._getGuidanceTarget = function () {
    var w = this.world;
    var p = this.player;
    var best = null;
    var bestDist = Infinity;

    for (var i = 0; i < w.terminals.length; i++) {
      if (!w.terminals[i].solved) {
        var d = DD.utils.dist(p.x, p.y, w.terminals[i].x, w.terminals[i].y);
        if (d < bestDist) {
          bestDist = d;
          best = w.terminals[i];
        }
      }
    }
    if (best) return best;

    if (w.level.id === 'case3') {
      for (var s = 0; s < w.switches.length; s++) {
        if (!w.switches[s].activated) return w.switches[s];
      }
    }

    return w.consoleObj;
  };

  Game.prototype._collectClue = function (cl) {
    if (cl.collected) return;
    cl.collected = true;
    this.world.score += 100;
    this.audio.playPickup();
    this.particles.burst(cl.x, cl.y, '#38bdf8', 14, 90);
    this.particles.addPopup(cl.x, cl.y - 14, '+100 CLUE', '#38bdf8');
  };

  Game.prototype._activateSwitch = function (sw) {
    if (sw.activated) return;
    sw.activated = true;
    this.world.score += 75;
    this.audio.playSwitch();
    this.particles.burst(sw.x, sw.y, '#fbbf24', 12, 85);
    this.particles.addPopup(sw.x, sw.y - 14, sw.label + ' ON', '#fbbf24');
    this._syncGatesAndConsole();
  };

  Game.prototype._handleInteract = function () {
    if (!this.nearestPrompt) return;
    var item = this.nearestPrompt;
    var self = this;

    if (item.kind === 'clue') {
      this._collectClue(item.obj);
    } else if (item.kind === 'switch') {
      this._activateSwitch(item.obj);
    } else if (item.kind === 'npc') {
      this.activeDialogue = { npc: item.obj, index: 0 };
      item.obj.talked = true;
      this.setState(STATES.DIALOGUE);
      this.ui.showDialogue(item.obj, 0);
      this.audio.playTone(540, 0.06, 'sine', 0.07);
    } else if (item.kind === 'terminal') {
      var term = item.obj;
      var puzzle = DD.PUZZLES[term.puzzleId];
      this.setState(STATES.FORENSIC);
      this.forensicModal.open(puzzle, term.solved, {
        onSolved: function (solvedPuzzle) {
          if (!term.solved) {
            term.solved = true;
            self.world.score += 250;
            self.world.findings.push({
              title: solvedPuzzle.title,
              summary: solvedPuzzle.findingSummary
            });
            self.particles.burst(term.x, term.y, '#10b981', 18, 100);
            self.particles.addPopup(term.x, term.y - 16, '+250 VERIFIED', '#34d399');
            self._syncGatesAndConsole();
          }
        },
        onMistake: function () {
          self.world.mistakes += 1;
          self.world.score = Math.max(0, self.world.score - 25);
        },
        onClose: function () {
          if (self.state === STATES.FORENSIC) {
            self.setState(STATES.PLAYING);
          }
        }
      });
    } else if (item.kind === 'console') {
      if (!this.world.consoleObj.unlocked) {
        this.audio.playError();
        this.particles.addPopup(this.world.consoleObj.x, this.world.consoleObj.y - 20, 'SOLVE ALL 3 TERMINALS!', '#fb7185');
        return;
      }
      this.ui.openVerdict(this.world);
      this.setState(STATES.VERDICT);
    }
  };

  Game.prototype._advanceDialogue = function () {
    if (!this.activeDialogue) return;
    this.activeDialogue.index += 1;
    if (this.activeDialogue.index >= this.activeDialogue.npc.lines.length) {
      this.activeDialogue = null;
      this.setState(STATES.PLAYING);
    } else {
      this.ui.showDialogue(this.activeDialogue.npc, this.activeDialogue.index);
      this.audio.playTone(580, 0.05, 'sine', 0.06);
    }
  };

  Game.prototype._triggerScannerPulse = function () {
    if (!this.player.canScan()) return;
    this.player.triggerScan();
    this.audio.playScan();
    this.particles.addRing(this.player.x, this.player.y, C.SCAN_RADIUS, '#38bdf8');

    var stunnedCount = 0;
    for (var i = 0; i < this.world.enemies.length; i++) {
      var e = this.world.enemies[i];
      if (DD.utils.dist(this.player.x, this.player.y, e.x, e.y) <= C.SCAN_RADIUS) {
        e.stun(C.SCAN_STUN_DURATION);
        this.particles.burst(e.x, e.y, '#38bdf8', 10, 75);
        stunnedCount += 1;
      }
    }
    if (stunnedCount > 0) {
      this.particles.addPopup(this.player.x, this.player.y - 22, 'STUNNED x' + stunnedCount, '#38bdf8');
    }
  };

  Game.prototype._damagePlayer = function (reasonLabel) {
    if (!this.player.takeDamage(1)) return;
    this.audio.playHit();
    this.renderer.triggerShake(0.28);
    this.particles.burst(this.player.x, this.player.y, '#f43f5e', 16, 110);
    this.particles.addPopup(this.player.x, this.player.y - 20, reasonLabel || '-1 INTEGRITY', '#fb7185');

    if (this.player.integrity <= 0) {
      this.setState(STATES.GAME_OVER);
    }
  };

  Game.prototype.completeCurrentLevel = function () {
    var w = this.world;
    var p = this.player;
    var foundClues = w.clues.filter(function (c) { return c.collected; }).length;
    var integrityBonus = p.integrity * 150;
    var timeBonus = Math.max(0, Math.round(300 - w.elapsedTime));
    var accuracyPenalty = Math.min(250, w.mistakes * 40);
    var finalScore = Math.max(100, w.score + integrityBonus + timeBonus - accuracyPenalty);

    var stars = 1;
    if (foundClues >= 3 && p.integrity >= 2 && w.mistakes <= 3) stars = 2;
    if (foundClues === w.clues.length && p.integrity >= 2 && w.mistakes <= 1) stars = 3;

    var prev = this.saveData.cases[w.level.id] || { stars: 0, bestScore: 0, completed: false };
    this.saveData.cases[w.level.id] = {
      completed: true,
      stars: Math.max(prev.stars || 0, stars),
      bestScore: Math.max(prev.bestScore || 0, finalScore)
    };
    this._persistSaveData();
    this.ui.updateTitleProgress(this.saveData, this.startLevel.bind(this));

    // Celebratory completion particles & score popup
    this.particles.addRing(p.x, p.y, 160, '#fbbf24');
    this.particles.burst(p.x, p.y, '#34d399', 24, 140);
    this.particles.addPopup(p.x, p.y - 26, 'CASE CLOSED! +' + finalScore, '#fbbf24');

    var isLast = this.currentLevelIndex >= DD.LEVELS.length - 1;
    this.ui.showLevelComplete(w, p, stars, finalScore, isLast);
    this.setState(STATES.LEVEL_COMPLETE);
  };

  Game.prototype._handleGlobalHotkeys = function () {
    if (this.input.consumeJustPressed(['KeyM'])) {
      var muted = this.audio.toggleMute();
      this.ui.syncSoundButton(muted);
    }

    if (this.state === STATES.PLAYING) {
      if (this.input.consumeJustPressed(['Escape', 'KeyP'])) {
        this.setState(STATES.PAUSED);
        return;
      }
      if (this.input.consumeJustPressed(['Tab', 'KeyN'])) {
        this.toggleNotebook();
        return;
      }
      if (this.input.consumeJustPressed(['Space'])) {
        this._triggerScannerPulse();
      }
      if (this.input.consumeJustPressed(['KeyE', 'Enter'])) {
        this._handleInteract();
      }
    } else if (this.state === STATES.DIALOGUE) {
      if (this.input.consumeJustPressed(['KeyE', 'Enter', 'Space'])) {
        this._advanceDialogue();
      } else if (this.input.consumeJustPressed(['Escape'])) {
        this.activeDialogue = null;
        this.setState(STATES.PLAYING);
      }
    } else if (this.state === STATES.NOTEBOOK) {
      if (this.input.consumeJustPressed(['Tab', 'KeyN', 'Escape'])) {
        this.setState(STATES.PLAYING);
      }
    } else if (this.state === STATES.FORENSIC) {
      if (this.input.consumeJustPressed(['Escape'])) {
        this.forensicModal.close();
      }
    } else if (this.state === STATES.VERDICT) {
      if (this.input.consumeJustPressed(['Escape'])) {
        this.setState(STATES.PLAYING);
      }
    } else if (this.state === STATES.PAUSED) {
      if (this.input.consumeJustPressed(['Escape', 'KeyP'])) {
        this.setState(STATES.PLAYING);
      }
    }

    this.input.flushJustPressed();
  };

  Game.prototype._updateWorld = function (dt) {
    var w = this.world;
    var p = this.player;
    var self = this;

    w.elapsedTime += dt;
    w.glitchClock += dt;

    if (w.level.timeLimit && w.elapsedTime >= w.level.timeLimit) {
      var reasonEl = document.getElementById('gameOverReason');
      if (reasonEl) {
        reasonEl.textContent = 'Broadcast timer expired! Complete all 3 chart repairs before MIRAGE-9 airs.';
      }
      this.audio.playHit();
      this.setState(STATES.GAME_OVER);
      return;
    }

    var solidFn = function (c, r) { return self._isSolidTile(c, r); };
    var opaqueFn = function (c, r) { return self._isOpaqueTile(c, r); };

    p.update(dt, this.input, w.width, w.height, solidFn, this.particles);

    // Targets & interactive pickups (circle-vs-circle collision)
    for (var sh = 0; sh < w.shards.length; sh++) {
      var shard = w.shards[sh];
      if (!shard.collected && DD.collision.circleIntersectsCircle(p.x, p.y, p.radius, shard.x, shard.y, 12)) {
        shard.collected = true;
        w.score += 50;
        this.audio.playPickup();
        this.particles.burst(shard.x, shard.y, '#22d3ee', 10, 75);
        this.particles.addPopup(shard.x, shard.y - 12, '+50 SHARD', '#22d3ee');
      }
    }

    for (var mk = 0; mk < w.medkits.length; mk++) {
      var kit = w.medkits[mk];
      if (!kit.collected && DD.collision.circleIntersectsCircle(p.x, p.y, p.radius, kit.x, kit.y, 12)) {
        if (p.heal(1)) {
          kit.collected = true;
          this.audio.playPickup();
          this.particles.burst(kit.x, kit.y, '#34d399', 12, 80);
          this.particles.addPopup(kit.x, kit.y - 12, '+1 INTEGRITY', '#34d399');
        }
      }
    }

    for (var cl = 0; cl < w.clues.length; cl++) {
      if (!w.clues[cl].collected && DD.collision.circleIntersectsCircle(p.x, p.y, p.radius, w.clues[cl].x, w.clues[cl].y, 12)) {
        this._collectClue(w.clues[cl]);
      }
    }

    for (var sw = 0; sw < w.switches.length; sw++) {
      if (!w.switches[sw].activated && DD.collision.circleIntersectsCircle(p.x, p.y, p.radius, w.switches[sw].x, w.switches[sw].y, 13)) {
        this._activateSwitch(w.switches[sw]);
      }
    }

    // Glitch floor hazard check (circle-vs-tile overlap)
    var hazardRadius = p.radius * 0.72;
    var minGCol = Math.max(0, Math.floor((p.x - hazardRadius) / TILE));
    var maxGCol = Math.min(w.width - 1, Math.floor((p.x + hazardRadius) / TILE));
    var minGRow = Math.max(0, Math.floor((p.y - hazardRadius) / TILE));
    var maxGRow = Math.min(w.height - 1, Math.floor((p.y + hazardRadius) / TILE));
    var hitGlitch = false;
    for (var gr = minGRow; gr <= maxGRow && !hitGlitch; gr++) {
      for (var gc = minGCol; gc <= maxGCol; gc++) {
        if (DD.entities.isGlitchTileHazardous(w, gc, gr) &&
            DD.collision.circleIntersectsTile(p.x, p.y, hazardRadius, gc, gr)) {
          hitGlitch = true;
          break;
        }
      }
    }
    if (hitGlitch) {
      this._damagePlayer('GLITCH SHOCK!');
    }

    // Moving hazards (patrol enemies: circle-vs-circle collision + knockback separation)
    for (var e = 0; e < w.enemies.length; e++) {
      var enemy = w.enemies[e];
      enemy.update(dt, p, w.width, w.height, solidFn, opaqueFn);
      if (enemy.stunTimer <= 0 && DD.collision.circleIntersectsCircle(p.x, p.y, p.radius, enemy.x, enemy.y, enemy.radius - 1)) {
        var push = DD.collision.resolveCirclePush(p.x, p.y, p.radius, enemy.x, enemy.y, enemy.radius, 10);
        var knocked = DD.collision.moveWithSlide(p.x, p.y, push.dx, push.dy, p.radius, w.width, w.height, solidFn);
        p.x = knocked.x;
        p.y = knocked.y;
        p.vx = push.nx * 190;
        p.vy = push.ny * 190;
        this._damagePlayer('CORRUPTED HIT!');
      }
    }

    this.particles.update(dt);
    this.nearestPrompt = this._findNearestInteractable();
    this.ui.updateHUD(w, p);
  };

  Game.prototype.step = function (dt) {
    this._handleGlobalHotkeys();

    if (this.state === STATES.TITLE || this.state === STATES.LEVEL_SELECT) {
      this.renderer.renderTitleBackdrop(dt);
      if (this.state === STATES.TITLE && this.detectivePreviewCanvas) {
        this.renderer.renderDetectiveShowcase(this.detectivePreviewCanvas, this.renderer.time);
      }
    } else if (this.world && this.player) {
      if (this.state === STATES.PLAYING) {
        this._updateWorld(dt);
      } else {
        this.particles.update(dt * 0.4);
      }
      var target = this._getGuidanceTarget();
      this.renderer.renderWorld(
        dt,
        this.world,
        this.player,
        this.particles,
        this.state === STATES.PLAYING ? this.nearestPrompt : null,
        target
      );
    }
  };

  Game.prototype.tick = function (timestamp) {
    if (!this.lastFrameTime) this.lastFrameTime = timestamp;
    var dt = Math.min(0.05, Math.max(0.001, (timestamp - this.lastFrameTime) / 1000));
    this.lastFrameTime = timestamp;

    this.step(dt);

    if (!this._externalLoop) {
      window.requestAnimationFrame(this.tick.bind(this));
    }
  };

  Game.prototype.start = function () {
    this._externalLoop = false;
    window.requestAnimationFrame(this.tick.bind(this));
  };

  DD.Game = Game;
})(window.DataDetective);
