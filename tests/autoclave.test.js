const { describe, assert, assertEqual } = window.__TEST_HARNESS__;
import { AutoclaveNetwork } from '../js/autoclave.js';
import { createMechanism } from '../js/valves.js';
import { TIDE_STATES } from '../js/constants.js';

describe('Autoclave Network & Valves', (it) => {
  it('propagates connectivity only through open valves', () => {
    const v1 = createMechanism({ id: 'v1', kind: 'isolation', x: 200, y: 200, open: false });
    const net = new AutoclaveNetwork({
      chambers: [
        { id: 'src', role: 'source', x: 100, y: 200 },
        { id: 'c1', role: 'sterilization', x: 300, y: 200 }
      ],
      valves: [v1],
      pipes: [
        { id: 'p1', from: 'src', to: 'c1', valveId: 'v1' }
      ]
    });

    net.recomputeConnectivity(TIDE_STATES.EBB);
    assertEqual(net.chambers.get('c1').connectedToSource, false);

    v1.onActivate();
    net.recomputeConnectivity(TIDE_STATES.EBB);
    assertEqual(net.chambers.get('c1').connectedToSource, true);
  });

  it('switches branches cleanly with directional valves', () => {
    const dir = createMechanism({ id: 'd1', kind: 'directional', modes: ['A', 'B'], mode: 'A', x: 150, y: 150 });
    const net = new AutoclaveNetwork({
      chambers: [
        { id: 'src', role: 'source', x: 100, y: 100 },
        { id: 'cA', role: 'sterilization', x: 200, y: 100 },
        { id: 'cB', role: 'sterilization', x: 200, y: 250 }
      ],
      valves: [dir],
      pipes: [
        { id: 'pA', from: 'src', to: 'cA', valveId: 'd1', requiredMode: 'A' },
        { id: 'pB', from: 'src', to: 'cB', valveId: 'd1', requiredMode: 'B' }
      ]
    });

    net.recomputeConnectivity();
    assert(net.chambers.get('cA').connectedToSource === true);
    assert(net.chambers.get('cB').connectedToSource === false);

    dir.onActivate();
    net.recomputeConnectivity();
    assert(net.chambers.get('cA').connectedToSource === false);
    assert(net.chambers.get('cB').connectedToSource === true);
  });
});
