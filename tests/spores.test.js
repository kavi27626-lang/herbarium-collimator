const { describe, assert } = window.__TEST_HARNESS__;
import { AirflowController, createAirflowRegulator, createProtectiveBarrier } from '../js/airflow.js';
import { SporeManager } from '../js/spores.js';
import { TIDE_STATES } from '../js/constants.js';

describe('Spore-Drift & Airflow Contamination', (it) => {
  it('moves spores with airflow and blocks them with active barriers', () => {
    const barrier = createProtectiveBarrier({ id: 'b1', x: 160, y: 200, width: 80, height: 18, angle: Math.PI / 2, active: true });
    const airflow = new AirflowController({ windX: 60, windY: 0, barriers: [barrier] });
    const spores = new SporeManager({ maxContamination: 15 }, airflow);
    spores.spawnSpore(140, 200, 60, 0);
    for (let i = 0; i < 15; i++) spores.update(0.05, TIDE_STATES.EBB, []);
    assert(spores.spores.length === 0, 'active barrier should intercept drifting spore');
  });

  it('contaminates unsealed trays far more than sealed trays', () => {
    const airflow = new AirflowController({ windX: 40, windY: 0 });
    const spores = new SporeManager({ maxContamination: 10 }, airflow);
    const unsealedTray = { id: 't1', x: 200, y: 200, hitRadius: 32, sealed: false, contamination: 0 };
    const sealedTray = { id: 't2', x: 200, y: 300, hitRadius: 32, sealed: true, contamination: 0 };

    spores.spawnSpore(200, 200, 0, 0);
    spores.spawnSpore(200, 300, 0, 0);
    spores.update(0.05, TIDE_STATES.EBB, [unsealedTray, sealedTray]);

    assert(unsealedTray.contamination > 2.0, 'unsealed tray should accumulate contamination');
    assert(sealedTray.contamination < 0.5, 'sealed tray should resist contamination');
  });

  it('deflects wind direction when airflow regulator is activated', () => {
    const reg = createAirflowRegulator({ id: 'a1', x: 200, y: 200, mode: 'OFF', strength: 100, radius: 150 });
    const airflow = new AirflowController({ windX: 20, windY: 0, regulators: [reg] });
    const before = airflow.getWindAt(220, 200, TIDE_STATES.EBB);
    reg.onActivate(); // UP
    const after = airflow.getWindAt(220, 200, TIDE_STATES.EBB);
    assert(after.vy < before.vy - 40, 'UP airflow regulator should push wind upward');
  });
});
