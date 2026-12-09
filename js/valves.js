/**
 * Interactive Valve, Regulator, Relief, and Bypass Mechanisms.
 */

import { PALETTE } from './constants.js';

export function createMechanism(config) {
  const base = {
    id: config.id,
    kind: config.kind, // 'directional' | 'isolation' | 'bypass' | 'relief' | 'regulator'
    label: config.label || config.id,
    x: config.x,
    y: config.y,
    hitRadius: config.hitRadius || 28,
    interactive: config.interactive !== false,
    chamberId: config.chamberId || null,
    angle: 0,
    targetAngle: 0,
    pulseTimer: 0
  };

  if (config.kind === 'directional') {
    const modes = config.modes || ['A', 'B'];
    const mode = config.mode || modes[0];
    return {
      ...base,
      modes,
      mode,
      open: mode !== 'CLOSED',
      getStatusText: () => `Route: ${base._ref ? base._ref.mode : mode}`,
      onActivate() {
        const idx = this.modes.indexOf(this.mode);
        this.mode = this.modes[(idx + 1) % this.modes.length];
        this.open = this.mode !== 'CLOSED';
        this.targetAngle += Math.PI / 2;
      }
    };
  }

  if (config.kind === 'isolation' || config.kind === 'bypass') {
    return {
      ...base,
      open: config.open !== false,
      getStatusText() {
        if (this.kind === 'bypass') return this.open ? 'Bypass: ACTIVE' : 'Bypass: OFF';
        return this.open ? 'Valve: OPEN' : 'Valve: CLOSED';
      },
      onActivate() {
        this.open = !this.open;
        this.targetAngle = this.open ? 0 : Math.PI / 2;
      }
    };
  }

  if (config.kind === 'regulator') {
    const steps = config.steps || [40, 65, 85];
    const stepIndex = Math.max(0, steps.indexOf(config.value ?? steps[1] ?? steps[0]));
    return {
      ...base,
      steps,
      stepIndex,
      value: steps[stepIndex],
      getStatusText() {
        return `Target: ${this.value} kPa`;
      },
      onActivate() {
        this.stepIndex = (this.stepIndex + 1) % this.steps.length;
        this.value = this.steps[this.stepIndex];
        this.targetAngle = (this.stepIndex / Math.max(1, this.steps.length - 1)) * Math.PI * 1.2 - Math.PI * 0.6;
      }
    };
  }

  if (config.kind === 'relief') {
    return {
      ...base,
      ventAmount: config.ventAmount || 26,
      charges: config.charges ?? Infinity,
      maxCharges: config.charges ?? Infinity,
      ventTriggered: false,
      getStatusText() {
        return Number.isFinite(this.charges)
          ? `Vent (-${this.ventAmount} kPa) • ${this.charges}/${this.maxCharges} left`
          : `Emergency Vent (-${this.ventAmount} kPa)`;
      },
      onActivate() {
        if (this.charges <= 0) return false;
        if (Number.isFinite(this.charges)) this.charges--;
        this.ventTriggered = true;
        this.pulseTimer = 0.5;
        return true;
      }
    };
  }

  return base;
}

export function renderMechanism(ctx, mech, isSelected, dt = 0.016) {
  mech.angle += (mech.targetAngle - mech.angle) * Math.min(1, dt * 12);
  if (mech.pulseTimer > 0) mech.pulseTimer = Math.max(0, mech.pulseTimer - dt);

  ctx.save();
  ctx.translate(mech.x, mech.y);

  if (isSelected) {
    ctx.strokeStyle = PALETTE.glassCyan;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Brass housing base
  ctx.fillStyle = '#183630';
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (mech.kind === 'directional' || mech.kind === 'isolation' || mech.kind === 'bypass') {
    const active = mech.open;
    const color = mech.kind === 'bypass'
      ? (active ? PALETTE.glassCyan : '#6C7D78')
      : (active ? PALETTE.sterilizedGreen : PALETTE.dangerRed);

    ctx.save();
    ctx.rotate(mech.angle);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(12, 0);
    if (mech.kind === 'directional') {
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 10);
    }
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = PALETTE.warmCream;
    ctx.font = '700 10px Consolas, monospace';
    ctx.textAlign = 'center';
    const badge = mech.kind === 'directional' ? mech.mode : (active ? 'ON' : 'OFF');
    ctx.fillText(badge, 0, 32);
  } else if (mech.kind === 'regulator') {
    ctx.save();
    ctx.rotate(mech.angle);
    ctx.strokeStyle = PALETTE.brassLight;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -14);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = PALETTE.brassLight;
    ctx.font = '700 11px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${mech.value}`, 0, 32);
  } else if (mech.kind === 'relief') {
    const empty = mech.charges <= 0;
    ctx.fillStyle = empty ? '#555E5C' : (mech.pulseTimer > 0 ? PALETTE.glassCyan : PALETTE.warningOrange);
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.warmCream;
    ctx.font = '700 10px Consolas, monospace';
    ctx.textAlign = 'center';
    const label = Number.isFinite(mech.charges) ? `VENT ${mech.charges}` : 'VENT';
    ctx.fillText(label, 0, 32);
  }

  ctx.restore();
}
