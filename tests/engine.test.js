const { describe, assert, assertNear } = window.__TEST_HARNESS__;
import { Engine, ParticleSystem } from '../js/engine.js';

describe('Core 2D Engine', (it) => {
  it('updates and expires particles based on delta time', () => {
    const ps = new ParticleSystem(10);
    ps.spawn({ x: 10, y: 20, vx: 50, vy: -10, life: 1.0 });
    ps.update(0.5);
    assertNear(ps.particles[0].x, 35, 0.01);
    assertNear(ps.particles[0].y, 15, 0.01);
    ps.update(0.6);
    assert(ps.particles.length === 0, 'expired particle should be removed');
  });

  it('converts screen coordinates to world coordinates cleanly', () => {
    const canvas = document.createElement('canvas');
    const engine = new Engine(canvas);
    engine.transform = { scale: 2, offsetX: 100, offsetY: 50, topInset: 0, bottomInset: 0 };
    const world = engine.screenToWorld(300, 250);
    assertNear(world.x, 100, 0.01);
    assertNear(world.y, 100, 0.01);
  });
});
