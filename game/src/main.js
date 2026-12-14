// DUSKLINE boot: canvas, fixed-step loop, screenshot scenes.

import { createGame, update } from './game.js';
import { draw } from './render.js';
import { createInput } from './input.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const game = createGame(seed);
const shot = params.get('shot');
if (shot) setupShot(game, shot);
const input = createInput(canvas);

// Exposed for automated play-testing.
window.__duskline = game;

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  acc += dt;
  let first = true;
  while (acc >= STEP) {
    update(game, STEP, first ? input : { held: input.held, pressed: false, released: false, keys: new Set() });
    first = false;
    acc -= STEP;
  }
  input.endFrame();
  draw(ctx, game);
}
requestAnimationFrame(frame);
