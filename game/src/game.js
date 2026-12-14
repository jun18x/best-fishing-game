// DUSKLINE game state and rules: casting, bites, the reel-in fight, gear and the day loop.

import { W, SURFACE_Y, DOCK_EDGE, CASTS_PER_DAY, DEPTHS, SPOTS, SPECIES, UPGRADES } from './config.js';
import { makeRng, range, pick } from './random.js';
import { sfx, setMuted, isMuted } from './audio.js';

export function createGame(seed = 1) {
  const rng = makeRng(seed);
  const game = {
    rng,
    mode: 'title',           // title | aim | charge | cast | wait | bite | reel | caught | results
    overlay: null,           // null | shop | log
    time: 0,
    castsLeft: CASTS_PER_DAY,
    coins: 0,
    log: [],                 // today's catches: {species, lenCm, kg, value}
    speciesSeen: new Set(),
    gear: { rod: 0, line: 0, lure: 0 },
    power: 0, powerDir: 1,
    castAnim: 0,
    lure: { x: 0, y: 0, vx: 0, vy: 0 },
    bobberX: 0,
    depthIdx: 1,
    spot: null,
    visitor: null,           // fish investigating the lure
    visitorTimer: 0,
    biteWindow: 0,
    hooked: null,            // {species, lenCm, kg, value, dist, maxDist, tension, surgeIn, surging, x, y}
    lastCatch: null,
    message: '', messageUntil: 0,
    ripples: [], splashes: [],
    ambient: [],
    reelClickT: 0,
  };
  for (let i = 0; i < 8; i++) game.ambient.push(spawnAmbient(game, true));
  return game;
}

function spawnAmbient(game, anywhere = false) {
  const rng = game.rng;
  const species = pick(rng, SPECIES.slice(0, 5));
  const dir = rng() < 0.5 ? 1 : -1;
  return {
    species,
    x: anywhere ? range(rng, 360, W - 40) : (dir > 0 ? 330 : W + 60),
    y: range(rng, SURFACE_Y + 46, 668),
    dir,
    speed: range(rng, 14, 34),
    len: range(rng, 38, 68),
    phase: range(rng, 0, 6.28),
  };
}

export function dayProgress(game) {
  return 1 - game.castsLeft / CASTS_PER_DAY;
}

function say(game, text, secs = 2.4) {
  game.message = text;
  game.messageUntil = game.time + secs;
}

function addRipple(game, x, big = false) {
  game.ripples.push({ x, r: big ? 8 : 4, max: big ? 64 : 34, a: 0.55 });
}

function addSplash(game, x, n = 14, power = 1) {
  for (let i = 0; i < n; i++) {
    game.splashes.push({
      x: x + range(game.rng, -8, 8), y: SURFACE_Y,
      vx: range(game.rng, -70, 70) * power, vy: range(game.rng, -230, -90) * power,
      life: range(game.rng, 0.35, 0.7),
    });
  }
  addRipple(game, x, true);
}

function rollSpecies(game) {
  const rng = game.rng;
  const dusk = dayProgress(game);
  const rareBoost = 1 + dusk * 1.6 + game.gear.lure * 0.55 + (game.spot ? 0.9 : 0);
  let total = 0;
  const weights = SPECIES.map((s) => {
    let w = s.weight;
    if (!s.depths.includes(game.depthIdx)) w *= 0.12;
    if (s.rarity >= 2) w *= rareBoost;
    else if (s.rarity === 1) w *= 1 + (rareBoost - 1) * 0.5;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

function makeCatch(game, species) {
  const rng = game.rng;
  const t = Math.pow(rng(), 1.6);                    // big ones are uncommon
  const lenCm = Math.round(species.len[0] + t * (species.len[1] - species.len[0]));
  const kg = Math.round(Math.pow(lenCm / 100, 3) * 11 * 10) / 10;
  const value = Math.max(2, Math.round(species.value * (0.65 + t * 1.15)));
  return { species, lenCm, kg, value };
}

function scheduleVisitor(game) {
  const base = range(game.rng, 2.6, 6.2);
  game.visitorTimer = base / (1 + game.gear.lure * 0.32) / (game.spot ? 1.55 : 1);
}

function startCast(game) {
  const maxCast = 545 + game.gear.rod * 78;
  const targetX = Math.min(1185, 435 + game.power * maxCast);
  const x0 = 392, y0 = 288;                            // rod tip, roughly
  const T = 0.85 + game.power * 0.55;
  const g = 920;
  game.lure = {
    x: x0, y: y0,
    vx: (targetX - x0) / T,
    vy: (SURFACE_Y - y0 - 0.5 * g * T * T) / T,
  };
  game.mode = 'cast';
  game.castAnim = 0;
  sfx.cast();
}

function landLure(game) {
  game.bobberX = game.lure.x;
  game.lure.y = DEPTHS[game.depthIdx].y;
  game.castsLeft -= 1;
  game.spot = SPOTS.find((s) => Math.abs(s.x - game.bobberX) <= s.radius) || null;
  game.mode = 'wait';
  game.visitor = null;
  scheduleVisitor(game);
  addSplash(game, game.bobberX, 10, 0.7);
  sfx.plop();
  if (game.spot) say(game, `${game.spot.name} — good water. Fish bite faster here.`);
}

function endCast(game) {
  game.visitor = null;
  game.hooked = null;
  game.spot = null;
  game.mode = game.castsLeft > 0 ? 'aim' : 'results';
  if (game.mode === 'results') say(game, 'The sun is down. Time to count the day.', 4);
}

function hookFish(game) {
  const v = game.visitor;
  const dist = game.bobberX - DOCK_EDGE;
  game.hooked = {
    ...v.catch,
    dist, maxDist: dist + 90,
    tension: 26,
    surgeIn: range(game.rng, 1.1, 2.0),
    surging: 0,
    x: game.lure.x, y: game.lure.y,
  };
  game.visitor = null;
  game.mode = 'reel';
  addSplash(game, game.bobberX, 16, 1);
  sfx.hook();
  say(game, `Hooked a ${v.catch.species.name}!`, 1.6);
}

function landCatch(game) {
  const h = game.hooked;
  const entry = { species: h.species, lenCm: h.lenCm, kg: h.kg, value: h.value };
  game.lastCatch = { ...entry, isNew: !game.speciesSeen.has(h.species.id) };
  game.speciesSeen.add(h.species.id);
  game.log.push(entry);
  game.coins += h.value;
  game.hooked = null;
  game.mode = 'caught';
  addSplash(game, DOCK_EDGE + 26, 22, 1.15);
  sfx.caught(h.species.rarity);
  sfx.coin();
}

function buyUpgrade(game, idx) {
  const up = UPGRADES[idx];
  const level = game.gear[up.id];
  if (level >= up.costs.length) { say(game, `${up.name} is already top quality.`); sfx.denied(); return; }
  const cost = up.costs[level];
  if (game.coins < cost) { say(game, `Need ${cost} coins for ${up.name}.`); sfx.denied(); return; }
  game.coins -= cost;
  game.gear[up.id] += 1;
  say(game, `${up.name} upgraded to Lv${game.gear[up.id]}!`);
  sfx.buy();
}

function newDay(game) {
  game.castsLeft = CASTS_PER_DAY;
  game.log = [];
  game.lastCatch = null;
  game.mode = 'aim';
  say(game, 'A new evening on the lake. Twelve casts till dark.', 3);
}

export function update(game, dt, input) {
  game.time += dt;
  const rng = game.rng;

  // Ambient fish always swim.
  for (let i = 0; i < game.ambient.length; i++) {
    const f = game.ambient[i];
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(game.time * 0.7 + f.phase) * 6 * dt;
    if (f.x < 300 || f.x > W + 80) game.ambient[i] = spawnAmbient(game);
  }
  for (const r of game.ripples) { r.r += 46 * dt; r.a *= Math.pow(0.25, dt); }
  game.ripples = game.ripples.filter((r) => r.r < r.max && r.a > 0.02);
  for (const p of game.splashes) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 640 * dt; p.life -= dt;
  }
  game.splashes = game.splashes.filter((p) => p.life > 0 && p.y < SURFACE_Y + 6);
  if (game.rng() < dt * 0.5) addRipple(game, range(rng, 380, W - 60));

  if (input.keys.has('m')) { setMuted(!isMuted()); say(game, isMuted() ? 'Sound off' : 'Sound on', 1.2); }

  // Overlays pause the action.
  if (game.overlay) {
    if (game.overlay === 'shop') {
      if (input.keys.has('1')) buyUpgrade(game, 0);
      if (input.keys.has('2')) buyUpgrade(game, 1);
      if (input.keys.has('3')) buyUpgrade(game, 2);
    }
    if (input.keys.has('b') || input.keys.has('l') || input.keys.has('escape') || input.keys.has('enter')) {
      game.overlay = null;
    }
    return;
  }
  if ((game.mode === 'aim' || game.mode === 'title' || game.mode === 'results')) {
    if (input.keys.has('b')) { game.overlay = 'shop'; return; }
    if (input.keys.has('l')) { game.overlay = 'log'; return; }
  }

  switch (game.mode) {
    case 'title':
      if (input.pressed || input.keys.has('enter')) {
        game.mode = 'aim';
        say(game, 'Hold SPACE or the mouse to charge your cast.', 3.2);
      }
      break;

    case 'aim':
      if (input.pressed) { game.mode = 'charge'; game.power = 0; game.powerDir = 1; }
      break;

    case 'charge': {
      const speed = 0.95 - game.gear.rod * 0.09;
      game.power += game.powerDir * speed * dt;
      if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
      if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
      if (input.released) startCast(game);
      break;
    }

    case 'cast': {
      game.castAnim += dt;
      const l = game.lure;
      l.vy += 920 * dt;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      if (l.y >= SURFACE_Y && l.vy > 0) landLure(game);
      break;
    }

    case 'wait': {
      // Lure depth control
      if (input.keys.has('w') || input.keys.has('arrowup')) game.depthIdx = Math.max(0, game.depthIdx - 1);
      if (input.keys.has('s') || input.keys.has('arrowdown')) game.depthIdx = Math.min(DEPTHS.length - 1, game.depthIdx + 1);
      game.lure.y += (DEPTHS[game.depthIdx].y - game.lure.y) * Math.min(1, dt * 3);
      game.lure.x = game.bobberX + Math.sin(game.time * 1.3) * 3;

      if (input.keys.has('r')) { say(game, 'Reeled in. The cast is spent.'); endCast(game); break; }

      const v = game.visitor;
      if (!v) {
        game.visitorTimer -= dt;
        if (game.visitorTimer <= 0) {
          const species = rollSpecies(game);
          const fromLeft = rng() < 0.5;
          game.visitor = {
            catch: makeCatch(game, species),
            x: game.bobberX + (fromLeft ? -260 : 260),
            y: DEPTHS[game.depthIdx].y + range(rng, -16, 16),
            phase: 'approach',
            timer: 0,
            nibblesLeft: 1 + Math.floor(rng() * 3),
            dip: 0,
          };
        }
      } else if (v.phase === 'approach') {
        const tx = game.lure.x + (v.x < game.lure.x ? -34 : 34);
        const dx = tx - v.x, dy = game.lure.y - v.y;
        const d = Math.hypot(dx, dy) || 1;
        const sp = 95;
        v.x += (dx / d) * sp * dt;
        v.y += (dy / d) * sp * dt;
        if (d < 12) { v.phase = 'nibble'; v.timer = range(rng, 0.7, 1.5); }
      } else if (v.phase === 'nibble') {
        v.timer -= dt;
        v.x += Math.sin(game.time * 2.2) * 8 * dt;
        v.dip = Math.max(0, v.dip - dt * 3);
        if (v.timer <= 0) {
          v.nibblesLeft -= 1;
          v.dip = 1;
          addRipple(game, game.bobberX);
          sfx.nibble();
          if (v.nibblesLeft <= 0) {
            v.phase = 'bite';
            game.mode = 'bite';
            game.biteWindow = Math.max(0.45, 0.9 - v.catch.species.rarity * 0.13);
            addSplash(game, game.bobberX, 12, 0.8);
            sfx.bite();
          } else {
            v.timer = range(rng, 0.8, 1.7);
          }
        }
      } else if (v.phase === 'flee') {
        v.x += v.fleeDir * 240 * dt;
        if (Math.abs(v.x - game.bobberX) > 340) { game.visitor = null; scheduleVisitor(game); }
      }

      if (input.pressed && game.visitor && game.visitor.phase !== 'flee') {
        // Struck too soon — the fish spooks.
        game.visitor.phase = 'flee';
        game.visitor.fleeDir = game.visitor.x < game.bobberX ? -1 : 1;
        say(game, 'Too soon! It spooked. Wait for the plunge…');
        sfx.splash();
      }
      break;
    }

    case 'bite': {
      game.biteWindow -= dt;
      if (input.pressed) { hookFish(game); break; }
      if (game.biteWindow <= 0) {
        const v = game.visitor;
        if (v) { v.phase = 'flee'; v.fleeDir = v.x < game.bobberX ? -1 : 1; }
        game.mode = 'wait';
        say(game, 'It slipped the hook. Stay ready…');
      }
      break;
    }

    case 'reel': {
      const h = game.hooked;
      const sp = h.species;
      // Surge cycle: calm, a telegraphed wind-up, then the run.
      if (h.surging > 0) {
        h.surging -= dt;
      } else {
        h.surgeIn -= dt;
        if (h.surgeIn <= 0) {
          h.surging = range(rng, 0.8, 1.35);
          h.surgeIn = range(rng, 1.3, 2.6) / (0.7 + sp.strength * 0.35);
          addSplash(game, DOCK_EDGE + h.dist, 8, 0.8);
        }
      }
      const surging = h.surging > 0;
      const lineFactor = 1 / (1 + game.gear.line * 0.38);
      if (input.held) {
        h.dist -= Math.max(52, 168 - sp.strength * 26) * dt;
        h.tension += (15 + sp.strength * 14) * (surging ? 2.35 : 1) * lineFactor * dt;
        game.reelClickT -= dt;
        if (game.reelClickT <= 0) { sfx.reelClick(); game.reelClickT = 0.09; }
        if (h.tension > 72 && rng() < dt * 3) sfx.strain();
      } else {
        h.tension -= 36 * dt;
        h.dist += (surging ? 46 * sp.strength : 9) * dt;
      }
      h.tension = Math.max(0, h.tension);
      h.dist = Math.min(h.maxDist, h.dist);
      h.x = DOCK_EDGE + h.dist;
      const depthY = DEPTHS[game.depthIdx].y;
      const near = 1 - Math.min(1, h.dist / 420);
      h.y += ((SURFACE_Y + 26 + (depthY - SURFACE_Y - 26) * (1 - near)) - h.y) * Math.min(1, dt * 2.4);
      h.y += Math.sin(game.time * 9) * 14 * dt * (surging ? 2 : 1);
      if (surging && rng() < dt * 6) addSplash(game, h.x, 5, 0.7);

      if (h.tension >= 100) {
        sfx.snap();
        say(game, `The line snapped! The ${sp.name} is gone.`, 3);
        addSplash(game, h.x, 18, 1);
        endCast(game);
      } else if (h.dist <= 34) {
        landCatch(game);
      }
      break;
    }

    case 'caught':
      if (input.pressed || input.keys.has('enter')) endCast(game);
      break;

    case 'results':
      if (input.keys.has('enter') || input.pressed) newDay(game);
      break;
  }
}

export function totalValue(game) {
  return game.log.reduce((s, e) => s + e.value, 0);
}

export function dayGrade(game) {
  const v = totalValue(game);
  if (v >= 650) return 'S — a legendary evening';
  if (v >= 420) return 'A — the lake was generous';
  if (v >= 260) return 'B — a fine catch';
  if (v >= 140) return 'C — a quiet evening';
  return 'D — the fish kept their secrets';
}
