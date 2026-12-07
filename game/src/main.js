import { World } from './world.js';
import { render } from './render.js';
import { InputManager } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const input = new InputManager();

// Parse query params for seed and shot staging
const params = new URLSearchParams(window.location.search);
const seedParam = parseInt(params.get('seed') ?? '12345', 10);
const shotParam = params.get('shot');

const world = new World(seedParam);

let bestScore = 0;
try {
  bestScore = parseInt(localStorage.getItem('golden_boot_best') ?? '0', 10);
} catch {}

if (shotParam) {
  stageShot(shotParam, world);
  // Paint twice to ensure render stability
  render(ctx, world);
  render(ctx, world);
  window.__shotReady = true;
} else {
  // Normal game loop
  let lastTime = performance.now();
  const fpsInterval = 1000 / 60;

  function loop(timestamp) {
    const elapsed = timestamp - lastTime;
    if (elapsed >= fpsInterval) {
      lastTime = timestamp - (elapsed % fpsInterval);

      input.update();
      world.step(input);
      render(ctx, world);

      try {
        if (world.scoreHome > bestScore) {
          bestScore = world.scoreHome;
          localStorage.setItem('golden_boot_best', bestScore.toString());
        }
      } catch {}
    }
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
}
