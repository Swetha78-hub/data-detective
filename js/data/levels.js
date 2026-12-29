/* Data Detective — Three Complete Playable Levels (Maps, Entities, Clues, Verdicts) */
(function (DD) {
  'use strict';

  DD.LEVELS = [
    /* ================================================================
       LEVEL 1: THE MISSING VOTES (Data Cleaning & Anomaly Detection)
       ================================================================ */
    {
      id: 'case1',
      number: 1,
      code: 'CASE 01',
      title: 'The Missing Votes',
      location: 'Civic Election Archive',
      topic: 'Data Cleaning: Nulls, Duplicates & Outliers',
      difficulty: 'Rookie',
      description: 'District 4 ballot totals spiked overnight. Clean corrupted rows, remove duplicate batch uploads, and quarantine an extreme outlier.',
      theme: {
        floorA: '#182436',
        floorB: '#1c2a3f',
        wallTop: '#263854',
        wallFace: '#101929',
        deskColor: '#3b2f2f',
        accent: '#38bdf8',
        ambient: 'rgba(10, 18, 34, 0.25)'
      },
      // 24 cols x 16 rows
      map: [
        '########################',
        '#......#........#......#',
        '#.DD...#..DD....#..DD..#',
        '#......#........#......#',
        '#......G........#......#',
        '#..DD..#..DD.D..G..DD..#',
        '#......#........#......#',
        '###.#######.#######.####',
        '#......................#',
        '#..DD......C......DD...#',
        '#....S.................#',
        '###.#######G#######.####',
        '#......#........#......#',
        '#......#..DD....#..DD..#',
        '#......#........#......#',
        '########################'
      ],
      playerSpawn: { col: 2, row: 13 },
      consolePos: { col: 11, row: 9 },
      npcs: [
        {
          id: 'npc_maya',
          name: 'Archivist Maya',
          role: 'Civic Archive Custodian',
          initial: 'M',
          color: '#38bdf8',
          col: 4,
          row: 12,
          lines: [
            'Thank goodness you arrived, Inspector Nova! District 4 vote tallies suddenly exploded.',
            'Head north into the West Ledger Room first to audit Terminal 01 — that will unlock the East Registry Gate.',
            'Use [Space] for your Scanner Pulse if Glitch Mites block your path, and watch for Floor Switch S near the lobby!'
          ]
        }
      ],
      switches: [
        { id: 'sw_vault', col: 5, row: 10, label: 'Vault Switch', unlocksGates: ['gate_vault'] }
      ],
      gates: [
        { id: 'gate_registry', col: 7, row: 4, label: 'Registry Gate', unlockedByTerminal: 'L1_T1' },
        { id: 'gate_audit', col: 16, row: 5, label: 'Audit Gate', unlockedByTerminal: 'L1_T2' },
        { id: 'gate_vault', col: 11, row: 11, label: 'Ballot Vault', unlockedBySwitch: 'sw_vault' }
      ],
      terminals: [
        { id: 'L1_T1', col: 4, row: 3, label: 'T1: Ledger Audit', puzzleId: 'L1_T1' },
        { id: 'L1_T2', col: 13, row: 3, label: 'T2: Duplicate Purge', puzzleId: 'L1_T2' },
        { id: 'L1_T3', col: 20, row: 3, label: 'T3: Outlier Plot', puzzleId: 'L1_T3' }
      ],
      clues: [
        {
          id: 'c1_stub',
          col: 5,
          row: 14,
          title: 'Torn Ballot Stub',
          summary: 'Paper receipt confirms Precinct P-4B closed cleanly with 412 ballots.'
        },
        {
          id: 'c1_usb',
          col: 9,
          row: 2,
          title: 'Duplicate Upload Log',
          summary: 'Batch B-409 was re-uploaded at 18:04:12 using an executive override key.'
        },
        {
          id: 'c1_badge',
          col: 13,
          row: 14,
          title: 'Dropped Keycard: B. Vance',
          summary: 'Supervisor B. Vance entered the Ballot Vault right before the 480-min outlier spike.'
        },
        {
          id: 'c1_note',
          col: 21,
          row: 13,
          title: 'Auditor Sticky Note',
          summary: 'Note reads: "Vance insisted we keep the -120 and NULL test rows inside the final tally."'
        }
      ],
      shards: [
        { id: 's1_1', col: 1, row: 1 },
        { id: 's1_2', col: 14, row: 1 },
        { id: 's1_3', col: 9, row: 13 },
        { id: 's1_4', col: 22, row: 1 },
        { id: 's1_5', col: 18, row: 14 }
      ],
      medkits: [
        { id: 'm1_1', col: 14, row: 12 }
      ],
      enemies: [
        {
          id: 'mite_1',
          type: 'mite',
          name: 'Static Glitch Mite',
          speed: 78,
          visionRange: 115,
          visionFov: 0.7,
          waypoints: [
            { col: 8, row: 6 },
            { col: 14, row: 6 },
            { col: 14, row: 1 },
            { col: 8, row: 1 }
          ]
        },
        {
          id: 'mite_2',
          type: 'mite',
          name: 'Archive Glitch Mite',
          speed: 84,
          visionRange: 120,
          visionFov: 0.75,
          waypoints: [
            { col: 17, row: 6 },
            { col: 22, row: 6 },
            { col: 22, row: 1 },
            { col: 17, row: 1 }
          ]
        }
      ],
      suspects: [
        { name: 'Supervisor B. Vance', detail: 'Access log & dropped keycard place Vance at the duplicate upload terminal.' },
        { name: 'Archivist Maya', detail: 'Raised the alarm and requested the Bureau audit.' },
        { name: 'Courier Leo', detail: 'Delivered sealed paper boxes from Precinct P-4A before 6 PM.' }
      ],
      verdict: {
        recap: 'You cleaned the District 4 ledger and verified all three terminals. Lock in the final Bureau report:',
        questions: [
          {
            id: 'culprit',
            prompt: '1. Who deliberately tampered with the District 4 vote archive?',
            options: [
              { id: 'vance', label: 'Supervisor B. Vance', detail: 'Left keycard in Vault & ordered dirty test rows kept.' },
              { id: 'maya', label: 'Archivist Maya', detail: 'Custodian who called the Bureau.' },
              { id: 'leo', label: 'Courier Leo', detail: 'Delivered physical Precinct 4A boxes.' }
            ],
            correct: 'vance'
          },
          {
            id: 'flaws',
            prompt: '2. Which three data quality defects distorted the election report?',
            options: [
              { id: 'clean_combo', label: 'Negative/NULL values, duplicate batch upload, and an extreme outlier', detail: 'All three artificially warped totals and averages.' },
              { id: 'font_combo', label: 'Wrong font size, blue ink, and alphabetical sorting', detail: 'Visual formatting preferences.' },
              { id: 'sample_combo', label: 'Truncated Y-axis and per-capita scaling', detail: 'Chart presentation tricks.' }
            ],
            correct: 'clean_combo'
          }
        ]
      },
      takeaways: [
        'Always scan for NULL/missing entries and impossible values (like negative votes) before summarizing data.',
        'Duplicate records silently double-count events — deduplicate using unique transaction IDs and timestamps.',
        'Extreme outliers pull the arithmetic Mean far from reality; inspect distributions and check the Median.'
      ]
    },

    /* ================================================================
       LEVEL 2: THE RIGGED MARKET (Mean vs Median, Sampling & Causation)
       ================================================================ */
    {
      id: 'case2',
      number: 2,
      code: 'CASE 02',
      title: 'The Rigged Market',
      location: 'Neon Harbor Exchange',
      topic: 'Statistics: Mean vs Median, Bias & Causation',
      difficulty: 'Field Agent',
      description: 'HarborCorp boasts $170k average pay and blames coffee shops for server crashes. Evade security drones to expose their statistical sleight-of-hand.',
      theme: {
        floorA: '#0f232b',
        floorB: '#122a34',
        wallTop: '#164454',
        wallFace: '#0a181e',
        deskColor: '#1f3644',
        accent: '#06b6d4',
        ambient: 'rgba(6, 22, 30, 0.28)'
      },
      // 24 cols x 16 rows
      map: [
        '########################',
        '#.......#......#.......#',
        '#.DD....#..DD..#..DD...#',
        '#.......G......#.......#',
        '#....S..#......G.......#',
        '#.DD....#..DD..#..DD...#',
        '#.......#......#.......#',
        '###.#######.#######G####',
        '#...........C..........#',
        '#..D...............D...#',
        '#.......#......#.......#',
        '###.########G######.####',
        '#.......#......#.......#',
        '#...DD..#..DD..#..DD...#',
        '#.......#......#....S..#',
        '########################'
      ],
      playerSpawn: { col: 2, row: 13 },
      consolePos: { col: 12, row: 8 },
      npcs: [
        {
          id: 'npc_kai',
          name: 'Trader Kai',
          role: 'Harbor Union Rep',
          initial: 'K',
          color: '#06b6d4',
          col: 3,
          row: 12,
          lines: [
            'Inspector! Director Sterling is flashing a "$170k average pay" press release while dockworkers still make $34k.',
            'Watch out for HarborCorp Patrol Drones — stay out of their amber vision cones or stun them with [Space]!',
            'Find Switch S1 in the NW Payroll Office and Switch S2 in the SE Pier to unlock all restricted vaults.'
          ]
        }
      ],
      switches: [
        { id: 'sw_nw', col: 5, row: 4, label: 'NW Security Relay', unlocksGates: ['gate_poll_west'] },
        { id: 'sw_se', col: 20, row: 14, label: 'SE Pier Override', unlocksGates: ['gate_south_vault', 'gate_exec_south'] }
      ],
      gates: [
        { id: 'gate_poll_west', col: 8, row: 3, label: 'Survey Gate', unlockedBySwitch: 'sw_nw' },
        { id: 'gate_exec_west', col: 15, row: 4, label: 'Server Link', unlockedByTerminal: 'L2_T2' },
        { id: 'gate_exec_south', col: 19, row: 7, label: 'Exec Server Door', unlockedBySwitch: 'sw_se' },
        { id: 'gate_south_vault', col: 12, row: 11, label: 'Record Locker', unlockedBySwitch: 'sw_se' }
      ],
      terminals: [
        { id: 'L2_T1', col: 6, row: 2, label: 'T1: Wage Chart', puzzleId: 'L2_T1' },
        { id: 'L2_T2', col: 12, row: 3, label: 'T2: Poll Audit', puzzleId: 'L2_T2' },
        { id: 'L2_T3', col: 20, row: 3, label: 'T3: Crash Log', puzzleId: 'L2_T3' }
      ],
      clues: [
        {
          id: 'c2_payroll',
          col: 2,
          row: 4,
          title: 'Dock Payroll Slip',
          summary: 'Five dockworkers earn $30k-$40k; only Director Sterling received an $850k bonus.'
        },
        {
          id: 'c2_clipboard',
          col: 10,
          row: 13,
          title: 'Polling Booth Roster',
          summary: 'Booths A & B polled VIP lounges; Booth C sampled everyday ferry commuters.'
        },
        {
          id: 'c2_thermal',
          col: 17,
          row: 2,
          title: '8:30 AM Traffic Spike Log',
          summary: '5,000 commuters scan ferry passes at 8:30 AM — overloading servers and filling coffee lines.'
        },
        {
          id: 'c2_memo',
          col: 17,
          row: 14,
          title: "Sterling's PR Memo",
          summary: 'Signed by Director Sterling: "Quote the $170k Mean wage and Yacht Club poll only!"'
        }
      ],
      shards: [
        { id: 's2_1', col: 1, row: 1 },
        { id: 's2_2', col: 14, row: 1 },
        { id: 's2_3', col: 22, row: 6 },
        { id: 's2_4', col: 13, row: 14 },
        { id: 's2_5', col: 1, row: 9 }
      ],
      medkits: [
        { id: 'm2_1', col: 9, row: 14 },
        { id: 'm2_2', col: 22, row: 1 }
      ],
      enemies: [
        {
          id: 'drone_1',
          type: 'drone',
          name: 'Harbor Drone Alpha',
          speed: 96,
          visionRange: 145,
          visionFov: 0.58,
          waypoints: [
            { col: 2, row: 9 },
            { col: 7, row: 9 },
            { col: 7, row: 8 },
            { col: 2, row: 8 }
          ]
        },
        {
          id: 'drone_2',
          type: 'drone',
          name: 'Harbor Drone Beta',
          speed: 102,
          visionRange: 145,
          visionFov: 0.6,
          waypoints: [
            { col: 10, row: 1 },
            { col: 13, row: 1 },
            { col: 13, row: 6 },
            { col: 10, row: 6 }
          ]
        },
        {
          id: 'drone_3',
          type: 'drone',
          name: 'Exec Sentinel Drone',
          speed: 105,
          visionRange: 150,
          visionFov: 0.62,
          waypoints: [
            { col: 17, row: 6 },
            { col: 22, row: 6 },
            { col: 22, row: 3 },
            { col: 17, row: 3 }
          ]
        }
      ],
      suspects: [
        { name: 'Director Sterling', detail: 'Collected $850k bonus and ordered PR to publish cherry-picked polls & Mean.' },
        { name: 'Trader Kai', detail: 'Harbor Union representative fighting for fair wage stats.' },
        { name: 'Barista Pip', detail: 'Runs the pier coffee stand wrongly blamed for server crashes.' }
      ],
      verdict: {
        recap: 'Your statistical audit uncovered how HarborCorp spun the numbers. Submit your official findings:',
        questions: [
          {
            id: 'culprit',
            prompt: '1. Who orchestrated the misleading market & wage statistics?',
            options: [
              { id: 'sterling', label: 'Director Sterling', detail: 'Authored the PR memo quoting skewed Mean & Yacht Club polls.' },
              { id: 'kai', label: 'Trader Kai', detail: 'Flagged the wage discrepancy to the Bureau.' },
              { id: 'pip', label: 'Barista Pip', detail: 'Just sells coffee during morning rush hour.' }
            ],
            correct: 'sterling'
          },
          {
            id: 'trick',
            prompt: '2. Which combination of statistical fallacies did HarborCorp rely on?',
            options: [
              { id: 'stat_combo', label: 'Skewed Mean vs Median, VIP Sampling Bias, and Confounded Correlation', detail: 'Hid low typical pay, biased polls, and blamed coffee for rush-hour traffic.' },
              { id: 'clean_combo', label: 'Negative vote rows and duplicate CSV lines', detail: 'Raw data ingestion bugs.' },
              { id: 'axis_combo', label: '3D pie slice rotation only', detail: 'Chart styling issue.' }
            ],
            correct: 'stat_combo'
          }
        ]
      },
      takeaways: [
        'Use the Median instead of the Mean when extreme high/low values heavily skew a distribution.',
        'A huge approval rating means nothing if the survey suffers from selection or convenience bias.',
        'Correlation does not equal causation — check for hidden confounding variables driving both trends.'
      ]
    },

    /* ================================================================
       LEVEL 3: THE MIRAGE FORECAST (Chart Forensics & Visual Tricks)
       ================================================================ */
    {
      id: 'case3',
      number: 3,
      code: 'CASE 03',
      title: 'The Mirage Forecast',
      location: 'Apex Broadcast Spire',
      topic: 'Chart Forensics: Axes, Windows & Per-Capita',
      difficulty: 'Senior Detective',
      description: 'MIRAGE-9 is moments from airing panicked, deceptive charts citywide. Time your dashes past Glitch Fields, unlock both Firewall Locks, and repair every chart!',
      theme: {
        floorA: '#161326',
        floorB: '#1c1831',
        wallTop: '#332957',
        wallFace: '#0d0b18',
        deskColor: '#2a2245',
        accent: '#ec4899',
        ambient: 'rgba(18, 12, 34, 0.3)'
      },
      // 24 cols x 16 rows
      map: [
        '########################',
        '#.......#......#.......#',
        '#.DD....#..DD..#..DD...#',
        '#..S...................#',
        '#.......#..ZZ..#.......#',
        '#..DD...#......#..DD...#',
        '#.......#......#.......#',
        '###Z#######GG######Z####',
        '#........#....#........#',
        '#..D.....#..C.#.....D..#',
        '#........#....#........#',
        '###.#######GG######.####',
        '#.......#......#.......#',
        '#...DD.....DD.....DD...#',
        '#.......#......#....S..#',
        '########################'
      ],
      playerSpawn: { col: 2, row: 13 },
      consolePos: { col: 12, row: 9 },
      npcs: [
        {
          id: 'npc_vex',
          name: 'Editor Vex',
          role: 'Chief Broadcast Fact-Checker',
          initial: 'V',
          color: '#ec4899',
          col: 6,
          row: 12,
          lines: [
            'Inspector Nova! Producer Kaine hijacked our MIRAGE-9 broadcast tower with three rigged visualizations.',
            'Time your crossing over magenta Glitch Tiles (Z): cross while dim, never when crackling bright magenta!',
            'Repair all 3 Chart Terminals and flip BOTH Firewall Switches (NW Studio & SE Control) to unlock the Central Vault!'
          ]
        }
      ],
      switches: [
        { id: 'sw_fw_north', col: 3, row: 3, label: 'Firewall Lock Alpha', unlocksGates: ['vault_n1', 'vault_n2', 'vault_s1', 'vault_s2'] },
        { id: 'sw_fw_south', col: 20, row: 14, label: 'Firewall Lock Beta', unlocksGates: ['vault_n1', 'vault_n2', 'vault_s1', 'vault_s2'] }
      ],
      gates: [
        { id: 'vault_n1', col: 11, row: 7, label: 'Broadcast Vault N1', requiresAllSwitches: ['sw_fw_north', 'sw_fw_south'] },
        { id: 'vault_n2', col: 12, row: 7, label: 'Broadcast Vault N2', requiresAllSwitches: ['sw_fw_north', 'sw_fw_south'] },
        { id: 'vault_s1', col: 11, row: 11, label: 'Broadcast Vault S1', requiresAllSwitches: ['sw_fw_north', 'sw_fw_south'] },
        { id: 'vault_s2', col: 12, row: 11, label: 'Broadcast Vault S2', requiresAllSwitches: ['sw_fw_north', 'sw_fw_south'] }
      ],
      terminals: [
        { id: 'L3_T1', col: 6, row: 5, label: 'T1: Axis Repair', puzzleId: 'L3_T1' },
        { id: 'L3_T2', col: 12, row: 3, label: 'T2: Time Window', puzzleId: 'L3_T2' },
        { id: 'L3_T3', col: 20, row: 5, label: 'T3: Rate Scale', puzzleId: 'L3_T3' }
      ],
      clues: [
        {
          id: 'c3_axis',
          col: 1,
          row: 6,
          title: 'Truncated Graphic Spec',
          summary: 'Slide deck explicitly tells designers: "Start Y-axis at 49 to make +3 points look huge."'
        },
        {
          id: 'c3_crop',
          col: 14,
          row: 1,
          title: 'Cropped Solar Printout',
          summary: 'Full 12-month log shows solar climbing 35 -> 82 GWh; only Nov 12-14 storm was aired.'
        },
        {
          id: 'c3_pop',
          col: 22,
          row: 9,
          title: 'Census Population Sheet',
          summary: 'Metro City has 1,000,000 residents vs Harbor Town 50,000 — raw counts hide per-capita risk!'
        },
        {
          id: 'c3_sig',
          col: 17,
          row: 14,
          title: 'Override Signature: R. Kaine',
          summary: 'Encrypted key belongs to Producer R. Kaine, who shorted solar stocks before the broadcast.'
        }
      ],
      shards: [
        { id: 's3_1', col: 1, row: 1 },
        { id: 's3_2', col: 9, row: 1 },
        { id: 's3_3', col: 22, row: 1 },
        { id: 's3_4', col: 1, row: 10 },
        { id: 's3_5', col: 16, row: 12 },
        { id: 's3_6', col: 13, row: 6 }
      ],
      medkits: [
        { id: 'm3_1', col: 7, row: 1 },
        { id: 'm3_2', col: 21, row: 10 }
      ],
      enemies: [
        {
          id: 'sent_1',
          type: 'sentinel',
          name: 'Firewall Sentinel West',
          speed: 108,
          visionRange: 155,
          visionFov: 0.65,
          waypoints: [
            { col: 2, row: 8 },
            { col: 7, row: 8 },
            { col: 7, row: 10 },
            { col: 2, row: 10 }
          ]
        },
        {
          id: 'sent_2',
          type: 'sentinel',
          name: 'Firewall Sentinel Top',
          speed: 112,
          visionRange: 150,
          visionFov: 0.62,
          waypoints: [
            { col: 9, row: 6 },
            { col: 14, row: 6 },
            { col: 14, row: 3 },
            { col: 9, row: 3 }
          ]
        },
        {
          id: 'sent_3',
          type: 'sentinel',
          name: 'Firewall Sentinel East',
          speed: 112,
          visionRange: 155,
          visionFov: 0.65,
          waypoints: [
            { col: 16, row: 8 },
            { col: 21, row: 8 },
            { col: 21, row: 10 },
            { col: 16, row: 10 }
          ]
        }
      ],
      suspects: [
        { name: 'Producer R. Kaine', detail: 'Used MIRAGE-9 override key to panic viewers and short solar stocks.' },
        { name: 'Editor Vex', detail: 'Head fact-checker locked out of the Broadcast Vault.' },
        { name: 'Meteorologist Sol', detail: 'Published accurate 12-month climate logs ignored by Kaine.' }
      ],
      verdict: {
        recap: 'The Broadcast Vault is open and MIRAGE-9 awaits shutdown. Lock in the final forensic verdict:',
        questions: [
          {
            id: 'culprit',
            prompt: '1. Who rigged the MIRAGE-9 broadcast graphics?',
            options: [
              { id: 'kaine', label: 'Producer R. Kaine', detail: 'Left override signature & bet against solar stocks.' },
              { id: 'vex', label: 'Editor Vex', detail: 'Fact-checker who brought you inside the Spire.' },
              { id: 'sol', label: 'Meteorologist Sol', detail: 'Maintained the honest 12-month solar log.' }
            ],
            correct: 'kaine'
          },
          {
            id: 'tricks',
            prompt: '2. Which three chart manipulation tactics did you expose?',
            options: [
              { id: 'chart_combo', label: 'Truncated Y-axis, cherry-picked timeframe, and unnormalized raw counts', detail: 'All three create false visual drama without lying about single numbers.' },
              { id: 'clean_combo', label: 'Missing NULL rows and duplicate CSV keys', detail: 'Spreadsheet hygiene issues.' },
              { id: 'font_combo', label: 'Dark mode colors and serif headlines', detail: 'Cosmetic design choices.' }
            ],
            correct: 'chart_combo'
          }
        ]
      },
      takeaways: [
        'Check the Y-axis baseline first: bar charts that do not start at 0 exaggerate minor differences.',
        'Beware of zoomed-in cherry-picked time windows; always inspect the full historical series.',
        'Normalize raw counts (e.g., per 100,000 residents) whenever comparing groups of vastly different sizes.'
      ]
    }
  ];
})(window.DataDetective);
