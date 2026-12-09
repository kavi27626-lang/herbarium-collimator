/**
 * Level Catalog & Level Factory — Unique chamber maps, autoclave networks,
 * tidal timings, spore hazards, and puzzle mechanics.
 */

import { PALETTE, TIDE_STATES } from './constants.js';
import { createMechanism } from './valves.js';
import { AutoclaveNetwork } from './autoclave.js';
import { PressureSystem } from './pressure.js';
import { TidalController } from './tides.js';
import { AirflowController, createAirflowRegulator, createProtectiveBarrier } from './airflow.js';
import { SporeManager } from './spores.js';
import { createTray, SterilizationManager } from './sterilization.js';

export const LEVEL_CATALOG = [
  {
    id: 1,
    name: 'The First Sterilization',
    difficulty: 'Easy',
    theme: 'Beginner Botanical Conservatory',
    objective: 'Seal the Ginkgo tray, open Valve V1, and sterilize at 50–80 kPa (<10% contam).',
    maxContamination: 10,
    targetTime: 35,
    actionLimit: null
  },
  {
    id: 2,
    name: 'The Tidal Pipework',
    difficulty: 'Easy–Medium',
    theme: 'Conservatory Water Network',
    objective: 'Sterilize both trays using tidal channels & bypass valve (<15% contam).',
    maxContamination: 15,
    targetTime: 50,
    actionLimit: null
  },
  {
    id: 3,
    name: 'The Spore Garden',
    difficulty: 'Medium',
    theme: 'Overgrown Botanical Research Chamber',
    objective: 'Shield trays from spore vents, tune airflow, and sterilize both bands (<10% contam).',
    maxContamination: 10,
    targetTime: 65,
    actionLimit: null
  },
  {
    id: 4,
    name: 'The Pressure Glasshouse',
    difficulty: 'Medium–Hard',
    theme: 'Multi-Chamber Glass Conservatory',
    objective: 'Balance interconnected autoclaves, isolate surges, and use emergency vents.',
    maxContamination: 10,
    targetTime: 75,
    actionLimit: null
  },
  {
    id: 5,
    name: 'The Spore-Tide Labyrinth',
    difficulty: 'Hard',
    theme: 'Advanced Botanical Sterilization Facility',
    objective: 'Master rapid tides, temp shields, limited vents, and 3 tray cycles (<5% contam).',
    maxContamination: 5,
    targetTime: 90,
    actionLimit: null
  },
  {
    id: 6,
    name: 'The Eternal Conservatory',
    difficulty: 'Expert',
    theme: 'Ancient Botanical Master Facility',
    objective: 'Calibrate the Botanical Collimator Core & sterilize all 3 trays (<3% contam, ≤18 actions).',
    maxContamination: 3,
    targetTime: 105,
    actionLimit: 18
  }
];

export function getLevelMeta(id) {
  return LEVEL_CATALOG.find((l) => l.id === id) || LEVEL_CATALOG[0];
}

export function createLevelInstance(levelId, particles = null) {
  const builders = {
    1: buildLevel1,
    2: buildLevel2,
    3: buildLevel3,
    4: buildLevel4,
    5: buildLevel5,
    6: buildLevel6
  };
  const builder = builders[levelId] || buildLevel1;
  return builder(particles);
}

function buildLevel1(particles) {
  const meta = getLevelMeta(1);
  const v1 = createMechanism({ id: 'v1', kind: 'directional', label: 'Main Valve V1', modes: ['CLOSED', 'A'], mode: 'CLOSED', x: 320, y: 290 });
  const reg1 = createMechanism({ id: 'reg1', kind: 'regulator', label: 'Boiler Regulator', steps: [40, 65, 88], value: 65, x: 205, y: 175 });

  const chambers = [
    { id: 'src', role: 'source', label: 'Boiler A', x: 320, y: 175, basePressure: 65, regulatorId: 'reg1' },
    { id: 'c1', role: 'sterilization', label: 'Autoclave 1', x: 320, y: 420, initialPressure: 18, minSafe: 50, maxSafe: 80, criticalLimit: 95, criticalTolerance: 5.0 }
  ];

  const pipes = [
    { id: 'p1', from: 'src', to: 'c1', valveId: 'v1', requiredMode: 'A', tidalMode: 'neutral', conductance: 0.72 }
  ];

  const trays = [
    createTray({
      id: 't1',
      label: 'Ginkgo Tray',
      specimen: 'Ginkgo Biloba',
      chamberId: 'c1',
      x: 320,
      y: 545,
      sealed: false,
      minPressure: 50,
      maxPressure: 80,
      requiredDuration: 5.0,
      maxContamination: 10
    })
  ];

  const valves = [v1, reg1];
  const network = new AutoclaveNetwork({ chambers, valves, pipes });
  const pressure = new PressureSystem(network, particles);
  const tides = new TidalController({ ebbDuration: 18, floodDuration: 18, initialState: TIDE_STATES.EBB, surgeStrength: 5 });
  const airflow = new AirflowController({ windX: 28, windY: 4, tideWindFactor: 0.25 });
  const spores = new SporeManager({
    emitters: [{ id: 'e1', x: 95, y: 515, rate: 0.65, spread: 14 }],
    maxContamination: 10
  }, airflow);
  const sterilization = new SterilizationManager(trays, network, particles);

  return {
    meta,
    network,
    pressure,
    tides,
    airflow,
    spores,
    sterilization,
    valves,
    regulators: [reg1],
    trays,
    barriers: [],
    airflows: [],
    core: null,
    getTutorialText() {
      if (!trays[0].sealed) return 'Tutorial: Tap the Ginkgo Tray to SEAL it before spores contaminate it.';
      if (v1.mode === 'CLOSED') return 'Tutorial: Tap Main Valve V1 to switch to Route A and supply steam.';
      if (reg1.value < 50) return 'Tutorial: Tap the Boiler Regulator to raise target pressure to 65 kPa.';
      if (reg1.value > 80) return 'Tutorial: Pressure too high! Tap Regulator to lower target back to 65 kPa.';
      return 'Hold steady in the green 50–80 kPa band while sterilization completes!';
    },
    getHint() {
      if (!trays[0].sealed) return 'Tap the Ginkgo Tray at the bottom to seal its protective glass lid.';
      if (v1.mode === 'CLOSED') return 'Tap Main Valve V1 in the center pipe to open Route A.';
      if (reg1.value !== 65) return 'Cycle the Boiler Regulator beside Boiler A to 65 kPa.';
      return 'Sterilization is running smoothly—wait for the tray progress bar to reach 100%.';
    }
  };
}

function buildLevel2(particles) {
  const meta = getLevelMeta(2);
  const vSplit = createMechanism({
    id: 'v_split', kind: 'directional', label: 'Tidal Splitter',
    modes: ['A', 'B', 'BOTH'], mode: 'A', x: 320, y: 270
  });
  const vBypass = createMechanism({
    id: 'v_bypass', kind: 'bypass', label: 'Tidal Bypass',
    open: false, x: 465, y: 345
  });
  const reg1 = createMechanism({
    id: 'reg1', kind: 'regulator', label: 'Main Regulator',
    steps: [45, 68, 88], value: 68, x: 205, y: 150
  });

  const chambers = [
    { id: 'src', role: 'source', label: 'Tidal Boiler', x: 320, y: 150, basePressure: 68, regulatorId: 'reg1' },
    { id: 'c_west', role: 'sterilization', label: 'West Autoclave', x: 185, y: 420, initialPressure: 18, minSafe: 48, maxSafe: 82, criticalLimit: 96, criticalTolerance: 4.5 },
    { id: 'c_east', role: 'sterilization', label: 'East Autoclave', x: 455, y: 420, initialPressure: 18, minSafe: 48, maxSafe: 82, criticalLimit: 96, criticalTolerance: 4.5 }
  ];

  const pipes = [
    {
      id: 'p_west', from: 'src', to: 'c_west', valveId: 'v_split', requiredMode: 'A',
      tidalMode: 'ebb-favored', conductance: 0.7, waypoints: [{ x: 185, y: 270 }]
    },
    {
      id: 'p_east', from: 'src', to: 'c_east', valveId: 'v_split', requiredMode: 'B',
      bypassValveId: 'v_bypass', tidalMode: 'flood-favored', conductance: 0.7, waypoints: [{ x: 455, y: 270 }]
    }
  ];

  const trays = [
    createTray({
      id: 't1', label: 'Fern Tray', specimen: 'Maidenhair Fern', chamberId: 'c_west',
      x: 185, y: 550, sealed: true, minPressure: 48, maxPressure: 82, requiredDuration: 5.5, maxContamination: 15
    }),
    createTray({
      id: 't2', label: 'Orchid Tray', specimen: 'Moon Orchid', chamberId: 'c_east',
      x: 455, y: 550, sealed: false, minPressure: 48, maxPressure: 82, requiredDuration: 5.5, maxContamination: 15
    })
  ];

  const valves = [vSplit, vBypass, reg1];
  const network = new AutoclaveNetwork({ chambers, valves, pipes });
  const pressure = new PressureSystem(network, particles);
  const tides = new TidalController({ ebbDuration: 11, floodDuration: 11, initialState: TIDE_STATES.EBB, surgeStrength: 10 });
  const airflow = new AirflowController({ windX: -26, windY: 5, tideWindFactor: 0.45 });
  const spores = new SporeManager({
    emitters: [{ id: 'e1', x: 560, y: 525, rate: 0.9, spread: 16 }],
    maxContamination: 15
  }, airflow);
  const sterilization = new SterilizationManager(trays, network, particles);

  return {
    meta, network, pressure, tides, airflow, spores, sterilization,
    valves, regulators: [reg1], trays, barriers: [], airflows: [], core: null,
    getTutorialText() {
      if (!trays[1].sealed) return 'Seal the Orchid Tray on the right before spores reach it.';
      return `Tide is ${tides.state}: EBB boosts West (A); FLOOD or Bypass boosts East (B).`;
    },
    getHint() {
      if (!trays[1].sealed) return 'Tap the unsealed Orchid Tray (bottom right) to seal it.';
      if (!trays[0].completed && vSplit.mode === 'B') return 'Switch Tidal Splitter to A or BOTH to feed West Autoclave.';
      if (!trays[1].completed && vSplit.mode === 'A') return 'Switch Tidal Splitter to B or BOTH, and engage Tidal Bypass if still in EBB.';
      return 'Keep Regulator at 68 kPa until both trays reach 100%.';
    }
  };
}

function buildLevel3(particles) {
  const meta = getLevelMeta(3);
  const vLeft = createMechanism({ id: 'v_left', kind: 'isolation', label: 'Alpha Valve', open: true, x: 225, y: 260 });
  const vRight = createMechanism({ id: 'v_right', kind: 'isolation', label: 'Beta Valve', open: true, x: 415, y: 260 });
  const regMain = createMechanism({ id: 'reg_main', kind: 'regulator', label: 'Manifold Regulator', steps: [55, 76, 92], value: 76, x: 320, y: 125 });
  const regAlpha = createMechanism({ id: 'reg_alpha', kind: 'regulator', label: 'Alpha Governor', steps: [40, 56, 75], value: 56, x: 110, y: 365 });

  const b1 = createProtectiveBarrier({ id: 'b1', label: 'West Glass Shield', x: 115, y: 505, width: 88, height: 14, angle: Math.PI / 2, active: false });
  const fan1 = createAirflowRegulator({ id: 'fan1', label: 'Conservatory Louvre', x: 320, y: 505, modes: ['OFF', 'UP', 'LEFT', 'RIGHT'], mode: 'OFF', radius: 190, strength: 115 });

  const chambers = [
    { id: 'src', role: 'source', label: 'Garden Boiler', x: 320, y: 205, basePressure: 76, regulatorId: 'reg_main' },
    { id: 'c_alpha', role: 'sterilization', label: 'Alpha Chamber', x: 185, y: 365, initialPressure: 20, minSafe: 45, maxSafe: 68, criticalLimit: 88, criticalTolerance: 4.5, regulatorId: 'reg_alpha' },
    { id: 'c_beta', role: 'sterilization', label: 'Beta Chamber', x: 455, y: 365, initialPressure: 20, minSafe: 65, maxSafe: 88, criticalLimit: 102, criticalTolerance: 4.5 }
  ];

  const pipes = [
    { id: 'p1', from: 'src', to: 'c_alpha', valveId: 'v_left', tidalMode: 'neutral', conductance: 0.26 },
    { id: 'p2', from: 'src', to: 'c_beta', valveId: 'v_right', tidalMode: 'ebb-favored', conductance: 0.76 }
  ];

  const trays = [
    createTray({
      id: 't1', label: 'Lotus Tray', specimen: 'Blue Lotus', chamberId: 'c_alpha',
      x: 185, y: 505, sealed: false, minPressure: 45, maxPressure: 68, requiredDuration: 5.5, maxContamination: 10
    }),
    createTray({
      id: 't2', label: 'Sundew Tray', specimen: 'Royal Sundew', chamberId: 'c_beta',
      x: 455, y: 505, sealed: false, minPressure: 65, maxPressure: 88, requiredDuration: 5.5, maxContamination: 10
    })
  ];

  const valves = [vLeft, vRight, regMain, regAlpha];
  const network = new AutoclaveNetwork({ chambers, valves, pipes });
  const pressure = new PressureSystem(network, particles);
  const tides = new TidalController({ ebbDuration: 12, floodDuration: 10, initialState: TIDE_STATES.EBB, surgeStrength: 7 });
  const airflow = new AirflowController({ windX: 28, windY: 0, tideWindFactor: 0.65, regulators: [fan1], barriers: [b1] });
  const spores = new SporeManager({
    emitters: [
      { id: 'e1', x: 55, y: 505, rate: 1.35, spread: 18 },
      { id: 'e2', x: 575, y: 505, rate: 1.15, spread: 18 }
    ],
    maxContamination: 10
  }, airflow);
  const sterilization = new SterilizationManager(trays, network, particles);

  return {
    meta, network, pressure, tides, airflow, spores, sterilization,
    valves, regulators: [regMain, regAlpha], trays, barriers: [b1], airflows: [fan1], core: null,
    getTutorialText() {
      if (!trays[0].sealed || !trays[1].sealed) return 'Seal both exposed trays and deploy the West Glass Shield / Airflow Louvre!';
      return 'Maintain Alpha (45–68 kPa) and Beta (65–88 kPa) while deflecting spore clouds.';
    },
    getHint() {
      if (!trays[0].sealed || !trays[1].sealed) return 'Tap both Lotus and Sundew trays immediately to seal them.';
      if (!b1.active) return 'Deploy the West Glass Shield (b1) to block spores from the left vent.';
      if (fan1.mode === 'OFF') return 'Set Conservatory Louvre (center bottom) to UP to disperse drifting spores.';
      return 'Keep Manifold Regulator at 76 kPa and Alpha Governor at 56 kPa.';
    }
  };
}

function buildLevel4(particles) {
  const meta = getLevelMeta(4);
  const regHigh = createMechanism({ id: 'reg_high', kind: 'regulator', label: 'Primary Regulator', steps: [60, 74, 94], value: 94, x: 105, y: 150 });
  const vIsoHigh = createMechanism({ id: 'v_iso_high', kind: 'isolation', label: 'High-Feed Isolation', open: true, x: 265, y: 195 });
  const vBridge = createMechanism({ id: 'v_bridge', kind: 'isolation', label: 'Cross-Balance Valve', open: false, x: 320, y: 385 });
  const relMid = createMechanism({ id: 'rel_mid', kind: 'relief', label: 'Mid Relief Vent', chamberId: 'c_west', ventAmount: 28, x: 120, y: 335 });
  const vBypass = createMechanism({ id: 'v_bypass', kind: 'bypass', label: 'East Tidal Bypass', open: false, x: 475, y: 270 });

  const b1 = createProtectiveBarrier({ id: 'b1', label: 'Center Glass Shield', x: 320, y: 505, width: 90, height: 14, angle: Math.PI / 2, active: true });

  const chambers = [
    { id: 'src_high', role: 'source', label: 'Main Boiler', x: 195, y: 150, basePressure: 94, regulatorId: 'reg_high' },
    { id: 'src_aux', role: 'source', label: 'Aux Boiler', x: 475, y: 150, basePressure: 64 },
    { id: 'c_west', role: 'sterilization', label: 'West Autoclave', x: 195, y: 385, initialPressure: 78, minSafe: 52, maxSafe: 78, criticalLimit: 90, criticalTolerance: 5.5 },
    { id: 'c_east', role: 'sterilization', label: 'East Autoclave', x: 475, y: 385, initialPressure: 25, minSafe: 50, maxSafe: 76, criticalLimit: 92, criticalTolerance: 5.5 }
  ];

  const pipes = [
    { id: 'p1', from: 'src_high', to: 'c_west', valveId: 'v_iso_high', tidalMode: 'neutral', conductance: 0.7 },
    { id: 'p2', from: 'src_aux', to: 'c_east', bypassValveId: 'v_bypass', tidalMode: 'flood-favored', conductance: 0.68 },
    { id: 'p3', from: 'c_west', to: 'c_east', valveId: 'v_bridge', tidalMode: 'neutral', conductance: 0.65 }
  ];

  const trays = [
    createTray({
      id: 't1', label: 'Camellia Tray', specimen: 'Camellia Japonica', chamberId: 'c_west',
      x: 195, y: 520, sealed: true, minPressure: 52, maxPressure: 78, requiredDuration: 6.0, maxContamination: 10
    }),
    createTray({
      id: 't2', label: 'Magnolia Tray', specimen: 'Star Magnolia', chamberId: 'c_east',
      x: 475, y: 520, sealed: false, minPressure: 50, maxPressure: 76, requiredDuration: 6.0, maxContamination: 10
    })
  ];

  const valves = [regHigh, vIsoHigh, vBridge, relMid, vBypass];
  const network = new AutoclaveNetwork({ chambers, valves, pipes });
  const pressure = new PressureSystem(network, particles);
  const tides = new TidalController({ ebbDuration: 9, floodDuration: 9, initialState: TIDE_STATES.EBB, surgeStrength: 10 });
  const airflow = new AirflowController({ windX: 25, windY: 0, tideWindFactor: 0.5, barriers: [b1] });
  const spores = new SporeManager({
    emitters: [{ id: 'e1', x: 560, y: 520, rate: 1.0, spread: 16 }],
    maxContamination: 10
  }, airflow);
  const sterilization = new SterilizationManager(trays, network, particles);

  return {
    meta, network, pressure, tides, airflow, spores, sterilization,
    valves, regulators: [regHigh], trays, barriers: [b1], airflows: [], core: null,
    getTutorialText() {
      if (chambers[2].pressure > 82) return 'West Autoclave is surging! Lower Primary Regulator or tap Mid Relief Vent.';
      return 'Balance West & East pressures via Cross-Balance Valve and East Tidal Bypass.';
    },
    getHint() {
      if (!trays[1].sealed) return 'Seal Magnolia Tray (bottom right) first.';
      if (regHigh.value > 76) return 'Tap Primary Regulator (top left) until it cycles down to 60 or 74 kPa.';
      if (chambers[2].pressure > 85) return 'Tap Mid Relief Vent to release excess pressure in West Autoclave.';
      if (!vBridge.open && !vBypass.open) return 'Open Cross-Balance Valve or East Tidal Bypass to feed East Autoclave.';
      return 'Keep pressures steady within 52–76 kPa until both trays finish.';
    }
  };
}

function buildLevel5(particles) {
  const meta = getLevelMeta(5);
  const regMain = createMechanism({ id: 'reg_main', kind: 'regulator', label: 'Labyrinth Regulator', steps: [58, 72, 90], value: 90, x: 205, y: 130 });
  const regWest = createMechanism({ id: 'reg_west', kind: 'regulator', label: 'West Governor', steps: [45, 62, 78], value: 62, x: 75, y: 400 });
  const vSplit = createMechanism({ id: 'v_split', kind: 'directional', label: 'Hub Splitter', modes: ['A', 'B', 'BOTH'], mode: 'A', x: 320, y: 310 });
  const vEastIso = createMechanism({ id: 'v_east', kind: 'isolation', label: 'East Flood Gate', open: true, x: 485, y: 315 });
  const vBypass = createMechanism({ id: 'v_bypass', kind: 'bypass', label: 'Hub Tidal Bypass', open: false, x: 395, y: 215 });
  const relHub = createMechanism({ id: 'rel_hub', kind: 'relief', label: 'Limited Hub Vent', chamberId: 'c_hub', ventAmount: 26, charges: 3, x: 430, y: 265 });

  const bTemp = createProtectiveBarrier({
    id: 'b_temp', label: 'Pulse Spore Shield', x: 165, y: 485, width: 92, height: 14,
    angle: Math.PI / 2, active: false, temporary: true, duration: 10, cooldown: 4
  });
  const fan1 = createAirflowRegulator({
    id: 'fan1', label: 'South Purge Fan', x: 320, y: 585, modes: ['OFF', 'PURGE', 'UP', 'LEFT'],
    mode: 'OFF', radius: 195, strength: 120
  });

  const chambers = [
    { id: 'src', role: 'source', label: 'Labyrinth Core', x: 320, y: 130, basePressure: 90, regulatorId: 'reg_main' },
    { id: 'c_hub', role: 'control', label: 'Central Hub', x: 320, y: 245, initialPressure: 55, minSafe: 45, maxSafe: 84, criticalLimit: 96, criticalTolerance: 4.5 },
    { id: 'c_west', role: 'sterilization', label: 'West Vault', x: 145, y: 400, initialPressure: 25, minSafe: 48, maxSafe: 72, criticalLimit: 88, criticalTolerance: 4.5, regulatorId: 'reg_west' },
    { id: 'c_mid', role: 'sterilization', label: 'Center Vault', x: 320, y: 430, initialPressure: 25, minSafe: 54, maxSafe: 80, criticalLimit: 94, criticalTolerance: 4.5 },
    { id: 'c_east', role: 'sterilization', label: 'East Vault', x: 495, y: 400, initialPressure: 25, minSafe: 56, maxSafe: 84, criticalLimit: 96, criticalTolerance: 4.5 }
  ];

  const pipes = [
    { id: 'p0', from: 'src', to: 'c_hub', bypassValveId: 'v_bypass', tidalMode: 'ebb-favored', conductance: 0.78 },
    { id: 'p1', from: 'c_hub', to: 'c_west', valveId: 'v_split', requiredMode: 'A', tidalMode: 'neutral', conductance: 0.42 },
    { id: 'p2', from: 'c_hub', to: 'c_mid', valveId: 'v_split', requiredMode: 'B', tidalMode: 'neutral', conductance: 0.68 },
    { id: 'p3', from: 'c_hub', to: 'c_east', valveId: 'v_east', tidalMode: 'flood-favored', conductance: 0.72 }
  ];

  const trays = [
    createTray({
      id: 't1', label: 'Banyan Tray', specimen: 'Strangler Fig', chamberId: 'c_west',
      x: 145, y: 525, sealed: false, minPressure: 48, maxPressure: 72, requiredDuration: 5.0, maxContamination: 5
    }),
    createTray({
      id: 't2', label: 'Pitcher Tray', specimen: 'Nepenthes', chamberId: 'c_mid',
      x: 320, y: 530, sealed: true, minPressure: 54, maxPressure: 80, requiredDuration: 6.5, maxContamination: 5
    }),
    createTray({
      id: 't3', label: 'Iris Tray', specimen: 'Tidal Iris', chamberId: 'c_east',
      x: 495, y: 525, sealed: false, minPressure: 56, maxPressure: 84, requiredDuration: 7.5, maxContamination: 5
    })
  ];

  const valves = [regMain, regWest, vSplit, vEastIso, vBypass, relHub];
  const network = new AutoclaveNetwork({ chambers, valves, pipes });
  const pressure = new PressureSystem(network, particles);
  const tides = new TidalController({ ebbDuration: 7, floodDuration: 7, initialState: TIDE_STATES.EBB, surgeStrength: 10 });
  const airflow = new AirflowController({ windX: 30, windY: -4, tideWindFactor: 0.7, regulators: [fan1], barriers: [bTemp] });
  const spores = new SporeManager({
    emitters: [
      { id: 'e1', x: 55, y: 515, rate: 1.4, spread: 16 },
      { id: 'e2', x: 580, y: 515, rate: 1.4, spread: 16 }
    ],
    maxContamination: 5
  }, airflow);
  const sterilization = new SterilizationManager(trays, network, particles);

  return {
    meta, network, pressure, tides, airflow, spores, sterilization,
    valves, regulators: [regMain, regWest], trays, barriers: [bTemp], airflows: [fan1], core: null,
    getTutorialText() {
      if (!trays[0].sealed || !trays[2].sealed) return 'Seal Banyan & Iris trays immediately! Contamination threshold is strict (<5%).';
      return 'Use Hub Splitter (BOTH), Hub Tidal Bypass, and Pulse Shield to clear all 3 vaults.';
    },
    getHint() {
      if (!trays[0].sealed || !trays[2].sealed) return 'Tap Banyan (left) and Iris (right) trays to seal them right away.';
      if (regMain.value > 76) return 'Cycle Labyrinth Regulator (top) down to 72 kPa to prevent hub spikes.';
      if (!vBypass.open) return 'Engage Hub Tidal Bypass so the central feed ignores rapid tidal drops.';
      if (vSplit.mode !== 'BOTH') return 'Set Hub Splitter to BOTH so West and Center vaults pressurize together.';
      if (fan1.mode === 'OFF') return 'Set South Purge Fan to PURGE and deploy Pulse Spore Shield.';
      return 'Hold steady at 72 kPa; use Limited Hub Vent only if Central Hub hits warning.';
    }
  };
}

function createCollimatorCore(config) {
  return {
    id: 'collimator_core',
    kind: 'core',
    label: 'Botanical Collimator Core',
    chamberId: config.chamberId,
    x: config.x,
    y: config.y,
    hitRadius: 38,
    interactive: true,
    calibrated: false,
    calibrating: false,
    calibrationProgress: 0,
    requiredTime: 3.0,
    minPressure: 60,
    maxPressure: 84,
    feedbackMsg: '',
    getStatusText() {
      if (this.calibrated) return 'CORE CALIBRATED • Harmonic Lock Active';
      if (this.calibrating) return `Calibrating Core (${Math.round((this.calibrationProgress / this.requiredTime) * 100)}%)`;
      return `Tap to Engage Calibration (Requires ${this.minPressure}–${this.maxPressure} kPa)`;
    },
    onActivate(lvl) {
      if (this.calibrated) return false;
      const ch = lvl?.network?.chambers.get(this.chamberId);
      if (ch && (ch.pressure < this.minPressure || ch.pressure > this.maxPressure)) {
        this.feedbackMsg = `Core needs ${this.minPressure}–${this.maxPressure} kPa first`;
        return false;
      }
      this.calibrating = true;
      return true;
    },
    update(dt, network) {
      if (this.calibrated || !this.calibrating) return;
      const ch = network.chambers.get(this.chamberId);
      if (!ch) return;
      if (ch.pressure >= this.minPressure && ch.pressure <= this.maxPressure) {
        this.calibrationProgress = Math.min(this.requiredTime, this.calibrationProgress + dt);
        if (this.calibrationProgress >= this.requiredTime) {
          this.calibrated = true;
          this.calibrating = false;
        }
      }
    },
    render(ctx, isSelected, timeSec) {
      ctx.save();
      ctx.translate(this.x, this.y);

      if (isSelected) {
        ctx.strokeStyle = PALETTE.glassCyan;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.stroke();
      }

      const pct = this.calibrationProgress / this.requiredTime;
      const ringColor = this.calibrated ? PALETTE.sterilizedGreen : this.calibrating ? PALETTE.glassCyan : PALETTE.brass;

      // Rotating prism rings
      ctx.save();
      ctx.rotate(timeSec * (this.calibrated ? 1.8 : 0.6));
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 13, 0.35, 0, Math.PI * 2);
      ctx.ellipse(0, 0, 24, 13, -0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Core crystal
      ctx.fillStyle = this.calibrated ? PALETTE.sterilizedGreen : PALETTE.brassLight;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();

      // Calibration arc
      if (pct > 0 && !this.calibrated) {
        ctx.strokeStyle = PALETTE.sterilizedGreen;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 29, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        ctx.stroke();
      }

      ctx.fillStyle = PALETTE.warmCream;
      ctx.font = '700 9px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(this.calibrated ? 'CORE LOCKED' : (this.calibrating ? `CORE ${Math.round(pct * 100)}%` : 'TAP CORE'), 0, 38);
      ctx.restore();
    }
  };
}

function buildLevel6(particles) {
  const meta = getLevelMeta(6);
  const regMaster = createMechanism({ id: 'reg_master', kind: 'regulator', label: 'Master Regulator', steps: [62, 74, 88], value: 88, x: 205, y: 118 });
  const regWest = createMechanism({ id: 'reg_west', kind: 'regulator', label: 'West Governor', steps: [48, 60, 74], value: 60, x: 75, y: 390 });
  const vBypass = createMechanism({ id: 'v_bypass', kind: 'bypass', label: 'Core Tidal Bypass', open: false, x: 405, y: 185 });
  const vSplit = createMechanism({ id: 'v_split', kind: 'directional', label: 'Conservatory Manifold', modes: ['A', 'B', 'BOTH'], mode: 'A', x: 320, y: 318 });
  const vEastIso = createMechanism({ id: 'v_east', kind: 'isolation', label: 'East Sanctum Valve', open: true, x: 485, y: 300 });
  const relCore = createMechanism({ id: 'rel_core', kind: 'relief', label: 'Core Safety Vent', chamberId: 'c_core', ventAmount: 26, charges: 3, x: 425, y: 245 });

  const b1 = createProtectiveBarrier({ id: 'b1', label: 'West Sanctum Shield', x: 115, y: 505, width: 88, height: 14, angle: Math.PI / 2, active: false });
  const fan1 = createAirflowRegulator({ id: 'fan1', label: 'Master Purge Fan', x: 320, y: 605, modes: ['OFF', 'PURGE', 'UP'], mode: 'OFF', radius: 220, strength: 130 });

  const chambers = [
    { id: 'src', role: 'source', label: 'Eternal Boiler', x: 320, y: 118, basePressure: 88, regulatorId: 'reg_master' },
    { id: 'c_core', role: 'control', label: 'Core Chamber', x: 320, y: 238, initialPressure: 52, minSafe: 56, maxSafe: 84, criticalLimit: 96, criticalTolerance: 4.5 },
    { id: 'c_west', role: 'sterilization', label: 'West Sanctum', x: 150, y: 390, initialPressure: 22, minSafe: 50, maxSafe: 70, criticalLimit: 88, criticalTolerance: 4.5, regulatorId: 'reg_west' },
    { id: 'c_mid', role: 'sterilization', label: 'Prism Vault', x: 320, y: 425, initialPressure: 22, minSafe: 58, maxSafe: 80, criticalLimit: 94, criticalTolerance: 4.5 },
    { id: 'c_east', role: 'sterilization', label: 'East Sanctum', x: 490, y: 390, initialPressure: 22, minSafe: 60, maxSafe: 86, criticalLimit: 96, criticalTolerance: 4.5 }
  ];

  const pipes = [
    { id: 'p0', from: 'src', to: 'c_core', bypassValveId: 'v_bypass', tidalMode: 'ebb-favored', conductance: 0.78 },
    { id: 'p1', from: 'c_core', to: 'c_west', valveId: 'v_split', requiredMode: 'A', tidalMode: 'neutral', conductance: 0.34 },
    { id: 'p2', from: 'c_core', to: 'c_mid', valveId: 'v_split', requiredMode: 'B', tidalMode: 'neutral', conductance: 0.7 },
    { id: 'p3', from: 'c_core', to: 'c_east', valveId: 'v_east', tidalMode: 'flood-favored', conductance: 0.74 }
  ];

  const trays = [
    createTray({
      id: 't1', label: 'Fern Relic', specimen: 'Ancient Tree Fern', chamberId: 'c_west',
      x: 150, y: 525, sealed: false, minPressure: 50, maxPressure: 70, requiredDuration: 5.5, maxContamination: 3
    }),
    createTray({
      id: 't2', label: 'Lotus Relic', specimen: 'Eternal Lotus', chamberId: 'c_mid',
      x: 320, y: 525, sealed: true, minPressure: 58, maxPressure: 80, requiredDuration: 6.5, maxContamination: 3
    }),
    createTray({
      id: 't3', label: 'Orchid Relic', specimen: 'Starlight Orchid', chamberId: 'c_east',
      x: 490, y: 525, sealed: false, minPressure: 60, maxPressure: 86, requiredDuration: 7.5, maxContamination: 3
    })
  ];

  const core = createCollimatorCore({ chamberId: 'c_core', x: 235, y: 238 });
  const valves = [regMaster, regWest, vBypass, vSplit, vEastIso, relCore];
  const network = new AutoclaveNetwork({ chambers, valves, pipes });
  const pressure = new PressureSystem(network, particles);
  const tides = new TidalController({ ebbDuration: 8, floodDuration: 8, initialState: TIDE_STATES.EBB, surgeStrength: 10 });
  const airflow = new AirflowController({ windX: 28, windY: -4, tideWindFactor: 0.65, regulators: [fan1], barriers: [b1] });
  const spores = new SporeManager({
    emitters: [
      { id: 'e1', x: 55, y: 515, rate: 1.45, spread: 15 },
      { id: 'e2', x: 580, y: 515, rate: 1.45, spread: 15 }
    ],
    maxContamination: 3
  }, airflow);
  const sterilization = new SterilizationManager(trays, network, particles);

  return {
    meta, network, pressure, tides, airflow, spores, sterilization,
    valves, regulators: [regMaster, regWest], trays, barriers: [b1], airflows: [fan1], core,
    getTutorialText() {
      if (!trays[0].sealed || !trays[2].sealed) return 'Seal Fern & Orchid relics immediately (<3% contam)!';
      if (!core.calibrated && !core.calibrating) return 'Stabilize Core Chamber (60–84 kPa) and tap the Botanical Collimator Core!';
      return 'Maintain Core calibration and sterilize all three relic trays within 18 actions.';
    },
    getHint() {
      if (!trays[0].sealed || !trays[2].sealed) return 'Tap Fern Relic (left) and Orchid Relic (right) to seal them.';
      if (regMaster.value > 78) return 'Lower Master Regulator (top) to 74 kPa.';
      if (!vBypass.open) return 'Engage Core Tidal Bypass so the Core Chamber holds steady pressure.';
      if (!core.calibrated && !core.calibrating) return 'Tap the Botanical Collimator Core (left of Core Chamber) to begin calibration.';
      if (vSplit.mode !== 'BOTH') return 'Switch Conservatory Manifold to BOTH.';
      if (fan1.mode === 'OFF') return 'Set Master Purge Fan to PURGE and deploy West Sanctum Shield.';
      return 'Hold steady while the Core locks and all three relic trays finish sterilizing.';
    }
  };
}
