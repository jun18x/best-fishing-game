// Rendering: the twilight lake cross-section, HUD, cards and overlays.

import { W, H, SURFACE_Y, DOCK_EDGE, ANGLER_X, CASTS_PER_DAY, DEPTHS, SPOTS, UPGRADES, RARITY_NAMES, RARITY_COLORS, SPECIES } from './config.js';
import { drawFish, drawAngler } from './art.js';
import { dayProgress, totalValue, dayGrade } from './game.js';

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(16,18,38,${alpha})`;
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,120,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#f5ead6', align = 'left', weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawSky(ctx, game) {
  const d = dayProgress(game);
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, mix([86, 110, 178], [38, 32, 86], d));
  grad.addColorStop(0.55, mix([238, 154, 102], [146, 74, 110], d));
  grad.addColorStop(1, mix([255, 196, 116], [232, 116, 92], d));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SURFACE_Y);

  // Stars come out as the day ends
  if (d > 0.35) {
    ctx.fillStyle = `rgba(255,246,220,${(d - 0.35) * 1.1})`;
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173) % W, sy = (i * 97) % 190;
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
  }

  // Sun sinking toward the treeline
  const sunX = 905, sunY = lerp(150, SURFACE_Y - 26, d);
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,214,140,0.85)');
  glow.addColorStop(0.35, 'rgba(255,170,100,0.35)');
  glow.addColorStop(1, 'rgba(255,150,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = mix([255, 226, 160], [255, 160, 96], d);
  ctx.beginPath(); ctx.arc(sunX, sunY, 40, 0, Math.PI * 2); ctx.fill();

  // Clouds
  ctx.fillStyle = `rgba(255,205,170,${0.5 - d * 0.18})`;
  const clouds = [[210, 92, 1], [520, 64, 0.7], [1080, 110, 0.85], [760, 150, 0.55]];
  for (const [cx, cy, s] of clouds) {
    const drift = ((game.time * 4 * s + cx) % (W + 320)) - 160;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
      ctx.beginPath();
      ctx.ellipse(drift + ox * s, cy + oy * s, r * 1.7 * s, r * 0.52 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Far mountains, then the pine treeline
  ctx.fillStyle = mix([110, 92, 140], [52, 44, 92], d);
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  const peaks = [[0, 330], [150, 252], [300, 322], [470, 232], [640, 316], [810, 258], [980, 330], [1140, 268], [1280, 336]];
  for (const [px, py] of peaks) ctx.lineTo(px, py);
  ctx.lineTo(W, SURFACE_Y);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = mix([52, 66, 66], [26, 30, 52], d);
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  for (let x = 0; x <= W; x += 26) {
    const th = 46 + ((x * 37) % 53);
    ctx.lineTo(x + 13, SURFACE_Y - th);
    ctx.lineTo(x + 26, SURFACE_Y - 8);
  }
  ctx.lineTo(W, SURFACE_Y);
  ctx.closePath(); ctx.fill();
}

function drawWater(ctx, game) {
  const d = dayProgress(game);
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, mix([58, 128, 150], [34, 62, 104], d));
  grad.addColorStop(0.5, mix([30, 92, 122], [20, 44, 82], d));
  grad.addColorStop(1, mix([14, 52, 84], [10, 26, 58], d));
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);

  // Sun glitter path on the surface
  ctx.fillStyle = `rgba(255,190,110,${0.34 - d * 0.1})`;
  for (let i = 0; i < 26; i++) {
    const gy = SURFACE_Y + 6 + i * 7;
    const spread = 26 + i * 7;
    const gx = 905 + Math.sin(game.time * 2.2 + i * 1.7) * spread * 0.4;
    ctx.fillRect(gx - spread / 2, gy, spread, 2.4);
  }

  // Light rays slanting down
  ctx.save();
  ctx.globalAlpha = 0.1 - d * 0.05;
  ctx.fillStyle = '#ffe2ae';
  for (let i = 0; i < 5; i++) {
    const rx = 560 + i * 150 + Math.sin(game.time * 0.4 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(rx, SURFACE_Y);
    ctx.lineTo(rx + 54, SURFACE_Y);
    ctx.lineTo(rx + 150, H);
    ctx.lineTo(rx + 40, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Lake bed, rocks and weed
  ctx.fillStyle = mix([24, 58, 66], [14, 34, 52], d);
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, H - 26 - ((x * 29) % 30));
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(64,140,110,0.75)';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const wx = 356 + i * 43 + ((i * 53) % 23);
    const sway = Math.sin(game.time * 1.1 + i * 1.3) * 7;
    ctx.beginPath();
    ctx.moveTo(wx, H - 18);
    ctx.quadraticCurveTo(wx + sway, H - 58, wx + sway * 1.7, H - 92 - ((i * 31) % 44));
    ctx.stroke();
  }

  // The deep hole: a darker bowl in the bed
  const hole = SPOTS[2];
  ctx.fillStyle = 'rgba(6,20,44,0.55)';
  ctx.beginPath();
  ctx.ellipse(hole.x, H - 34, 96, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  // Surface line with a gentle wave
  ctx.strokeStyle = 'rgba(255,220,170,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE_Y + Math.sin(game.time * 2 + x * 0.028) * 1.8;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Ripples
  for (const r of game.ripples) {
    ctx.strokeStyle = `rgba(255,236,200,${r.a})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(r.x, SURFACE_Y + 2, r.r, r.r * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSpots(ctx, game) {
  // Lily pads
  const lil = SPOTS[0];
  for (let i = 0; i < 7; i++) {
    const px = lil.x - 66 + i * 22 + ((i * 41) % 13);
    const py = SURFACE_Y + 3 + Math.sin(game.time * 1.6 + i * 2) * 1.6;
    ctx.fillStyle = i % 2 ? '#3f7d4e' : '#4c8f5a';
    ctx.beginPath();
    ctx.ellipse(px, py, 17, 5.5, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(px, py);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#f2a7bb';
  ctx.beginPath(); ctx.ellipse(lil.x + 18, SURFACE_Y - 2, 6, 4.6, 0, 0, Math.PI * 2); ctx.fill();

  // Reed bed
  const reed = SPOTS[1];
  ctx.lineCap = 'round';
  for (let i = 0; i < 13; i++) {
    const rx = reed.x - 62 + i * 10.5;
    const rh = 74 + ((i * 47) % 52);
    const sway = Math.sin(game.time * 1.2 + i) * 4;
    ctx.strokeStyle = i % 3 ? '#4a7a4c' : '#5d8f57';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(rx, SURFACE_Y + 26);
    ctx.quadraticCurveTo(rx + sway * 0.4, SURFACE_Y - rh * 0.6, rx + sway, SURFACE_Y - rh);
    ctx.stroke();
    if (i % 4 === 1) {
      ctx.fillStyle = '#6d4a2c';
      rr(ctx, rx + sway - 3.4, SURFACE_Y - rh - 4, 6.8, 22, 3.4);
      ctx.fill();
    }
  }

  // Spot labels while aiming
  if (game.mode === 'aim' || game.mode === 'charge') {
    for (const s of SPOTS) {
      const labelY = s.id === 'hole' ? H - 78 : SURFACE_Y - (s.id === 'reeds' ? 150 : 34);
      ctx.fillStyle = 'rgba(14,16,34,0.55)';
      const w = ctx.measureText(s.name).width;
      rr(ctx, s.x - 62, labelY - 13, 124, 25, 12);
      ctx.fill();
      text(ctx, s.name, s.x, labelY, 14.5, '#ffe3b0', 'center', 600);
    }
  }
}

function drawDock(ctx, game) {
  const deckY = SURFACE_Y + 2;
  // Posts going into the water
  ctx.fillStyle = '#4c3826';
  for (const px of [46, 150, 252, 306]) ctx.fillRect(px, deckY, 15, 130);
  // Planks
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#7a5a3c' : '#86664a';
    ctx.fillRect(i * 37, deckY - 12, 35, 13);
  }
  ctx.fillStyle = '#5d4430';
  ctx.fillRect(0, deckY + 1, DOCK_EDGE + 8, 6);
  // Lantern on a post — lit as dusk falls
  const d = dayProgress(game);
  ctx.fillStyle = '#3c2c1e';
  ctx.fillRect(58, deckY - 96, 7, 84);
  ctx.fillRect(58, deckY - 96, 30, 6);
  if (d > 0.25) {
    const glow = ctx.createRadialGradient(84, deckY - 76, 4, 84, deckY - 76, 92);
    glow.addColorStop(0, `rgba(255,196,110,${0.55 * d})`);
    glow.addColorStop(1, 'rgba(255,196,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-10, deckY - 170, 190, 190);
  }
  ctx.fillStyle = '#2c2c38';
  rr(ctx, 74, deckY - 90, 20, 27, 4); ctx.fill();
  ctx.fillStyle = d > 0.25 ? '#ffcf87' : '#9aa3b5';
  rr(ctx, 78, deckY - 86, 12, 19, 3); ctx.fill();
  // Tackle box + bucket
  ctx.fillStyle = '#a8433a';
  rr(ctx, 150, deckY - 34, 52, 22, 4); ctx.fill();
  ctx.fillStyle = '#8c362f';
  ctx.fillRect(150, deckY - 34, 52, 6);
  ctx.fillStyle = '#5d6b7d';
  ctx.beginPath();
  ctx.moveTo(268, deckY - 30); ctx.lineTo(296, deckY - 30);
  ctx.lineTo(292, deckY - 12); ctx.lineTo(272, deckY - 12);
  ctx.closePath(); ctx.fill();
}

function rodPose(game) {
  switch (game.mode) {
    case 'charge': return { angle: -0.55 - game.power * 0.62, strain: 0 };
    case 'cast': return { angle: -1.05 + Math.min(1, game.castAnim * 4.5) * 0.75, strain: 0 };
    case 'wait': case 'bite': return { angle: -0.34, strain: 0.12 };
    case 'reel': return { angle: -0.62 - game.hooked.tension / 100 * 0.34, strain: game.hooked.tension / 100 };
    case 'caught': return { angle: -0.9, strain: 0.2 };
    default: return { angle: -0.42, strain: 0 };
  }
}

function drawLineAndLure(ctx, game, tip) {
  const inWater = ['wait', 'bite', 'reel'].includes(game.mode);
  if (game.mode === 'cast') {
    ctx.strokeStyle = 'rgba(245,240,225,0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + game.lure.x) / 2, Math.min(tip.y, game.lure.y) - 26, game.lure.x, game.lure.y);
    ctx.stroke();
    ctx.fillStyle = '#e8e2d2';
    ctx.beginPath(); ctx.arc(game.lure.x, game.lure.y, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d94f3d';
    ctx.beginPath(); ctx.arc(game.lure.x, game.lure.y - 2.5, 4.5, Math.PI, Math.PI * 2); ctx.fill();
    return;
  }
  if (!inWater) return;

  const dip = game.mode === 'bite' ? 13 : (game.visitor ? game.visitor.dip * 6 : 0);
  const bobY = SURFACE_Y + Math.sin(game.time * 2.4) * 2 + dip;
  const fishX = game.mode === 'reel' ? game.hooked.x : game.lure.x;
  const fishY = game.mode === 'reel' ? game.hooked.y : game.lure.y;

  // Line: rod tip -> bobber -> lure/fish. Taut and red-tinged under strain.
  const tension = game.mode === 'reel' ? game.hooked.tension : 0;
  ctx.strokeStyle = tension > 70 ? 'rgba(255,120,90,0.95)' : 'rgba(245,240,225,0.9)';
  ctx.lineWidth = tension > 70 ? 2 : 1.4;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = game.mode === 'reel' ? 4 : 34;
  ctx.quadraticCurveTo((tip.x + game.bobberX) / 2, Math.max(tip.y, bobY) + sag, game.bobberX, bobY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230,240,245,0.55)';
  ctx.beginPath();
  ctx.moveTo(game.bobberX, bobY);
  ctx.lineTo(fishX, fishY);
  ctx.stroke();

  // Bobber
  ctx.fillStyle = '#f3ead8';
  ctx.beginPath(); ctx.arc(game.bobberX, bobY, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath(); ctx.arc(game.bobberX, bobY, 7, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(game.bobberX - 1.2, bobY - 15, 2.4, 9);

  // Lure sparkle underwater
  if (game.mode !== 'reel') {
    const glint = 0.6 + Math.sin(game.time * 6) * 0.4;
    ctx.fillStyle = `rgba(255,230,160,${glint})`;
    ctx.beginPath(); ctx.arc(game.lure.x, game.lure.y, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,160,0.5)';
    ctx.beginPath();
    ctx.moveTo(game.lure.x - 9, game.lure.y); ctx.lineTo(game.lure.x + 9, game.lure.y);
    ctx.moveTo(game.lure.x, game.lure.y - 9); ctx.lineTo(game.lure.x, game.lure.y + 9);
    ctx.stroke();
  }
}

function drawFishInWater(ctx, game) {
  for (const f of game.ambient) {
    drawFish(ctx, f.species, f.x, f.y, f.len, f.dir, game.time, { alpha: 0.42, phase: f.phase });
  }
  const v = game.visitor;
  if (v && (game.mode === 'wait' || game.mode === 'bite')) {
    const flip = v.phase === 'flee' ? v.fleeDir : (v.x < game.lure.x ? 1 : -1);
    const len = 56 + v.catch.lenCm * 0.85;
    drawFish(ctx, v.catch.species, v.x, v.y, len, flip, game.time, { alpha: 0.96 });
    if (v.phase === 'nibble' && v.dip > 0.4) {
      text(ctx, '…', game.bobberX, SURFACE_Y - 44, 30, '#fff3d6', 'center', 700);
    }
  }
  if (game.mode === 'reel' && game.hooked) {
    const h = game.hooked;
    const len = 60 + h.lenCm * 0.95;
    const flip = h.surging > 0 ? 1 : -1;   // runs away when surging
    drawFish(ctx, h.species, h.x, h.y, len, flip, game.time * 1.7, { alpha: 1 });
    if (h.surging > 0) {
      text(ctx, 'SURGE!', h.x, h.y - 58, 21, '#ffb59a', 'center', 800);
    } else if (h.surgeIn < 0.38) {
      text(ctx, '!', h.x, h.y - 56, 26, '#ffe3b0', 'center', 800);
    }
  }
  // Splash particles
  ctx.fillStyle = 'rgba(240,248,255,0.9)';
  for (const p of game.splashes) {
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

function promptFor(game) {
  switch (game.mode) {
    case 'aim': return 'Hold SPACE / mouse to charge a cast  ·  B shop  ·  L catch log';
    case 'charge': return 'Release to cast — land near a named spot!';
    case 'cast': return '';
    case 'wait': return 'W/S lure depth  ·  wait for the bobber to plunge, then strike!  ·  R reel in';
    case 'bite': return 'STRIKE! Press SPACE / click NOW!';
    case 'reel': return 'Hold to reel · release when it surges or the line will snap';
    case 'caught': return 'Press SPACE to keep fishing';
    case 'results': return 'ENTER — fish another evening (gear and coins carry over)';
    default: return '';
  }
}

function drawHud(ctx, game) {
  if (game.mode === 'title') return;
  panel(ctx, 18, 16, 332, 64, 0.62);
  // Coin
  ctx.fillStyle = '#ffd24d';
  ctx.beginPath(); ctx.arc(44, 48, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9972f';
  ctx.beginPath(); ctx.arc(44, 48, 9.5, 0, Math.PI * 2); ctx.fill();
  text(ctx, '¢', 44, 49, 15, '#fff3d6', 'center', 800);
  text(ctx, `${game.coins}`, 66, 48, 25, '#ffe9b8');
  text(ctx, `Caught ${game.log.length}  ·  Day value ${totalValue(game)}¢`, 128, 48, 18.5, '#f5ead6');

  // Casts left as bobbers, top right
  panel(ctx, W - 316, 16, 298, 64, 0.62);
  text(ctx, 'Casts till dark', W - 296, 36, 15, '#cfd8dc');
  for (let i = 0; i < CASTS_PER_DAY; i++) {
    const bx = W - 292 + i * 23, by = 60;
    ctx.globalAlpha = i < game.castsLeft ? 1 : 0.22;
    ctx.fillStyle = '#f3ead8';
    ctx.beginPath(); ctx.arc(bx, by, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d94f3d';
    ctx.beginPath(); ctx.arc(bx, by, 7.5, Math.PI, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Message toast
  if (game.message && game.time < game.messageUntil) {
    ctx.font = '600 20px Georgia, serif';
    const w = ctx.measureText(game.message).width + 44;
    panel(ctx, (W - w) / 2, 92, w, 42, 0.78);
    text(ctx, game.message, W / 2, 114, 20, '#ffe9b8', 'center');
  }

  // Bottom prompt
  const prompt = promptFor(game);
  if (prompt && !game.overlay) {
    ctx.font = '600 18px Georgia, serif';
    const w = ctx.measureText(prompt).width + 40;
    panel(ctx, (W - w) / 2, H - 52, w, 38, 0.66);
    text(ctx, prompt, W / 2, H - 32, 18, game.mode === 'bite' ? '#ffd24d' : '#f5ead6', 'center', game.mode === 'bite' ? 800 : 600);
  }

  // Cast power meter
  if (game.mode === 'charge') {
    const x = ANGLER_X - 86, y = 196, w = 196, h = 20;
    panel(ctx, x - 12, y - 40, w + 24, 74, 0.78);
    text(ctx, 'CAST POWER', x + w / 2, y - 20, 14, '#cfd8dc', 'center', 700);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    rr(ctx, x, y, w, h, 9); ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fd08c'); grad.addColorStop(0.65, '#ffd24d'); grad.addColorStop(1, '#ff8a5c');
    ctx.fillStyle = grad;
    rr(ctx, x, y, Math.max(10, w * game.power), h, 9); ctx.fill();
  }

  // Depth meter while waiting
  if (game.mode === 'wait' || game.mode === 'bite') {
    const x = W - 92, y = SURFACE_Y + 26;
    panel(ctx, x - 14, y - 34, 84, 196, 0.6);
    text(ctx, 'DEPTH', x + 28, y - 16, 13, '#cfd8dc', 'center', 700);
    DEPTHS.forEach((dep, i) => {
      const dy = y + 22 + i * 52;
      const active = i === game.depthIdx;
      ctx.fillStyle = active ? '#ffd24d' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(x + 6, dy, active ? 7 : 5, 0, Math.PI * 2); ctx.fill();
      text(ctx, dep.name, x + 20, dy, 14.5, active ? '#ffe9b8' : '#aebac2');
    });
  }

  // Tension bar while reeling
  if (game.mode === 'reel' && game.hooked) {
    const h = game.hooked;
    const x = W / 2 - 210, y = 150, w = 420, hh = 24;
    panel(ctx, x - 16, y - 44, w + 32, 92, 0.8);
    text(ctx, `LINE TENSION — ${h.species.name}`, W / 2, y - 22, 16, '#f5ead6', 'center', 700);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    rr(ctx, x, y, w, hh, 11); ctx.fill();
    const t = h.tension / 100;
    ctx.fillStyle = t > 0.78 ? '#ff5c4d' : t > 0.52 ? '#ffb84d' : '#7fd08c';
    rr(ctx, x, y, Math.max(12, w * t), hh, 11); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(x + w - 3, y - 3, 3, hh + 6);
    text(ctx, h.surging > 0 ? 'IT RUNS — LET GO!' : 'hold to reel it in', W / 2, y + hh + 17, 15.5,
      h.surging > 0 ? '#ffb59a' : '#cfd8dc', 'center', 700);
  }

  if (game.mode === 'bite') {
    const pulse = 1 + Math.sin(game.time * 18) * 0.12;
    text(ctx, '!', game.bobberX, SURFACE_Y - 86, 64 * pulse, '#ffd24d', 'center', 900);
  }
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(18,16,42,0.34)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'DUSKLINE', W / 2, 168, 104, '#fff3d6', 'center', 800);
  text(ctx, 'T W I L I G H T   F I S H I N G', W / 2, 232, 27, '#ffd9a0', 'center', 600);
  panel(ctx, W / 2 - 360, 272, 720, 150, 0.72);
  const lines = [
    'Twelve casts between golden hour and dark.',
    'Charge a cast onto a named spot, set your lure depth,',
    'strike when the bobber plunges — then play the fish:',
    'reel while it rests, let go when it surges, or the line snaps.',
    'Sell the day at the log, upgrade your gear, chase the Golden Sturgeon.',
  ];
  lines.forEach((ln, i) => text(ctx, ln, W / 2, 300 + i * 26, 19.5, '#f5ead6', 'center', 500));
  const blink = Math.sin(game.time * 3.4) > -0.25;
  if (blink) text(ctx, 'Press ENTER or click to fish', W / 2, 478, 27, '#ffd24d', 'center', 800);
  text(ctx, 'SPACE / mouse: cast · strike · reel    W/S: depth    B: shop    L: log    M: sound', W / 2, 676, 17, '#d8dee6', 'center', 500);
}

function drawCaught(ctx, game) {
  const c = game.lastCatch;
  if (!c) return;
  ctx.fillStyle = 'rgba(14,14,34,0.45)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 300, y = 148, w = 600, h = 392;
  panel(ctx, x, y, w, h, 0.92);
  text(ctx, 'CAUGHT!', W / 2, y + 44, 40, '#ffd24d', 'center', 800);
  drawFish(ctx, c.species, W / 2, y + 158, 300, 1, game.time);
  text(ctx, c.species.name, W / 2, y + 252, 34, '#fff3d6', 'center', 800);
  text(ctx, `${RARITY_NAMES[c.species.rarity]}${c.isNew ? '  ·  NEW SPECIES!' : ''}`, W / 2, y + 288, 19,
    RARITY_COLORS[c.species.rarity], 'center', 700);
  text(ctx, `${c.lenCm} cm   ·   ${c.kg.toFixed(1)} kg   ·   worth ${c.value}¢`, W / 2, y + 324, 22, '#f5ead6', 'center', 600);
  text(ctx, `Day so far: ${game.log.length} fish · ${totalValue(game)}¢ · ${game.castsLeft} casts left`,
    W / 2, y + 358, 17.5, '#cfd8dc', 'center', 500);
}

function drawShop(ctx, game) {
  ctx.fillStyle = 'rgba(14,14,34,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 330, y = 128, w = 660, h = 440;
  panel(ctx, x, y, w, h, 0.94);
  text(ctx, 'TACKLE SHOP', W / 2, y + 46, 36, '#ffd24d', 'center', 800);
  text(ctx, `Your coins: ${game.coins}¢`, W / 2, y + 86, 20, '#ffe9b8', 'center', 600);
  UPGRADES.forEach((up, i) => {
    const level = game.gear[up.id];
    const ry = y + 132 + i * 88;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    rr(ctx, x + 34, ry - 34, w - 68, 76, 12); ctx.fill();
    text(ctx, `${i + 1}`, x + 66, ry + 4, 30, '#ffd24d', 'center', 800);
    text(ctx, up.name, x + 102, ry - 12, 23, '#fff3d6');
    text(ctx, up.desc, x + 102, ry + 16, 16.5, '#cfd8dc', 'left', 500);
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? '#ffd24d' : 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.arc(x + w - 196 + p * 26, ry + 4, 8, 0, Math.PI * 2); ctx.fill();
    }
    if (level >= up.costs.length) {
      text(ctx, 'MAX', x + w - 66, ry + 4, 20, '#7fd08c', 'center', 800);
    } else {
      const cost = up.costs[level];
      text(ctx, `${cost}¢`, x + w - 66, ry + 4, 23, game.coins >= cost ? '#ffe9b8' : '#ff9a8a', 'center', 800);
    }
  });
  text(ctx, 'Press 1 / 2 / 3 to buy · B or ENTER to head back to the dock', W / 2, y + h - 30, 17, '#cfd8dc', 'center', 500);
}

function logRows(ctx, game, x, y, w, maxRows) {
  if (game.log.length === 0) {
    text(ctx, 'No fish yet today. The lake is waiting…', x + w / 2, y + 30, 19, '#cfd8dc', 'center', 500);
    return;
  }
  const rows = [...game.log].reverse().slice(0, maxRows);
  rows.forEach((e, i) => {
    const ry = y + 22 + i * 40;
    drawFish(ctx, e.species, x + 52, ry, 74, 1, 0.6);
    text(ctx, e.species.name, x + 104, ry, 19, '#fff3d6');
    text(ctx, `${e.lenCm} cm · ${e.kg.toFixed(1)} kg`, x + w - 196, ry, 17.5, '#cfd8dc', 'left', 500);
    text(ctx, `${e.value}¢`, x + w - 40, ry, 19, '#ffe9b8', 'right', 700);
  });
}

function drawLog(ctx, game) {
  ctx.fillStyle = 'rgba(14,14,34,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 350, y = 96, w = 700, h = 512;
  panel(ctx, x, y, w, h, 0.94);
  text(ctx, 'CATCH LOG', W / 2, y + 44, 36, '#ffd24d', 'center', 800);
  text(ctx, `${game.log.length} fish today · worth ${totalValue(game)}¢ · species found ${game.speciesSeen.size}/${SPECIES.length}`,
    W / 2, y + 84, 19, '#ffe9b8', 'center', 600);
  logRows(ctx, game, x + 30, y + 104, w - 60, 8);
  text(ctx, 'L or ENTER to close', W / 2, y + h - 28, 16.5, '#cfd8dc', 'center', 500);
}

function drawResults(ctx, game) {
  ctx.fillStyle = 'rgba(12,12,32,0.5)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 350, y = 78, w = 700, h = 548;
  panel(ctx, x, y, w, h, 0.94);
  text(ctx, 'THE DAY’S CATCH', W / 2, y + 46, 38, '#ffd24d', 'center', 800);
  const best = game.log.reduce((b, e) => (!b || e.value > b.value ? e : b), null);
  text(ctx, `${game.log.length} fish · ${totalValue(game)}¢ of fish · ${game.coins}¢ in pocket`,
    W / 2, y + 90, 20, '#ffe9b8', 'center', 600);
  if (best) {
    drawFish(ctx, best.species, W / 2, y + 158, 240, 1, game.time);
    text(ctx, `Best: ${best.species.name}, ${best.lenCm} cm (${best.value}¢)`, W / 2, y + 222, 20, '#fff3d6', 'center', 700);
  }
  logRows(ctx, game, x + 30, y + 240, w - 60, 5);
  text(ctx, dayGrade(game), W / 2, y + h - 66, 24, '#7fd08c', 'center', 800);
  text(ctx, 'ENTER — another evening · B shop · L log', W / 2, y + h - 30, 16.5, '#cfd8dc', 'center', 500);
}

export function draw(ctx, game) {
  drawSky(ctx, game);
  drawWater(ctx, game);
  drawSpots(ctx, game);
  drawFishInWater(ctx, game);
  drawDock(ctx, game);
  const pose = rodPose(game);
  const tip = drawAngler(ctx, ANGLER_X, SURFACE_Y + 2, pose.angle, game.time, pose.strain);
  drawLineAndLure(ctx, game, tip);
  drawHud(ctx, game);
  if (game.mode === 'title') drawTitle(ctx, game);
  if (game.mode === 'caught') drawCaught(ctx, game);
  if (game.mode === 'results') drawResults(ctx, game);
  if (game.overlay === 'shop') drawShop(ctx, game);
  if (game.overlay === 'log') drawLog(ctx, game);
}
