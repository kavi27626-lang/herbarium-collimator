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

    let closestT = this.intersectBounds(ox, oy, dx, dy);
    let hitType = "bounds";
    let hitObj = null;

    // Check rectangular obstacles
    for (const obs of obstacles) {
      const t = this.intersectRect(ox, oy, dx, dy, obs);
      if (t !== null && t > 1 && t < closestT) {
        closestT = t;
        hitType = "obstacle";
        hitObj = obs;
      }
    }

    // Check drifting spores
    if (spores) {
      for (const sp of spores) {
        const t = this.intersectCircle(ox, oy, dx, dy, sp.x, sp.y, sp.radius);
        if (t !== null && t > 1 && t < closestT) {
          closestT = t;
          hitType = "spore";
          hitObj = sp;
        }
      }
    }

    // Check target apertures
    for (const tgt of targets) {
      const t = this.intersectCircle(ox, oy, dx, dy, tgt.x, tgt.y, tgt.radius * 0.78);
      if (t !== null && t > 1 && t < closestT) {
        closestT = t;
        hitType = "target";
        hitObj = tgt;
      }
    }

    // Check crystal nodes
    for (const c of crystals) {
      if (c.id === ignoreCrystalId) continue;
      const t = this.intersectCircle(ox, oy, dx, dy, c.x, c.y, c.radius * 0.7);
      if (t !== null && t > 1 && t < closestT) {
        closestT = t;
        hitType = "crystal";
        hitObj = c;
      }
    }

    const endX = hitType === "crystal" ? hitObj.x : hitType === "target" ? hitObj.x : ox + dx * closestT;
    const endY = hitType === "crystal" ? hitObj.y : hitType === "target" ? hitObj.y : oy + dy * closestT;
    segments.push({ x1: ox, y1: oy, x2: endX, y2: endY, color });

    if (hitType === "target") {
      hitObj.energized = true;
      return;
    }

    if (hitType === "crystal") {
      hitObj.hit = true;
      if (hitObj.type === "splitter") {
        // Split into straight + perpendicular based on angle
        this.castRay(hitObj.x, hitObj.y, dx, dy, color, depth + 1, hitObj.id, crystals, targets, obstacles, spores, segments);
        const rad = ((hitObj.displayAngle + 90) * Math.PI) / 180;
        this.castRay(hitObj.x, hitObj.y, Math.cos(rad), Math.sin(rad), color, depth + 1, hitObj.id, crystals, targets, obstacles, spores, segments);
      } else {
        // Mirror surface lies along angle; normal is angle + 90°
        const rad = ((hitObj.displayAngle + 90) * Math.PI) / 180;
        let nx = Math.cos(rad);
        let ny = Math.sin(rad);
        const dot = dx * nx + dy * ny;
        const rx = dx - 2 * dot * nx;
        const ry = dy - 2 * dot * ny;
        this.castRay(hitObj.x, hitObj.y, rx, ry, color, depth + 1, hitObj.id, crystals, targets, obstacles, spores, segments);
      }
    }
  }

  intersectCircle(ox, oy, dx, dy, cx, cy, r) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;
    const sq = Math.sqrt(disc);
    const t1 = (-b - sq) / 2;
    const t2 = (-b + sq) / 2;
    if (t1 > 1) return t1;
    if (t2 > 1) return t2;
    return null;
  }

  intersectRect(ox, oy, dx, dy, rect) {
    const invX = Math.abs(dx) > 1e-6 ? 1 / dx : 1e9;
    const invY = Math.abs(dy) > 1e-6 ? 1 / dy : 1e9;
    const t1 = (rect.x - ox) * invX;
    const t2 = (rect.x + rect.w - ox) * invX;
    const t3 = (rect.y - oy) * invY;
    const t4 = (rect.y + rect.h - oy) * invY;
    const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4));
    const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4));
    if (tmax < 0 || tmin > tmax) return null;
    return tmin > 1 ? tmin : null;
  }

  checkRailConflicts(crystals, rails) {
    let hasConflict = false;
    for (const c of crystals) c.conflict = false;
    if (!rails || rails.length === 0) return false;

    for (const rail of rails) {
      const onRail = crystals.filter((c) => c.rail && c.rail.id === rail.id && c.charge !== "none");
      const seen = {};
      for (const c of onRail) {
        if (seen[c.charge]) {
          c.conflict = true;
          seen[c.charge].conflict = true;
          hasConflict = true;
        } else {
          seen[c.charge] = c;
        }
      }
    }
    return hasConflict;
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
