/**
 * Input Manager — Unified desktop mouse, mobile touch (pointer events),
 * double-activation guard, keyboard shortcuts, and interactive hit-testing.
 */

export class InputManager {
  constructor(canvas, engine, callbacks = {}) {
    this.canvas = canvas;
    this.engine = engine;
    this.callbacks = callbacks;

    this.lastTapTime = 0;
    this.pointerDownPos = null;
    this.hoverWorld = null;
    this.hoveredId = null;

    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);

    this.attach();
  }

  attach() {
    this.canvas.addEventListener('pointerdown', this._onPointerDown, { passive: false });
    this.canvas.addEventListener('pointermove', this._onPointerMove, { passive: true });
    window.addEventListener('pointerup', this._onPointerUp, { passive: true });
    window.addEventListener('keydown', this._onKeyDown);
  }

  detach() {
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('keydown', this._onKeyDown);
  }

  _handlePointerDown(e) {
    if (e.pointerType === 'touch') {
      e.preventDefault();
    }
    this.pointerDownPos = { x: e.clientX, y: e.clientY, time: performance.now() };
  }

  _handlePointerMove(e) {
    if (e.pointerType !== 'mouse') return;
    const world = this.engine.screenToWorld(e.clientX, e.clientY);
    this.hoverWorld = world;
    const hit = this.findHit(world, this.callbacks.getInteractives?.() || []);
    this.hoveredId = hit ? hit.id : null;
    this.canvas.style.cursor = hit ? 'pointer' : 'default';
  }

  _handlePointerUp(e) {
    if (!this.pointerDownPos) return;
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    const dist = Math.hypot(dx, dy);
    this.pointerDownPos = null;

    if (dist > 22) return;

    const now = performance.now();
    if (now - this.lastTapTime < 110) return; // Guard against accidental double activation
    this.lastTapTime = now;

    const world = this.engine.screenToWorld(e.clientX, e.clientY);
    const items = this.callbacks.getInteractives?.() || [];
    const hit = this.findHit(world, items);
    this.callbacks.onInteract?.(hit, world);
  }

  _handleKeyDown(e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

    switch (e.code) {
      case 'Space':
        e.preventDefault();
        this.callbacks.onTogglePause?.();
        break;
      case 'Escape':
        e.preventDefault();
        this.callbacks.onEscape?.();
        break;
      case 'KeyR':
        e.preventDefault();
        this.callbacks.onRestart?.();
        break;
      case 'KeyH':
        e.preventDefault();
        this.callbacks.onHint?.();
        break;
      case 'ArrowRight':
      case 'ArrowDown':
        e.preventDefault();
        this.callbacks.onCycleSelection?.(1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        e.preventDefault();
        this.callbacks.onCycleSelection?.(-1);
        break;
      case 'Enter':
        this.callbacks.onActivateSelected?.();
        break;
      default:
        break;
    }
  }

  /**
   * Finds the closest interactive element within its world hit radius,
   * guaranteeing at least a 44 CSS px equivalent touch target.
   */
  findHit(worldPos, items) {
    if (!worldPos || !items || items.length === 0) return null;
    const scale = Math.max(0.4, this.engine?.transform?.scale || 1);
    const minWorldRadius = 24 / scale; // 48 CSS px diameter minimum touch target

    let best = null;
    let bestDist = Infinity;

    for (const item of items) {
      if (!item || item.interactive === false) continue;
      const r = Math.max(item.hitRadius || 30, minWorldRadius);
      const d = Math.hypot(worldPos.x - item.x, worldPos.y - item.y);
      if (d <= r && d < bestDist) {
        best = item;
        bestDist = d;
      }
    }
    return best;
  }
}
