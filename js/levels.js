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
  }
];

export function getLevelMeta(id) {
  return LEVEL_CATALOG.find((l) => l.id === id) || LEVEL_CATALOG[0];
}

export function createLevelInstance(levelId, particles = null) {
  const builders = {
    1: buildLevel1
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
