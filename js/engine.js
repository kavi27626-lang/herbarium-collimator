/* Core HTML5 Canvas Game Engine for Herbarium Collimator */

const LOGICAL_WIDTH = 960;
const LOGICAL_HEIGHT = 540;

class GameEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.logicalWidth = LOGICAL_WIDTH;
    this.logicalHeight = LOGICAL_HEIGHT;
    this.scale = 1;
    this.dpr = 1;

    this.state = "welcome"; // welcome | levelSelect | playing | paused | complete | victory | tutorial
    this.lastTime = 0;
    this.elapsed = 0;
    this.rafId = null;

    this.onUpdate = null;
    this.onRender = null;

    this.resize();
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("orientationchange", () => setTimeout(() => this.resize(), 120));
    if (typeof ResizeObserver !== "undefined" && this.canvas.parentElement) {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(this.canvas.parentElement);
    }
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const padX = 16;
    const padY = 16;
    const availW = Math.max(240, parent.clientWidth - padX);
    const availH = Math.max(180, parent.clientHeight - padY);

    const aspect = this.logicalWidth / this.logicalHeight;
    let cssW = availW;
    let cssH = cssW / aspect;
    if (cssH > availH) {
      cssH = availH;
      cssW = cssH * aspect;
    }

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.style.width = `${Math.floor(cssW)}px`;
    this.canvas.style.height = `${Math.floor(cssH)}px`;
    this.canvas.width = Math.floor(cssW * this.dpr);
    this.canvas.height = Math.floor(cssH * this.dpr);
    this.scale = cssW / this.logicalWidth;
  }

  toLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * this.logicalWidth,
      y: ((clientY - rect.top) / rect.height) * this.logicalHeight,
    };
  }

  start() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.elapsed += dt;

      if (this.onUpdate) this.onUpdate(dt, this.elapsed);

      this.ctx.save();
      this.ctx.setTransform(this.scale * this.dpr, 0, 0, this.scale * this.dpr, 0, 0);
      this.ctx.clearRect(0, 0, this.logicalWidth, this.logicalHeight);
      if (this.onRender) this.onRender(this.ctx, this.elapsed);
      this.ctx.restore();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}

window.GameEngine = GameEngine;
window.LOGICAL_WIDTH = LOGICAL_WIDTH;
window.LOGICAL_HEIGHT = LOGICAL_HEIGHT;
