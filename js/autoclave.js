/**
 * Autoclave Network Manager — Chambers, Copper/Brass Pipes, Connectivity & Flow Rendering.
 */

import { PALETTE, PRESSURE_STATES, TIDE_STATES } from './constants.js';

export class AutoclaveNetwork {
  constructor(config = {}) {
    this.chambers = new Map();
    this.pipes = [];
    this.valvesById = new Map();

    for (const c of config.chambers || []) {
      this.chambers.set(c.id, {
        id: c.id,
        label: c.label || c.id,
        role: c.role || 'chamber', // 'source' | 'control' | 'sterilization'
        x: c.x,
        y: c.y,
        radius: c.radius || (c.role === 'source' ? 38 : 40),
        pressure: c.initialPressure ?? (c.role === 'source' ? (c.basePressure || 70) : 15),
        basePressure: c.basePressure ?? 70,
        minSafe: c.minSafe ?? 45,
        maxSafe: c.maxSafe ?? 85,
        criticalLimit: c.criticalLimit ?? 100,
        criticalTimer: 0,
        criticalTolerance: c.criticalTolerance ?? 4.5,
        status: PRESSURE_STATES.SAFE,
        regulatorId: c.regulatorId || null,
        ambientDrain: c.ambientDrain ?? 2.2,
        connectedToSource: c.role === 'source'
      });
    }

    for (const v of config.valves || []) {
      this.valvesById.set(v.id, v);
    }

    for (const p of config.pipes || []) {
      this.pipes.push({
        id: p.id,
        from: p.from,
        to: p.to,
        valveId: p.valveId || null,
        requiredMode: p.requiredMode || null, // e.g. 'A', 'B', 'BOTH'
        bypassValveId: p.bypassValveId || null,
        tidalMode: p.tidalMode || 'neutral', // 'neutral' | 'ebb-favored' | 'flood-favored'
        conductance: p.conductance ?? 0.55,
        bidirectional: p.bidirectional !== false,
        effectiveConductance: 0,
        flowRate: 0,
        waypoints: p.waypoints || null
      });
    }
  }

  isPipeOpen(pipe) {
    if (pipe.valveId) {
      const valve = this.valvesById.get(pipe.valveId);
      if (!valve) return false;
      if (valve.kind === 'directional') {
        if (!valve.open) return false;
        if (pipe.requiredMode) {
          if (valve.mode === 'BOTH') return true;
          return valve.mode === pipe.requiredMode;
        }
      } else if (!valve.open) {
        return false;
      }
    }
    return true;
  }

  getPipeTidalFactor(pipe, tideState = TIDE_STATES.EBB) {
    if (pipe.bypassValveId) {
      const bypass = this.valvesById.get(pipe.bypassValveId);
      if (bypass && bypass.open) {
        return 1.0;
      }
    }
    if (pipe.tidalMode === 'ebb-favored') {
      return tideState === TIDE_STATES.EBB ? 1.25 : 0.3;
    }
    if (pipe.tidalMode === 'flood-favored') {
      return tideState === TIDE_STATES.FLOOD ? 1.25 : 0.3;
    }
    if (pipe.tidalMode === 'ebb-only') {
      return tideState === TIDE_STATES.EBB ? 1.15 : 0;
    }
    if (pipe.tidalMode === 'flood-only') {
      return tideState === TIDE_STATES.FLOOD ? 1.15 : 0;
    }
    return 1.0;
  }

  recomputeConnectivity(tideState = TIDE_STATES.EBB) {
    for (const ch of this.chambers.values()) {
      ch.connectedToSource = ch.role === 'source';
    }

    const queue = [];
    for (const ch of this.chambers.values()) {
      if (ch.role === 'source') queue.push(ch.id);
    }

    while (queue.length > 0) {
      const currentId = queue.shift();
      for (const pipe of this.pipes) {
        const open = this.isPipeOpen(pipe);
        const tidal = this.getPipeTidalFactor(pipe, tideState);
        pipe.effectiveConductance = open ? pipe.conductance * tidal : 0;
        if (!open || tidal <= 0) continue;

        let neighborId = null;
        if (pipe.from === currentId) neighborId = pipe.to;
        else if (pipe.bidirectional && pipe.to === currentId) neighborId = pipe.from;

        if (neighborId) {
          const neighbor = this.chambers.get(neighborId);
          if (neighbor && !neighbor.connectedToSource) {
            neighbor.connectedToSource = true;
            queue.push(neighborId);
          }
        }
      }
    }
  }

  render(ctx, timeSec) {
    // 1. Render Copper & Brass Pipes
    for (const pipe of this.pipes) {
      const a = this.chambers.get(pipe.from);
      const b = this.chambers.get(pipe.to);
      if (!a || !b) continue;

      const open = this.isPipeOpen(pipe) && pipe.effectiveConductance > 0.01;
      const pts = pipe.waypoints ? [a, ...pipe.waypoints, b] : [a, b];

      // Outer pipe casing
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = pipe.tidalMode !== 'neutral' ? 'rgba(168, 228, 229, 0.32)' : 'rgba(139, 105, 45, 0.75)';
      ctx.lineWidth = 14;
      this._tracePolyline(ctx, pts);
      ctx.stroke();

      // Inner copper/cyan conduit
      ctx.strokeStyle = open
        ? (pipe.tidalMode !== 'neutral' ? '#2A7A7B' : '#A57C3A')
        : '#22332F';
      ctx.lineWidth = 8;
      this._tracePolyline(ctx, pts);
      ctx.stroke();

      // Animated pressure flow beads
      if (open) {
        const speed = Math.max(0.3, Math.min(2.2, Math.abs(pipe.flowRate) * 0.06 + 0.45));
        const dir = pipe.flowRate >= 0 ? 1 : -1;
        ctx.fillStyle = pipe.tidalMode !== 'neutral' ? PALETTE.glassCyan : PALETTE.sterilizedGreen;
        for (let k = 0; k < 3; k++) {
          const rawT = ((timeSec * speed * dir + k / 3) % 1 + 1) % 1;
          const pos = this._samplePolyline(pts, rawT);
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 2. Render Autoclave Chambers
    for (const ch of this.chambers.values()) {
      this._renderChamber(ctx, ch, timeSec);
    }
  }

  _renderChamber(ctx, ch, timeSec) {
    ctx.save();
    ctx.translate(ch.x, ch.y);

    const statusColor =
      ch.status === PRESSURE_STATES.CRITICAL ? PALETTE.dangerRed
      : ch.status === PRESSURE_STATES.WARNING ? PALETTE.warningOrange
      : ch.status === PRESSURE_STATES.SAFE ? PALETTE.sterilizedGreen
      : PALETTE.glassCyan;

    // Glass dome glow
    const glow = ctx.createRadialGradient(0, -6, 6, 0, 0, ch.radius + 10);
    glow.addColorStop(0, 'rgba(168, 228, 229, 0.22)');
    glow.addColorStop(1, 'rgba(16, 45, 39, 0.05)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, ch.radius + 8, 0, Math.PI * 2);
    ctx.fill();

    // Chamber body
    ctx.fillStyle = ch.role === 'source' ? '#2B2418' : '#142F29';
    ctx.strokeStyle = ch.role === 'source' ? PALETTE.brassLight : statusColor;
    ctx.lineWidth = ch.status === PRESSURE_STATES.CRITICAL ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, ch.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Source boiler piston pulse
    if (ch.role === 'source') {
      const pulse = 1 + Math.sin(timeSec * 4) * 0.08;
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, (ch.radius - 10) * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Label & Live Pressure readout
    ctx.fillStyle = PALETTE.warmCream;
    ctx.font = '700 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ch.label, 0, -ch.radius - 8);

    ctx.fillStyle = statusColor;
    ctx.font = '700 13px Consolas, monospace';
    ctx.fillText(`${Math.round(ch.pressure)} kPa`, 0, 5);

    if (ch.role !== 'source') {
      ctx.fillStyle = PALETTE.sage;
      ctx.font = '600 9px Consolas, monospace';
      ctx.fillText(`SAFE ${ch.minSafe}-${ch.maxSafe}`, 0, 19);
    }

    ctx.restore();
  }

  _tracePolyline(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
  }

  _samplePolyline(pts, t) {
    if (pts.length === 2) {
      return {
        x: pts[0].x + (pts[1].x - pts[0].x) * t,
        y: pts[0].y + (pts[1].y - pts[0].y) * t
      };
    }
    let total = 0;
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      segs.push(len);
      total += len;
    }
    let target = t * total;
    for (let i = 0; i < segs.length; i++) {
      if (target <= segs[i] || i === segs.length - 1) {
        const localT = segs[i] > 0 ? target / segs[i] : 0;
        return {
          x: pts[i].x + (pts[i + 1].x - pts[i].x) * localT,
          y: pts[i].y + (pts[i + 1].y - pts[i].y) * localT
        };
      }
      target -= segs[i];
    }
    return pts[0];
  }
}
