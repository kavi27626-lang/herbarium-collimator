/* Game Entities: Crystal Nodes */

const CHARGE_COLORS = {
  sun: { fill: "#ffd76a", glow: "#ffba3b", label: "Sun" },
  dew: { fill: "#69f0d2", glow: "#26c6a4", label: "Dew" },
  petal: { fill: "#ff9ed6", glow: "#e65ca8", label: "Petal" },
  none: { fill: "#c6f3e0", glow: "#7ce3b8", label: "" },
};

class CrystalNode {
  constructor(cfg) {
    this.id = cfg.id;
    this.x = cfg.x;
    this.y = cfg.y;
    this.angle = cfg.angle ?? 0; // degrees (0, 45, 90, 135, 180, 225, 270, 315)
    this.displayAngle = this.angle;
    this.type = cfg.type || "mirror"; // mirror | splitter
    this.charge = cfg.charge || "none"; // sun | dew | petal | none
    this.locked = Boolean(cfg.locked);
    this.radius = cfg.radius || 28;
    this.rail = cfg.rail || null; // optional rail object reference
    this.railIndex = cfg.railIndex ?? 0;
    this.selected = false;
    this.conflict = false;
    this.hit = false;
  }

  rotate(dir = 1) {
    if (this.locked) return false;
    this.angle = (this.angle + dir * 45 + 360) % 360;
    return true;
  }

  slideOnRail(dir = 1) {
    if (!this.rail || this.locked || !this.rail.stops || this.rail.stops.length < 2) return false;
    const nextIdx = (this.railIndex + dir + this.rail.stops.length) % this.rail.stops.length;
    this.railIndex = nextIdx;
    this.x = this.rail.stops[nextIdx].x;
    this.y = this.rail.stops[nextIdx].y;
    return true;
  }

  update(dt) {
    // Shortest-path smooth rotation animation
    let diff = ((this.angle - this.displayAngle + 540) % 360) - 180;
    if (Math.abs(diff) < 0.25) {
      this.displayAngle = this.angle;
    } else {
      this.displayAngle += diff * Math.min(1, dt * 14);
    }
  }

  getNormalRad() {
    return (this.displayAngle * Math.PI) / 180;
  }

  contains(px, py) {
    const dx = px - this.x;
    const dy = py - this.y;
    return dx * dx + dy * dy <= (this.radius + 14) * (this.radius + 14);
  }

  draw(ctx, time) {
    const palette = CHARGE_COLORS[this.charge] || CHARGE_COLORS.none;
    ctx.save();
    ctx.translate(this.x, this.y);

    // Selection ring highlight
    if (this.selected) {
      ctx.save();
      ctx.strokeStyle = "#fff1b8";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 11, time * 1.6, time * 1.6 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Outer flower petal halo
    const haloR = this.radius + 8 + Math.sin(time * 2.5 + this.x) * 2;
    ctx.beginPath();
    ctx.arc(0, 0, haloR, 0, Math.PI * 2);
    ctx.fillStyle = this.conflict
      ? "rgba(255, 90, 90, 0.22)"
      : this.hit
      ? "rgba(255, 232, 140, 0.2)"
      : "rgba(120, 230, 185, 0.1)";
    ctx.fill();

    // Base glass ring
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.locked ? "rgba(22, 46, 38, 0.85)" : "rgba(16, 48, 38, 0.9)";
    ctx.fill();
    ctx.lineWidth = this.conflict ? 3.2 : 2;
    ctx.strokeStyle = this.conflict ? "#ff6b6b" : palette.fill;
    ctx.stroke();

    // Crystal mirror bar
    ctx.save();
    ctx.rotate(this.getNormalRad());
    if (this.type === "splitter") {
      // Diamond prism
      ctx.fillStyle = palette.fill;
      ctx.shadowColor = palette.glow;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(14, 0);
      ctx.lineTo(0, 18);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      // Reflective mirror surface
      ctx.fillStyle = palette.fill;
      ctx.shadowColor = palette.glow;
      ctx.shadowBlur = this.hit ? 16 : 8;
      ctx.beginPath();
      ctx.roundRect(-22, -4.5, 44, 9, 5);
      ctx.fill();

      // Specular edge
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fillRect(-16, -2.5, 32, 2.2);
    }
    ctx.restore();

    // Center gem dot
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = this.conflict ? "#ff5252" : "#fff";
    ctx.fill();

    // Locked badge
    if (this.locked) {
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.font = "bold 10px Quicksand, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("FIXED", 0, this.radius + 14);
    } else if (this.charge !== "none") {
      ctx.fillStyle = palette.fill;
      ctx.font = "bold 10px Quicksand, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(palette.label.toUpperCase(), 0, this.radius + 14);
    }

    ctx.restore();
  }
}

class LightSource {
  constructor(cfg) {
    this.id = cfg.id;
    this.x = cfg.x;
    this.y = cfg.y;
    this.angle = cfg.angle ?? 0; // direction in degrees (0 = right, 90 = down)
    this.color = cfg.color || "#ffe07d";
    this.radius = cfg.radius || 26;
  }

  getDirection() {
    const rad = (this.angle * Math.PI) / 180;
    return { dx: Math.cos(rad), dy: Math.sin(rad) };
  }

  draw(ctx, time) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Radiant flower glow
    const glowR = this.radius + 16 + Math.sin(time * 3) * 3;
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, glowR);
    grad.addColorStop(0, "rgba(255, 244, 196, 0.95)");
    grad.addColorStop(0.45, "rgba(255, 212, 102, 0.45)");
    grad.addColorStop(1, "rgba(255, 212, 102, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Petals
    ctx.save();
    ctx.rotate(time * 0.25);
    ctx.fillStyle = this.color;
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.ellipse(16, 0, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Emitter nozzle
    ctx.save();
    ctx.rotate((this.angle * Math.PI) / 180);
    ctx.fillStyle = "#fff8dc";
    ctx.beginPath();
    ctx.moveTo(this.radius + 6, 0);
    ctx.lineTo(10, -7);
    ctx.lineTo(10, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Bright core
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fillStyle = "#fffdf0";
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 14;
    ctx.fill();

    ctx.restore();
  }
}

class TargetAperture {
  constructor(cfg) {
    this.id = cfg.id;
    this.x = cfg.x;
    this.y = cfg.y;
    this.radius = cfg.radius || 28;
    this.color = cfg.color || "#6df5c1";
    this.energized = false;
  }

  draw(ctx, time) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Energized bloom halo
    if (this.energized) {
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, this.radius + 24);
      grad.addColorStop(0, "rgba(255, 255, 230, 0.95)");
      grad.addColorStop(0.5, "rgba(109, 245, 193, 0.5)");
      grad.addColorStop(1, "rgba(109, 245, 193, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer aperture ring
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.energized ? "rgba(56, 178, 128, 0.42)" : "rgba(14, 34, 28, 0.86)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = this.energized ? "#fff1a8" : this.color;
    ctx.stroke();

    // Inner blossom petals
    ctx.save();
    ctx.rotate(this.energized ? time * 1.4 : -time * 0.2);
    ctx.strokeStyle = this.energized ? "#fff7d1" : "rgba(109, 245, 193, 0.65)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.arc(10, 0, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Core jewel
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fillStyle = this.energized ? "#fffdf0" : "rgba(109, 245, 193, 0.35)";
    ctx.fill();

    ctx.restore();
  }
}

class Obstacle {
  constructor(cfg) {
    this.x = cfg.x;
    this.y = cfg.y;
    this.w = cfg.w;
    this.h = cfg.h;
  }

  draw(ctx) {
    ctx.save();
    const grad = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.h);
    grad.addColorStop(0, "#2b5946");
    grad.addColorStop(1, "#18362a");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "rgba(155, 224, 186, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.w, this.h, 10);
    ctx.fill();
    ctx.stroke();

    // Decorative moss cap
    ctx.fillStyle = "rgba(100, 200, 145, 0.28)";
    ctx.beginPath();
    ctx.roundRect(this.x + 3, this.y + 3, this.w - 6, Math.min(10, this.h * 0.35), 6);
    ctx.fill();
    ctx.restore();
  }
}

class SporeObstacle {
  constructor(cfg) {
    this.baseX = cfg.baseX ?? cfg.x;
    this.baseY = cfg.baseY ?? cfg.y;
    this.x = this.baseX;
    this.y = this.baseY;
    this.ampX = cfg.ampX || 0;
    this.ampY = cfg.ampY || 0;
    this.speed = cfg.speed || 0.7;
    this.phase = cfg.phase || 0;
    this.radius = cfg.radius || 22;
  }

  update(time) {
    this.x = this.baseX + Math.sin(time * this.speed + this.phase) * this.ampX;
    this.y = this.baseY + Math.cos(time * this.speed + this.phase) * this.ampY;
  }

  draw(ctx, time) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Outer hazy spore cloud
    const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, this.radius + 10);
    grad.addColorStop(0, "rgba(186, 120, 255, 0.85)");
    grad.addColorStop(0.6, "rgba(128, 72, 198, 0.48)");
    grad.addColorStop(1, "rgba(128, 72, 198, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 10, 0, Math.PI * 2);
    ctx.fill();

    // Solid drifting core
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(86, 40, 134, 0.92)";
    ctx.strokeStyle = "#d9a8ff";
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();

    // Floating tiny spore dots
    ctx.fillStyle = "#f0d4ff";
    for (let i = 0; i < 4; i++) {
      const a = time * 1.1 + (Math.PI / 2) * i;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (this.radius * 0.95), Math.sin(a) * (this.radius * 0.95), 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawRails(ctx, rails) {
  if (!rails || rails.length === 0) return;
  ctx.save();
  for (const rail of rails) {
    if (!rail.stops || rail.stops.length < 2) continue;
    ctx.strokeStyle = "rgba(246, 211, 122, 0.32)";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(rail.stops[0].x, rail.stops[0].y);
    for (let i = 1; i < rail.stops.length; i++) {
      ctx.lineTo(rail.stops[i].x, rail.stops[i].y);
    }
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 240, 185, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    for (const stop of rail.stops) {
      ctx.beginPath();
      ctx.arc(stop.x, stop.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(246, 211, 122, 0.35)";
      ctx.fill();
    }
  }
  ctx.restore();
}

window.CHARGE_COLORS = CHARGE_COLORS;
window.CrystalNode = CrystalNode;
window.LightSource = LightSource;
window.TargetAperture = TargetAperture;
window.Obstacle = Obstacle;
window.SporeObstacle = SporeObstacle;
window.drawRails = drawRails;
