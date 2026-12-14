// Staged scenes for screenshots (?shot=title|cast|reel|log). Each is the real
// game state arranged at a representative moment, rendered by the same code.

import { SURFACE_Y, DEPTHS, SPOTS, SPECIES } from './config.js';

function species(id) { return SPECIES.find((s) => s.id === id); }

function seedLog(game) {
  game.log = [
    { species: species('sunfish'), lenCm: 21, kg: 0.1, value: 7 },
    { species: species('perch'), lenCm: 29, kg: 0.3, value: 11 },
    { species: species('trout'), lenCm: 41, kg: 0.8, value: 27 },
  ];
  game.speciesSeen = new Set(['sunfish', 'perch', 'trout']);
  game.coins = 118;
}

export function setupShot(game, name) {
  game.time = 14.2;
  if (name === 'title') {
    game.mode = 'title';
    game.castsLeft = 9;
    seedLog(game);
  } else if (name === 'cast') {
    seedLog(game);
    game.mode = 'wait';
    game.castsLeft = 8;
    game.depthIdx = 1;
    game.spot = SPOTS[1];
    game.bobberX = SPOTS[1].x + 12;
    game.lure = { x: game.bobberX, y: DEPTHS[1].y, vx: 0, vy: 0 };
    game.visitor = {
      catch: { species: species('trout'), lenCm: 44, kg: 0.9, value: 31 },
      x: game.bobberX - 128, y: DEPTHS[1].y + 6,
      phase: 'approach', timer: 0, nibblesLeft: 2, dip: 0,
    };
    game.message = 'Reed Bed — good water. Fish bite faster here.';
    game.messageUntil = game.time + 99;
  } else if (name === 'reel') {
    seedLog(game);
    game.mode = 'reel';
    game.castsLeft = 6;
    game.depthIdx = 1;
    game.bobberX = 700;
    game.lure = { x: 700, y: DEPTHS[1].y, vx: 0, vy: 0 };
    game.hooked = {
      species: species('bass'), lenCm: 51, kg: 1.5, value: 42,
      dist: 352, maxDist: 560, tension: 88,
      surgeIn: 1.4, surging: 1.9,
      x: 670, y: SURFACE_Y + 52,
    };
  } else if (name === 'log') {
    seedLog(game);
    game.log.push(
      { species: species('bass'), lenCm: 48, kg: 1.2, value: 38 },
      { species: species('koi'), lenCm: 52, kg: 1.6, value: 112 },
      { species: species('catfish'), lenCm: 66, kg: 3.2, value: 71 },
    );
    game.speciesSeen = new Set(['sunfish', 'perch', 'trout', 'bass', 'koi', 'catfish']);
    game.coins = 264;
    game.gear = { rod: 1, line: 1, lure: 0 };
    game.mode = 'aim';
    game.castsLeft = 4;
    game.overlay = 'log';
  }
  return game;
}
