const { describe, assert, assertEqual } = window.__TEST_HARNESS__;
import { AutoclaveNetwork } from '../js/autoclave.js';
import { PressureSystem } from '../js/pressure.js';
import { createMechanism } from '../js/valves.js';
import { PRESSURE_STATES, TIDE_STATES } from '../js/constants.js';

describe('Pressure Simulation', (it) => {
  it('increases chamber pressure when valve opens and drops when closed', () => {
    const v1 = createMechanism({ id: 'v1', kind: 'isolation', x: 150, y: 150, open: true });
    const net = new AutoclaveNetwork({
      chambers: [
        { id: 'src', role: 'source', x: 100, y: 150, basePressure: 70 },
        { id: 'c1', role: 'sterilization', x: 250, y: 150, initialPressure: 15, minSafe: 50, maxSafe: 80 }
      ],
      valves: [v1],
      pipes: [{ id: 'p1', from: 'src', to: 'c1', valveId: 'v1', conductance: 0.7 }]
    });
    const ps = new PressureSystem(net);
    for (let i = 0; i < 40; i++) ps.step(0.05, TIDE_STATES.EBB);
    const highP = net.chambers.get('c1').pressure;
    assert(highP > 45, `expected pressure rise above 45, got ${highP}`);

    v1.onActivate(); // close valve
    for (let i = 0; i < 60; i++) ps.step(0.05, TIDE_STATES.EBB);
    const lowP = net.chambers.get('c1').pressure;
    assert(lowP < highP, 'pressure should drop after closing isolation valve');
  });

  it('triggers WARNING and CRITICAL states and emergency relief reduces pressure', () => {
    const relief = createMechanism({ id: 'r1', kind: 'relief', chamberId: 'c1', ventAmount: 30, x: 250, y: 110 });
    const net = new AutoclaveNetwork({
      chambers: [
        { id: 'src', role: 'source', x: 100, y: 150, basePressure: 112 },
        { id: 'c1', role: 'sterilization', x: 250, y: 150, initialPressure: 95, minSafe: 45, maxSafe: 75, criticalLimit: 90, criticalTolerance: 2.0 }
      ],
      valves: [relief],
      pipes: [{ id: 'p1', from: 'src', to: 'c1', conductance: 0.9 }]
    });
    const ps = new PressureSystem(net);
    ps.step(0.1, TIDE_STATES.EBB);
    assertEqual(net.chambers.get('c1').status, PRESSURE_STATES.CRITICAL);

    relief.onActivate();
    ps.step(0.05, TIDE_STATES.EBB);
    assert(net.chambers.get('c1').pressure < 75, 'emergency relief should vent pressure below critical');
  });

  it('fails if critical pressure persists beyond tolerance', () => {
    const net = new AutoclaveNetwork({
      chambers: [
        { id: 'src', role: 'source', x: 100, y: 150, basePressure: 115 },
        { id: 'c1', role: 'sterilization', x: 250, y: 150, initialPressure: 105, minSafe: 45, maxSafe: 75, criticalLimit: 90, criticalTolerance: 1.0 }
      ],
      valves: [],
      pipes: [{ id: 'p1', from: 'src', to: 'c1', conductance: 0.9 }]
    });
    const ps = new PressureSystem(net);
    for (let i = 0; i < 25; i++) ps.step(0.05, TIDE_STATES.EBB);
    assert(ps.criticalFailureChamber !== null, 'should flag critical pressure failure');
  });
});
