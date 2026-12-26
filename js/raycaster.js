/* Real-time 2D Light Ray Tracer & Animated Beam Renderer */

class Raycaster {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.maxBounces = 12;
  }

  trace(sources, crystals, targets, obstacles, spores) {
    const segments = [];
    for (const c of crystals) c.hit = false;
    for (const t of targets) t.energized = false;

    for (const src of sources) {
      const dir = src.getDirection();
      this.castRay(
        src.x + dir.dx * 22,
        src.y + dir.dy * 22,
        dir.dx,
        dir.dy,
        src.color || "#ffe07d",
        0,
        null,
        crystals,
        targets,
        obstacles,
        spores,
        segments
      );
    }

    return segments;
  }

  castRay(ox, oy, dx, dy, color, depth, ignoreCrystalId, crystals, targets, obstacles, spores, segments) {
    if (depth > this.maxBounces) return;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;

    // Boundary intersection
    let closestT = this.intersectBounds(ox, oy, dx, dy);
    let endX = ox + dx * closestT;
    let endY = oy + dy * closestT;

    segments.push({ x1: ox, y1: oy, x2: endX, y2: endY, color });
  }

  intersectBounds(ox, oy, dx, dy) {
    const pad = 20;
    let minT = 2000;
    if (dx > 1e-6) minT = Math.min(minT, (this.width - pad - ox) / dx);
    if (dx < -1e-6) minT = Math.min(minT, (pad - ox) / dx);
    if (dy > 1e-6) minT = Math.min(minT, (this.height - pad - oy) / dy);
    if (dy < -1e-6) minT = Math.min(minT, (pad - oy) / dy);
    return Math.max(0, minT);
  }

  drawSegments(ctx, segments, time) {
    ctx.save();
    ctx.lineCap = "round";
    for (const seg of segments) {
      // Soft outer aura
      ctx.strokeStyle = seg.color;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 12 + Math.sin(time * 6) * 2;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Mid glow
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Animated bright core
      ctx.strokeStyle = "#fffdf2";
      ctx.globalAlpha = 0.95;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([14, 8]);
      ctx.lineDashOffset = -time * 58;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }
}

window.Raycaster = Raycaster;
