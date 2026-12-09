/**
 * Airflow Controller — Conservatory wind vectors, interactive airflow regulators,
 * and permanent or temporary protective glass barriers.
 */

import { PALETTE, TIDE_STATES } from './constants.js';

export function createAirflowRegulator(config) {
  const modes = config.modes || ['OFF', 'UP', 'DOWN', 'LEFT', 'RIGHT'];
  return {
    id: config.id,
    kind: 'airflow',
    label: config.label || 'Airflow Louvre',
    x: config.x,
    y: config.y,
    radius: config.radius || 120,
    strength: config.strength ?? 95,
    modes,
    mode: config.mode || modes[0],
    hitRadius: 28,
    interactive: true,
    getStatusText() {
      return `Airflow: ${this.mode}`;
    },
    onActivate() {
      const idx = this.modes.indexOf(this.mode);
      this.mode = this.modes[(idx + 1) % this.modes.length];
    }
  };
}

export function createProtectiveBarrier(config) {
  return {
    id: config.id,
    kind: 'barrier',
    label: config.label || 'Spore Shield',
    x: config.x,
    y: config.y,
    width: config.width || 96,
    height: config.height || 14,
    angle: config.angle || 0,
    active: config.active !== false,
    temporary: Boolean(config.temporary),
    duration: config.duration ?? 8,
    cooldown: config.cooldown ?? 4,
    timer: config.active !== false ? (config.duration ?? 8) : 0,
    cooldownTimer: 0,
    hitRadius: 34,
    interactive: true,
    getStatusText() {
      if (this.cooldownTimer > 0) return `Shield Recharging (${this.cooldownTimer.toFixed(1)}s)`;
      if (this.temporary && this.active) return `Shield: ACTIVE (${this.timer.toFixed(1)}s)`;
      return this.active ? 'Shield: DEPLOYED' : 'Shield: RETRACTED';
    },
    onActivate() {
      if (this.temporary) {
        if (this.cooldownTimer > 0) return false;
        this.active = !this.active;
        if (this.active) this.timer = this.duration;
        return true;
      }
      this.active = !this.active;
      return true;
    }
  };
}

export class AirflowController {
  constructor(config = {}) {
    this.baseWind = { x: config.windX ?? 24, y: config.windY ?? 6 };
    this.tideWindFactor = config.tideWindFactor ?? 0.55;
    this.regulators = config.regulators || [];
    this.barriers = config.barriers || [];
  }

  update(dt) {
    for (const b of this.barriers) {
      if (!b.temporary) continue;
      if (b.active) {
        b.timer -= dt;
        if (b.timer <= 0) {
          b.active = false;
          b.cooldownTimer = b.cooldown;
        }
      } else if (b.cooldownTimer > 0) {
        b.cooldownTimer = Math.max(0, b.cooldownTimer - dt);
      }
    }
  }

  getWindAt(x, y, tideState = TIDE_STATES.EBB) {
    const sign = tideState === TIDE_STATES.EBB ? 1 : -1;
    let vx = this.baseWind.x * (1 + (sign - 1) * this.tideWindFactor);
    let vy = this.baseWind.y;

    for (const reg of this.regulators) {
      if (reg.mode === 'OFF') continue;
      const dist = Math.hypot(x - reg.x, y - reg.y);
      if (dist > reg.radius) continue;
      const falloff = 1 - dist / reg.radius;
      const force = reg.strength * falloff;
      if (reg.mode === 'UP') vy -= force;
      else if (reg.mode === 'DOWN') vy += force;
      else if (reg.mode === 'LEFT') vx -= force;
      else if (reg.mode === 'RIGHT') vx += force;
      else if (reg.mode === 'PURGE') {
        const dx = x - reg.x || 1;
        const dy = y - reg.y || 0;
        const len = Math.hypot(dx, dy) || 1;
        vx += (dx / len) * force * 1.15;
        vy += (dy / len) * force * 1.15;
      }
    }
    return { vx, vy };
  }

  checkBarrierBlock(spore) {
    for (const b of this.barriers) {
      if (!b.active) continue;
      const cos = Math.cos(-b.angle);
      const sin = Math.sin(-b.angle);
      const dx = spore.x - b.x;
      const dy = spore.y - b.y;
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      if (Math.abs(lx) <= b.width / 2 + 5 && Math.abs(ly) <= b.height / 2 + 5) {
        return b;
      }
    }
    return null;
  }

  render(ctx, selectedId) {
    for (const reg of this.regulators) {
      ctx.save();
      ctx.translate(reg.x, reg.y);
      if (selectedId === reg.id) {
        ctx.strokeStyle = PALETTE.glassCyan;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#15342E';
      ctx.strokeStyle = reg.mode === 'OFF' ? '#58706A' : PALETTE.glassCyan;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.warmCream;
      ctx.font = '700 10px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`FAN:${reg.mode}`, 0, 30);
      ctx.restore();
    }

    for (const b of this.barriers) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);

      if (selectedId === b.id) {
        ctx.strokeStyle = PALETTE.glassCyan;
        ctx.lineWidth = 2;
        ctx.strokeRect(-b.width / 2 - 5, -b.height / 2 - 5, b.width + 10, b.height + 10);
      }

      ctx.fillStyle = b.active ? 'rgba(168, 228, 229, 0.35)' : 'rgba(168, 228, 229, 0.08)';
      ctx.strokeStyle = b.active ? PALETTE.glassCyan : (b.cooldownTimer > 0 ? PALETTE.warningOrange : '#5B6F69');
      ctx.lineWidth = 2;
      if (!b.active) ctx.setLineDash([5, 4]);
      ctx.fillRect(-b.width / 2, -b.height / 2, b.width, b.height);
      ctx.strokeRect(-b.width / 2, -b.height / 2, b.width, b.height);
      ctx.setLineDash([]);

      ctx.fillStyle = PALETTE.warmCream;
      ctx.font = '600 9px Consolas, monospace';
      ctx.textAlign = 'center';
      const txt = b.cooldownTimer > 0
        ? `RECHARGE ${b.cooldownTimer.toFixed(0)}s`
        : b.active ? (b.temporary ? `SHIELD ${b.timer.toFixed(0)}s` : 'SHIELD ON') : 'SHIELD OFF';
      ctx.fillText(txt, 0, -b.height / 2 - 6);
      ctx.restore();
    }
  }
}
