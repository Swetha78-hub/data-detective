/* Data Detective — Educational Forensic Puzzles & Datasets */
(function (DD) {
  'use strict';

  DD.PUZZLES = {
    /* ================= LEVEL 1: DATA CLEANING ================= */
    'L1_T1': {
      id: 'L1_T1',
      type: 'table-clean',
      tag: 'DATA CLEANING • INVALID & NULL VALUES',
      title: 'Terminal 01: Precinct Ledger Audit',
      brief: 'District 4 vote summaries look corrupted. Click the 2 dirty records containing impossible or missing (NULL) values to quarantine them before totaling.',
      hint: 'Look for negative vote counts or NULL/missing fields.',
      columns: ['Precinct', 'Registered', 'Votes_Cast', 'Status'],
      rows: [
        ['P-4A', '500', '388', 'VERIFIED'],
        ['P-4B', '480', '412', 'VERIFIED'],
        ['P-4C', '520', '-120', 'ERROR'],
        ['P-4D', '450', '361', 'VERIFIED'],
        ['NULL', '490', '--', 'MISSING'],
        ['P-4F', '510', '405', 'VERIFIED']
      ],
      badCellCoords: ['2:2', '2:3', '4:0', '4:2', '4:3'],
      validSolutions: [[2, 4]],
      findingSummary: 'Quarantined invalid negative vote (-120) in P-4C and NULL/missing precinct record.',
      successExplanation: 'Spot on! Dirty datasets often hide impossible numbers (like -120 votes) and NULL/missing entries. Cleaning them first prevents broken totals.'
    },

    'L1_T2': {
      id: 'L1_T2',
      type: 'table-clean',
      tag: 'DATA CLEANING • DUPLICATE RECORDS',
      title: 'Terminal 02: Ballot Upload Deduplicator',
      brief: 'Turnout in Precinct P-4B suddenly doubled! Inspect the upload log and click 1 redundant duplicate record so each batch is counted only once.',
      hint: 'Compare Batch ID, Precinct, Timestamp, and Votes across all rows.',
      columns: ['Log #', 'Batch_ID', 'Precinct', 'Timestamp', 'Votes'],
      rows: [
        ['#1', 'B-408', 'P-4A', '18:01:05', '388'],
        ['#2', 'B-409', 'P-4B', '18:04:12', '412'],
        ['#3', 'B-410', 'P-4D', '18:06:40', '361'],
        ['#4', 'B-411', 'P-4F', '18:08:19', '405'],
        ['#5', 'B-409', 'P-4B', '18:04:12', '412']
      ],
      badCellCoords: ['4:1', '4:2', '4:3', '4:4'],
      // Accept selecting either row 1 or row 4 (the matching duplicate pair), length 1
      validSolutions: [[4], [1]],
      findingSummary: 'Removed duplicate upload B-409 (412 votes) that inflated Precinct P-4B.',
      successExplanation: 'Clean catch! Batch B-409 was uploaded twice at 18:04:12. Deduplicating by unique key (Batch_ID + Timestamp) restores the true tally.'
    },

    'L1_T3': {
      id: 'L1_T3',
      type: 'canvas-outlier',
      tag: 'DATA CLEANING • OUTLIER DETECTION',
      title: 'Terminal 03: Turnaround Time Outlier',
      brief: 'Someone claims ballot verification took 91.7 minutes per precinct on average! Compare the lowest (12m) and highest (480m) values on the Canvas plot and click the extreme outlier to quarantine it.',
      hint: 'Click the point near 480 minutes on the chart, then answer the check below.',
      chartTitle: 'Precinct Verification Time (Minutes)',
      points: [
        { label: 'P-4A', value: 12 },
        { label: 'P-4B', value: 15 },
        { label: 'P-4C', value: 14 },
        { label: 'P-4D', value: 16 },
        { label: 'P-4E', value: 13 },
        { label: 'P-4F*', value: 480 }
      ],
      outlierIndex: 5,
      question: 'Why did quarantining P-4F* (480 min) change the average so dramatically?',
      choices: [
        { id: 'a', title: 'Mean Sensitivity', text: 'One extreme outlier pulls the Mean far away from typical values.' },
        { id: 'b', title: 'Sample Shrink', text: 'Removing any data point always halves the Median.' },
        { id: 'c', title: 'Alphabetical Sort', text: 'Precinct F is processed last so its time counts double.' }
      ],
      correctChoice: 'a',
      findingSummary: 'Quarantined 480-min outlier; true mean dropped from 91.7 min to 14.0 min.',
      successExplanation: 'Exactly right! Unlike the Median (14.5 min), the arithmetic Mean is heavily pulled by extreme outliers like a stalled 480-minute upload.'
    },

    /* ================= LEVEL 2: STATISTICS & BIAS ================= */
    'L2_T1': {
      id: 'L2_T1',
      type: 'canvas-mean-median',
      tag: 'STATISTICS • MEAN VS. MEDIAN',
      title: 'Terminal 01: The Wage Illusion',
      brief: 'Director Sterling boasts that the "average" HarborCorp salary is $170.2k! Compare the lowest dockworker pay ($30k) against the highest executive bonus ($850k) on the Canvas bar chart, then identify which metric fairly shows typical worker pay.',
      hint: 'Watch what happens to Mean vs. Median when the $850k executive bonus is excluded.',
      chartTitle: 'HarborCorp Annual Salaries ($ Thousands)',
      salaries: [
        { label: 'Dock 1', value: 30 },
        { label: 'Dock 2', value: 32 },
        { label: 'Dock 3', value: 34 },
        { label: 'Dock 4', value: 35 },
        { label: 'Dock 5', value: 40 },
        { label: 'Exec*', value: 850 }
      ],
      question: 'Which statistic accurately represents a typical HarborCorp dockworker?',
      choices: [
        { id: 'mean', title: 'Mean ($170.2k)', text: 'Sum of all pay divided by 6 employees.' },
        { id: 'median', title: 'Median ($34.5k)', text: 'The middle value, resistant to extreme skew.' },
        { id: 'max', title: 'Maximum ($850k)', text: 'Highest single salary in the company.' }
      ],
      correctChoice: 'median',
      findingSummary: 'Exposed Mean ($170.2k) skew from one $850k bonus; true Median pay is $34.5k.',
      successExplanation: 'Well reasoned! When income data is heavily skewed by one executive outlier, the Median ($34.5k) tells the true story of typical workers.'
    },

    'L2_T2': {
      id: 'L2_T2',
      type: 'canvas-sampling',
      tag: 'STATISTICS • SAMPLING BIAS',
      title: 'Terminal 02: Rigged Satisfaction Poll',
      brief: 'HarborCorp claims 95% of citizens love their ferry fees! Inspect all 3 polling booths on the Canvas chart and select the ONLY unbiased, representative sample.',
      hint: 'Check who was actually surveyed at each booth: VIPs vs. all harbor commuters.',
      chartTitle: 'Who Was Surveyed at Each Polling Booth?',
      booths: [
        {
          id: 'boothA',
          name: 'Booth A: Yacht Club',
          approval: 95,
          execPct: 88,
          commuterPct: 12,
          note: 'Only polled wealthy yacht owners at 2 PM.'
        },
        {
          id: 'boothB',
          name: 'Booth B: Exec Lounge',
          approval: 92,
          execPct: 94,
          commuterPct: 6,
          note: 'Surveyed company managers inside HQ.'
        },
        {
          id: 'boothC',
          name: 'Booth C: Main Ferry Gate',
          approval: 48,
          execPct: 15,
          commuterPct: 85,
          note: 'Randomly sampled every 10th rider across all shifts.'
        }
      ],
      correctChoice: 'boothC',
      findingSummary: 'Flagged Booths A & B for convenience/VIP sampling bias; Booth C (48%) is representative.',
      successExplanation: 'Great detective work! Surveying only VIP lounges creates severe selection bias. Random sampling across the real commuter population (Booth C) gives trustworthy results.'
    },

    'L2_T3': {
      id: 'L2_T3',
      type: 'canvas-confounder',
      tag: 'STATISTICS • CORRELATION VS. CAUSATION',
      title: 'Terminal 03: Coffee & Server Crashes',
      brief: 'Both Coffee Sales and Server Crashes spike sharply at 8:30 AM, so management wants to ban coffee! Toggle candidate hidden variables on the Canvas chart to uncover the true confounder.',
      hint: 'Test each hidden variable overlay to see which one drives BOTH curves at 8:30 AM.',
      chartTitle: 'Harbor Network Activity (6 AM - 12 PM)',
      labels: ['6AM', '7AM', '8AM', '8:30', '9AM', '10AM', '11AM', '12PM'],
      coffeeSeries: [18, 35, 72, 95, 78, 45, 32, 40],
      crashSeries: [10, 28, 68, 92, 74, 38, 25, 31],
      candidates: [
        { id: 'tide', label: 'Harbor Tide Height', series: [80, 72, 60, 48, 35, 25, 22, 30], color: '#94a3b8' },
        { id: 'traffic', label: 'Morning Commuter Traffic', series: [15, 32, 74, 96, 76, 42, 28, 36], color: '#34d399' },
        { id: 'paint', label: 'Pier Paint Drying Rate', series: [50, 50, 52, 51, 50, 49, 50, 50], color: '#f472b6' }
      ],
      correctConfounder: 'traffic',
      findingSummary: 'Proved Morning Commuter Traffic is the confounding variable driving both coffee sales and server crashes.',
      successExplanation: 'Myth busted! Correlation does not prove causation. Morning Commuter Traffic is a confounding variable that causes both higher coffee orders and overloaded login servers.'
    },

    /* ================= LEVEL 3: CHART FORENSICS ================= */
    'L3_T1': {
      id: 'L3_T1',
      type: 'canvas-yaxis',
      tag: 'CHART FORENSICS • TRUNCATED Y-AXIS',
      title: 'Terminal 01: The Giant Bar Illusion',
      brief: 'MIRAGE-9 is broadcasting a chart claiming incident reports skyrocketed 400%! Drag the Y-Axis Baseline slider down to 0 to repair the chart scale, then verify the true change.',
      hint: 'Set the Y-Axis Baseline to 0 first, then select the truthful headline.',
      chartTitle: 'City Incident Index (2024 vs 2025)',
      bars: [
        { label: '2024', value: 50, color: '#38bdf8' },
        { label: '2025', value: 53, color: '#f43f5e' }
      ],
      initialBaseline: 49,
      targetBaseline: 0,
      question: 'With an honest 0-baseline, what actually happened between 2024 and 2025?',
      choices: [
        { id: 'skyrocket', title: '400% Explosion', text: 'Reports quadrupled overnight.' },
        { id: 'modest', title: 'Modest +6% Change', text: '50 to 53 is a small +3 point (+6%) shift.' },
        { id: 'drop', title: '50% Decline', text: 'Reports dropped by half.' }
      ],
      correctChoice: 'modest',
      findingSummary: 'Restored truncated Y-axis from 49 back to 0, exposing a fake 400% spike as a +6% shift.',
      successExplanation: 'Chart repaired! Starting a bar chart Y-axis at 49 instead of 0 exaggerates tiny differences. Bar lengths must always start at zero so visual proportions stay honest.'
    },

    'L3_T2': {
      id: 'L3_T2',
      type: 'canvas-timewindow',
      tag: 'CHART FORENSICS • CHERRY-PICKED TIMEFRAME',
      title: 'Terminal 02: Cropped Solar Collapse',
      brief: 'This broadcast claims solar energy is collapsing based on 3 cloudy days! Expand the Time Window slider to inspect all 12 months on the Canvas chart.',
      hint: 'Drag the Time Window to Full 12 Months, then select the real annual trend.',
      chartTitle: 'Clean Energy Output (GWh)',
      months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov*', 'Dec'],
      fullSeries: [35, 39, 44, 49, 55, 61, 65, 69, 73, 77, 48, 82],
      croppedWindow: {
        labels: ['Nov 12', 'Nov 13', 'Nov 14'],
        values: [68, 54, 42]
      },
      question: 'Once you examine the full 12-month dataset, what is the true trend?',
      choices: [
        { id: 'collapse', title: 'Total Collapse', text: 'Solar output fell continuously all year.' },
        { id: 'growth', title: 'Strong Upward Growth', text: 'Output grew steadily from 35 to 82 GWh despite one stormy November dip.' },
        { id: 'flat', title: 'Zero Change', text: 'Output stayed flat at 48 GWh every month.' }
      ],
      correctChoice: 'growth',
      findingSummary: 'Expanded cherry-picked 3-day crop to 12 months, revealing strong upward growth (35 -> 82 GWh).',
      successExplanation: 'Truth restored! Cherry-picking a brief storm window hides the broader upward trajectory. Always check the full time horizon before trusting a trend line.'
    },

    'L3_T3': {
      id: 'L3_T3',
      type: 'canvas-normalize',
      tag: 'CHART FORENSICS • MISSING DENOMINATOR',
      title: 'Terminal 03: Per-Capita Normalization',
      brief: 'Apex News claims Metro City is 4x more dangerous than Harbor Town based on raw incident totals. Toggle Per-100,000 Normalization on Canvas to compare fair rates!',
      hint: 'Activate Per-100k Rate Normalization, then pick which city actually has the higher incident rate.',
      chartTitle: 'Incident Comparison: Raw Totals vs. Rate Per 100k',
      cities: [
        { name: 'Metro City', pop: 1000000, raw: 400, per100k: 40, color: '#38bdf8' },
        { name: 'Harbor Town', pop: 50000, raw: 100, per100k: 200, color: '#fbbf24' }
      ],
      question: 'After normalizing for population size, which city has the HIGHER incident rate per resident?',
      choices: [
        { id: 'metro', title: 'Metro City (40 per 100k)', text: 'Has higher risk per resident.' },
        { id: 'harbor', title: 'Harbor Town (200 per 100k)', text: '5x higher incident rate per resident than Metro City!' },
        { id: 'equal', title: 'Exactly Equal', text: 'Both cities have identical rates.' }
      ],
      correctChoice: 'harbor',
      findingSummary: 'Normalized raw counts by population: Harbor Town (200/100k) is 5x higher than Metro City (40/100k).',
      successExplanation: 'Masterful analysis! Comparing raw counts across populations of 1,000,000 vs. 50,000 misleads readers. Per-capita normalization puts both cities on an equal footing.'
    }
  };
})(window.DataDetective);
