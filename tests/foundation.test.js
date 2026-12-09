const { describe, assert, assertEqual } = window.__TEST_HARNESS__;
import { GAME_TITLE, PALETTE, PRESSURE_STATES, TIDE_STATES } from '../js/constants.js';

describe('Foundation Constants', (it) => {
  it('defines game title and botanical palette', () => {
    assertEqual(GAME_TITLE, 'BOTANICAL COLLIMATOR');
    assertEqual(PALETTE.deepForest, '#102D27');
    assertEqual(PALETTE.brass, '#C69B52');
    assertEqual(PALETTE.sterilizedGreen, '#8CE2A2');
  });

  it('defines pressure and tide states', () => {
    assert(PRESSURE_STATES.SAFE === 'SAFE');
    assert(PRESSURE_STATES.WARNING === 'WARNING');
    assert(PRESSURE_STATES.CRITICAL === 'CRITICAL');
    assert(TIDE_STATES.EBB === 'EBB');
    assert(TIDE_STATES.FLOOD === 'FLOOD');
  });
});
