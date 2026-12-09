/**
 * Entry point wiring Engine, Game, InputManager, and UIManager.
 */

import { GAME_TITLE, SCREEN_STATES } from './constants.js';
import { Engine } from './engine.js';
import { Game } from './game.js';
import { InputManager } from './input.js';
import { LEVEL_CATALOG } from './levels.js';
import { UIManager } from './ui.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const overlay = document.getElementById('ui-overlay');
  const loadingScreen = document.getElementById('loading-screen');
  const loadingBar = document.getElementById('loading-bar-fill');

  if (!canvas || !overlay) {
    console.error(`[${GAME_TITLE}] Missing core DOM elements.`);
    return;
  }

  let game = null;
  const localProgress = { levels: { 1: { unlocked: true } } };

  const ui = new UIManager(overlay, {
    onPlay: () => game?.startLevel(1),
    onOpenLevels: () => ui.renderLevelCards(LEVEL_CATALOG, localProgress),
    onSelectLevel: (id) => game?.startLevel(id),
    onPause: () => game?.togglePause(),
    onResume: () => game?.togglePause(),
    onRestart: () => game?.restartLevel(),
    onHint: () => game?.requestHint(),
    onActivateSelected: () => {
      const item = game?.getInteractiveItems().find((i) => i.id === game.state.selectedId);
      if (item) game.activateMechanism(item);
    },
    onNextLevel: () => {
      const nextId = (game?.state.currentLevelId || 1) + 1;
      if (LEVEL_CATALOG.some((l) => l.id === nextId)) {
        game.startLevel(nextId);
      }
    },
    onAudioChange: ({ sound }) => ui.showToast(sound ? 'Audio enabled' : 'Audio muted'),
    onResetProgress: () => ui.showToast('Progress cleared')
  });
  ui.renderLevelCards(LEVEL_CATALOG, localProgress);

  const engine = new Engine(canvas, {
    onUpdate: (dt, t) => game?.update(dt, t),
    onRender: (ctx, t, particles) => game?.render(ctx, t, particles)
  });

  game = new Game({ engine, ui });

  new InputManager(canvas, engine, {
    getInteractives: () => game.getInteractiveItems(),
    onInteract: (hit) => game.handleCanvasInteraction(hit),
    onTogglePause: () => game.togglePause(),
    onEscape: () => {
      if (game.state.screen === SCREEN_STATES.PLAYING || game.state.screen === SCREEN_STATES.PAUSED) {
        game.togglePause();
      }
    },
    onRestart: () => {
      if (game.state.screen === SCREEN_STATES.PLAYING) {
        game.restartLevel();
      }
    },
    onHint: () => game.requestHint(),
    onCycleSelection: (dir) => game.cycleSelection(dir),
    onActivateSelected: () => {
      const item = game.getInteractiveItems().find((i) => i.id === game.state.selectedId);
      if (item) game.activateMechanism(item);
    }
  });

  engine.start();

  if (loadingBar) {
    requestAnimationFrame(() => {
      loadingBar.style.width = '100%';
    });
  }

  setTimeout(() => {
    if (loadingScreen) {
      loadingScreen.classList.add('is-hidden');
    }
    game.setScreen(SCREEN_STATES.MENU);
  }, 420);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
