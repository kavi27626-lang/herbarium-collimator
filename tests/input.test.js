const { describe, assert, assertEqual } = window.__TEST_HARNESS__;
import { InputManager } from '../js/input.js';

describe('Input and Interaction', (it) => {
  it('hits interactive items within guaranteed minimum touch radius', () => {
    const canvas = document.createElement('canvas');
    const mockEngine = {
      transform: { scale: 0.5, offsetX: 0, offsetY: 0 },
      screenToWorld: (x, y) => ({ x, y })
    };
    const input = new InputManager(canvas, mockEngine);
    const items = [
      { id: 'v1', x: 100, y: 100, hitRadius: 18 },
      { id: 'v2', x: 300, y: 100, hitRadius: 28 }
    ];
    // At scale 0.5, minWorldRadius = 24 / 0.5 = 48
    const hit = input.findHit({ x: 135, y: 100 }, items);
    assert(hit !== null, 'should match within mobile-scaled touch radius');
    assertEqual(hit.id, 'v1');
    input.detach();
  });

  it('returns null when pointer misses all items', () => {
    const canvas = document.createElement('canvas');
    const mockEngine = {
      transform: { scale: 1, offsetX: 0, offsetY: 0 },
      screenToWorld: (x, y) => ({ x, y })
    };
    const input = new InputManager(canvas, mockEngine);
    const hit = input.findHit({ x: 500, y: 500 }, [{ id: 'v1', x: 100, y: 100, hitRadius: 28 }]);
    assertEqual(hit, null);
    input.detach();
  });
});
