/* Magical Botanical Greenhouse Background & Particle Renderer */

class GreenhouseBackground {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.particles = [];
    this.sparkles = [];
    for (let i = 0; i < 42; i++) {
      this.particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.2 + Math.random() * 2.4,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        hue: Math.random() > 0.35 ? "gold" : "mint",
      });
    }
  }

  triggerBurst(x, y, count = 24, color = "#ffd97d") {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const spd = 40 + Math.random() * 110;
      this.sparkles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.7 + Math.random() * 0.5,
        maxLife: 1.2,
        r: 2 + Math.random() * 3,
        color,
      });
    }
  }

  update(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < -10) {
        p.y = this.height + 10;
        p.x = Math.random() * this.width;
      }
      if (p.x < -10) p.x = this.width + 10;
      if (p.x > this.width + 10) p.x = -10;
    }

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.96;
      s.vy *= 0.96;
      s.life -= dt;
      if (s.life <= 0) this.sparkles.splice(i, 1);
    }
  }

  draw(ctx, time, celebration = false) {
    const w = this.width;
    const h = this.height;

    // Rich botanical gradient
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, celebration ? "#164d38" : "#0e3124");
    bg.addColorStop(0.55, celebration ? "#113d2c" : "#0b261c");
    bg.addColorStop(1, "#071811");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Soft glass dome arches
    ctx.save();
    ctx.strokeStyle = "rgba(180, 232, 200, 0.08)";
    ctx.lineWidth = 3;
    const archCount = 5;
    for (let i = 0; i <= archCount; i++) {
      const x = (w / archCount) * i;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.quadraticCurveTo(w / 2, -60, x, h);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.92, w * 0.56, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Soft sunbeams from top glass
    ctx.save();
    const beamGrad = ctx.createLinearGradient(w * 0.5, 0, w * 0.5, h);
    beamGrad.addColorStop(0, celebration ? "rgba(255, 224, 130, 0.16)" : "rgba(246, 211, 122, 0.08)");
    beamGrad.addColorStop(1, "rgba(246, 211, 122, 0)");
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.25, 0);
    ctx.lineTo(w * 0.75, 0);
    ctx.lineTo(w * 0.92, h);
    ctx.lineTo(w * 0.08, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Subtle botanical grid dots for easy visual alignment
    ctx.fillStyle = "rgba(164, 224, 190, 0.07)";
    for (let x = 60; x < w; x += 60) {
      for (let y = 60; y < h; y += 60) {
        ctx.beginPath();
        ctx.arc(x, y, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Corner decorative foliage silhouettes
    this.drawLeafCluster(ctx, 20, h - 10, 1, 1);
    this.drawLeafCluster(ctx, w - 20, h - 10, -1, 1);
    this.drawVine(ctx, 90, 0, 80, time);
    this.drawVine(ctx, w - 90, 0, 95, time + 1.4);

    // Inner conservatory frame
    ctx.save();
    ctx.strokeStyle = "rgba(246, 211, 122, 0.22)";
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.restore();

    // Floating magical firefly / pollen particles
    for (const p of this.particles) {
      const pulse = 0.45 + 0.55 * Math.sin(time * 2.2 + p.phase);
      ctx.save();
      ctx.globalAlpha = pulse * (celebration ? 0.95 : 0.65);
      ctx.fillStyle = p.hue === "gold" ? "#ffe38e" : "#8cf5c7";
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Celebration / hit sparkles
    for (const s of this.sparkles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawLeafCluster(ctx, x, y, sx, sy) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    ctx.fillStyle = "rgba(38, 112, 82, 0.34)";
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate(-0.35 - i * 0.35);
      ctx.beginPath();
      ctx.ellipse(42, 0, 48, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  drawVine(ctx, x, y, len, time) {
    ctx.save();
    ctx.strokeStyle = "rgba(74, 168, 122, 0.32)";
    ctx.lineWidth = 2.5;
    const sway = Math.sin(time * 0.9) * 8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + sway, y + len * 0.5, x + sway * 0.6, y + len);
    ctx.stroke();

    ctx.fillStyle = "rgba(104, 214, 160, 0.35)";
    for (let i = 1; i <= 3; i++) {
      const t = i / 3.4;
      ctx.beginPath();
      ctx.ellipse(x + sway * t + (i % 2 === 0 ? 8 : -8), y + len * t, 9, 4.5, i % 2 === 0 ? 0.5 : -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

window.GreenhouseBackground = GreenhouseBackground;
