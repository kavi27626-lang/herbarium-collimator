const { describe, assert, assertEqual } = window.__TEST_HARNESS__;
import { AutoclaveNetwork } from '../js/autoclave.js';
import { createTray, SterilizationManager } from '../js/sterilization.js';
import { PRESSURE_STATES } from '../js/constants.js';

describe('Tray Sterilization System', (it) => {
  it('progresses only when sealed and inside safe pressure band', () => {
    const net = new AutoclaveNetwork({
      chambers: [
        { id: 'c1', role: 'sterilization', x: 200, y: 200, initialPressure: 60, minSafe: 45, maxSafe: 85 }
      ]
    });
    const tray = createTray({
      id: 't1', chamberId: 'c1', x: 200, y: 200,
      sealed: false, minPressure: 45, maxPressure: 85, requiredDuration: 4
    });
    const sm = new SterilizationManager([tray], net);

    sm.update(1.0);
    assertEqual(tray.elapsedSterilization, 0, 'unsealed tray must not sterilize');

    tray.onActivate(); // seal tray
    sm.update(1.5);
    assertEqual(tray.elapsedSterilization, 1.5);

    // Drop pressure below safe band -> pauses
    net.chambers.get('c1').pressure = 20;
    net.chambers.get('c1').status = PRESSURE_STATES.LOW;
    sm.update(1.0);
    assertEqual(tray.elapsedSterilization, 1.5, 'insufficient pressure must pause timer');

    // Restore pressure & complete
    net.chambers.get('c1').pressure = 65;
    net.chambers.get('c1').status = PRESSURE_STATES.SAFE;
    sm.update(3.0);
    assertEqual(tray.completed, true);

    // Completed status stays preserved even if pressure drops later
    net.chambers.get('c1').pressure = 10;
    sm.update(1.0);
    assertEqual(tray.completed, true);
  });
});
