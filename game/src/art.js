// Procedural art: every fish species and the angler, drawn with canvas paths.

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${g},${b})`;
}

// Draws a fish centred on (x, y), head pointing right (flip = -1 for left).
// `len` is nose-to-tail pixels; `t` animates the tail beat.
export function drawFish(ctx, species, x, y, len, flip, t, opts = {}) {
  const c = species.colors;
  const h = len * species.body;
  const beat = Math.sin(t * 7 + (opts.phase || 0)) * len * 0.07;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  // Tail fin
  ctx.fillStyle = shade(c.fin, 0.92);
  ctx.beginPath();
  ctx.moveTo(-len * 0.36, 0);
  ctx.quadraticCurveTo(-len * 0.58, -h * 0.55 + beat, -len * 0.62, -h * 0.62 + beat);
  ctx.quadraticCurveTo(-len * 0.5, beat * 0.4, -len * 0.62, h * 0.62 + beat);
  ctx.quadraticCurveTo(-len * 0.58, h * 0.55 + beat, -len * 0.36, 0);
  ctx.fill();

  // Body with a back-to-belly gradient
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, c.back);
  grad.addColorStop(0.55, shade(c.back, 1.18));
  grad.addColorStop(1, c.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -h * 0.58, -len * 0.1, -h * 0.42);
  ctx.quadraticCurveTo(-len * 0.34, -h * 0.3, -len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.34, h * 0.3, -len * 0.1, h * 0.42);
  ctx.quadraticCurveTo(len * 0.28, h * 0.58, len * 0.5, 0);
  ctx.fill();

  // Species markings, clipped to the body
  ctx.save();
  ctx.clip();
  if (species.id === 'perch' || species.id === 'bass') {
    ctx.fillStyle = c.stripe;
    ctx.globalAlpha *= 0.55;
    const bars = species.id === 'perch' ? 5 : 1;
    for (let i = 0; i < bars; i++) {
      const bx = len * (0.22 - i * 0.14);
      ctx.beginPath();
      ctx.ellipse(bx, 0, len * 0.045, h * 0.55, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    if (species.id === 'bass') {
      ctx.globalAlpha *= 1.4;
      ctx.fillRect(-len * 0.42, -h * 0.07, len * 0.92, h * 0.14);
    }
  } else if (species.id === 'trout') {
    ctx.fillStyle = c.stripe;
    ctx.globalAlpha *= 0.75;
    ctx.fillRect(-len * 0.42, -h * 0.1, len * 0.92, h * 0.2);
    ctx.fillStyle = '#33506b';
    for (let i = 0; i < 14; i++) {
      const sx = len * (0.36 - (i % 7) * 0.12);
      const sy = (i < 7 ? -1 : 1) * h * (0.22 + (i % 3) * 0.09);
      ctx.beginPath(); ctx.arc(sx, sy, Math.max(1.4, len * 0.016), 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.id === 'koi') {
    ctx.fillStyle = c.stripe;
    const patches = [[0.24, -0.14, 0.17], [-0.02, 0.16, 0.2], [-0.26, -0.1, 0.13]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath();
      ctx.ellipse(len * px, h * py, len * pr, h * pr * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.id === 'sunfish') {
    ctx.fillStyle = c.stripe;
    ctx.globalAlpha *= 0.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(len * (0.18 - i * 0.15), 0, len * 0.035, h * 0.5, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = opts.alpha !== undefined ? opts.alpha : 1;
    ctx.fillStyle = '#3a2a3f';
    ctx.beginPath();
    ctx.ellipse(len * 0.3, -h * 0.05, len * 0.07, h * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (species.id === 'sturgeon') {
    ctx.fillStyle = c.stripe;
    for (let i = 0; i < 6; i++) {
      const sx = len * (0.3 - i * 0.13);
      ctx.beginPath();
      ctx.moveTo(sx, -h * 0.34);
      ctx.lineTo(sx + len * 0.05, -h * 0.1);
      ctx.lineTo(sx - len * 0.05, -h * 0.1);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();

  // Dorsal + pectoral fins
  ctx.fillStyle = shade(c.fin, 0.95);
  ctx.beginPath();
  ctx.moveTo(len * 0.12, -h * 0.42);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.78, -len * 0.24, -h * 0.36);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.3, len * 0.12, -h * 0.42);
  ctx.fill();
  ctx.save();
  ctx.translate(len * 0.16, h * 0.18);
  ctx.rotate(0.7 + Math.sin(t * 7 + (opts.phase || 0)) * 0.25);
  ctx.beginPath();
  ctx.ellipse(-len * 0.08, 0, len * 0.11, h * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Gill curve, mouth, eye
  ctx.strokeStyle = 'rgba(20,24,40,0.35)';
  ctx.lineWidth = Math.max(1, len * 0.014);
  ctx.beginPath();
  ctx.arc(len * 0.24, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(len * 0.5, h * 0.04);
  ctx.quadraticCurveTo(len * 0.42, h * 0.1, len * 0.38, h * 0.06);
  ctx.stroke();
  ctx.fillStyle = '#10141f';
  ctx.beginPath();
  ctx.arc(len * 0.36, -h * 0.14, Math.max(1.6, len * 0.032), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(len * 0.37, -h * 0.17, Math.max(0.7, len * 0.013), 0, Math.PI * 2);
  ctx.fill();

  // Catfish whiskers
  if (species.id === 'catfish') {
    ctx.strokeStyle = shade(c.back, 1.3);
    ctx.lineWidth = Math.max(1.2, len * 0.016);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, h * 0.08 * s);
      ctx.quadraticCurveTo(len * 0.62, h * 0.3 * s, len * 0.58, h * 0.52 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// The angler on the dock. rodAngle: radians from horizontal, negative = raised.
// Returns the rod tip position so the line can be drawn from it.
export function drawAngler(ctx, x, deckY, rodAngle, t, strain = 0) {
  const hipY = deckY - 62;
  const shoulderY = deckY - 104;
  ctx.save();
  ctx.translate(x, 0);
  ctx.lineCap = 'round';

  // Legs + boots
  ctx.strokeStyle = '#2e3448';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(-9, deckY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, hipY); ctx.lineTo(13, deckY - 4); ctx.stroke();
  ctx.fillStyle = '#1d2130';
  ctx.fillRect(-18, deckY - 7, 20, 7);
  ctx.fillRect(6, deckY - 7, 20, 7);

  // Torso (jacket) leaning slightly into the cast
  const lean = strain * 6;
  ctx.strokeStyle = '#b3543e';
  ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(0, hipY + 4); ctx.lineTo(4 + lean, shoulderY); ctx.stroke();

  // Head + cap
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(7 + lean, shoulderY - 15, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#37503f';
  ctx.beginPath(); ctx.arc(7 + lean, shoulderY - 18, 12.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(12 + lean, shoulderY - 21, 17, 4.5);

  // Arms reaching to the rod grip
  const gripX = 34 + lean, gripY = shoulderY + 16;
  ctx.strokeStyle = '#9c4834';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(4 + lean, shoulderY + 4); ctx.lineTo(gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2 + lean, shoulderY + 8); ctx.lineTo(gripX - 12, gripY + 9); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(gripX, gripY, 5.5, 0, Math.PI * 2); ctx.fill();

  // Rod, bending under strain
  const rodLen = 168;
  const tipX = gripX + Math.cos(rodAngle) * rodLen;
  const tipY = gripY + Math.sin(rodAngle) * rodLen;
  const bend = strain * 26;
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(gripX - 14, gripY + 6);
  ctx.quadraticCurveTo(
    gripX + Math.cos(rodAngle) * rodLen * 0.55,
    gripY + Math.sin(rodAngle) * rodLen * 0.55 + bend * 0.4,
    tipX, tipY + bend);
  ctx.stroke();
  // Reel
  ctx.fillStyle = '#8b93a7';
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 11, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#565e73';
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 11, 3, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
  return { x: x + tipX, y: tipY + bend };
}
