/**
 * Entry point and initial canvas boot sequence for Botanical Collimator.
 */

import { GAME_TITLE, PALETTE } from './constants.js';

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
  return { width, height, dpr };
}

function drawInitialBackdrop(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = window.innerWidth;
  const h = window.innerHeight;

  const grad = ctx.createRadialGradient(w * 0.5, h * 0.28, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
  grad.addColorStop(0, '#1B433B');
  grad.addColorStop(0.55, PALETTE.deepForest);
  grad.addColorStop(1, PALETTE.deepBackground);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle conservatory glass rib lines
  ctx.strokeStyle = 'rgba(168, 228, 229, 0.08)';
  ctx.lineWidth = 1.5;
  const ribs = 6;
  for (let i = 1; i < ribs; i++) {
    const x = (w / ribs) * i;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
}

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const loadingScreen = document.getElementById('loading-screen');
  const loadingBar = document.getElementById('loading-bar-fill');

  if (!canvas) {
    console.error(`[${GAME_TITLE}] Missing #game-canvas element.`);
    return;
  }

  resizeCanvasToViewport(canvas);
  drawInitialBackdrop(canvas);

  window.addEventListener('resize', () => {
    resizeCanvasToViewport(canvas);
    drawInitialBackdrop(canvas);
  });

  // Smooth initial load progress
  if (loadingBar) {
    requestAnimationFrame(() => {
      loadingBar.style.width = '100%';
    });
  }

  setTimeout(() => {
    if (loadingScreen) {
      loadingScreen.classList.add('is-hidden');
    }
  }, 450);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
