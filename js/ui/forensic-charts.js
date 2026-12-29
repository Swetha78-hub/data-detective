/* Data Detective — Interactive HTML5 Canvas Charts for Forensic Terminals */
(function (DD) {
  'use strict';

  function ForensicCharts(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 560;
    this.height = 250;
    this.hitTargets = [];
  }

  ForensicCharts.prototype.clearHitTargets = function () {
    this.hitTargets = [];
  };

  ForensicCharts.prototype._prep = function () {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    var ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#070d19';
    ctx.fillRect(0, 0, this.width, this.height);
    return ctx;
  };

  ForensicCharts.prototype.handleClick = function (clientX, clientY) {
    var rect = this.canvas.getBoundingClientRect();
    var x = ((clientX - rect.left) / rect.width) * this.width;
    var y = ((clientY - rect.top) / rect.height) * this.height;

    for (var i = 0; i < this.hitTargets.length; i++) {
      var ht = this.hitTargets[i];
      if (DD.utils.dist(x, y, ht.x, ht.y) <= ht.r) {
        return ht;
      }
    }
    return null;
  };

  /* 1. Level 1 Terminal 3: Clickable Outlier Plot */
  ForensicCharts.prototype.drawOutlierPlot = function (puzzle, quarantinedOutlier) {
    var ctx = this._prep();
    this.clearHitTargets();

    var padL = 56, padR = 24, padT = 34, padB = 36;
    var plotW = this.width - padL - padR;
    var plotH = this.height - padT - padB;
    var maxVal = quarantinedOutlier ? 25 : 500;

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px Segoe UI, sans-serif';
    ctx.fillText(puzzle.chartTitle, padL, 20);

    // Axes & grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    for (var g = 0; g <= 4; g++) {
      var gy = padT + (plotH * g) / 4;
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(padL + plotW, gy);
      ctx.stroke();
      var lbl = Math.round(maxVal * (1 - g / 4));
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(lbl + 'm', padL - 8, gy + 4);
    }

    // Compute Mean & Median dynamically
    var activeVals = [];
    for (var i = 0; i < puzzle.points.length; i++) {
      if (quarantinedOutlier && i === puzzle.outlierIndex) continue;
      activeVals.push(puzzle.points[i].value);
    }
    var sum = activeVals.reduce(function (a, b) { return a + b; }, 0);
    var mean = sum / activeVals.length;
    var meanY = padT + plotH * (1 - mean / maxVal);

    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padL, meanY);
    ctx.lineTo(padL + plotW, meanY);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#fb7185';
    ctx.font = 'bold 11px Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('Mean: ' + mean.toFixed(1) + ' min', padL + plotW, Math.max(padT + 12, meanY - 6));

    // Plot bars + clickable points
    var stepX = plotW / puzzle.points.length;
    for (var p = 0; p < puzzle.points.length; p++) {
      var pt = puzzle.points[p];
      var cx = padL + stepX * (p + 0.5);
      var isOutlier = (p === puzzle.outlierIndex);
      var quarantined = quarantinedOutlier && isOutlier;

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(pt.label, cx, padT + plotH + 18);

      if (quarantined) {
        ctx.fillStyle = 'rgba(100, 116, 139, 0.45)';
        ctx.fillText('QUARANTINED', cx, padT + plotH - 8);
        continue;
      }

      var py = padT + plotH * (1 - pt.value / maxVal);
      ctx.strokeStyle = isOutlier ? 'rgba(244, 63, 94, 0.5)' : 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, padT + plotH);
      ctx.lineTo(cx, py);
      ctx.stroke();

      ctx.fillStyle = isOutlier ? '#f43f5e' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(cx, py, isOutlier ? 9 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = isOutlier ? '#fda4af' : '#bae6fd';
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.fillText(pt.value + 'm', cx, py - 12);

      this.hitTargets.push({ index: p, x: cx, y: py, r: 22 });
    }
  };

  /* 2. Level 2 Terminal 1: Mean vs Median Salary Chart */
  ForensicCharts.prototype.drawSalaryChart = function (puzzle, excludeOutlier) {
    var ctx = this._prep();
    this.clearHitTargets();

    var padL = 54, padR = 20, padT = 34, padB = 34;
    var plotW = this.width - padL - padR;
    var plotH = this.height - padT - padB;
    var items = excludeOutlier ? puzzle.salaries.slice(0, 5) : puzzle.salaries;
    var maxVal = excludeOutlier ? 50 : 900;

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px Segoe UI, sans-serif';
    ctx.fillText(puzzle.chartTitle, padL, 20);

    var vals = items.map(function (it) { return it.value; }).sort(function (a, b) { return a - b; });
    var mean = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
    var mid = Math.floor(vals.length / 2);
    var median = vals.length % 2 === 0 ? (vals[mid - 1] + vals[mid]) / 2 : vals[mid];

    // Grid
    for (var g = 0; g <= 4; g++) {
      var gy = padT + (plotH * g) / 4;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(padL + plotW, gy);
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillText('$' + Math.round(maxVal * (1 - g / 4)) + 'k', padL - 6, gy + 4);
    }

    var bw = Math.min(48, plotW / items.length - 14);
    var step = plotW / items.length;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var bx = padL + step * (i + 0.5) - bw / 2;
      var bh = (it.value / maxVal) * plotH;
      var by = padT + plotH - bh;
      ctx.fillStyle = it.value > 100 ? '#f43f5e' : '#06b6d4';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '10px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('$' + it.value + 'k', bx + bw / 2, by - 5);
      ctx.fillText(it.label, bx + bw / 2, padT + plotH + 16);
    }

    // Mean & Median reference lines
    var meanY = padT + plotH * (1 - mean / maxVal);
    var medY = padT + plotH * (1 - median / maxVal);

    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padL, meanY);
    ctx.lineTo(padL + plotW, meanY);
    ctx.stroke();

    ctx.strokeStyle = '#34d399';
    ctx.beginPath();
    ctx.moveTo(padL, medY);
    ctx.lineTo(padL + plotW, medY);
    ctx.stroke();
    ctx.restore();

    ctx.font = 'bold 11px Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('Mean: $' + mean.toFixed(1) + 'k', padL + plotW, padT + 14);
    ctx.fillStyle = '#34d399';
    ctx.fillText('Median: $' + median.toFixed(1) + 'k', padL + plotW, padT + 30);
  };

  /* 3. Level 2 Terminal 2: Sampling Bias Demographic Pie Charts */
  ForensicCharts.prototype.drawSamplingChart = function (puzzle, selectedBoothId) {
    var ctx = this._prep();
    this.clearHitTargets();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(puzzle.chartTitle + '  [Pie Chart Breakdown]', 20, 22);

    // Clear Category Legend
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(20, 32, 12, 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px Segoe UI, sans-serif';
    ctx.fillText('VIP / Executives', 38, 41);

    ctx.fillStyle = '#10b981';
    ctx.fillRect(156, 32, 12, 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('Everyday Commuters', 174, 41);

    var cardW = (this.width - 52) / 3;
    var pieRadius = 46;
    var pieY = 122;

    for (var i = 0; i < puzzle.booths.length; i++) {
      var b = puzzle.booths[i];
      var cardX = 16 + i * (cardW + 10);
      var cx = cardX + cardW / 2;
      var active = selectedBoothId === b.id;

      // Booth Card
      ctx.fillStyle = active ? 'rgba(56, 189, 248, 0.14)' : 'rgba(15, 23, 42, 0.72)';
      ctx.strokeStyle = active ? '#38bdf8' : 'rgba(148, 163, 184, 0.24)';
      ctx.lineWidth = active ? 2 : 1;
      ctx.fillRect(cardX, 52, cardW, 184);
      ctx.strokeRect(cardX, 52, cardW, 184);

      // Pie Slices (VIP vs Commuter)
      var startAngle = -Math.PI / 2;
      var execAngle = (b.execPct / 100) * Math.PI * 2;
      var commAngle = (b.commuterPct / 100) * Math.PI * 2;

      // Slice 1: VIP / Executives
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.moveTo(cx, pieY);
      ctx.arc(cx, pieY, pieRadius, startAngle, startAngle + execAngle);
      ctx.closePath();
      ctx.fill();

      // Slice 2: Everyday Commuters
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.moveTo(cx, pieY);
      ctx.arc(cx, pieY, pieRadius, startAngle + execAngle, startAngle + execAngle + commAngle);
      ctx.closePath();
      ctx.fill();

      // Pie outline & inner divider
      ctx.strokeStyle = '#070d19';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, pieY, pieRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Percentage labels on slices
      var execMid = startAngle + execAngle / 2;
      var commMid = startAngle + execAngle + commAngle / 2;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (b.execPct >= 14) {
        ctx.fillText(b.execPct + '%', cx + Math.cos(execMid) * (pieRadius * 0.58), pieY + Math.sin(execMid) * (pieRadius * 0.58));
      }
      if (b.commuterPct >= 14) {
        ctx.fillText(b.commuterPct + '%', cx + Math.cos(commMid) * (pieRadius * 0.58), pieY + Math.sin(commMid) * (pieRadius * 0.58));
      }
      ctx.textBaseline = 'alphabetic';

      // Category Title & Approval Value
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.fillText(b.name, cx, 190);

      ctx.fillStyle = b.id === 'boothC' ? '#34d399' : '#fbbf24';
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.fillText('Reported: ' + b.approval + '% Happy', cx, 207);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px Consolas, monospace';
      ctx.fillText(b.execPct + '% VIP | ' + b.commuterPct + '% Rider', cx, 224);
    }
  };

  /* 4. Level 2 Terminal 3: Correlation vs Causation Confounder Overlay */
  ForensicCharts.prototype.drawConfounderChart = function (puzzle, activeCandidateId) {
    var ctx = this._prep();
    this.clearHitTargets();

    var padL = 44, padR = 24, padT = 46, padB = 34;
    var plotW = this.width - padL - padR;
    var plotH = this.height - padT - padB;

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(puzzle.chartTitle, padL, 20);

    // Legend
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(padL, 28, 12, 3);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px Segoe UI, sans-serif';
    ctx.fillText('Coffee Sales', padL + 16, 33);

    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(padL + 106, 28, 12, 3);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('Server Crashes', padL + 122, 33);

    var cand = null;
    for (var c = 0; c < puzzle.candidates.length; c++) {
      if (puzzle.candidates[c].id === activeCandidateId) cand = puzzle.candidates[c];
    }
    if (cand) {
      ctx.fillStyle = cand.color;
      ctx.fillRect(padL + 230, 28, 12, 3);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(cand.label, padL + 246, 33);
    }

    // Grid with clear Y-axis percentage labels
    for (var g = 0; g <= 4; g++) {
      var gy = padT + (plotH * g) / 4;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(padL + plotW, gy);
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(Math.round(100 * (1 - g / 4)) + '%', padL - 6, gy + 3);
    }

    var drawLine = function (series, color, width, dashed) {
      ctx.save();
      if (dashed) ctx.setLineDash([6, 4]);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (var i = 0; i < series.length; i++) {
        var x = padL + (plotW * i) / (series.length - 1);
        var y = padT + plotH * (1 - series[i] / 100);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    drawLine(puzzle.coffeeSeries, '#fbbf24', 2.5, false);
    drawLine(puzzle.crashSeries, '#f43f5e', 2.5, false);
    if (cand) {
      drawLine(cand.series, cand.color, 3, true);
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px Consolas, monospace';
    ctx.textAlign = 'center';
    for (var l = 0; l < puzzle.labels.length; l++) {
      var lx = padL + (plotW * l) / (puzzle.labels.length - 1);
      ctx.fillText(puzzle.labels[l], lx, padT + plotH + 18);
    }
  };

  /* 5. Level 3 Terminal 1: Truncated Y-Axis Repair */
  ForensicCharts.prototype.drawYAxisChart = function (puzzle, baseline) {
    var ctx = this._prep();
    this.clearHitTargets();

    var padL = 56, padR = 30, padT = 38, padB = 38;
    var plotW = this.width - padL - padR;
    var plotH = this.height - padT - padB;
    var maxVal = 56;
    var span = Math.max(1, maxVal - baseline);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(puzzle.chartTitle + '  [Y-Axis Baseline: ' + baseline + ']', padL, 22);

    for (var g = 0; g <= 4; g++) {
      var gy = padT + (plotH * g) / 4;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(padL + plotW, gy);
      ctx.stroke();
      var val = baseline + span * (1 - g / 4);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(val.toFixed(1), padL - 8, gy + 4);
    }

    var step = plotW / puzzle.bars.length;
    var bw = 90;
    for (var i = 0; i < puzzle.bars.length; i++) {
      var b = puzzle.bars[i];
      var ratio = DD.utils.clamp((b.value - baseline) / span, 0, 1);
      var bh = ratio * plotH;
      var bx = padL + step * (i + 0.5) - bw / 2;
      var by = padT + plotH - bh;

      ctx.fillStyle = b.color;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(b.value), bx + bw / 2, by - 8);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(b.label, bx + bw / 2, padT + plotH + 20);
    }

    ctx.fillStyle = baseline === 0 ? '#34d399' : '#fb7185';
    ctx.font = 'bold 11px Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      baseline === 0 ? 'HONEST 0-BASELINE (+6% difference)' : 'TRUNCATED AXIS (Visual exaggeration!)',
      padL + plotW,
      padT + 14
    );
  };

  /* 6. Level 3 Terminal 2: Cherry-Picked Timeframe */
  ForensicCharts.prototype.drawTimeWindowChart = function (puzzle, expanded) {
    var ctx = this._prep();
    this.clearHitTargets();

    var padL = 48, padR = 24, padT = 38, padB = 36;
    var plotW = this.width - padL - padR;
    var plotH = this.height - padT - padB;
    var labels = expanded ? puzzle.months : puzzle.croppedWindow.labels;
    var values = expanded ? puzzle.fullSeries : puzzle.croppedWindow.values;

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      puzzle.chartTitle + (expanded ? ' (Full 12-Month View)' : ' (Cropped: Nov 12-14 Only!)'),
      padL,
      22
    );

    for (var g = 0; g <= 4; g++) {
      var gy = padT + (plotH * g) / 4;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(padL + plotW, gy);
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(String(Math.round(100 * (1 - g / 4))), padL - 8, gy + 4);
    }

    ctx.strokeStyle = expanded ? '#34d399' : '#f43f5e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (var i = 0; i < values.length; i++) {
      var x = padL + (plotW * i) / (values.length - 1);
      var y = padT + plotH * (1 - values[i] / 100);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    for (var j = 0; j < values.length; j++) {
      var px = padL + (plotW * j) / (values.length - 1);
      var py = padT + plotH * (1 - values[j] / 100);
      ctx.fillStyle = (expanded && j === 10) ? '#fbbf24' : (expanded ? '#34d399' : '#fb7185');
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(labels[j], px, padT + plotH + 18);
    }
  };

  /* 7. Level 3 Terminal 3: Per-Capita Normalization */
  ForensicCharts.prototype.drawNormalizeChart = function (puzzle, normalized) {
    var ctx = this._prep();
    this.clearHitTargets();

    var padL = 58, padR = 30, padT = 38, padB = 42;
    var plotW = this.width - padL - padR;
    var plotH = this.height - padT - padB;
    var maxVal = normalized ? 240 : 450;

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      normalized ? 'Normalized Rate (Incidents per 100,000 Residents)' : 'Unnormalized Raw Incident Totals',
      padL,
      22
    );

    for (var g = 0; g <= 4; g++) {
      var gy = padT + (plotH * g) / 4;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(padL + plotW, gy);
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(String(Math.round(maxVal * (1 - g / 4))), padL - 8, gy + 4);
    }

    var step = plotW / puzzle.cities.length;
    var bw = 96;
    for (var i = 0; i < puzzle.cities.length; i++) {
      var city = puzzle.cities[i];
      var val = normalized ? city.per100k : city.raw;
      var bh = (val / maxVal) * plotH;
      var bx = padL + step * (i + 0.5) - bw / 2;
      var by = padT + plotH - bh;

      ctx.fillStyle = city.color;
      ctx.fillRect(bx, by, bw, bh);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 12px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(val + (normalized ? ' / 100k' : ' total'), bx + bw / 2, by - 7);

      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(city.name, bx + bw / 2, padT + plotH + 16);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px Consolas, monospace';
      ctx.fillText('(Pop: ' + city.pop.toLocaleString() + ')', bx + bw / 2, padT + plotH + 30);
    }
  };

  DD.ForensicCharts = ForensicCharts;
})(window.DataDetective);
