const { describe, assert, assertEqual } = window.__TEST_HARNESS__;
import { createLevelInstance } from '../js/levels.js';

function stepLevel(lvl, seconds, dt = 0.05) {
  const steps = Math.ceil(seconds / dt);
  for (let i = 0; i < steps; i++) {
    lvl.tides.update(dt);
    lvl.pressure.step(dt, lvl.tides.state, lvl.tides);
    lvl.spores.update(dt, lvl.tides.state, lvl.trays);
    lvl.sterilization.update(dt);
    if (lvl.core && lvl.core.update) lvl.core.update(dt, lvl.network);
  }
}

describe('Playable Levels Simulation', (it) => {
  it('completes Level 1 when tray is sealed and main valve is opened', () => {
    const lvl = createLevelInstance(1);
    const tray = lvl.trays[0];
    const v1 = lvl.valves.find((v) => v.id === 'v1');
    assertEqual(tray.sealed, false);
    assertEqual(v1.mode, 'CLOSED');

    tray.onActivate(); // seal tray
    v1.onActivate(); // open Route A
    stepLevel(lvl, 10);

    assert(lvl.pressure.criticalFailureChamber === null, 'should not overpressurize');
    assert(lvl.spores.totalContamination < 10, `contamination too high: ${lvl.spores.totalContamination}`);
    assertEqual(lvl.sterilization.areAllCompleted(), true, 'Level 1 tray should complete sterilization');
  });

  it('completes Level 2 by sealing Orchid tray and routing BOTH + Tidal Bypass', () => {
    const lvl = createLevelInstance(2);
    const vSplit = lvl.valves.find((v) => v.id === 'v_split');
    const vBypass = lvl.valves.find((v) => v.id === 'v_bypass');
    const orchid = lvl.trays.find((t) => t.id === 't2');

    orchid.onActivate(); // seal Orchid tray
    vBypass.onActivate(); // enable tidal bypass
    vSplit.onActivate(); // B
    vSplit.onActivate(); // BOTH

    stepLevel(lvl, 13);

    assert(lvl.pressure.criticalFailureChamber === null, 'Level 2 should stay safe');
    assert(lvl.spores.totalContamination < 15, `contamination too high: ${lvl.spores.totalContamination}`);
    assertEqual(lvl.sterilization.areAllCompleted(), true, 'Both Level 2 trays should complete');
  });

  it('completes Level 3 by sealing trays, deploying shield & airflow, and sterilizing dual bands', () => {
    const lvl = createLevelInstance(3);
    for (const t of lvl.trays) t.onActivate();
    lvl.barriers[0].onActivate();
    lvl.airflows[0].onActivate(); // UP

    stepLevel(lvl, 13);

    assert(lvl.pressure.criticalFailureChamber === null, 'Level 3 should avoid critical pressure');
    assert(lvl.spores.totalContamination < 10, `contamination too high: ${lvl.spores.totalContamination}`);
    assertEqual(lvl.sterilization.areAllCompleted(), true, 'Both Level 3 trays should complete');
  });

  it('completes Level 4 by regulating primary boiler, balancing bridge, and sealing Magnolia tray', () => {
    const lvl = createLevelInstance(4);
    const regHigh = lvl.regulators[0];
    const vBridge = lvl.valves.find((v) => v.id === 'v_bridge');
    const vBypass = lvl.valves.find((v) => v.id === 'v_bypass');
    const relMid = lvl.valves.find((v) => v.id === 'rel_mid');
    const t2 = lvl.trays[1];

    t2.onActivate(); // seal Magnolia
    regHigh.onActivate(); // 60
    regHigh.onActivate(); // 74
    relMid.onActivate(); // vent initial surge
    vBridge.onActivate(); // balance bridge
    vBypass.onActivate(); // stabilize East tide

    stepLevel(lvl, 12);

    assert(lvl.pressure.criticalFailureChamber === null, 'Level 4 should stay within critical limit');
    assert(lvl.spores.totalContamination < 10, `contamination too high: ${lvl.spores.totalContamination}`);
    assertEqual(lvl.sterilization.areAllCompleted(), true, 'Both Level 4 trays should complete');
  });

  it('completes Level 5 labyrinth with rapid tides, temp barrier, and 3 distinct durations', () => {
    const lvl = createLevelInstance(5);
    const regMain = lvl.regulators.find((r) => r.id === 'reg_main');
    const vSplit = lvl.valves.find((v) => v.id === 'v_split');
    const vBypass = lvl.valves.find((v) => v.id === 'v_bypass');
    const bTemp = lvl.barriers[0];
    const fan1 = lvl.airflows[0];

    lvl.trays[0].onActivate(); // seal t1
    lvl.trays[2].onActivate(); // seal t3
    regMain.onActivate(); // 58
    regMain.onActivate(); // 72
    vBypass.onActivate(); // bypass ON
    vSplit.onActivate(); // B
    vSplit.onActivate(); // BOTH
    bTemp.onActivate(); // temp shield ON
    fan1.onActivate(); // PURGE

    stepLevel(lvl, 16);

    assert(lvl.pressure.criticalFailureChamber === null, 'Level 5 should avoid overpressure');
    assert(lvl.spores.totalContamination < 5, `contamination too high: ${lvl.spores.totalContamination}`);
    assertEqual(lvl.sterilization.areAllCompleted(), true, 'All 3 Level 5 trays should complete');
  });

  it('completes Level 6 Eternal Conservatory including Botanical Collimator Core calibration', () => {
    const lvl = createLevelInstance(6);
    const regMaster = lvl.regulators.find((r) => r.id === 'reg_master');
    const vBypass = lvl.valves.find((v) => v.id === 'v_bypass');
    const vSplit = lvl.valves.find((v) => v.id === 'v_split');
    const b1 = lvl.barriers[0];
    const fan1 = lvl.airflows[0];

    lvl.trays[0].onActivate(); // seal t1
    lvl.trays[2].onActivate(); // seal t3
    regMaster.onActivate(); // 62
    regMaster.onActivate(); // 74
    vBypass.onActivate(); // bypass ON
    vSplit.onActivate(); // B
    vSplit.onActivate(); // BOTH
    b1.onActivate(); // shield ON
    fan1.onActivate(); // PURGE

    stepLevel(lvl, 3);
    assertEqual(lvl.core.onActivate(lvl), true, 'Core should engage calibration at 60–84 kPa');
    stepLevel(lvl, 12);

    assert(lvl.pressure.criticalFailureChamber === null, 'Level 6 should avoid overpressure');
    assert(lvl.spores.totalContamination < 3, `contamination too high: ${lvl.spores.totalContamination}`);
    assertEqual(lvl.core.calibrated, true, 'Botanical Collimator Core must calibrate');
    assertEqual(lvl.sterilization.areAllCompleted(), true, 'All 3 Level 6 trays should complete');
  });
});
