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
});
