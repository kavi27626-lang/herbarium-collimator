/**
 * Level Catalog & Level Factory — Unique chamber maps, autoclave networks,
 * tidal timings, spore hazards, and puzzle mechanics.
 */

import { TIDE_STATES } from './constants.js';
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
  }
];

export function getLevelMeta(id) {
  return LEVEL_CATALOG.find((l) => l.id === id) || LEVEL_CATALOG[0];
}

export function createLevelInstance(levelId, particles = null) {
  const builders = {
    1: buildLevel1,
    2: buildLevel2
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
