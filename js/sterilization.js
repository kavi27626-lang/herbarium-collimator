/**
 * Pressed-Flora Tray & Sterilization Manager — Sealing/unsealing trays,
 * safe-band sterilization timers, progress rings, and botanical specimen visuals.
 */

import { PALETTE, PRESSURE_STATES } from './constants.js';

export function createTray(config) {
  return {
    id: config.id,
    kind: 'tray',
    label: config.label || 'Specimen Tray',
    specimen: config.specimen || 'Ginkgo Biloba',
    chamberId: config.chamberId,
    x: config.x,
    y: config.y,
    hitRadius: config.hitRadius || 32,
    interactive: true,
    sealed: config.sealed !== false,
    sealLocked: Boolean(config.sealLocked),
    minPressure: config.minPressure ?? 45,
    maxPressure: config.maxPressure ?? 85,
    requiredDuration: config.requiredDuration ?? 6.0,
    elapsedSterilization: 0,
    contamination: config.contamination ?? 0,
    maxContamination: config.maxContamination ?? 15,
    sterilizing: false,
    completed: false,
    sporeAlertTimer: 0,
    feedbackMsg: '',
    feedbackTimer: 0,
    getProgress() {
      return Math.min(1, this.elapsedSterilization / this.requiredDuration);
    },
    getStatusText() {
      if (this.completed) return `STERILIZED • ${this.specimen}`;
      const pct = Math.round(this.getProgress() * 100);
      const sealStr = this.sealed ? 'SEALED' : 'UNSEALED';
      return `${sealStr} • ${pct}% • ${this.minPressure}-${this.maxPressure} kPa • Contam ${this.contamination.toFixed(1)}%`;
    },
    onActivate() {
      if (this.completed) {
        this.feedbackMsg = 'Specimen already sterilized!';
        this.feedbackTimer = 1.8;
        return false;
      }
      if (this.sealLocked) {
        this.feedbackMsg = 'Seal locked by chamber interlock';
        this.feedbackTimer = 1.8;
        return false;
      }
      this.sealed = !this.sealed;
      this.feedbackMsg = this.sealed ? 'Tray Sealed' : 'Tray Unsealed';
      this.feedbackTimer = 1.4;
      return true;
    }
  };
}

export class SterilizationManager {
  constructor(trays = [], network = null, particles = null) {
    this.trays = trays;
    this.network = network;
    this.particles = particles;
  }

  update(dt) {
    for (const tray of this.trays) {
      if (tray.sporeAlertTimer > 0) tray.sporeAlertTimer = Math.max(0, tray.sporeAlertTimer - dt);
      if (tray.feedbackTimer > 0) tray.feedbackTimer = Math.max(0, tray.feedbackTimer - dt);

      if (tray.completed) {
        tray.sterilizing = false;
        continue;
      }

      const chamber = this.network?.chambers.get(tray.chamberId);
      if (!chamber) continue;

      const p = chamber.pressure;
      const inBand = p >= tray.minPressure && p <= tray.maxPressure && chamber.status !== PRESSURE_STATES.CRITICAL;

      if (!tray.sealed) {
        tray.sterilizing = false;
        if (p >= tray.minPressure) {
          tray.feedbackMsg = 'Seal tray to sterilize!';
          tray.feedbackTimer = 0.4;
        }
        continue;
      }

      if (inBand) {
        tray.sterilizing = true;
        tray.elapsedSterilization = Math.min(tray.requiredDuration, tray.elapsedSterilization + dt);
        if (this.particles && Math.random() < 0.25) {
          this.particles.spawn({
            x: tray.x + (Math.random() - 0.5) * 28,
            y: tray.y + 10,
            vx: 0,
            vy: -18,
            life: 0.65,
            size: 2.5,
            color: PALETTE.sterilizedGreen,
            alpha: 0.7
          });
        }
        if (tray.elapsedSterilization >= tray.requiredDuration) {
          tray.completed = true;
          tray.sterilizing = false;
          tray.feedbackMsg = `${tray.specimen} Sterilized!`;
          tray.feedbackTimer = 2.4;
        }
      } else {
        tray.sterilizing = false;
      }
    }
  }

  areAllCompleted() {
    return this.trays.length > 0 && this.trays.every((t) => t.completed);
  }

  getOverallProgress() {
    if (this.trays.length === 0) return 0;
    const sum = this.trays.reduce((acc, t) => acc + t.getProgress(), 0);
    return sum / this.trays.length;
  }

  render(ctx, selectedId, timeSec) {
    for (const tray of this.trays) {
      this._renderTray(ctx, tray, selectedId === tray.id, timeSec);
    }
  }

  _renderTray(ctx, tray, isSelected, timeSec) {
    ctx.save();
    ctx.translate(tray.x, tray.y);

    const progress = tray.getProgress();
    const borderColor = tray.completed
      ? PALETTE.sterilizedGreen
      : tray.sporeAlertTimer > 0
        ? PALETTE.dangerRed
        : tray.sterilizing
          ? PALETTE.glassCyan
          : tray.sealed
            ? PALETTE.brass
            : PALETTE.warningOrange;

    if (isSelected) {
      ctx.strokeStyle = PALETTE.glassCyan;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-38, -28, 76, 56, 12);
      ctx.stroke();
    }

    // Tray glow when sterilizing or complete
    if (tray.completed || tray.sterilizing) {
      ctx.fillStyle = tray.completed
        ? 'rgba(140, 226, 162, 0.22)'
        : `rgba(168, 228, 229, ${0.12 + 0.08 * Math.sin(timeSec * 5)})`;
      ctx.beginPath();
      ctx.roundRect(-36, -26, 72, 52, 11);
      ctx.fill();
    }

    // Tray glass plate
    ctx.fillStyle = 'rgba(16, 45, 39, 0.92)';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-33, -23, 66, 46, 9);
    ctx.fill();
    ctx.stroke();

    // Pressed-flora leaf illustration inside tray
    ctx.save();
    ctx.fillStyle = tray.completed ? PALETTE.sterilizedGreen : PALETTE.botanicalGreen;
    ctx.strokeStyle = PALETTE.sage;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(-6, -2, 11, 5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(6, -2, 10, 4.5, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Seal lock badge
    ctx.fillStyle = tray.sealed ? PALETTE.glassCyan : PALETTE.warningOrange;
    ctx.font = '700 8.5px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(tray.completed ? 'STERILE' : (tray.sealed ? 'SEALED' : 'OPEN!'), 0, 16);

    // Sterilization progress bar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(-26, 26, 52, 5);
    ctx.fillStyle = tray.completed ? PALETTE.sterilizedGreen : PALETTE.glassCyan;
    ctx.fillRect(-26, 26, 52 * progress, 5);

    // Label above
    ctx.fillStyle = PALETTE.warmCream;
    ctx.font = '700 10px Segoe UI, sans-serif';
    ctx.fillText(tray.label, 0, -28);

    // Contamination tag if > 0
    if (tray.contamination > 0.2) {
      ctx.fillStyle = tray.contamination > 8 ? PALETTE.dangerRed : PALETTE.warningOrange;
      ctx.font = '700 9px Consolas, monospace';
      ctx.fillText(`SPORES ${tray.contamination.toFixed(0)}%`, 0, 41);
    }

    // Transient feedback pill
    if (tray.feedbackTimer > 0 && tray.feedbackMsg) {
      ctx.fillStyle = 'rgba(20, 34, 31, 0.92)';
      ctx.fillRect(-62, -48, 124, 16);
      ctx.fillStyle = PALETTE.warmCream;
      ctx.font = '600 9px Segoe UI, sans-serif';
      ctx.fillText(tray.feedbackMsg, 0, -37);
    }

    ctx.restore();
  }
}
