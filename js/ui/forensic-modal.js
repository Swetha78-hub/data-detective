/* Data Detective — Interactive Forensic Terminal & Verdict Modal Controller */
(function (DD) {
  'use strict';

  var esc = DD.utils.escapeHtml;

  function ForensicModal(audio) {
    this.audio = audio;
    this.modal = document.getElementById('forensicModal');
    this.tagEl = document.getElementById('forensicTag');
    this.titleEl = document.getElementById('forensicTitle');
    this.briefEl = document.getElementById('forensicBrief');
    this.canvasWrap = document.getElementById('forensicCanvasWrap');
    this.canvas = document.getElementById('forensicCanvas');
    this.controlsEl = document.getElementById('forensicControls');
    this.feedbackEl = document.getElementById('forensicFeedback');
    this.hintEl = document.getElementById('forensicHintText');
    this.btnAction = document.getElementById('btnForensicAction');
    this.btnClose = document.getElementById('btnForensicClose');

    this.charts = new DD.ForensicCharts(this.canvas);
    this.currentPuzzle = null;
    this.puzzleState = null;
    this.solvedInModal = false;
    this.onSolved = null;
    this.onMistake = null;
    this.onClose = null;

    this._bindEvents();
  }

  ForensicModal.prototype._bindEvents = function () {
    var self = this;

    this.btnClose.addEventListener('click', function () {
      self.close();
    });

    this.btnAction.addEventListener('click', function () {
      if (self.solvedInModal) {
        self.close();
      } else {
        self._verify();
      }
    });

    this.canvas.addEventListener('click', function (e) {
      if (!self.currentPuzzle || self.solvedInModal) return;
      if (self.currentPuzzle.type === 'canvas-outlier') {
        var hit = self.charts.handleClick(e.clientX, e.clientY);
        if (hit && hit.index === self.currentPuzzle.outlierIndex) {
          self.puzzleState.quarantined = true;
          self.audio.playSwitch();
          self.charts.drawOutlierPlot(self.currentPuzzle, true);
          self._hideFeedback();
        } else if (hit) {
          self.audio.playError();
          self._showFeedback(false, 'That point sits nicely in the normal 12-16 minute cluster. Click the extreme 480m outlier!');
        }
      }
    });
  };

  ForensicModal.prototype.open = function (puzzle, alreadySolved, callbacks) {
    this.currentPuzzle = puzzle;
    this.onSolved = callbacks && callbacks.onSolved;
    this.onMistake = callbacks && callbacks.onMistake;
    this.onClose = callbacks && callbacks.onClose;
    this.solvedInModal = Boolean(alreadySolved);

    this.tagEl.textContent = puzzle.tag;
    this.titleEl.textContent = puzzle.title;
    this.briefEl.textContent = puzzle.brief;
    this.hintEl.textContent = 'Tip: ' + puzzle.hint;
    this.controlsEl.innerHTML = '';
    this._hideFeedback();

    if (puzzle.type === 'table-clean') {
      this.canvasWrap.classList.add('hidden');
      this.puzzleState = { selectedRows: {} };
      if (alreadySolved) {
        // Pre-highlight first valid solution
        var sol = puzzle.validSolutions[0];
        for (var i = 0; i < sol.length; i++) {
          this.puzzleState.selectedRows[sol[i]] = true;
        }
      }
      this._renderTableClean(puzzle);
    } else {
      this.canvasWrap.classList.remove('hidden');
      this._renderCanvasPuzzle(puzzle, alreadySolved);
    }

    if (alreadySolved) {
      this._showFeedback(true, puzzle.successExplanation);
      this.btnAction.textContent = 'Continue Investigation';
    } else {
      this.btnAction.textContent = 'Verify Analysis';
    }

    this.modal.classList.remove('hidden');
  };

  ForensicModal.prototype.close = function () {
    this.modal.classList.add('hidden');
    var cb = this.onClose;
    this.currentPuzzle = null;
    if (cb) cb();
  };

  ForensicModal.prototype._renderTableClean = function (puzzle) {
    var self = this;
    var table = document.createElement('table');
    table.className = 'data-table';

    var thead = document.createElement('thead');
    var headRow = document.createElement('tr');
    var thSel = document.createElement('th');
    thSel.textContent = 'Flag';
    headRow.appendChild(thSel);

    for (var c = 0; c < puzzle.columns.length; c++) {
      var th = document.createElement('th');
      th.textContent = puzzle.columns[c];
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    var tbody = document.createElement('tbody');
    var badMap = Object.create(null);
    (puzzle.badCellCoords || []).forEach(function (k) { badMap[k] = true; });

    puzzle.rows.forEach(function (rowVals, rowIdx) {
      var tr = document.createElement('tr');
      tr.className = 'data-row-btn';
      if (self.puzzleState.selectedRows[rowIdx]) {
        tr.classList.add('selected');
      }

      var tdFlag = document.createElement('td');
      tdFlag.textContent = self.puzzleState.selectedRows[rowIdx] ? '[X]' : '[ ]';
      tr.appendChild(tdFlag);

      rowVals.forEach(function (val, colIdx) {
        var td = document.createElement('td');
        td.textContent = val;
        if (badMap[rowIdx + ':' + colIdx]) {
          td.classList.add('data-cell-bad');
        }
        tr.appendChild(td);
      });

      tr.addEventListener('click', function () {
        if (self.solvedInModal) return;
        self.puzzleState.selectedRows[rowIdx] = !self.puzzleState.selectedRows[rowIdx];
        tr.classList.toggle('selected', Boolean(self.puzzleState.selectedRows[rowIdx]));
        tdFlag.textContent = self.puzzleState.selectedRows[rowIdx] ? '[X]' : '[ ]';
        self.audio.playTone(460, 0.04, 'sine', 0.05);
      });

      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    this.controlsEl.appendChild(table);
  };

  ForensicModal.prototype._renderChoiceGrid = function (choices, initialChoice, onSelect) {
    var self = this;
    var grid = document.createElement('div');
    grid.className = 'choice-grid';

    choices.forEach(function (ch) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      if (initialChoice === ch.id) btn.classList.add('active');
      btn.innerHTML = '<strong>' + esc(ch.title) + '</strong><span>' + esc(ch.text) + '</span>';

      btn.addEventListener('click', function () {
        if (self.solvedInModal) return;
        grid.querySelectorAll('.choice-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        self.audio.playTone(500, 0.04, 'sine', 0.05);
        onSelect(ch.id);
      });
      grid.appendChild(btn);
    });

    this.controlsEl.appendChild(grid);
  };

  ForensicModal.prototype._renderCanvasPuzzle = function (puzzle, alreadySolved) {
    var self = this;

    if (puzzle.type === 'canvas-outlier') {
      this.puzzleState = {
        quarantined: alreadySolved,
        choice: alreadySolved ? puzzle.correctChoice : null
      };
      this.charts.drawOutlierPlot(puzzle, this.puzzleState.quarantined);

      var q = document.createElement('div');
      q.innerHTML = '<strong style="font-size:0.86rem;color:#fbbf24;">' + esc(puzzle.question) + '</strong>';
      this.controlsEl.appendChild(q);
      this._renderChoiceGrid(puzzle.choices, this.puzzleState.choice, function (id) {
        self.puzzleState.choice = id;
      });
    } else if (puzzle.type === 'canvas-mean-median') {
      this.puzzleState = {
        excludeOutlier: alreadySolved,
        choice: alreadySolved ? puzzle.correctChoice : null
      };
      this.charts.drawSalaryChart(puzzle, this.puzzleState.excludeOutlier);

      var bar = document.createElement('div');
      bar.className = 'control-bar';
      bar.innerHTML = '<label>Inspect Distribution Without $850k Executive Bonus:</label>';
      var toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'btn btn-secondary btn-sm';
      toggleBtn.textContent = this.puzzleState.excludeOutlier ? 'Show All 6 Salaries' : 'Exclude $850k Outlier';
      toggleBtn.addEventListener('click', function () {
        self.puzzleState.excludeOutlier = !self.puzzleState.excludeOutlier;
        toggleBtn.textContent = self.puzzleState.excludeOutlier ? 'Show All 6 Salaries' : 'Exclude $850k Outlier';
        self.charts.drawSalaryChart(puzzle, self.puzzleState.excludeOutlier);
        self.audio.playSwitch();
      });
      bar.appendChild(toggleBtn);
      this.controlsEl.appendChild(bar);

      var q2 = document.createElement('div');
      q2.innerHTML = '<strong style="font-size:0.86rem;color:#fbbf24;">' + esc(puzzle.question) + '</strong>';
      this.controlsEl.appendChild(q2);
      this._renderChoiceGrid(puzzle.choices, this.puzzleState.choice, function (id) {
        self.puzzleState.choice = id;
      });
    } else if (puzzle.type === 'canvas-sampling') {
      this.puzzleState = {
        choice: alreadySolved ? puzzle.correctChoice : null
      };
      this.charts.drawSamplingChart(puzzle, this.puzzleState.choice);

      var boothChoices = puzzle.booths.map(function (b) {
        return { id: b.id, title: b.name, text: b.note };
      });
      var q3 = document.createElement('div');
      q3.innerHTML = '<strong style="font-size:0.86rem;color:#fbbf24;">Select the ONLY unbiased, representative polling booth:</strong>';
      this.controlsEl.appendChild(q3);
      this._renderChoiceGrid(boothChoices, this.puzzleState.choice, function (id) {
        self.puzzleState.choice = id;
        self.charts.drawSamplingChart(puzzle, id);
      });
    } else if (puzzle.type === 'canvas-confounder') {
      this.puzzleState = {
        selectedConfounder: alreadySolved ? puzzle.correctConfounder : null
      };
      this.charts.drawConfounderChart(puzzle, this.puzzleState.selectedConfounder);

      var q4 = document.createElement('div');
      q4.innerHTML = '<strong style="font-size:0.86rem;color:#fbbf24;">Plot & select the true confounding variable causing both peaks:</strong>';
      this.controlsEl.appendChild(q4);

      var candChoices = puzzle.candidates.map(function (cand) {
        return { id: cand.id, title: cand.label, text: 'Overlay this curve onto the Canvas chart.' };
      });
      this._renderChoiceGrid(candChoices, this.puzzleState.selectedConfounder, function (id) {
        self.puzzleState.selectedConfounder = id;
        self.charts.drawConfounderChart(puzzle, id);
      });
    } else if (puzzle.type === 'canvas-yaxis') {
      this.puzzleState = {
        baseline: alreadySolved ? 0 : puzzle.initialBaseline,
        choice: alreadySolved ? puzzle.correctChoice : null
      };
      this.charts.drawYAxisChart(puzzle, this.puzzleState.baseline);

      var barY = document.createElement('div');
      barY.className = 'control-bar';
      var lblY = document.createElement('label');
      lblY.textContent = 'Y-Axis Baseline: ' + this.puzzleState.baseline + ' (Target: 0)';
      var sliderY = document.createElement('input');
      sliderY.type = 'range';
      sliderY.min = '0';
      sliderY.max = String(puzzle.initialBaseline);
      sliderY.value = String(this.puzzleState.baseline);
      sliderY.disabled = alreadySolved;
      sliderY.addEventListener('input', function () {
        self.puzzleState.baseline = Number(sliderY.value);
        lblY.textContent = 'Y-Axis Baseline: ' + self.puzzleState.baseline + (self.puzzleState.baseline === 0 ? ' (Honest 0-Baseline!)' : ' (Target: 0)');
        self.charts.drawYAxisChart(puzzle, self.puzzleState.baseline);
      });
      barY.appendChild(lblY);
      barY.appendChild(sliderY);
      this.controlsEl.appendChild(barY);

      var q5 = document.createElement('div');
      q5.innerHTML = '<strong style="font-size:0.86rem;color:#fbbf24;">' + esc(puzzle.question) + '</strong>';
      this.controlsEl.appendChild(q5);
      this._renderChoiceGrid(puzzle.choices, this.puzzleState.choice, function (id) {
        self.puzzleState.choice = id;
      });
    } else if (puzzle.type === 'canvas-timewindow') {
      this.puzzleState = {
        expanded: alreadySolved,
        choice: alreadySolved ? puzzle.correctChoice : null
      };
      this.charts.drawTimeWindowChart(puzzle, this.puzzleState.expanded);

      var barT = document.createElement('div');
      barT.className = 'control-bar';
      barT.innerHTML = '<label>Time Window Scope:</label>';
      var btnT = document.createElement('button');
      btnT.type = 'button';
      btnT.className = 'btn btn-secondary btn-sm';
      btnT.textContent = this.puzzleState.expanded ? 'Crop Back to 3 Days' : 'Expand to Full 12 Months';
      btnT.disabled = alreadySolved;
      btnT.addEventListener('click', function () {
        self.puzzleState.expanded = !self.puzzleState.expanded;
        btnT.textContent = self.puzzleState.expanded ? 'Crop Back to 3 Days' : 'Expand to Full 12 Months';
        self.charts.drawTimeWindowChart(puzzle, self.puzzleState.expanded);
        self.audio.playSwitch();
      });
      barT.appendChild(btnT);
      this.controlsEl.appendChild(barT);

      var q6 = document.createElement('div');
      q6.innerHTML = '<strong style="font-size:0.86rem;color:#fbbf24;">' + esc(puzzle.question) + '</strong>';
      this.controlsEl.appendChild(q6);
      this._renderChoiceGrid(puzzle.choices, this.puzzleState.choice, function (id) {
        self.puzzleState.choice = id;
      });
    } else if (puzzle.type === 'canvas-normalize') {
      this.puzzleState = {
        normalized: alreadySolved,
        choice: alreadySolved ? puzzle.correctChoice : null
      };
      this.charts.drawNormalizeChart(puzzle, this.puzzleState.normalized);

      var barN = document.createElement('div');
      barN.className = 'control-bar';
      barN.innerHTML = '<label>Comparison Denominator:</label>';
      var btnN = document.createElement('button');
      btnN.type = 'button';
      btnN.className = 'btn btn-secondary btn-sm';
      btnN.textContent = this.puzzleState.normalized ? 'Show Unnormalized Raw Totals' : 'Normalize Rate (Per 100k Residents)';
      btnN.disabled = alreadySolved;
      btnN.addEventListener('click', function () {
        self.puzzleState.normalized = !self.puzzleState.normalized;
        btnN.textContent = self.puzzleState.normalized ? 'Show Unnormalized Raw Totals' : 'Normalize Rate (Per 100k Residents)';
        self.charts.drawNormalizeChart(puzzle, self.puzzleState.normalized);
        self.audio.playSwitch();
      });
      barN.appendChild(btnN);
      this.controlsEl.appendChild(barN);

      var q7 = document.createElement('div');
      q7.innerHTML = '<strong style="font-size:0.86rem;color:#fbbf24;">' + esc(puzzle.question) + '</strong>';
      this.controlsEl.appendChild(q7);
      this._renderChoiceGrid(puzzle.choices, this.puzzleState.choice, function (id) {
        self.puzzleState.choice = id;
      });
    }
  };

  ForensicModal.prototype._verify = function () {
    var p = this.currentPuzzle;
    var st = this.puzzleState;
    if (!p) return;

    var passed = false;
    var errMsg = 'Not quite! Review the hint and re-check the evidence.';

    if (p.type === 'table-clean') {
      var chosen = Object.keys(st.selectedRows)
        .filter(function (k) { return st.selectedRows[k]; })
        .map(Number)
        .sort(function (a, b) { return a - b; });

      for (var i = 0; i < p.validSolutions.length; i++) {
        var sol = p.validSolutions[i].slice().sort(function (a, b) { return a - b; });
        if (chosen.length === sol.length && chosen.every(function (v, idx) { return v === sol[idx]; })) {
          passed = true;
          break;
        }
      }
      if (!passed) {
        errMsg = p.id === 'L1_T1'
          ? 'Select the exact 2 dirty rows (negative Votes_Cast and NULL/missing precinct).'
          : 'Select exactly 1 redundant duplicate batch row (B-409 at 18:04:12).';
      }
    } else if (p.type === 'canvas-outlier') {
      if (!st.quarantined) {
        errMsg = 'Click directly on the 480m outlier circle on the Canvas chart first!';
      } else if (st.choice !== p.correctChoice) {
        errMsg = 'Quarantined! Now choose the correct explanation below.';
      } else {
        passed = true;
      }
    } else if (p.type === 'canvas-mean-median') {
      passed = (st.choice === p.correctChoice);
      if (!passed) errMsg = 'Try excluding the $850k outlier to see which metric stays faithful to typical dockworkers.';
    } else if (p.type === 'canvas-sampling') {
      passed = (st.choice === p.correctChoice);
      if (!passed) errMsg = 'Compare the demographic bars — pick the booth that randomly sampled everyday commuters.';
    } else if (p.type === 'canvas-confounder') {
      passed = (st.selectedConfounder === p.correctConfounder);
      if (!passed) errMsg = 'Look at the overlaid dashed line — pick the variable whose curve peaks at 8:30 AM alongside BOTH Coffee and Crashes.';
    } else if (p.type === 'canvas-yaxis') {
      if (st.baseline !== 0) {
        errMsg = 'Drag the Y-Axis Baseline slider all the way down to 0 to fix the chart first!';
      } else if (st.choice !== p.correctChoice) {
        errMsg = 'Baseline is fixed! Now select what the honest chart actually shows.';
      } else {
        passed = true;
      }
    } else if (p.type === 'canvas-timewindow') {
      if (!st.expanded) {
        errMsg = 'Click "Expand to Full 12 Months" to inspect the uncropped dataset first!';
      } else if (st.choice !== p.correctChoice) {
        errMsg = 'Now select the true annual trend visible across all 12 months.';
      } else {
        passed = true;
      }
    } else if (p.type === 'canvas-normalize') {
      if (!st.normalized) {
        errMsg = 'Toggle "Normalize Rate (Per 100k Residents)" on Canvas first!';
      } else if (st.choice !== p.correctChoice) {
        errMsg = 'Look at the normalized bars — which city has the higher incident rate per 100,000 residents?';
      } else {
        passed = true;
      }
    }

    if (passed) {
      this.solvedInModal = true;
      this.audio.playSuccess();
      this._showFeedback(true, p.successExplanation);
      this.btnAction.textContent = 'Continue Investigation';
      if (this.onSolved) this.onSolved(p);
    } else {
      this.audio.playError();
      this._showFeedback(false, errMsg);
      if (this.onMistake) this.onMistake();
    }
  };

  ForensicModal.prototype._showFeedback = function (ok, msg) {
    this.feedbackEl.textContent = msg;
    this.feedbackEl.className = 'feedback-banner ' + (ok ? 'feedback-success' : 'feedback-error');
  };

  ForensicModal.prototype._hideFeedback = function () {
    this.feedbackEl.className = 'feedback-banner hidden';
    this.feedbackEl.textContent = '';
  };

  DD.ForensicModal = ForensicModal;
})(window.DataDetective);
