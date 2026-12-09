/**
 * Central Game State & Simulation Coordinator.
 */

import { PALETTE, PRESSURE_STATES, SCREEN_STATES, TIDE_STATES, WORLD_HEIGHT, WORLD_WIDTH } from './constants.js';
import { createLevelInstance, LEVEL_CATALOG } from './levels.js';
import { renderMechanism } from './valves.js';

export class Game {
  constructor({ engine, ui, audio = null, storage = null }) {
    this.engine = engine;
    this.ui = ui;
    this.audio = audio;
    this.storage = storage;

    this.state = {
      screen: SCREEN_STATES.MENU,
      currentLevelId: 1,
      levelData: null,
      simRunning: false,
      paused: false,
      elapsed: 0,
      actionsUsed: 0,
      hintsUsed: 0,
      hintText: '',
      hintTimer: 0,
      selectedId: null,
      score: 0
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

  startLevel(levelId = 1) {
    this.engine.particles.clear();
    const levelData = createLevelInstance(levelId, this.engine.particles);
    this.state.currentLevelId = levelId;
    this.state.levelData = levelData;
    this.state.simRunning = true;
    this.state.paused = false;
    this.state.elapsed = 0;
    this.state.actionsUsed = 0;
    this.state.hintsUsed = 0;
    this.state.hintText = '';
    this.state.hintTimer = 0;
    this.state.selectedId = null;

    levelData.tides.onReversal = (newState) => {
      this.audio?.playTideShift?.(newState);
    };

    this.setScreen(SCREEN_STATES.PLAYING);
    this._syncHud();
  }

  restartLevel() {
    this.startLevel(this.state.currentLevelId);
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

  getInteractiveItems() {
    if (!this.state.levelData) return [];
    const { valves = [], regulators = [], trays = [], barriers = [], airflows = [], core = null } = this.state.levelData;
    const seen = new Set();
    const items = [];
    for (const list of [valves, regulators, trays, barriers, airflows]) {
      for (const item of list) {
        if (item && !seen.has(item.id)) {
          seen.add(item.id);
          items.push(item);
        }
      }
    }
    if (core && !seen.has(core.id)) items.push(core);
    return items;
  }

  cycleSelection(dir = 1) {
    const items = this.getInteractiveItems();
    if (items.length === 0) return;
    const idx = items.findIndex((i) => i.id === this.state.selectedId);
    const nextIdx = idx === -1 ? 0 : (idx + dir + items.length) % items.length;
    this.state.selectedId = items[nextIdx].id;
    this._syncHud();
  }

  handleCanvasInteraction(hit) {
    if (this.state.screen !== SCREEN_STATES.PLAYING || this.state.paused) return;
    if (!hit) {
      this.state.selectedId = null;
      this._syncHud();
      return;
    }
    this.state.selectedId = hit.id;
    this.activateMechanism(hit);
  }

  activateMechanism(item) {
    if (!item || !this.state.levelData) return;
    const actionLimit = this.state.levelData.meta.actionLimit;
    if (actionLimit !== null && actionLimit !== undefined && this.state.actionsUsed >= actionLimit) {
      this.ui.showToast('Action budget exhausted!');
      return;
    }

    const res = item.onActivate ? item.onActivate(this.state.levelData) : true;
    if (res !== false) {
      this.state.actionsUsed++;
      if (item.kind === 'relief') this.audio?.playSteam?.();
      else this.audio?.playValve?.();
    } else {
      this.ui.showToast(item.feedbackMsg || 'Action unavailable right now');
    }
    this._syncHud();
  }

  requestHint() {
    if (!this.state.levelData || this.state.screen !== SCREEN_STATES.PLAYING) return;
    this.state.hintsUsed++;
    this.state.hintText = this.state.levelData.getHint?.() || 'Balance valve routing and keep trays sealed.';
    this.state.hintTimer = 6.5;
    this._syncHud();
  }

  update(dt) {
    if (this.state.screen !== SCREEN_STATES.PLAYING || this.state.paused || !this.state.levelData) return;

    const lvl = this.state.levelData;
    this.state.elapsed += dt;
    if (this.state.hintTimer > 0) {
      this.state.hintTimer = Math.max(0, this.state.hintTimer - dt);
      if (this.state.hintTimer === 0) this.state.hintText = '';
    }

    lvl.tides.update(dt);
    lvl.pressure.step(dt, lvl.tides.state, lvl.tides);
    lvl.spores.update(dt, lvl.tides.state, lvl.trays);
    lvl.sterilization.update(dt);
    if (lvl.core && typeof lvl.core.update === 'function') {
      lvl.core.update(dt, lvl.network);
    }

    // Check failure conditions
    if (lvl.pressure.criticalFailureChamber) {
      this._triggerGameOver(
        `Critical overpressure rupture in ${lvl.pressure.criticalFailureChamber.label} (${Math.round(lvl.pressure.criticalFailureChamber.pressure)} kPa). Use regulators, isolation valves, or emergency vents!`
      );
      return;
    }

    if (lvl.spores.isContaminationExceeded(lvl.trays)) {
      this._triggerGameOver(
        `Spore contamination exceeded the chamber limit (${lvl.meta.maxContamination}%). Keep trays sealed and deploy barriers or airflow louvres!`
      );
      return;
    }

    // Check victory condition
    const coreReady = !lvl.core || lvl.core.calibrated;
    if (coreReady && lvl.sterilization.areAllCompleted()) {
      this._triggerLevelComplete();
      return;
    }

    this._syncHud();
  }

  _triggerGameOver(reason) {
    this.state.simRunning = false;
    this.audio?.playWarning?.();
    this.setScreen(SCREEN_STATES.GAME_OVER);
    this.ui.showGameOver(reason);
  }

  _triggerLevelComplete() {
    this.state.simRunning = false;
    const lvl = this.state.levelData;
    const stability = lvl.pressure.getStabilityRatio();
    const contam = lvl.spores.totalContamination;
    const traysDone = lvl.trays.filter((t) => t.completed).length;

    // Basic score calculation (expanded in Milestone 16)
    const baseScore = 500 + traysDone * 150 + Math.round(stability * 200) + (contam < 1 ? 200 : 0) + (this.state.hintsUsed === 0 ? 100 : 0);
    const stars = stability >= 0.88 && contam <= lvl.meta.maxContamination * 0.4 ? 3 : stability >= 0.7 ? 2 : 1;

    const result = {
      levelId: lvl.meta.id,
      score: baseScore,
      stars,
      traysDone,
      traysTotal: lvl.trays.length,
      stability,
      contamination: contam,
      time: this.state.elapsed,
      actions: this.state.actionsUsed
    };

    this.storage?.recordCompletion?.(result);
    if (lvl.meta.id === 6) {
      this.audio?.playVictory?.();
      this.setScreen(SCREEN_STATES.FINAL_VICTORY);
      this.ui.showFinalVictory(result);
    } else {
      this.audio?.playComplete?.();
      this.setScreen(SCREEN_STATES.LEVEL_COMPLETE);
      const hasNext = LEVEL_CATALOG.some((l) => l.id === lvl.meta.id + 1);
      this.ui.showLevelComplete(result, hasNext);
    }
  }

  _syncHud() {
    const lvl = this.state.levelData;
    if (!lvl) return;

    const sterChambers = [...lvl.network.chambers.values()].filter((c) => c.role === 'sterilization');
    const primary = sterChambers[0] || [...lvl.network.chambers.values()][0];
    const hasCritical = sterChambers.some((c) => c.status === PRESSURE_STATES.CRITICAL);
    const hasWarn = sterChambers.some((c) => c.status === PRESSURE_STATES.WARNING);
    const anySafe = sterChambers.some((c) => c.status === PRESSURE_STATES.SAFE);

    const pressureClass = hasCritical ? 'is-danger' : hasWarn ? 'is-warn' : anySafe ? 'is-safe' : '';
    const pressureText = primary
      ? `${Math.round(primary.pressure)} kPa (${primary.minSafe}-${primary.maxSafe})`
      : '0 kPa';

    const tide = lvl.tides;
    const tideClass = tide.state === TIDE_STATES.EBB ? 'is-ebb' : 'is-flood';
    const tideText = `${tide.state} ${Math.ceil(tide.getTimeRemaining())}s`;

    const contam = lvl.spores.totalContamination;
    const contamClass = contam > lvl.meta.maxContamination * 0.75 ? 'is-danger' : contam > 2 ? 'is-warn' : 'is-safe';
    const contamText = `${contam.toFixed(1)}% / ${lvl.meta.maxContamination}%`;

    const pct = Math.round(lvl.sterilization.getOverallProgress() * 100);
    const limit = lvl.meta.actionLimit;
    const actText = limit ? `${this.state.actionsUsed}/${limit}` : `${this.state.actionsUsed}`;
    const progressText = `${pct}% • ${actText}`;

    const selectedItem = this.getInteractiveItems().find((i) => i.id === this.state.selectedId);
    const tutorialText = lvl.getTutorialText ? lvl.getTutorialText() : '';

    this.ui.updateHud({
      levelId: lvl.meta.id,
      levelName: lvl.meta.name,
      objective: lvl.meta.objective,
      pressureText,
      pressureClass,
      tideText,
      tideClass,
      contamText,
      contamClass,
      progressText,
      tutorialText,
      hintText: this.state.hintText,
      selected: selectedItem ? {
        label: selectedItem.label,
        status: selectedItem.getStatusText ? selectedItem.getStatusText() : ''
      } : null
    });
  }

  render(ctx, timeSec) {
    if (this.state.screen !== SCREEN_STATES.PLAYING && this.state.screen !== SCREEN_STATES.PAUSED) return;
    const lvl = this.state.levelData;
    if (!lvl) return;

    // Glass conservatory worktable frame
    ctx.save();
    ctx.fillStyle = 'rgba(16, 45, 39, 0.58)';
    ctx.strokeStyle = 'rgba(198, 155, 82, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(14, 14, WORLD_WIDTH - 28, WORLD_HEIGHT - 28, 20);
    ctx.fill();
    ctx.stroke();

    // Subtle etched grid
    ctx.strokeStyle = 'rgba(168, 228, 229, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 64; x < WORLD_WIDTH - 28; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 22);
      ctx.lineTo(x, WORLD_HEIGHT - 22);
      ctx.stroke();
    }
    for (let y = 64; y < WORLD_HEIGHT - 28; y += 64) {
      ctx.beginPath();
      ctx.moveTo(22, y);
      ctx.lineTo(WORLD_WIDTH - 22, y);
      ctx.stroke();
    }
    ctx.restore();

    lvl.tides.render(ctx, timeSec);
    lvl.network.render(ctx, timeSec);
    lvl.pressure.renderGauges(ctx);
    lvl.airflow.render(ctx, this.state.selectedId);
    lvl.sterilization.render(ctx, this.state.selectedId, timeSec);
    if (lvl.core && typeof lvl.core.render === 'function') {
      lvl.core.render(ctx, this.state.selectedId === lvl.core.id, timeSec);
    }

    for (const v of lvl.valves) {
      renderMechanism(ctx, v, this.state.selectedId === v.id, 0.016);
    }
    lvl.spores.render(ctx, timeSec);
  }
}
