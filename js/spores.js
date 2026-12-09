/**
 * Spore-Drift Manager — Spore emitters, wind-driven airborne particles,
 * barrier collisions, and tray contamination detection.
 */

import { PALETTE, TIDE_STATES, WORLD_HEIGHT, WORLD_WIDTH } from './constants.js';

export class SporeManager {
  constructor(config = {}, airflow = null) {
    this.airflow = airflow;
    this.emitters = (config.emitters || []).map((e) => ({
      id: e.id,
      x: e.x,
      y: e.y,
      rate: e.rate ?? 1.8, // spores per second
      spread: e.spread ?? 18,
      accum: 0
    }));
    this.spores = [];
    this.maxSpores = config.maxSpores ?? 90;
    this.maxContamination = config.maxContamination ?? 10;
    this.totalContamination = 0;
  }

  reset(config = {}) {
    this.spores = [];
    this.totalContamination = 0;
    if (config.emitters) {
      this.emitters = config.emitters.map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        rate: e.rate ?? 1.8,
        spread: e.spread ?? 18,
        accum: 0
      }));
    }
  }

  spawnSpore(x, y, vx = 0, vy = 0) {
    if (this.spores.length >= this.maxSpores) {
      this.spores.shift();
    }
    this.spores.push({
      x,
      y,
      vx,
      vy,
      r: 3.5 + (this.spores.length % 3) * 0.8,
      life: 14,
      phase: this.spores.length * 0.6
    });
  }

  update(dt, tideState = TIDE_STATES.EBB, trays = []) {
    if (this.airflow) this.airflow.update(dt);

    // Emit spores deterministically
    for (const em of this.emitters) {
      em.accum += dt * em.rate;
      while (em.accum >= 1) {
        em.accum -= 1;
        const offset = Math.sin(this.spores.length * 1.7) * em.spread;
        this.spawnSpore(em.x + offset * 0.4, em.y + offset * 0.4);
      }
    }

    // Move spores & check barrier/tray interactions
    for (let i = this.spores.length - 1; i >= 0; i--) {
      const s = this.spores[i];
      const wind = this.airflow
        ? this.airflow.getWindAt(s.x, s.y, tideState)
        : { vx: tideState === TIDE_STATES.EBB ? 22 : -22, vy: 8 };

      s.vx += (wind.vx - s.vx) * Math.min(1, dt * 3.0);
      s.vy += (wind.vy - s.vy) * Math.min(1, dt * 3.0);

      s.x += s.vx * dt;
      s.y += (s.vy + Math.sin(s.life * 2.5 + s.phase) * 8) * dt;
      s.life -= dt;

      if (this.airflow && this.airflow.checkBarrierBlock(s)) {
        this.spores.splice(i, 1);
        continue;
      }

      let absorbed = false;
      for (const tray of trays) {
        const dist = Math.hypot(s.x - tray.x, s.y - tray.y);
        if (dist <= (tray.hitRadius || 32)) {
          if (!tray.sealed) {
            tray.contamination = Math.min(100, (tray.contamination || 0) + 2.4);
            tray.sporeAlertTimer = 0.7;
          } else {
            // Sealed tray blocks contamination (tiny trace only if unshielded and non-completed)
            if (!tray.completed) {
              tray.contamination = Math.min(100, (tray.contamination || 0) + 0.08);
            }
          }
          absorbed = true;
          break;
        }
      }

      if (absorbed || s.life <= 0 || s.x < 10 || s.x > WORLD_WIDTH - 10 || s.y < 10 || s.y > WORLD_HEIGHT - 10) {
        this.spores.splice(i, 1);
      }
    }

    if (trays.length > 0) {
      const sum = trays.reduce((acc, t) => acc + (t.contamination || 0), 0);
      this.totalContamination = sum / trays.length;
    }
  }

  isContaminationExceeded(trays = []) {
    return this.totalContamination > this.maxContamination ||
      trays.some((t) => (t.contamination || 0) > this.maxContamination + 5);
  }

  render(ctx, timeSec) {
    ctx.save();
    for (const em of this.emitters) {
      ctx.fillStyle = 'rgba(242, 155, 69, 0.28)';
      ctx.strokeStyle = PALETTE.warningOrange;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(em.x, em.y, 14 + Math.sin(timeSec * 3) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.warningOrange;
      ctx.font = '700 9px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SPORE VENT', em.x, em.y - 18);
    }

    for (const s of this.spores) {
      ctx.fillStyle = 'rgba(242, 155, 69, 0.85)';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 220, 140, 0.5)';
      ctx.beginPath();
      ctx.arc(s.x - 1, s.y - 1, s.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
