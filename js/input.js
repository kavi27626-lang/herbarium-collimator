/* Unified Input Handler for Mouse, Keyboard, and Touch */

class InputHandler {
  constructor(canvas, engine, callbacks) {
    this.canvas = canvas;
    this.engine = engine;
    this.cb = callbacks; // { onPointerSelect, onRotate, onCycleNode, onRailMove, onPause, onRestart }

    this.bindCanvas();
    this.bindKeyboard();
  }

  bindCanvas() {
    this.canvas.addEventListener("pointerdown", (e) => {
      if (this.engine.state !== "playing" && this.engine.state !== "tutorial") return;
      e.preventDefault();
      const pt = this.engine.toLogical(e.clientX, e.clientY);
      if (this.cb.onPointerSelect) this.cb.onPointerSelect(pt.x, pt.y);
    }, { passive: false });

    // Prevent accidental scroll/zoom during gameplay on mobile
    this.canvas.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
    this.canvas.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
  }

  bindKeyboard() {
    window.addEventListener("keydown", (e) => {
      const state = this.engine.state;
      if (e.key === "Escape") {
        if (state === "playing" || state === "paused" || state === "tutorial") {
          e.preventDefault();
          if (this.cb.onPause) this.cb.onPause();
        }
        return;
      }

      if (state !== "playing" && state !== "tutorial") return;

      switch (e.key) {
        case " ":
        case "Enter":
          e.preventDefault();
          if (this.cb.onRotate) this.cb.onRotate(1);
          break;
        case "ArrowLeft":
        case "a":
        case "A":
          e.preventDefault();
          if (this.cb.onCycleNode) this.cb.onCycleNode(-1);
          break;
        case "ArrowRight":
        case "d":
        case "D":
          e.preventDefault();
          if (this.cb.onCycleNode) this.cb.onCycleNode(1);
          break;
        case "ArrowUp":
        case "w":
        case "W":
          e.preventDefault();
          if (this.cb.onRailMove) this.cb.onRailMove(-1);
          else if (this.cb.onRotate) this.cb.onRotate(-1);
          break;
        case "ArrowDown":
        case "s":
        case "S":
          e.preventDefault();
          if (this.cb.onRailMove) this.cb.onRailMove(1);
          else if (this.cb.onRotate) this.cb.onRotate(1);
          break;
        case "q":
        case "Q":
          e.preventDefault();
          if (this.cb.onRotate) this.cb.onRotate(-1);
          break;
        case "e":
        case "E":
          e.preventDefault();
          if (this.cb.onRotate) this.cb.onRotate(1);
          break;
        case "r":
        case "R":
          e.preventDefault();
          if (this.cb.onRestart) this.cb.onRestart();
          break;
      }
    });
  }

  bindTouchButtons(elements) {
    const bind = (el, fn) => {
      if (!el) return;
      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (this.engine.state !== "playing" && this.engine.state !== "tutorial") return;
        fn();
      }, { passive: false });
    };

    bind(elements.prev, () => this.cb.onCycleNode && this.cb.onCycleNode(-1));
    bind(elements.next, () => this.cb.onCycleNode && this.cb.onCycleNode(1));
    bind(elements.rotateLeft, () => this.cb.onRotate && this.cb.onRotate(-1));
    bind(elements.rotateRight, () => this.cb.onRotate && this.cb.onRotate(1));
    bind(elements.railMove, () => this.cb.onRailMove && this.cb.onRailMove(1));
  }
}

window.InputHandler = InputHandler;
