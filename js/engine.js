/**
 * Core 2D Canvas Engine — rAF loop, delta-time clamping, DPR viewport scaling,
 * virtual world coordinate transform, particle pool, and tween helpers.
 */

import { PALETTE, WORLD_HEIGHT, WORLD_WIDTH } from './constants.js';

export class ParticleSystem {
  constructor(maxParticles = 240) {
    this.maxParticles = maxParticles;
    this.particles = [];
  }

  spawn(opts) {
    if (this.particles.length >= this.maxParticles) {
      this.particles.shift();
    }
    this.particles.push({
      x: opts.x || 0,
      y: opts.y || 0,
      vx: opts.vx || 0,
      vy: opts.vy || 0,
      life: opts.life ?? 1.0,
      maxLife: opts.life ?? 1.0,
      size: opts.size ?? 3,
      color: opts.color || PALETTE.glassCyan,
      alpha: opts.alpha ?? 0.85,
      grow: opts.grow ?? 0
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.size = Math.max(0.5, p.size + p.grow * dt);
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  render(ctx) {
    for (const p of this.particles) {
      const ratio = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = p.alpha * ratio;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  clear() {
    this.particles.length = 0;
  }
}

export class Engine {
  constructor(canvas, { onUpdate, onRender } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onUpdate = onUpdate;
    this.onRender = onRender;

    this.running = false;
    this.rafId = null;
    this.lastTime = 0;
    this.elapsedTime = 0;

    this.viewport = { width: window.innerWidth, height: window.innerHeight, dpr: 1 };
    this.transform = { scale: 1, offsetX: 0, offsetY: 0, topInset: 0, bottomInset: 0 };

    this.particles = new ParticleSystem(260);
    this.backdrop = this._createBackdrop();

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  _createBackdrop() {
    const pollen = Array.from({ length: 34 }, (_, i) => ({
      x: ((i * 97) % 1000) / 1000,
      y: ((i * 193) % 1000) / 1000,
      r: 1.4 + (i % 4) * 0.85,
      speedY: 0.012 + (i % 5) * 0.004,
      phase: i * 0.7,
      cyan: i % 3 === 0
    }));
    const fronds = Array.from({ length: 8 }, (_, i) => ({
      side: i % 2 === 0 ? 0 : 1,
      yRatio: 0.14 + (i % 4) * 0.22,
      length: 70 + (i % 3) * 28,
      phase: i * 0.9
    }));
    return { pollen, fronds };
  }

  setHudInsets(topInset, bottomInset) {
    this.transform.topInset = topInset;
    this.transform.bottomInset = bottomInset;
    this._computeWorldTransform();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.viewport = { width, height, dpr };
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    this._computeWorldTransform();
  }

  _computeWorldTransform() {
    const { width, height } = this.viewport;
    const topPad = this.transform.topInset;
    const bottomPad = this.transform.bottomInset;
    const availW = Math.max(200, width - 16);
    const availH = Math.max(220, height - topPad - bottomPad - 12);

    const scale = Math.min(availW / WORLD_WIDTH, availH / WORLD_HEIGHT);
    const offsetX = (width - WORLD_WIDTH * scale) / 2;
    const offsetY = topPad + (availH - WORLD_HEIGHT * scale) / 2 + 6;

    this.transform.scale = scale;
    this.transform.offsetX = offsetX;
    this.transform.offsetY = offsetY;
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - this.transform.offsetX) / this.transform.scale,
      y: (sy - this.transform.offsetY) / this.transform.scale
    };
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      this.elapsedTime += dt;

      this.particles.update(dt);
      this.onUpdate?.(dt, this.elapsedTime);
      this._renderFrame(this.elapsedTime);

      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _renderFrame(timeSec) {
    const ctx = this.ctx;
    if (!ctx) return;
    const { width, height } = this.viewport;

    this._renderBackdrop(ctx, width, height, timeSec);

    ctx.save();
    ctx.translate(this.transform.offsetX, this.transform.offsetY);
    ctx.scale(this.transform.scale, this.transform.scale);
    this.onRender?.(ctx, timeSec, this.particles);
    this.particles.render(ctx);
    ctx.restore();
  }

  _renderBackdrop(ctx, w, h, timeSec) {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.22, 20, w * 0.5, h * 0.52, Math.max(w, h) * 0.85);
    grad.addColorStop(0, '#1D4940');
    grad.addColorStop(0.52, PALETTE.deepForest);
    grad.addColorStop(1, PALETTE.deepBackground);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.strokeStyle = 'rgba(168, 228, 229, 0.08)';
    ctx.lineWidth = 1.5;
    const cols = Math.max(4, Math.floor(w / 140));
    for (let i = 1; i < cols; i++) {
      const x = (w / cols) * i;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(198, 155, 82, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.95, Math.min(w, h) * 0.72, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    for (const f of this.backdrop.fronds) {
      const sway = Math.sin(timeSec * 0.9 + f.phase) * 0.14;
      const baseX = f.side === 0 ? -6 : w + 6;
      const baseY = h * f.yRatio;
      const dir = f.side === 0 ? 1 : -1;
      ctx.save();
      ctx.translate(baseX, baseY);
      ctx.rotate(sway);
      ctx.fillStyle = 'rgba(57, 123, 88, 0.25)';
      ctx.strokeStyle = 'rgba(167, 198, 161, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dir * f.length * 0.55, -24, dir * f.length, -4);
      ctx.quadraticCurveTo(dir * f.length * 0.55, 22, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.backdrop.pollen) {
      const px = ((p.x + Math.sin(timeSec * 0.4 + p.phase) * 0.025 + 1) % 1) * w;
      const py = (((p.y - timeSec * p.speedY) % 1) + 1) % 1 * h;
      ctx.fillStyle = p.cyan ? 'rgba(168, 228, 229, 0.34)' : 'rgba(140, 226, 162, 0.3)';
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
