/**
 * Pressure Simulation Engine — Dynamic pipe distribution, regulator control,
 * safe/warning/critical safety bands, emergency venting, and pressure gauges.
 */

import { PALETTE, PRESSURE_STATES, TIDE_STATES } from './constants.js';

export class PressureSystem {
  constructor(network, particles = null) {
    this.network = network;
    this.particles = particles;
    this.totalSamples = 0;
    this.safeSamples = 0;
    this.criticalFailureChamber = null;
  }

  resetMetrics() {
    this.totalSamples = 0;
    this.safeSamples = 0;
    this.criticalFailureChamber = null;
  }

  getStabilityRatio() {
    if (this.totalSamples === 0) return 1;
    return this.safeSamples / this.totalSamples;
  }

  step(dt, tideState = TIDE_STATES.EBB, tideController = null) {
    this.network.recomputeConnectivity(tideState);

    const chambers = this.network.chambers;
    const regulators = [...this.network.valvesById.values()].filter((v) => v.kind === 'regulator');
    const reliefs = [...this.network.valvesById.values()].filter((v) => v.kind === 'relief');

    // 1. Update source boilers toward regulator or base pressure
    for (const ch of chambers.values()) {
      if (ch.role === 'source') {
        let target = ch.basePressure;
        if (ch.regulatorId) {
          const reg = regulators.find((r) => r.id === ch.regulatorId);
          if (reg) target = reg.value;
        }
        if (tideController && typeof tideController.getSourceSurge === 'function') {
          target += tideController.getSourceSurge(ch, tideState);
        }
        ch.pressure += (target - ch.pressure) * Math.min(1, dt * 3.5);
      }
    }

    // 2. Process emergency relief valves triggered by player
    for (const rel of reliefs) {
      if (rel.ventTriggered) {
        rel.ventTriggered = false;
        const targetChamber = chambers.get(rel.chamberId);
        if (targetChamber) {
          targetChamber.pressure = Math.max(0, targetChamber.pressure - rel.ventAmount);
          targetChamber.criticalTimer = Math.max(0, targetChamber.criticalTimer - 2.0);
          this._emitSteam(targetChamber.x, targetChamber.y - 20, 14);
        }
      }
    }

    // 3. Compute pressure flow across open pipes
    const deltas = new Map();
    for (const id of chambers.keys()) deltas.set(id, 0);

    for (const pipe of this.network.pipes) {
      if (!this.network.isPipeOpen(pipe) || pipe.effectiveConductance <= 0.001) {
        pipe.flowRate = 0;
        continue;
      }
      const a = chambers.get(pipe.from);
      const b = chambers.get(pipe.to);
      if (!a || !b) continue;

      let tidalBias = 0;
      if (tideController && typeof tideController.getPipeHeadBias === 'function') {
        tidalBias = tideController.getPipeHeadBias(pipe, tideState);
      }

      const diff = (a.pressure + tidalBias) - b.pressure;
      const flow = diff * pipe.effectiveConductance * 2.2;
      pipe.flowRate = flow;

      if (a.role !== 'source') {
        deltas.set(a.id, deltas.get(a.id) - flow * 0.55);
      }
      if (b.role !== 'source') {
        deltas.set(b.id, deltas.get(b.id) + flow);
      }
    }

    // 4. Apply deltas, regulator clamps on control chambers, and ambient bleed
    for (const ch of chambers.values()) {
      if (ch.role === 'source') {
        ch.status = this._evaluateStatus(ch);
        continue;
      }

      ch.pressure += deltas.get(ch.id) * dt;

      // Regulator attached to non-source chamber acts as pressure governor
      if (ch.regulatorId) {
        const reg = regulators.find((r) => r.id === ch.regulatorId);
        if (reg && ch.connectedToSource) {
          ch.pressure += (reg.value - ch.pressure) * Math.min(1, dt * 0.9);
        }
      }

      // Natural drain/bleed toward atmospheric baseline when disconnected or settling
      const bleedRate = ch.connectedToSource ? ch.ambientDrain * 0.35 : ch.ambientDrain * 2.6;
      ch.pressure = Math.max(5, ch.pressure - bleedRate * dt);
      ch.pressure = Math.min(130, ch.pressure);

      ch.status = this._evaluateStatus(ch);

      if (ch.status === PRESSURE_STATES.CRITICAL) {
        ch.criticalTimer += dt;
        if (Math.random() < 0.35) {
          this._emitSteam(ch.x, ch.y - ch.radius, 1, PALETTE.dangerRed);
        }
        if (ch.criticalTimer >= ch.criticalTolerance && !this.criticalFailureChamber) {
          this.criticalFailureChamber = ch;
        }
      } else {
        ch.criticalTimer = Math.max(0, ch.criticalTimer - dt * 1.5);
      }

      if (ch.role === 'sterilization') {
        this.totalSamples++;
        if (ch.status === PRESSURE_STATES.SAFE || ch.status === PRESSURE_STATES.LOW) {
          this.safeSamples++;
        }
      }
    }
  }

  _evaluateStatus(ch) {
    if (ch.pressure >= ch.criticalLimit) return PRESSURE_STATES.CRITICAL;
    if (ch.pressure > ch.maxSafe) return PRESSURE_STATES.WARNING;
    if (ch.pressure >= ch.minSafe) return PRESSURE_STATES.SAFE;
    return PRESSURE_STATES.LOW;
  }

  _emitSteam(x, y, count = 8, color = PALETTE.glassCyan) {
    if (!this.particles) return;
    for (let i = 0; i < count; i++) {
      this.particles.spawn({
        x: x + (Math.random() - 0.5) * 24,
        y,
        vx: (Math.random() - 0.5) * 32,
        vy: -28 - Math.random() * 34,
        life: 0.55 + Math.random() * 0.4,
        size: 3 + Math.random() * 4,
        grow: 4,
        color,
        alpha: 0.72
      });
    }
  }

  renderGauges(ctx) {
    for (const ch of this.network.chambers.values()) {
      if (ch.role === 'source') continue;

      const gx = ch.x;
      const gy = ch.y;
      const r = ch.radius + 7;
      const startAngle = Math.PI * 0.78;
      const span = Math.PI * 1.44;

      // Safe band arc
      const minRatio = Math.min(1, ch.minSafe / 120);
      const maxRatio = Math.min(1, ch.maxSafe / 120);
      const critRatio = Math.min(1, ch.criticalLimit / 120);

      ctx.save();
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';

      // Background track
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.beginPath();
      ctx.arc(gx, gy, r, startAngle, startAngle + span);
      ctx.stroke();

      // Safe zone arc
      ctx.strokeStyle = 'rgba(140, 226, 162, 0.55)';
      ctx.beginPath();
      ctx.arc(gx, gy, r, startAngle + span * minRatio, startAngle + span * maxRatio);
      ctx.stroke();

      // Critical zone arc
      ctx.strokeStyle = 'rgba(217, 76, 76, 0.65)';
      ctx.beginPath();
      ctx.arc(gx, gy, r, startAngle + span * critRatio, startAngle + span);
      ctx.stroke();

      // Live needle marker
      const pRatio = Math.max(0, Math.min(1, ch.pressure / 120));
      const ang = startAngle + span * pRatio;
      const nx = gx + Math.cos(ang) * r;
      const ny = gy + Math.sin(ang) * r;

      ctx.fillStyle = PALETTE.warmCream;
      ctx.beginPath();
      ctx.arc(nx, ny, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Critical countdown bar if over-pressurized
      if (ch.criticalTimer > 0.05) {
        const pct = Math.min(1, ch.criticalTimer / ch.criticalTolerance);
        ctx.fillStyle = PALETTE.dangerRed;
        ctx.fillRect(gx - 26, gy + ch.radius + 10, 52 * pct, 5);
        ctx.strokeStyle = PALETTE.warmCream;
        ctx.lineWidth = 1;
        ctx.strokeRect(gx - 26, gy + ch.radius + 10, 52, 5);
      }

      ctx.restore();
    }
  }
}
