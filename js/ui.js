/**
 * UI Manager — Handles Main Menu, Level Selection, Guide, Settings, Credits,
 * and screen transitions.
 */

import { SCREEN_STATES } from './constants.js';

export class UIManager {
  constructor(overlayEl, callbacks = {}) {
    this.overlay = overlayEl;
    this.callbacks = callbacks;
    this.currentScreen = SCREEN_STATES.MENU;
    this.soundEnabled = true;
    this.musicEnabled = true;
    this.volume = 0.65;
    this.screens = new Map();
    this.toastTimer = null;
    this._buildScreens();
  }

  _buildScreens() {
    this.overlay.innerHTML = '';

    // 1. Main Menu
    const menu = this._createScreen(SCREEN_STATES.MENU, `
      <div class="conservatory-panel">
        <div class="menu-hero">
          <div class="menu-emblem" aria-hidden="true"></div>
          <div class="menu-kicker">Pressed-Flora Autoclave Conservatory</div>
          <h1 class="menu-title">BOTANICAL COLLIMATOR</h1>
          <p class="menu-tagline">
            Calibrate copper pressure manifolds, master EBB &amp; FLOOD tidal reversals,
            and shield delicate botanical trays from airborne spores.
          </p>
        </div>
        <div class="menu-actions">
          <button class="btn btn-primary" data-action="play">▶ Enter Conservatory (Play)</button>
          <button class="btn" data-action="levels">◈ Level Selection (6 Chambers)</button>
          <div class="menu-row">
            <button class="btn" data-action="how-to-play">? How to Play</button>
            <button class="btn" data-action="settings">⚙ Settings</button>
          </div>
          <div class="menu-row">
            <button class="btn btn-ghost" data-action="toggle-sound" id="menu-sound-btn">🔊 Sound: ON</button>
            <button class="btn btn-ghost" data-action="credits">✦ Credits</button>
          </div>
        </div>
      </div>
    `);

    // 2. Level Selection Shell
    const levels = this._createScreen(SCREEN_STATES.LEVEL_SELECT, `
      <div class="conservatory-panel">
        <div class="panel-header">
          <h2 class="panel-title">CONSERVATORY CHAMBERS</h2>
          <button class="btn btn-small btn-ghost" data-action="back-menu">← Menu</button>
        </div>
        <div id="level-grid" class="level-grid"></div>
      </div>
    `);

    // 3. How to Play
    const guide = this._createScreen(SCREEN_STATES.HOW_TO_PLAY, `
      <div class="conservatory-panel">
        <div class="panel-header">
          <h2 class="panel-title">ENGINEER FIELD MANUAL</h2>
          <button class="btn btn-small btn-ghost" data-action="back">← Back</button>
        </div>
        <div class="guide-list">
          <div class="guide-card">
            <h3>1. Pressure &amp; Autoclave Network</h3>
            <p>Open directional and isolation valves to route steam pressure from boilers into botanical trays. Keep every chamber inside its green SAFE pressure band.</p>
          </div>
          <div class="guide-card">
            <h3>2. EBB &amp; FLOOD Tidal Currents</h3>
            <p>Tidal currents periodically reverse between EBB and FLOOD. Watch the tidal countdown and adjust bypass or directional valves before pressure surges.</p>
          </div>
          <div class="guide-card">
            <h3>3. Spore Drift &amp; Sealed Trays</h3>
            <p>Tap a tray to SEAL it before pressurizing. Unsealed trays absorb floating spores and cannot sterilize. Use protective barriers and airflow regulators to deflect spore clouds.</p>
          </div>
          <div class="guide-card">
            <h3>4. Controls</h3>
            <p><strong>Desktop:</strong> Click mechanisms to toggle/adjust, Space to pause/resume, R to restart, H for hint, Esc for menu.<br><strong>Mobile:</strong> Tap mechanisms directly or use the bottom control bar.</p>
          </div>
        </div>
        <button class="btn btn-primary" data-action="back" style="width:100%">Got It — Ready to Operate</button>
      </div>
    `);

    // 4. Settings
    const settings = this._createScreen(SCREEN_STATES.SETTINGS, `
      <div class="conservatory-panel">
        <div class="panel-header">
          <h2 class="panel-title">LABORATORY SETTINGS</h2>
          <button class="btn btn-small btn-ghost" data-action="back">← Back</button>
        </div>
        <div class="setting-row">
          <label for="setting-music">Conservatory Ambient Music</label>
          <button class="btn btn-small" id="setting-music" data-action="toggle-music">Music: ON</button>
        </div>
        <div class="setting-row">
          <label for="setting-sfx">Mechanical &amp; Steam SFX</label>
          <button class="btn btn-small" id="setting-sfx" data-action="toggle-sound">SFX: ON</button>
        </div>
        <div class="setting-row">
          <label for="setting-volume">Master Audio Volume</label>
          <input class="range-input" id="setting-volume" type="range" min="0" max="100" value="65" />
        </div>
        <div class="setting-row" style="border-bottom:none;">
          <label>Saved Research Progress</label>
          <button class="btn btn-small btn-danger" data-action="reset-progress">Reset Progress</button>
        </div>
      </div>
    `);

    // 5. Credits
    const credits = this._createScreen(SCREEN_STATES.CREDITS, `
      <div class="conservatory-panel">
        <div class="panel-header">
          <h2 class="panel-title">CREDITS</h2>
          <button class="btn btn-small btn-ghost" data-action="back-menu">← Menu</button>
        </div>
        <div class="guide-list">
          <div class="guide-card">
            <h3>BOTANICAL COLLIMATOR</h3>
            <p>Original 2D Puzzle Adventure built with HTML5 Canvas, ES6+ JavaScript, procedural Web Audio synthesis, and PWA offline support.</p>
          </div>
          <div class="guide-card">
            <h3>Art &amp; Simulation Architecture</h3>
            <p>Procedural brass-and-glass conservatory rendering, deterministic pressure physics, EBB/FLOOD tidal mechanics, and spore-drift aerodynamics.</p>
          </div>
        </div>
      </div>
    `);

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'toast-banner';
    this.overlay.appendChild(this.toastEl);

    this.screens.set(SCREEN_STATES.MENU, menu);
    this.screens.set(SCREEN_STATES.LEVEL_SELECT, levels);
    this.screens.set(SCREEN_STATES.HOW_TO_PLAY, guide);
    this.screens.set(SCREEN_STATES.SETTINGS, settings);
    this.screens.set(SCREEN_STATES.CREDITS, credits);

    // 6. Gameplay HUD
    const hud = document.createElement('section');
    hud.className = 'hud-layer';
    hud.innerHTML = `
      <div class="hud-top">
        <div class="hud-bar">
          <div class="hud-title-block">
            <div class="hud-level-name" id="hud-level-name">Chamber 1</div>
            <div class="hud-objective" id="hud-objective">Objective</div>
          </div>
          <div class="hud-controls">
            <button class="hud-icon-btn" data-action="hint" title="Hint (H)" aria-label="Hint">?</button>
            <button class="hud-icon-btn" data-action="restart" title="Restart (R)" aria-label="Restart">↻</button>
            <button class="hud-icon-btn" data-action="pause" title="Pause (Space/Esc)" aria-label="Pause">❚❚</button>
          </div>
        </div>
        <div class="hud-metrics">
          <div class="hud-pill">
            <span class="hud-pill-label">Pressure</span>
            <span class="hud-pill-val" id="hud-pressure">0 kPa</span>
          </div>
          <div class="hud-pill">
            <span class="hud-pill-label">Tidal State</span>
            <span class="hud-pill-val" id="hud-tide">EBB 18s</span>
          </div>
          <div class="hud-pill">
            <span class="hud-pill-label">Contam</span>
            <span class="hud-pill-val" id="hud-contam">0.0%</span>
          </div>
          <div class="hud-pill">
            <span class="hud-pill-label">Sterilize / Act</span>
            <span class="hud-pill-val" id="hud-progress">0% • 0</span>
          </div>
        </div>
      </div>
      <div class="hud-bottom">
        <div class="inspector-bar" id="inspector-bar">
          <div class="inspector-info">
            <div class="inspector-title" id="inspector-title">Tap a Valve, Regulator, or Tray</div>
            <div class="inspector-detail" id="inspector-detail">Inspect or operate mechanisms directly on the conservatory grid.</div>
          </div>
          <div class="inspector-actions">
            <button class="btn btn-small btn-primary" id="inspector-act-btn" data-action="activate-selected" disabled>Operate</button>
          </div>
        </div>
        <div class="hint-banner hidden" id="hud-hint-banner"></div>
      </div>
    `;
    this.overlay.appendChild(hud);
    this.hudEl = hud;

    // 7. Pause Modal
    const pause = this._createScreen(SCREEN_STATES.PAUSED, `
      <div class="conservatory-panel">
        <div class="panel-header">
          <h2 class="panel-title">CHAMBER PAUSED</h2>
        </div>
        <div class="menu-actions">
          <button class="btn btn-primary" data-action="resume">▶ Resume Simulation</button>
          <button class="btn" data-action="restart">↻ Restart Chamber</button>
          <button class="btn" data-action="how-to-play">? How to Play</button>
          <button class="btn" data-action="settings">⚙ Settings</button>
          <button class="btn btn-ghost" data-action="back-menu">← Main Menu</button>
        </div>
      </div>
    `);

    // 8. Level Complete Screen
    const complete = this._createScreen(SCREEN_STATES.LEVEL_COMPLETE, `
      <div class="conservatory-panel">
        <div class="panel-header">
          <h2 class="panel-title" id="complete-title">CHAMBER STERILIZED</h2>
          <div class="level-stars" id="complete-stars">★★★</div>
        </div>
        <div class="stat-grid" id="complete-stats"></div>
        <div class="menu-actions">
          <button class="btn btn-primary" data-action="next-level" id="next-level-btn">Next Chamber →</button>
          <div class="menu-row">
            <button class="btn" data-action="restart">↻ Replay</button>
            <button class="btn" data-action="levels">◈ Levels</button>
          </div>
        </div>
      </div>
    `);

    // 9. Game Over Screen
    const gameOver = this._createScreen(SCREEN_STATES.GAME_OVER, `
      <div class="conservatory-panel">
        <div class="panel-header">
          <h2 class="panel-title" style="color:var(--color-danger-red)">CONTAINMENT FAILURE</h2>
        </div>
        <p id="gameover-reason" class="menu-tagline" style="margin-bottom:18px;max-width:none;"></p>
        <div class="menu-actions">
          <button class="btn btn-primary" data-action="restart">↻ Retry Chamber</button>
          <div class="menu-row">
            <button class="btn" data-action="levels">◈ Levels</button>
            <button class="btn btn-ghost" data-action="back-menu">← Main Menu</button>
          </div>
        </div>
      </div>
    `);

    // 10. Final Victory Screen
    const victory = this._createScreen(SCREEN_STATES.FINAL_VICTORY, `
      <div class="conservatory-panel">
        <div class="menu-hero">
          <div class="menu-emblem" aria-hidden="true"></div>
          <div class="menu-kicker">Botanical Collimator Restored</div>
          <h2 class="menu-title">THE ETERNAL CONSERVATORY</h2>
          <p class="menu-tagline">All six chambers sterilized and harmonic pressure restored across the ancient glass facility!</p>
        </div>
        <div class="stat-grid" id="victory-stats"></div>
        <div class="menu-actions">
          <button class="btn btn-primary" data-action="levels">◈ Chamber Archive</button>
          <button class="btn btn-ghost" data-action="back-menu">← Main Menu</button>
        </div>
      </div>
    `);

    this.screens.set(SCREEN_STATES.PAUSED, pause);
    this.screens.set(SCREEN_STATES.LEVEL_COMPLETE, complete);
    this.screens.set(SCREEN_STATES.GAME_OVER, gameOver);
    this.screens.set(SCREEN_STATES.FINAL_VICTORY, victory);

    this._bindEvents();
    this.showScreen(SCREEN_STATES.MENU);
  }

  _createScreen(key, html) {
    const el = document.createElement('section');
    el.className = 'screen';
    el.dataset.screen = key;
    el.innerHTML = html;
    this.overlay.appendChild(el);
    return el;
  }

  _bindEvents() {
    this.overlay.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;

      switch (action) {
        case 'play':
          this.callbacks.onPlay?.();
          break;
        case 'levels':
          this.callbacks.onOpenLevels?.();
          this.showScreen(SCREEN_STATES.LEVEL_SELECT);
          break;
        case 'how-to-play':
          this.previousScreen = this.currentScreen;
          this.showScreen(SCREEN_STATES.HOW_TO_PLAY);
          break;
        case 'settings':
          this.previousScreen = this.currentScreen;
          this.showScreen(SCREEN_STATES.SETTINGS);
          break;
        case 'credits':
          this.showScreen(SCREEN_STATES.CREDITS);
          break;
        case 'back-menu':
          this.showScreen(SCREEN_STATES.MENU);
          break;
        case 'back':
          this.showScreen(this.previousScreen || SCREEN_STATES.MENU);
          break;
        case 'toggle-sound':
          this.soundEnabled = !this.soundEnabled;
          this._syncAudioLabels();
          this.callbacks.onAudioChange?.({ sound: this.soundEnabled, music: this.musicEnabled, volume: this.volume });
          break;
        case 'toggle-music':
          this.musicEnabled = !this.musicEnabled;
          this._syncAudioLabels();
          this.callbacks.onAudioChange?.({ sound: this.soundEnabled, music: this.musicEnabled, volume: this.volume });
          break;
        case 'reset-progress':
          this.callbacks.onResetProgress?.();
          break;
        case 'pause':
          this.callbacks.onPause?.();
          break;
        case 'resume':
          this.callbacks.onResume?.();
          break;
        case 'restart':
          this.callbacks.onRestart?.();
          break;
        case 'hint':
          this.callbacks.onHint?.();
          break;
        case 'activate-selected':
          this.callbacks.onActivateSelected?.();
          break;
        case 'next-level':
          this.callbacks.onNextLevel?.();
          break;
        default:
          break;
      }
    });

    const volInput = this.overlay.querySelector('#setting-volume');
    if (volInput) {
      volInput.addEventListener('input', (e) => {
        this.volume = Number(e.target.value) / 100;
        this.callbacks.onAudioChange?.({ sound: this.soundEnabled, music: this.musicEnabled, volume: this.volume });
      });
    }
  }

  _syncAudioLabels() {
    const menuBtn = this.overlay.querySelector('#menu-sound-btn');
    const sfxBtn = this.overlay.querySelector('#setting-sfx');
    const musicBtn = this.overlay.querySelector('#setting-music');
    if (menuBtn) menuBtn.textContent = this.soundEnabled ? '🔊 Sound: ON' : '🔇 Sound: OFF';
    if (sfxBtn) sfxBtn.textContent = this.soundEnabled ? 'SFX: ON' : 'SFX: OFF';
    if (musicBtn) musicBtn.textContent = this.musicEnabled ? 'Music: ON' : 'Music: OFF';
  }

  renderLevelCards(levelsData = [], progress = {}) {
    const grid = this.overlay.querySelector('#level-grid');
    if (!grid) return;
    grid.innerHTML = '';

    for (const lvl of levelsData) {
      const rec = progress.levels?.[lvl.id] || {};
      const unlocked = lvl.id === 1 || Boolean(rec.unlocked);
      const stars = rec.stars || 0;
      const starText = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      const statusText = rec.completed ? `Best: ${rec.bestScore || 0} pts` : unlocked ? 'Unlocked' : '🔒 Locked';

      const card = document.createElement('button');
      card.className = 'level-card';
      card.disabled = !unlocked;
      card.innerHTML = `
        <div>
          <div class="level-card-title">${lvl.id}. ${lvl.name}</div>
          <div class="level-card-meta">${lvl.difficulty} • ${statusText}</div>
        </div>
        <div class="level-stars" aria-label="${stars} out of 3 stars">${starText}</div>
      `;
      card.addEventListener('click', () => {
        if (unlocked) this.callbacks.onSelectLevel?.(lvl.id);
      });
      grid.appendChild(card);
    }
  }

  showScreen(screenKey) {
    this.currentScreen = screenKey;
    for (const [key, el] of this.screens.entries()) {
      el.classList.toggle('is-active', key === screenKey);
    }
    if (this.hudEl) {
      this.hudEl.classList.toggle('is-active', screenKey === SCREEN_STATES.PLAYING || screenKey === SCREEN_STATES.PAUSED);
    }
  }

  updateHud(snapshot) {
    if (!this.hudEl || !snapshot) return;
    const set = (id, text, cls) => {
      const el = this.hudEl.querySelector(`#${id}`);
      if (!el) return;
      el.textContent = text;
      if (cls !== undefined) el.className = `hud-pill-val ${cls}`;
    };

    set('hud-level-name', `${snapshot.levelId}. ${snapshot.levelName}`);
    set('hud-objective', snapshot.objective);
    set('hud-pressure', snapshot.pressureText, snapshot.pressureClass);
    set('hud-tide', snapshot.tideText, snapshot.tideClass);
    set('hud-contam', snapshot.contamText, snapshot.contamClass);
    set('hud-progress', snapshot.progressText);

    const titleEl = this.hudEl.querySelector('#inspector-title');
    const detailEl = this.hudEl.querySelector('#inspector-detail');
    const actBtn = this.hudEl.querySelector('#inspector-act-btn');
    if (titleEl && detailEl && actBtn) {
      if (snapshot.selected) {
        titleEl.textContent = snapshot.selected.label;
        detailEl.textContent = snapshot.selected.status;
        actBtn.disabled = false;
      } else {
        titleEl.textContent = snapshot.tutorialText || 'Tap a Valve, Regulator, or Tray';
        detailEl.textContent = snapshot.tutorialText ? 'Follow chamber protocol or tap any mechanism.' : 'Tap any mechanism to operate or inspect it.';
        actBtn.disabled = true;
      }
    }

    const hintEl = this.hudEl.querySelector('#hud-hint-banner');
    if (hintEl) {
      if (snapshot.hintText) {
        hintEl.textContent = `Hint: ${snapshot.hintText}`;
        hintEl.classList.remove('hidden');
      } else {
        hintEl.classList.add('hidden');
      }
    }
  }

  showLevelComplete(result, hasNext) {
    const stars = '★'.repeat(result.stars || 1) + '☆'.repeat(3 - (result.stars || 1));
    const starsEl = this.overlay.querySelector('#complete-stars');
    const titleEl = this.overlay.querySelector('#complete-title');
    const statsEl = this.overlay.querySelector('#complete-stats');
    const nextBtn = this.overlay.querySelector('#next-level-btn');
    if (starsEl) starsEl.textContent = stars;
    if (titleEl) titleEl.textContent = `CHAMBER ${result.levelId} STERILIZED`;
    if (nextBtn) nextBtn.style.display = hasNext ? 'inline-flex' : 'none';
    if (statsEl) {
      statsEl.innerHTML = `
        <div class="stat-box"><div class="stat-box-label">Total Score</div><div class="stat-box-val">${result.score} pts</div></div>
        <div class="stat-box"><div class="stat-box-label">Trays Sterilized</div><div class="stat-box-val">${result.traysDone}/${result.traysTotal}</div></div>
        <div class="stat-box"><div class="stat-box-label">Stability</div><div class="stat-box-val">${Math.round(result.stability * 100)}%</div></div>
        <div class="stat-box"><div class="stat-box-label">Contamination</div><div class="stat-box-val">${result.contamination.toFixed(1)}%</div></div>
        <div class="stat-box"><div class="stat-box-label">Time Taken</div><div class="stat-box-val">${result.time.toFixed(1)}s</div></div>
        <div class="stat-box"><div class="stat-box-label">Actions Used</div><div class="stat-box-val">${result.actions}</div></div>
      `;
    }
    this.showScreen(SCREEN_STATES.LEVEL_COMPLETE);
  }

  showGameOver(reason) {
    const el = this.overlay.querySelector('#gameover-reason');
    if (el) el.textContent = reason;
    this.showScreen(SCREEN_STATES.GAME_OVER);
  }

  showFinalVictory(result) {
    const statsEl = this.overlay.querySelector('#victory-stats');
    if (statsEl) {
      statsEl.innerHTML = `
        <div class="stat-box"><div class="stat-box-label">Final Score</div><div class="stat-box-val">${result.score} pts</div></div>
        <div class="stat-box"><div class="stat-box-label">Stability</div><div class="stat-box-val">${Math.round(result.stability * 100)}%</div></div>
        <div class="stat-box"><div class="stat-box-label">Contamination</div><div class="stat-box-val">${result.contamination.toFixed(1)}%</div></div>
        <div class="stat-box"><div class="stat-box-label">Completion Time</div><div class="stat-box-val">${result.time.toFixed(1)}s</div></div>
      `;
    }
    this.showScreen(SCREEN_STATES.FINAL_VICTORY);
  }

  showToast(message, duration = 2400) {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.classList.add('is-visible');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.remove('is-visible');
    }, duration);
  }
}
