const { describe, assert, assertEqual } = window.__TEST_HARNESS__;
import { TidalController } from '../js/tides.js';
import { TIDE_STATES } from '../js/constants.js';

describe('Ebb and Flood Tidal System', (it) => {
  it('starts in EBB with positive direction and reverses to FLOOD at interval', () => {
    const tide = new TidalController({ ebbDuration: 10, floodDuration: 8, initialState: TIDE_STATES.EBB });
    assertEqual(tide.state, TIDE_STATES.EBB);
    assertEqual(tide.getDirectionSign(), 1);

    tide.update(6);
    assertEqual(tide.state, TIDE_STATES.EBB);
    assert(tide.getTimeRemaining() <= 4.01 && tide.getTimeRemaining() >= 3.99);

    tide.update(4.1);
    assertEqual(tide.state, TIDE_STATES.FLOOD);
    assertEqual(tide.getDirectionSign(), -1);
    assertEqual(tide.reversalsCount, 1);

    tide.update(8.0);
    assertEqual(tide.state, TIDE_STATES.EBB);
    assertEqual(tide.reversalsCount, 2);
  });

  it('modifies pipe head bias differently between EBB and FLOOD', () => {
    const tide = new TidalController({ surgeStrength: 10 });
    const ebbPipe = { tidalMode: 'ebb-favored' };
    const floodPipe = { tidalMode: 'flood-favored' };
    assert(tide.getPipeHeadBias(ebbPipe, TIDE_STATES.EBB) > 0);
    assert(tide.getPipeHeadBias(ebbPipe, TIDE_STATES.FLOOD) < 0);
    assert(tide.getPipeHeadBias(floodPipe, TIDE_STATES.FLOOD) > 0);
  });
});
