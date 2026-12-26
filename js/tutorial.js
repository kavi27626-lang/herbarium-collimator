/* Interactive 6-Step Tutorial & Playable Demo Mode */

const TUTORIAL_STEPS = [
  {
    label: "Step 1 / 6",
    text: "This glowing flower is the Light Source. It emits a magical golden ray across the conservatory.",
    highlight: "source",
  },
  {
    label: "Step 2 / 6",
    text: "This is a movable Crystal Node. Tap or click it to select it whenever you want to steer the beam.",
    highlight: "crystal",
  },
  {
    label: "Step 3 / 6",
    text: "Press Space / Enter (or tap Rotate below) to turn the crystal by 45 degrees.",
    highlight: "crystal",
  },
  {
    label: "Step 4 / 6",
    text: "Watch how the golden light ray bends smoothly whenever the crystal mirror rotates!",
    highlight: "crystal",
  },
  {
    label: "Step 5 / 6",
    text: "Now guide the beam straight into the glowing green Target Aperture below.",
    highlight: "target",
  },
  {
    label: "Step 6 / 6",
    text: "Wonderful! When every target aperture glows brightly, the level is complete. Ready to start Level 1?",
    highlight: "target",
  },
];

class TutorialController {
  constructor() {
    this.active = false;
    this.stepIndex = 0;
  }

  start() {
    this.active = true;
    this.stepIndex = 0;
    this.renderPanel();
  }

  stop() {
    this.active = false;
    const panel = document.getElementById("tutorial-panel");
    if (panel) panel.classList.add("hidden");
  }

  next() {
    if (this.stepIndex < TUTORIAL_STEPS.length - 1) {
      this.stepIndex += 1;
      this.renderPanel();
      return false;
    }
    this.stop();
    return true;
  }

  onPlayerRotated(targetEnergized) {
    if (!this.active) return;
    if (this.stepIndex >= 2 && this.stepIndex < 4) {
      this.stepIndex = 4;
      this.renderPanel();
    }
    if (targetEnergized) {
      this.stepIndex = 5;
      this.renderPanel();
    }
  }

  getHighlightType() {
    if (!this.active) return null;
    return TUTORIAL_STEPS[this.stepIndex]?.highlight || null;
  }

  renderPanel() {
    const panel = document.getElementById("tutorial-panel");
    const label = document.getElementById("tutorial-step-label");
    const text = document.getElementById("tutorial-text");
    const nextBtn = document.getElementById("btn-tutorial-next");
    if (!panel || !label || !text || !nextBtn) return;

    const step = TUTORIAL_STEPS[this.stepIndex];
    label.textContent = step.label;
    text.textContent = step.text;
    nextBtn.textContent = this.stepIndex === TUTORIAL_STEPS.length - 1 ? "Start Level 1 →" : "Next →";
    panel.classList.remove("hidden");
  }

  drawHighlight(ctx, time, sources, crystals, targets) {
    const hType = this.getHighlightType();
    if (!hType) return;
    let obj = null;
    if (hType === "source") obj = sources[0];
    if (hType === "crystal") obj = crystals[0];
    if (hType === "target") obj = targets[0];
    if (!obj) return;

    const r = 46 + Math.sin(time * 4.5) * 6;
    ctx.save();
    ctx.strokeStyle = "#fff1a8";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(obj.x, obj.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

window.TutorialController = TutorialController;
window.TUTORIAL_STEPS = TUTORIAL_STEPS;
