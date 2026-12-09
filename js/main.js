/**
 * Entry point wiring Engine, Game, and UIManager.
 */

import { GAME_TITLE, SCREEN_STATES } from './constants.js';
import { Engine } from './engine.js';
import { Game } from './game.js';
import { InputManager } from './input.js';
import { UIManager } from './ui.js';

const PREVIEW_CHAMBERS = [
  { id: 1, name: 'The First Sterilization', difficulty: 'Easy' },
  { id: 2, name: 'The Tidal Pipework', difficulty: 'Easy–Medium' },
  { id: 3, name: 'The Spore Garden', difficulty: 'Medium' },
  { id: 4, name: 'The Pressure Glasshouse', difficulty: 'Medium–Hard' },
  { id: 5, name: 'The Spore-Tide Labyrinth', difficulty: 'Hard' },
  { id: 6, name: 'The Eternal Conservatory', difficulty: 'Expert' }
];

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

  const ui = new UIManager(overlay, {
    onPlay: () => game?.startDemoPreview(1),
    onOpenLevels: () => ui.renderLevelCards(PREVIEW_CHAMBERS, { levels: { 1: { unlocked: true } } }),
    onSelectLevel: (id) => game?.startDemoPreview(id),
    onAudioChange: ({ sound }) => ui.showToast(sound ? 'Audio enabled' : 'Audio muted'),
    onResetProgress: () => ui.showToast('Progress cleared')
  });
  ui.renderLevelCards(PREVIEW_CHAMBERS, { levels: { 1: { unlocked: true } } });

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
        game.startDemoPreview(game.state.currentLevelId);
      }
    },
    onHint: () => ui.showToast('Hint system coming online with chamber levels.'),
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
