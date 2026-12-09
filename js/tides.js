/**
 * Tidal Controller — Deterministic EBB and FLOOD reversal system,
 * countdown timer, pressure-flow bias, and animated water-current visuals.
 */

import { PALETTE, TIDE_STATES, WORLD_HEIGHT, WORLD_WIDTH } from './constants.js';

export class TidalController {
  constructor(config = {}) {
    this.ebbDuration = config.ebbDuration ?? 14;
    this.floodDuration = config.floodDuration ?? 14;
    this.state = config.initialState || TIDE_STATES.EBB;
    this.timer = this.state === TIDE_STATES.EBB ? this.ebbDuration : this.floodDuration;
    this.transitionAlpha = 0;
    this.surgeStrength = config.surgeStrength ?? 8;
    this.reversalsCount = 0;
    this.onReversal = config.onReversal || null;
  }

  reset(config = {}) {
    this.ebbDuration = config.ebbDuration ?? this.ebbDuration;
    this.floodDuration = config.floodDuration ?? this.floodDuration;
    this.state = config.initialState || TIDE_STATES.EBB;
    this.timer = this.state === TIDE_STATES.EBB ? this.ebbDuration : this.floodDuration;
    this.transitionAlpha = 0;
    this.reversalsCount = 0;
  }

  getDirectionSign() {
    return this.state === TIDE_STATES.EBB ? 1 : -1;
  }

  getTimeRemaining() {
    return Math.max(0, this.timer);
  }

  update(dt) {
    if (this.transitionAlpha > 0) {
      this.transitionAlpha = Math.max(0, this.transitionAlpha - dt * 1.4);
    }

    this.timer -= dt;
    while (this.timer <= 0) {
      this.state = this.state === TIDE_STATES.EBB ? TIDE_STATES.FLOOD : TIDE_STATES.EBB;
      const nextDur = this.state === TIDE_STATES.EBB ? this.ebbDuration : this.floodDuration;
      this.timer += nextDur;
      this.transitionAlpha = 1.0;
      this.reversalsCount++;
      this.onReversal?.(this.state, this.reversalsCount);
    }
  }

  getSourceSurge(chamber, tideState) {
    if (!chamber || chamber.role !== 'source') return 0;
    return tideState === TIDE_STATES.EBB ? -this.surgeStrength * 0.25 : this.surgeStrength * 0.65;
  }

  getPipeHeadBias(pipe, tideState) {
    if (pipe.tidalMode === 'ebb-favored') {
      return tideState === TIDE_STATES.EBB ? this.surgeStrength : -this.surgeStrength * 1.1;
    }
    if (pipe.tidalMode === 'flood-favored') {
      return tideState === TIDE_STATES.FLOOD ? this.surgeStrength : -this.surgeStrength * 1.1;
    }
    return 0;
  }

  render(ctx, timeSec) {
    const dir = this.getDirectionSign();
    const isEbb = this.state === TIDE_STATES.EBB;
    const baseColor = isEbb ? PALETTE.glassCyan : PALETTE.warningOrange;

    ctx.save();
    // Subtle animated tidal water channels at top and bottom of chamber floor
    const bandYs = [52, WORLD_HEIGHT - 44];
    for (const y of bandYs) {
      ctx.strokeStyle = isEbb ? 'rgba(168, 228, 229, 0.22)' : 'rgba(242, 155, 69, 0.24)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 32; x <= WORLD_WIDTH - 32; x += 16) {
        const wave = Math.sin(x * 0.035 - timeSec * 3.2 * dir) * 4;
        if (x === 32) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();

      // Directional current chevrons
      ctx.fillStyle = baseColor;
      ctx.globalAlpha = 0.55;
      for (let i = 0; i < 5; i++) {
        const offset = ((timeSec * 65 * dir + i * 120) % (WORLD_WIDTH - 96) + (WORLD_WIDTH - 96)) % (WORLD_WIDTH - 96);
        const cx = 48 + offset;
        ctx.beginPath();
        ctx.moveTo(cx + dir * 8, y);
        ctx.lineTo(cx - dir * 5, y - 5);
        ctx.lineTo(cx - dir * 5, y + 5);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Reversal transition flash banner on canvas
    if (this.transitionAlpha > 0.02) {
      ctx.globalAlpha = this.transitionAlpha * 0.85;
      ctx.fillStyle = 'rgba(16, 45, 39, 0.9)';
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(WORLD_WIDTH / 2 - 140, 68, 280, 32, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = baseColor;
      ctx.font = '700 13px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`TIDAL REVERSAL → ${this.state} CURRENT`, WORLD_WIDTH / 2, 88);
    }

    ctx.restore();
  }
}
