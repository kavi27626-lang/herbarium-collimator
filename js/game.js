/**
 * Central Game State & Simulation Coordinator.
 */

import { PALETTE, SCREEN_STATES, WORLD_HEIGHT, WORLD_WIDTH } from './constants.js';

export class Game {
  constructor({ engine, ui }) {
    this.engine = engine;
    this.ui = ui;

    this.state = {
      screen: SCREEN_STATES.MENU,
      currentLevelId: 1,
      levelData: null,
      simRunning: false,
      paused: false,
      elapsed: 0,
      actionsUsed: 0,
      hintsUsed: 0,
      selectedId: null,
      score: 0,
      statusMessage: ''
    };
  }

  setScreen(screenKey) {
    this.state.screen = screenKey;
    this.ui.showScreen(screenKey);
    const inGame = screenKey === SCREEN_STATES.PLAYING || screenKey === SCREEN_STATES.PAUSED;
    if (inGame) {
      const topPad = window.innerWidth < 520 ? 142 : 112;
      const bottomPad = window.innerWidth < 520 ? 114 : 84;
      this.engine.setHudInsets(topPad, bottomPad);
    } else {
      this.engine.setHudInsets(0, 0);
    }
  }

  startDemoPreview(levelId = 1) {
    this.state.currentLevelId = levelId;
    this.state.simRunning = true;
    this.state.paused = false;
    this.state.elapsed = 0;
    this.state.actionsUsed = 0;
    this.state.selectedId = null;
    this.setScreen(SCREEN_STATES.PLAYING);
  }

  getInteractiveItems() {
    if (!this.state.levelData) return [];
    const items = [];
    const { valves = [], trays = [], regulators = [], barriers = [], airflows = [], core = null } = this.state.levelData;
    for (const v of valves) items.push(v);
    for (const r of regulators) items.push(r);
    for (const t of trays) items.push(t);
    for (const b of barriers) items.push(b);
    for (const a of airflows) items.push(a);
    if (core) items.push(core);
    return items;
  }

  selectById(id) {
    this.state.selectedId = id;
  }

  cycleSelection(dir = 1) {
    const items = this.getInteractiveItems();
    if (items.length === 0) return;
    const idx = items.findIndex((i) => i.id === this.state.selectedId);
    const nextIdx = idx === -1 ? 0 : (idx + dir + items.length) % items.length;
    this.state.selectedId = items[nextIdx].id;
  }

  handleCanvasInteraction(hit) {
    if (this.state.screen !== SCREEN_STATES.PLAYING || this.state.paused) return;
    if (!hit) {
      this.state.selectedId = null;
      return;
    }
    this.state.selectedId = hit.id;
    this.activateMechanism(hit);
  }

  activateMechanism(item) {
    if (!item) return;
    if (typeof item.onActivate === 'function') {
      item.onActivate();
      this.state.actionsUsed++;
    }
  }

  togglePause() {
    if (this.state.screen === SCREEN_STATES.PLAYING) {
      this.state.paused = true;
      this.setScreen(SCREEN_STATES.PAUSED);
    } else if (this.state.screen === SCREEN_STATES.PAUSED) {
      this.state.paused = false;
      this.setScreen(SCREEN_STATES.PLAYING);
    }
  }

  update(dt) {
    if (this.state.screen !== SCREEN_STATES.PLAYING || this.state.paused) return;
    this.state.elapsed += dt;
  }

  render(ctx, timeSec) {
    if (this.state.screen !== SCREEN_STATES.PLAYING && this.state.screen !== SCREEN_STATES.PAUSED) {
      return;
    }

    // Conservatory glass laboratory frame in virtual world space
    ctx.save();
    ctx.fillStyle = 'rgba(16, 45, 39, 0.55)';
    ctx.strokeStyle = 'rgba(198, 155, 82, 0.45)';
    ctx.lineWidth = 2;
    this._roundRect(ctx, 14, 14, WORLD_WIDTH - 28, WORLD_HEIGHT - 28, 20);
    ctx.fill();
    ctx.stroke();

    // Subtle brass grid lines inside chamber
    ctx.strokeStyle = 'rgba(168, 228, 229, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 64; x < WORLD_WIDTH - 28; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 20);
      ctx.lineTo(x, WORLD_HEIGHT - 20);
      ctx.stroke();
    }
    for (let y = 64; y < WORLD_HEIGHT - 28; y += 64) {
      ctx.beginPath();
      ctx.moveTo(20, y);
      ctx.lineTo(WORLD_WIDTH - 20, y);
      ctx.stroke();
    }

    // Pulse indicator while network is initializing across milestones
    if (!this.state.levelData) {
      const pulse = 0.55 + 0.45 * Math.sin(timeSec * 2.5);
      ctx.fillStyle = PALETTE.glassCyan;
      ctx.globalAlpha = pulse;
      ctx.font = '600 18px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Chamber ${this.state.currentLevelId} Engine Active`, WORLD_WIDTH / 2, WORLD_HEIGHT / 2);
    }
    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
