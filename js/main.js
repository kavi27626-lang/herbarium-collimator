/**
 * Entry point, conservatory backdrop animation, and UI initialization.
 */

import { GAME_TITLE, PALETTE, SCREEN_STATES } from './constants.js';
import { UIManager } from './ui.js';

const PREVIEW_CHAMBERS = [
  { id: 1, name: 'The First Sterilization', difficulty: 'Easy' },
  { id: 2, name: 'The Tidal Pipework', difficulty: 'Easy–Medium' },
  { id: 3, name: 'The Spore Garden', difficulty: 'Medium' },
  { id: 4, name: 'The Pressure Glasshouse', difficulty: 'Medium–Hard' },
  { id: 5, name: 'The Spore-Tide Labyrinth', difficulty: 'Hard' },
  { id: 6, name: 'The Eternal Conservatory', difficulty: 'Expert' }
];

function createBackdropState() {
  const pollen = Array.from({ length: 34 }, (_, i) => ({
    x: (i * 97) % 1000 / 1000,
    y: (i * 193) % 1000 / 1000,
    r: 1.4 + (i % 4) * 0.85,
    speedY: 0.012 + (i % 5) * 0.004,
    phase: i * 0.7,
    cyan: i % 3 === 0
  }));

  const fronds = Array.from({ length: 8 }, (_, i) => ({
    side: i % 2 === 0 ? 0 : 1,
    yRatio: 0.14 + (i % 4) * 0.22,
    length: 70 + (i % 3) * 28,
    phase: i * 0.9
  }));

  return { pollen, fronds };
}

function resizeCanvasToViewport(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  return { width, height };
}

function renderConservatoryBackdrop(ctx, w, h, timeSec, state) {
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.22, 20, w * 0.5, h * 0.52, Math.max(w, h) * 0.85);
  grad.addColorStop(0, '#1D4940');
  grad.addColorStop(0.52, PALETTE.deepForest);
  grad.addColorStop(1, PALETTE.deepBackground);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Arched conservatory glass ribs
  ctx.save();
  ctx.strokeStyle = 'rgba(168, 228, 229, 0.09)';
  ctx.lineWidth = 1.5;
  const cols = Math.max(4, Math.floor(w / 140));
  for (let i = 1; i < cols; i++) {
    const x = (w / cols) * i;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  // Brass dome arch
  ctx.strokeStyle = 'rgba(198, 155, 82, 0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.95, Math.min(w, h) * 0.72, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // Diagonal glass reflection sheen
  const sheenGrad = ctx.createLinearGradient(0, 0, w * 0.7, h * 0.7);
  sheenGrad.addColorStop(0, 'rgba(168, 228, 229, 0.06)');
  sheenGrad.addColorStop(0.5, 'rgba(168, 228, 229, 0)');
  ctx.fillStyle = sheenGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.48, 0);
  ctx.lineTo(w * 0.18, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Animated botanical fronds framing the glasshouse
  for (const f of state.fronds) {
    const sway = Math.sin(timeSec * 0.9 + f.phase) * 0.14;
    const baseX = f.side === 0 ? -6 : w + 6;
    const baseY = h * f.yRatio;
    const dir = f.side === 0 ? 1 : -1;

    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.rotate(sway);
    ctx.fillStyle = 'rgba(57, 123, 88, 0.28)';
    ctx.strokeStyle = 'rgba(167, 198, 161, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(dir * f.length * 0.55, -24, dir * f.length, -4);
    ctx.quadraticCurveTo(dir * f.length * 0.55, 22, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Floating glowing pollen & spore specks
  for (const p of state.pollen) {
    const px = ((p.x + Math.sin(timeSec * 0.4 + p.phase) * 0.025 + 1) % 1) * w;
    const py = ((p.y - timeSec * p.speedY % 1) + 1) % 1 * h;
    ctx.fillStyle = p.cyan ? 'rgba(168, 228, 229, 0.36)' : 'rgba(140, 226, 162, 0.34)';
    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const overlay = document.getElementById('ui-overlay');
  const loadingScreen = document.getElementById('loading-screen');
  const loadingBar = document.getElementById('loading-bar-fill');

  if (!canvas || !overlay) {
    console.error(`[${GAME_TITLE}] Missing core DOM elements.`);
    return;
  }

  let viewport = resizeCanvasToViewport(canvas);
  const backdropState = createBackdropState();

  const ui = new UIManager(overlay, {
    onPlay: () => ui.showToast('Preparing Chamber 1: The First Sterilization…'),
    onOpenLevels: () => ui.renderLevelCards(PREVIEW_CHAMBERS, { levels: { 1: { unlocked: true } } }),
    onSelectLevel: (id) => ui.showToast(`Selected Chamber ${id}`),
    onAudioChange: ({ sound }) => ui.showToast(sound ? 'Audio enabled' : 'Audio muted'),
    onResetProgress: () => ui.showToast('Progress cleared')
  });
  ui.renderLevelCards(PREVIEW_CHAMBERS, { levels: { 1: { unlocked: true } } });

  window.addEventListener('resize', () => {
    viewport = resizeCanvasToViewport(canvas);
  });

  const ctx = canvas.getContext('2d');
  const startTime = performance.now();
  function frame(now) {
    const t = (now - startTime) / 1000;
    if (ctx) {
      renderConservatoryBackdrop(ctx, viewport.width, viewport.height, t, backdropState);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  if (loadingBar) {
    requestAnimationFrame(() => {
      loadingBar.style.width = '100%';
    });
  }

  setTimeout(() => {
    if (loadingScreen) {
      loadingScreen.classList.add('is-hidden');
    }
    ui.showScreen(SCREEN_STATES.MENU);
  }, 420);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
