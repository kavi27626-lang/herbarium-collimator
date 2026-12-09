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
