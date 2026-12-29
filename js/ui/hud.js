/* Data Detective — HUD, Case Board, Notebook, Dialogue & Verdict UI Manager */
(function (DD) {
  'use strict';

  var esc = DD.utils.escapeHtml;
  var STATES = DD.CONSTANTS.STATES;

  function UIManager(audio) {
    this.audio = audio;

    // HUD elements
    this.hud = document.getElementById('hud');
    this.hudLevelTag = document.getElementById('hudLevelTag');
    this.hudLevelName = document.getElementById('hudLevelName');
    this.hudIntegrity = document.getElementById('hudIntegrity');
    this.hudScanFill = document.getElementById('hudScanFill');
    this.hudStaminaFill = document.getElementById('hudStaminaFill');
    this.hudTerminals = document.getElementById('hudTerminals');
    this.hudClues = document.getElementById('hudClues');
    this.hudScore = document.getElementById('hudScore');
    this.soundIcon = document.getElementById('soundIcon');
    this.objectiveToast = document.getElementById('objectiveToast');
    this.objectiveText = document.getElementById('objectiveText');
    this.touchControls = document.getElementById('touchControls');

    // Overlays
    this.screens = {
      title: document.getElementById('titleScreen'),
      caseBoard: document.getElementById('caseBoardScreen'),
      howToPlay: document.getElementById('howToPlayScreen'),
      dialogue: document.getElementById('dialogueBar'),
      notebook: document.getElementById('notebookModal'),
      verdict: document.getElementById('verdictModal'),
      pause: document.getElementById('pauseModal'),
      levelComplete: document.getElementById('levelCompleteModal'),
      gameOver: document.getElementById('gameOverModal'),
      victory: document.getElementById('victoryModal')
    };

    this.verdictSelections = Object.create(null);
  }

  UIManager.prototype.syncSoundButton = function (muted) {
    if (this.soundIcon) {
      this.soundIcon.innerHTML = muted ? '&#128263;' : '&#128266;';
    }
  };

  UIManager.prototype.toggleTouchControls = function () {
    this.touchControls.classList.toggle('hidden');
  };

  UIManager.prototype.hideAllOverlays = function () {
    var keys = Object.keys(this.screens);
    for (var i = 0; i < keys.length; i++) {
      this.screens[keys[i]].classList.add('hidden');
    }
    var fm = document.getElementById('forensicModal');
    if (fm) fm.classList.add('hidden');
  };

  UIManager.prototype.showScreenForState = function (state) {
    this.hideAllOverlays();
    var showHud = state !== STATES.TITLE && state !== STATES.LEVEL_SELECT;
    this.hud.classList.toggle('hidden', !showHud);
    this.objectiveToast.classList.toggle('hidden', state !== STATES.PLAYING);

    if (state === STATES.TITLE) this.screens.title.classList.remove('hidden');
    else if (state === STATES.LEVEL_SELECT) this.screens.caseBoard.classList.remove('hidden');
    else if (state === STATES.DIALOGUE) this.screens.dialogue.classList.remove('hidden');
    else if (state === STATES.NOTEBOOK) this.screens.notebook.classList.remove('hidden');
    else if (state === STATES.VERDICT) this.screens.verdict.classList.remove('hidden');
    else if (state === STATES.PAUSED) this.screens.pause.classList.remove('hidden');
    else if (state === STATES.LEVEL_COMPLETE) this.screens.levelComplete.classList.remove('hidden');
    else if (state === STATES.GAME_OVER) this.screens.gameOver.classList.remove('hidden');
    else if (state === STATES.VICTORY) this.screens.victory.classList.remove('hidden');
  };

  UIManager.prototype.updateTitleProgress = function (saveData, onSelectLevel) {
    var el = document.getElementById('titleProgressSummary');
    if (el) {
      var totalStars = 0;
      var solvedCount = 0;
      DD.LEVELS.forEach(function (lvl) {
        var rec = saveData.cases && saveData.cases[lvl.id];
        if (rec && rec.completed) {
          solvedCount += 1;
          totalStars += rec.stars || 0;
        }
      });
      if (solvedCount === 0) {
        el.textContent = '3 Playable Levels • Pure HTML5 Canvas & Educational Data Mysteries';
      } else {
        el.textContent = 'Bureau Record: ' + solvedCount + '/3 Cases Closed • ' + totalStars + '/9 Stars Earned';
      }
    }

    if (onSelectLevel) {
      this.renderTitleLevels(saveData, onSelectLevel);
    }
  };

  UIManager.prototype.renderTitleLevels = function (saveData, onSelectLevel) {
    var list = document.getElementById('titleLevelList');
    if (!list) return;
    list.innerHTML = '';

    DD.LEVELS.forEach(function (lvl, idx) {
      var rec = (saveData.cases && saveData.cases[lvl.id]) || {};
      var prevLvl = idx > 0 ? DD.LEVELS[idx - 1] : null;
      var prevRec = prevLvl && saveData.cases ? saveData.cases[prevLvl.id] : null;
      var unlocked = (idx === 0) || Boolean(prevRec && prevRec.completed);

      var stars = rec.stars || 0;
      var starHtml = '';
      for (var s = 0; s < 3; s++) {
        starHtml += s < stars ? '&#9733;' : '&#9734;';
      }

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'title-level-btn' + (unlocked ? '' : ' locked');
      btn.disabled = !unlocked;
      btn.innerHTML =
        '<div class="tl-top">' +
          '<span>' + esc(lvl.code) + ' &bull; ' + esc(lvl.difficulty) + '</span>' +
          '<span class="tl-stars">' + (unlocked ? starHtml : '&#128274; LOCKED') + '</span>' +
        '</div>' +
        '<div class="tl-title">' + esc(lvl.title) + ' <span class="tl-loc">— ' + esc(lvl.location) + '</span></div>' +
        '<div class="tl-meta">' +
          '<span>' + (unlocked ? esc(lvl.topic) : ('Complete ' + esc(prevLvl.code) + ' to unlock')) + '</span>' +
          '<span>' + lvl.terminals.length + ' Objectives &bull; ' + lvl.clues.length + ' Clues</span>' +
        '</div>';

      if (unlocked) {
        btn.addEventListener('click', function () {
          onSelectLevel(lvl.number - 1);
        });
      }
      list.appendChild(btn);
    });
  };

  UIManager.prototype.renderCaseBoard = function (saveData, onSelectLevel) {
    var container = document.getElementById('caseCardsContainer');
    container.innerHTML = '';

    DD.LEVELS.forEach(function (lvl, idx) {
      var rec = (saveData.cases && saveData.cases[lvl.id]) || {};
      var prevLvl = idx > 0 ? DD.LEVELS[idx - 1] : null;
      var prevRec = prevLvl && saveData.cases ? saveData.cases[prevLvl.id] : null;
      var unlocked = (idx === 0) || Boolean(prevRec && prevRec.completed);

      var stars = rec.stars || 0;
      var starText = '';
      for (var s = 0; s < 3; s++) {
        starText += s < stars ? '&#9733;' : '&#9734;';
      }

      var card = document.createElement('div');
      card.className = 'case-card' + (unlocked ? '' : ' locked');
      card.innerHTML =
        '<div>' +
          '<div class="case-card-top"><span>' + esc(lvl.code) + ' &bull; ' + esc(lvl.difficulty) + '</span>' +
          '<span class="case-stars">' + (unlocked ? starText : '&#128274;') + '</span></div>' +
          '<h3>' + esc(lvl.title) + '</h3>' +
          '<span class="case-topic">' + esc(lvl.topic) + '</span>' +
          '<p class="case-summary">' + esc(lvl.description) + '</p>' +
          '<div class="case-meta-tags">' +
            '<span class="meta-tag">' + esc(lvl.location) + '</span>' +
            '<span class="meta-tag">' + lvl.terminals.length + ' Objectives</span>' +
            '<span class="meta-tag">' + lvl.clues.length + ' Clues</span>' +
            '<span class="meta-tag">' + lvl.enemies.length + ' Patrols</span>' +
          '</div>' +
        '</div>' +
        '<div>' +
          '<div class="case-best">' +
            (!unlocked
              ? ('Locked: Complete ' + esc(prevLvl.code))
              : (rec.completed ? ('Best Score: ' + rec.bestScore + ' pts') : 'Status: Unsolved')) +
          '</div>' +
          '<button class="btn btn-primary" type="button" style="width:100%;margin-top:8px;"' + (unlocked ? '' : ' disabled') + '>' +
            (!unlocked ? 'Locked' : (rec.completed ? 'Replay Case' : 'Investigate Case')) +
          '</button>' +
        '</div>';

      if (unlocked) {
        card.querySelector('button').addEventListener('click', function () {
          onSelectLevel(lvl.number - 1);
        });
      }
      container.appendChild(card);
    });
  };

  UIManager.prototype.updateHUD = function (world, player) {
    this.hudLevelTag.textContent = world.level.code;
    this.hudLevelName.textContent = world.level.title;

    // Integrity pips
    var pipsHtml = '';
    for (var i = 0; i < player.maxIntegrity; i++) {
      pipsHtml += '<span class="integrity-pip' + (i < player.integrity ? '' : ' lost') + '"></span>';
    }
    this.hudIntegrity.innerHTML = pipsHtml;

    // Cooldown & Stamina
    var scanReadyPct = 100 * (1 - player.scanCooldown / DD.CONSTANTS.SCAN_COOLDOWN);
    this.hudScanFill.style.width = DD.utils.clamp(scanReadyPct, 0, 100).toFixed(0) + '%';
    this.hudStaminaFill.style.width = DD.utils.clamp((player.stamina / DD.CONSTANTS.PLAYER_STAMINA_MAX) * 100, 0, 100).toFixed(0) + '%';

    // Counters
    var solvedTerms = world.terminals.filter(function (t) { return t.solved; }).length;
    var foundClues = world.clues.filter(function (c) { return c.collected; }).length;
    this.hudTerminals.textContent = 'Terminals: ' + solvedTerms + '/' + world.terminals.length;
    this.hudClues.textContent = 'Clues: ' + foundClues + '/' + world.clues.length;
    if (world.level.timeLimit) {
      var rem = Math.max(0, Math.ceil(world.level.timeLimit - world.elapsedTime));
      var mins = Math.floor(rem / 60);
      var secs = rem % 60;
      this.hudScore.textContent = 'Score: ' + world.score + ' • ' + mins + ':' + (secs < 10 ? '0' : '') + secs;
    } else {
      this.hudScore.textContent = 'Score: ' + world.score;
    }

    // Dynamic Objective Toast with independent per-target tracking
    if (solvedTerms < world.terminals.length) {
      var targetStatus = world.terminals.map(function (t) {
        return (t.solved ? '[✓] ' : '[ ] ') + t.label;
      }).join('  |  ');
      this.objectiveText.textContent = targetStatus;
    } else if (world.level.id === 'case3' && world.switches.some(function (s) { return !s.activated; })) {
      var swDone = world.switches.filter(function (s) { return s.activated; }).length;
      this.objectiveText.textContent =
        'Terminals repaired! Flip both Firewall Locks (' + swDone + '/' + world.switches.length + ') to open the Central Vault.';
    } else {
      this.objectiveText.textContent =
        'All Terminals verified! Head to the glowing gold CASE Console in the center to lock in your Verdict.';
    }
  };

  UIManager.prototype.showDialogue = function (npc, lineIndex) {
    document.getElementById('dialogueAvatar').textContent = npc.initial;
    document.getElementById('dialogueAvatar').style.background = npc.color;
    document.getElementById('dialogueSpeaker').textContent = npc.name;
    document.getElementById('dialogueRole').textContent = npc.role;
    document.getElementById('dialogueText').textContent = npc.lines[lineIndex] || '';
    var btn = document.getElementById('btnDialogueNext');
    btn.textContent = (lineIndex >= npc.lines.length - 1) ? 'Finish [E]' : 'Next [E]';
  };

  UIManager.prototype.renderNotebook = function (world) {
    document.getElementById('notebookTitle').textContent = world.level.code + ': ' + world.level.title;

    var cluesUl = document.getElementById('notebookCluesList');
    var collected = world.clues.filter(function (c) { return c.collected; });
    if (collected.length === 0) {
      cluesUl.innerHTML = '<li>No physical clues collected yet. Explore the facility and inspect glowing evidence folders!</li>';
    } else {
      cluesUl.innerHTML = collected.map(function (c) {
        return '<li><strong>' + esc(c.title) + '</strong>' + esc(c.summary) + '</li>';
      }).join('');
    }

    var findingsUl = document.getElementById('notebookFindingsList');
    if (world.findings.length === 0) {
      findingsUl.innerHTML = '<li>No terminals verified yet. Locate yellow DATA terminals and press [E].</li>';
    } else {
      findingsUl.innerHTML = world.findings.map(function (f) {
        return '<li><strong>' + esc(f.title) + '</strong>' + esc(f.summary) + '</li>';
      }).join('');
    }

    var suspectsUl = document.getElementById('notebookSuspectsList');
    suspectsUl.innerHTML = world.level.suspects.map(function (s) {
      return '<li><strong>' + esc(s.name) + '</strong>' + esc(s.detail) + '</li>';
    }).join('');
  };

  UIManager.prototype.openVerdict = function (world) {
    var self = this;
    this.verdictSelections = Object.create(null);
    document.getElementById('verdictCaseTitle').textContent = world.level.code + ': Final Deduction';
    document.getElementById('verdictRecap').textContent = world.level.verdict.recap;

    var fb = document.getElementById('verdictFeedback');
    fb.className = 'feedback-banner hidden';
    fb.textContent = '';

    var container = document.getElementById('verdictQuestions');
    container.innerHTML = '';

    world.level.verdict.questions.forEach(function (q) {
      var group = document.createElement('div');
      group.className = 'verdict-group';
      var heading = document.createElement('h4');
      heading.textContent = q.prompt;
      group.appendChild(heading);

      var grid = document.createElement('div');
      grid.className = 'choice-grid';

      q.options.forEach(function (opt) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn';
        btn.innerHTML = '<strong>' + esc(opt.label) + '</strong><span>' + esc(opt.detail) + '</span>';
        btn.addEventListener('click', function () {
          self.verdictSelections[q.id] = opt.id;
          grid.querySelectorAll('.choice-btn').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          self.audio.playTone(500, 0.04, 'sine', 0.05);
        });
        grid.appendChild(btn);
      });

      group.appendChild(grid);
      container.appendChild(group);
    });
  };

  UIManager.prototype.validateVerdict = function (world) {
    var questions = world.level.verdict.questions;
    var fb = document.getElementById('verdictFeedback');

    for (var i = 0; i < questions.length; i++) {
      var q = questions[i];
      if (!this.verdictSelections[q.id]) {
        fb.textContent = 'Please select an answer for every question before locking in your verdict.';
        fb.className = 'feedback-banner feedback-error';
        return false;
      }
      if (this.verdictSelections[q.id] !== q.correct) {
        fb.textContent = 'One of your deductions does not match the evidence. Review your Case Notebook clues and try again!';
        fb.className = 'feedback-banner feedback-error';
        return false;
      }
    }
    return true;
  };

  UIManager.prototype.showLevelComplete = function (world, player, stars, totalScore, isLastLevel) {
    var nextLvl = !isLastLevel ? DD.LEVELS[world.level.number] : null;
    document.getElementById('completeTitle').textContent =
      world.level.code + ': ' + world.level.title + ' — Solved!' +
      (nextLvl ? (' (' + nextLvl.code + ' Unlocked!)') : '');
    var starsEl = document.getElementById('completeStars');
    var html = '';
    for (var i = 0; i < 3; i++) {
      html += i < stars ? '&#9733;' : '&#9734;';
    }
    starsEl.innerHTML = html;

    var foundClues = world.clues.filter(function (c) { return c.collected; }).length;
    var secs = Math.round(world.elapsedTime);
    var stats = [
      { lbl: 'Final Score', val: totalScore },
      { lbl: 'Clues Found', val: foundClues + '/' + world.clues.length },
      { lbl: 'Integrity Left', val: player.integrity + '/' + player.maxIntegrity },
      { lbl: 'Case Time', val: secs + 's' }
    ];
    document.getElementById('completeStatsGrid').innerHTML = stats.map(function (st) {
      return '<div class="stat-card"><span class="stat-card-val">' + esc(st.val) + '</span><span class="stat-card-lbl">' + esc(st.lbl) + '</span></div>';
    }).join('');

    document.getElementById('completeTakeaways').innerHTML = world.level.takeaways.map(function (t) {
      return '<li>' + esc(t) + '</li>';
    }).join('');

    var btnNext = document.getElementById('btnNextLevel');
    btnNext.textContent = isLastLevel ? 'View Grand Promotion' : 'Next Case';
  };

  UIManager.prototype.showGrandVictory = function (saveData) {
    var totalScore = 0;
    var totalStars = 0;
    var completed = 0;
    DD.LEVELS.forEach(function (lvl) {
      var rec = saveData.cases && saveData.cases[lvl.id];
      if (rec && rec.completed) {
        completed += 1;
        totalScore += rec.bestScore || 0;
        totalStars += rec.stars || 0;
      }
    });

    var stats = [
      { lbl: 'Cases Closed', val: completed + '/3' },
      { lbl: 'Stars Earned', val: totalStars + '/9' },
      { lbl: 'Total Best Score', val: totalScore },
      { lbl: 'Rank Awarded', val: totalStars >= 8 ? 'Master' : 'Senior' }
    ];
    document.getElementById('victoryStats').innerHTML = stats.map(function (st) {
      return '<div class="stat-card"><span class="stat-card-val">' + esc(st.val) + '</span><span class="stat-card-lbl">' + esc(st.lbl) + '</span></div>';
    }).join('');
  };

  DD.UIManager = UIManager;
})(window.DataDetective);
